"use client";

// BTMockData.Component.tsx — suggest fields, generate rows, export CSV or SQL.

import { useMemo, useState } from "react";
import { Database, Plus, Sparkles, Trash2 } from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { btParseCsv, btToPgSql } from "../../../btFunctions.export";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTOutputView } from "../../shared/BTOutputView";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTButton,
  BTField,
  BTNumberInput,
  BTRunButton,
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_MOCK_RECORDS_TEMPLATE,
  type BTMockField,
  type BTMockRecords,
} from "./BTMockData.Prompt";
import { btGenerateMockRecords, btSuggestMockFields } from "./BTMockData.Server";

const TOOL = btGetTool("mock-data")!;
const KNOWN_VALUES = ["tableName", "description", "recordCount"];

export function BTMockDataComponent() {
  const [tableName, setTableName] = useState("customers");
  const [description, setDescription] = useState("");
  const [recordCount, setRecordCount] = useState(20);
  const [outputFormat, setOutputFormat] = useState<"csv" | "sql">("csv");
  const [fields, setFields] = useState<BTMockField[]>([]);
  const [records, setRecords] = useState<BTMockRecords | null>(null);
  const [running, setRunning] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_MOCK_RECORDS_TEMPLATE, KNOWN_VALUES);

  const parsed = useMemo(
    () => (records ? btParseCsv(records.csv) : { headers: [], rows: [] }),
    [records],
  );

  const renderedOutput = useMemo(() => {
    if (!records) return null;
    if (outputFormat === "sql") {
      return btToPgSql(records.tableName, parsed.headers, parsed.rows);
    }
    return records.csv;
  }, [records, outputFormat, parsed]);

  const suggest = async () => {
    setSuggesting(true);
    setError(null);
    try {
      setFields(await btSuggestMockFields({ tableName, description }, ctx.context));
    } catch (suggestError) {
      setError(btErrorMessage(suggestError));
    } finally {
      setSuggesting(false);
    }
  };

  const generate = async () => {
    setRunning(true);
    setError(null);
    try {
      setRecords(
        await btGenerateMockRecords(
          { tableName, description, recordCount, outputFormat, fields },
          ctx.context,
        ),
      );
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const updateField = (index: number, patch: Partial<BTMockField>) => {
    setFields((previous) =>
      previous.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, ...patch } : field,
      ),
    );
  };

  return (
    <BTToolLayout
      tool={TOOL}
      contextBar={
        <BTToolContextBar
          state={ctx}
          supportsAgent={TOOL.supportsAgent}
          supportsSkills={TOOL.supportsSkills}
          supportsVariables={TOOL.supportsVariables}
        />
      }
      error={error}
      onDismissError={() => setError(null)}
      onRetry={generate}
      input={
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Table name">
              <BTTextInput
                value={tableName}
                onChange={(event) => setTableName(event.target.value)}
                className="font-mono"
              />
            </BTField>
            <BTField label="Record count" hint={`Max ${BT_LIMITS.mockDataRows}`}>
              <BTNumberInput
                value={recordCount}
                min={1}
                max={BT_LIMITS.mockDataRows}
                onChange={(event) => setRecordCount(Number(event.target.value))}
              />
            </BTField>
          </div>
          <BTField label="Dataset description" required>
            <BTTextArea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={BT_LIMITS.textField}
              className="min-h-32"
              placeholder="Customers of a subscription coffee service, with realistic names, emails, and signup dates…"
            />
          </BTField>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#5a4630]">
              <Database className="h-3.5 w-3.5" /> Fields ({fields.length})
            </span>
            <div className="flex gap-2">
              <BTButton variant="secondary" onClick={suggest} disabled={suggesting || !description.trim()}>
                <Sparkles className="h-3.5 w-3.5" />
                {suggesting ? "Suggesting…" : "Suggest fields"}
              </BTButton>
              <BTButton
                variant="secondary"
                onClick={() =>
                  setFields((previous) => [
                    ...previous,
                    { name: `column_${previous.length + 1}`, type: "string", description: "" },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </BTButton>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {fields.length === 0 && (
              <p className="text-xs text-[#8a7960]">
                Describe the dataset and use “Suggest fields”, or add fields manually.
              </p>
            )}
            {fields.map((field, index) => (
              <div key={index} className="flex items-center gap-1.5">
                <BTTextInput
                  value={field.name}
                  onChange={(event) => updateField(index, { name: event.target.value })}
                  className="w-32 font-mono text-xs"
                />
                <BTTextInput
                  value={field.type}
                  onChange={(event) => updateField(index, { type: event.target.value })}
                  className="w-24 text-xs"
                />
                <BTTextInput
                  value={field.description}
                  onChange={(event) => updateField(index, { description: event.target.value })}
                  className="flex-1 text-xs"
                  placeholder="Description"
                />
                <button
                  type="button"
                  onClick={() =>
                    setFields((previous) =>
                      previous.filter((_, fieldIndex) => fieldIndex !== index),
                    )
                  }
                  className="rounded p-1 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <BTField label="Output format">
              <BTSelect
                value={outputFormat}
                onChange={(event) =>
                  setOutputFormat(event.target.value as "csv" | "sql")
                }
                options={[
                  { value: "csv", label: "CSV" },
                  { value: "sql", label: "PostgreSQL INSERT" },
                ]}
              />
            </BTField>
            <BTRunButton
              running={running}
              onClick={generate}
              label="Generate records"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        <BTOutputView
          output={renderedOutput}
          contentType={outputFormat === "sql" ? "sql" : "csv"}
          emptyMessage="Suggest fields, then generate records."
        />
      }
      toolbar={
        records ? (
          <div className="text-[11px] text-[#8a7960]">
            {parsed.rows.length} row(s) · {parsed.headers.length} column(s)
          </div>
        ) : null
      }
      saveBar={
        records ? (
          <BTSaveBar
            tool={TOOL}
            title={`Mock data: ${records.tableName}`}
            input={{ tableName, description, recordCount, outputFormat }}
            output={renderedOutput ?? ""}
            contentType={outputFormat === "sql" ? "sql" : "csv"}
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
          />
        ) : null
      }
    />
  );
}

export default BTMockDataComponent;
