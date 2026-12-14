"use server";

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import { BT_LIMITS } from "../../../btFunctions";
import {
  BT_APP_EDITOR_REFINE_SYSTEM,
  BT_APP_EDITOR_SYSTEM,
  BT_APP_EDITOR_TEMPLATE,
} from "./BTAppEditor.Prompt";
import { btReconcileAppEditorMeta } from "./BTAppEditor.Patch";
import type {
  BTAppEditorInput,
  BTAppEditorLogicMeta,
  BTAppEditorMeta,
  BTAppEditorOutput,
  BTAppEditorPatch,
  BTAppEditorUiMeta,
} from "./BTAppEditor.Types";

const UI_META_SCHEMA = {
  type: "array" as const,
  description: "UI element metadata visible to logic.",
  items: {
    type: "object" as const,
    description: "One UI element record.",
    properties: {
      id: { type: "string" as const, description: "Element id/data-bt-id." },
      purpose: { type: "string" as const, description: "What the element is for." },
    },
  },
};

const LOGIC_META_SCHEMA = {
  type: "array" as const,
  description: "Logic metadata visible to UI.",
  items: {
    type: "object" as const,
    description: "One logic record.",
    properties: {
      name: { type: "string" as const, description: "Function name." },
      parameters: { type: "string" as const, description: "Parameter list." },
      purpose: { type: "string" as const, description: "What the function does." },
    },
  },
};

const APP_EDITOR_SCHEMA: HelixAISchemaOptions = {
  name: "bt_app_editor_generate",
  description: "A split-file mini app with UI/CSS/logic and cross-file metadata.",
  properties: {
    summary: { type: "string", description: "Short description of the app." },
    ui: { type: "string", description: "HTML fragment for the UI." },
    css: { type: "string", description: "CSS for the app." },
    logic: { type: "string", description: "Plain browser JavaScript logic." },
    uiMeta: UI_META_SCHEMA,
    logicMeta: LOGIC_META_SCHEMA,
  },
};

const APP_EDITOR_REFINE_SCHEMA: HelixAISchemaOptions = {
  name: "bt_app_editor_patches",
  description: "Minimal anchored patches for one refinement plus metadata updates.",
  properties: {
    patches: {
      type: "array",
      description: "Exact-match find/replace patches. Keep each find snippet small and unique.",
      items: {
        type: "object",
        description: "One patch.",
        properties: {
          file: { type: "string", description: "One of: ui, css, logic." },
          find: { type: "string", description: "Exact existing snippet to replace." },
          replace: { type: "string", description: "Replacement snippet." },
          reason: { type: "string", description: "Why this patch is needed." },
        },
      },
    },
    uiMeta: UI_META_SCHEMA,
    logicMeta: LOGIC_META_SCHEMA,
    note: { type: "string", description: "Short explanation of the changes." },
  },
};

function toText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function normalizeUiMeta(value: unknown): BTAppEditorUiMeta[] {
  return Array.isArray(value)
    ? (value as Array<Record<string, unknown>>)
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
          id: toText(item.id).trim(),
          purpose: toText(item.purpose).trim(),
        }))
        .filter((item) => item.id.length > 0)
    : [];
}

function normalizeLogicMeta(value: unknown): BTAppEditorLogicMeta[] {
  return Array.isArray(value)
    ? (value as Array<Record<string, unknown>>)
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
          name: toText(item.name).trim(),
          parameters: toText(item.parameters).trim(),
          purpose: toText(item.purpose).trim(),
        }))
        .filter((item) => item.name.length > 0)
    : [];
}

function normalizeMeta(raw: unknown): Partial<BTAppEditorMeta> {
  if (!raw || typeof raw !== "object") return {};
  const record = raw as Record<string, unknown>;
  return {
    uiMeta: normalizeUiMeta(record.uiMeta),
    logicMeta: normalizeLogicMeta(record.logicMeta),
  };
}

export async function btGenerateAppEditor(
  input: BTAppEditorInput,
  context?: BTRunContext,
): Promise<BTAppEditorOutput> {
  const instruction = input.instruction.trim();
  if (!instruction) throw new Error("Describe the app you want to build.");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_APP_EDITOR_SYSTEM,
      template: BT_APP_EDITOR_TEMPLATE,
      input: { instruction },
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: APP_EDITOR_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 6000,
    });

    const files = {
      ui: toText(result.ui).slice(0, BT_LIMITS.appEditorFileChars),
      css: toText(result.css).slice(0, BT_LIMITS.appEditorFileChars),
      logic: toText(result.logic).slice(0, BT_LIMITS.appEditorFileChars),
    };
    const rawMeta = normalizeMeta(result);
    const meta = btReconcileAppEditorMeta(files, rawMeta);

    return {
      files,
      meta,
      summary: toText(result.summary).trim(),
    };
  } catch (error) {
    throw btNormalizeToolError("app-editor-generate", error);
  }
}

export interface BTAppEditorRefineResult {
  patches: BTAppEditorPatch[];
  meta?: BTAppEditorMeta;
  note: string;
}

export async function btRefineAppEditor(params: {
  instruction: string;
  excerptContext: string;
  meta: BTAppEditorMeta;
  context?: BTRunContext;
}): Promise<BTAppEditorRefineResult> {
  const instruction = params.instruction.trim();
  if (!instruction) throw new Error("A refinement instruction is required.");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_APP_EDITOR_REFINE_SYSTEM,
      template: `Apply this refinement to the app using only the metadata and targeted excerpts below:\n\n{{instruction}}`,
      input: { instruction },
      context: params.context,
      extraBlock: `## Metadata and excerpts\n\n${params.excerptContext.slice(0, BT_LIMITS.appEditorFileChars)}`,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: APP_EDITOR_REFINE_SCHEMA,
      aiConfig: params.context?.aiConfig,
      temperature: params.context?.aiConfig?.temperature,
      maxToken: 4000,
    });

    const allowedFiles = new Set(["ui", "css", "logic"]);
    const patches: BTAppEditorPatch[] = Array.isArray(result.patches)
      ? (result.patches as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            file: (allowedFiles.has(toText(item.file)) ? toText(item.file) : "ui") as BTAppEditorPatch["file"],
            find: toText(item.find),
            replace: toText(item.replace),
            reason: toText(item.reason).trim(),
          }))
          .filter((patch) => patch.find.length > 0 && patch.find !== patch.replace)
          .slice(0, 12)
      : [];

    const hasMeta = Array.isArray(result.uiMeta) || Array.isArray(result.logicMeta);
    const meta = hasMeta
      ? {
          uiMeta: normalizeUiMeta(result.uiMeta),
          logicMeta: normalizeLogicMeta(result.logicMeta),
        }
      : undefined;

    return {
      patches,
      meta,
      note: toText(result.note).trim(),
    };
  } catch (error) {
    throw btNormalizeToolError("app-editor-refine", error);
  }
}
