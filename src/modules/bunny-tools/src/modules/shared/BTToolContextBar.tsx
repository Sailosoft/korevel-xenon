"use client";

// BTToolContextBar — agent / skills / variables pickers shared by every tool.
// Values come from `useBTToolContext`; this component is presentational except
// for the saved-outputs menu, which reads selection state from the surrounding
// `BTSavedOutputProvider` when one is mounted.

import Link from "next/link";
import { ChevronDown, Plus, Sparkles, Users, Variable } from "lucide-react";
import type { BTToolContextState } from "./BTToolContext.Hooks";
import { BTSavedOutputsModal } from "./BTSavedOutputsModal";
import { useBTNewSession } from "./BTNewSession.Context";

export interface BTToolContextBarProps {
  state: BTToolContextState;
  supportsAgent: boolean;
  supportsSkills: boolean;
  supportsVariables: boolean;
}

export function BTToolContextBar({
  state,
  supportsAgent,
  supportsSkills,
  supportsVariables,
}: BTToolContextBarProps) {
  const {
    agents,
    skills,
    variables,
    agentId,
    setAgentId,
    skillIds,
    toggleSkill,
    variableNames,
    toggleVariable,
    missingVariables,
  } = state;

  const selectedVariableNames =
    variableNames ?? variables.map((variable) => variable.name);
  const newSession = useBTNewSession();

  return (
    <div className="bt-card p-3">
      <div className="flex flex-wrap items-center gap-4">
        {supportsAgent && (
          <label className="flex items-center gap-2 text-xs font-medium text-[#5a4630]">
            <Users className="h-4 w-4 text-amber-600" />
            Agent
            <select
              value={agentId ?? ""}
              onChange={(event) => setAgentId(event.target.value || null)}
              className="bt-focus rounded-lg border border-[#ece2d0] bg-white px-2 py-1.5 text-xs text-[#2a2118]"
            >
              <option value="">No agent</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </select>
            <Link
              href="/modules/bunny-tools/agents"
              className="text-[10px] text-amber-700 underline-offset-2 hover:underline"
            >
              manage
            </Link>
          </label>
        )}

        {supportsVariables && (
          <details className="group relative">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-medium text-[#5a4630]">
              <Variable className="h-4 w-4 text-amber-600" />
              Variables ({selectedVariableNames.length}/{variables.length})
              <ChevronDown className="h-3 w-3" />
            </summary>
            <div className="absolute left-0 top-full z-20 mt-2 max-h-64 w-64 overflow-auto rounded-xl border border-[#ece2d0] bg-white p-2 shadow-lg">
              {variables.length === 0 && (
                <p className="p-2 text-xs text-[#8a7960]">
                  No variables yet.{" "}
                  <Link href="/modules/bunny-tools/variables" className="underline">
                    Create one
                  </Link>
                </p>
              )}
              {variables.map((variable) => {
                const checked = selectedVariableNames.includes(variable.name);
                return (
                  <label
                    key={variable.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#5a4630] hover:bg-amber-50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleVariable(variable.name)}
                      className="accent-amber-500"
                    />
                    <span className="font-mono">{variable.name}</span>
                    {variable.secret && (
                      <span className="rounded bg-amber-100 px-1 text-[9px] uppercase text-amber-800">
                        secret
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </details>
        )}

        {supportsSkills && (
          <details className="group relative">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-medium text-[#5a4630]">
              <Sparkles className="h-4 w-4 text-amber-600" />
              Skills ({skillIds.length})
              <ChevronDown className="h-3 w-3" />
            </summary>
            <div className="absolute left-0 top-full z-20 mt-2 max-h-64 w-64 overflow-auto rounded-xl border border-[#ece2d0] bg-white p-2 shadow-lg">
              {skills.length === 0 && (
                <p className="p-2 text-xs text-[#8a7960]">
                  No skills yet.{" "}
                  <Link href="/modules/bunny-tools/skills" className="underline">
                    Create one
                  </Link>
                </p>
              )}
              {skills.map((skill) => (
                <label
                  key={skill.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#5a4630] hover:bg-amber-50"
                >
                  <input
                    type="checkbox"
                    checked={skillIds.includes(skill.id)}
                    onChange={() => toggleSkill(skill.id)}
                    className="accent-amber-500"
                  />
                  {skill.name}
                </label>
              ))}
            </div>
          </details>
        )}

        {missingVariables.length > 0 && (
          <span className="rounded-full bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-700">
            Missing: {missingVariables.map((name) => `{{${name}}}`).join(", ")}
          </span>
        )}

        <BTSavedOutputsModal />

        {newSession && (
          <button
            type="button"
            onClick={newSession.startNewSession}
            className="bt-focus ml-auto flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5a4630] transition-colors hover:bg-amber-50"
            title={`Start a new ${state.toolName} session`}
          >
            <Plus className="h-3.5 w-3.5" />
            New {state.toolName}
          </button>
        )}
      </div>
    </div>
  );
}
