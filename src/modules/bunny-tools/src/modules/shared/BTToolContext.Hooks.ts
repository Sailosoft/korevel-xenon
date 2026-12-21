"use client";

// useBTToolContext — loads agents, skills, and variables from Dexie and derives
// the serializable `BTRunContext` sent to server actions.
//
// The run button uses `missingVariables` to block a run before it reaches the
// server. Agent provider/model overrides are resolved on the client with the
// same precedence helper the server relies on.

import { useCallback, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { btDB } from "../../BTDatabase";
import type {
  BTAgent,
  BTRunContext,
  BTSkill,
  BTVariable,
  BTToolMeta,
} from "../../types/BTTypes";
import { btFindTemplateTokens } from "../../btFunctions.template";
import { btResolveAiConfig } from "../../btFunctions";
import { useBTAISettings } from "../settings/BTAISettings.Context";
import type { HelixAIProvider } from "@/src/modules/helix";

const EMPTY_AGENTS: BTAgent[] = [];
const EMPTY_SKILLS: BTSkill[] = [];
const EMPTY_VARIABLES: BTVariable[] = [];

export interface BTToolContextState {
  toolName: string;
  agents: BTAgent[];
  skills: BTSkill[];
  variables: BTVariable[];
  agentId: string | null;
  setAgentId: (id: string | null) => void;
  skillIds: string[];
  toggleSkill: (id: string) => void;
  variableNames: string[] | null;
  setVariableNames: (names: string[] | null) => void;
  toggleVariable: (name: string) => void;
  selectedAgent?: BTAgent;
  selectedSkills: BTSkill[];
  selectedVariables: BTVariable[];
  variablesMap: Record<string, string>;
  requiredVariables: string[];
  missingVariables: string[];
  context: BTRunContext;
  canRun: boolean;
}

/**
 * @param template Optional user prompt template. When supplied, `{{tokens}}`
 *   are treated as required shared variables and block the run when missing.
 */
export function useBTToolContext(
  tool: Pick<
    BTToolMeta,
    "id" | "shortName" | "supportsAgent" | "supportsSkills" | "supportsVariables"
  >,
  template?: string,
  knownValues: string[] = [],
): BTToolContextState {
  const { aiConfig } = useBTAISettings();

  const agents =
    useLiveQuery(() => btDB.agents.orderBy("name").toArray(), []) ?? EMPTY_AGENTS;
  const skills =
    useLiveQuery(() => btDB.skills.orderBy("name").toArray(), []) ?? EMPTY_SKILLS;
  const variables =
    useLiveQuery(() => btDB.variables.orderBy("name").toArray(), []) ??
    EMPTY_VARIABLES;

  const [agentId, setAgentId] = useState<string | null>(null);
  const [skillIds, setSkillIds] = useState<string[]>([]);
  // Opt-in: start with no variables selected. `[]` means "none"; only `null`
  // (no longer produced) would mean "all".
  const [variableNames, setVariableNames] = useState<string[] | null>([]);

  const selectedAgent = useMemo(
    () => agents.find((agent) => agent.id === agentId),
    [agents, agentId],
  );

  const selectedSkills = useMemo(() => {
    const byId = new Map(skills.map((skill) => [skill.id, skill]));
    return skillIds
      .map((id) => byId.get(id))
      .filter((skill): skill is BTSkill => Boolean(skill));
  }, [skills, skillIds]);

  const selectedVariables = useMemo(() => {
    if (variableNames === null) return variables;
    const allowed = new Set(variableNames);
    return variables.filter((variable) => allowed.has(variable.name));
  }, [variables, variableNames]);

  const variablesMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const variable of selectedVariables) {
      if (variable.value.trim().length > 0) map[variable.name] = variable.value;
    }
    return map;
  }, [selectedVariables]);

  const requiredVariables = useMemo(
    () => (template ? btFindTemplateTokens(template) : []),
    [template],
  );

  const missingVariables = useMemo(
    () =>
      requiredVariables.filter((name) => {
        if (knownValues.includes(name)) return false;
        const value = variablesMap[name];
        return value === undefined || value.trim().length === 0;
      }),
    [requiredVariables, variablesMap, knownValues],
  );

  const context = useMemo<BTRunContext>(() => {
    const resolved = btResolveAiConfig(
      { provider: aiConfig.provider, model: aiConfig.model },
      selectedAgent
        ? { provider: selectedAgent.provider, model: selectedAgent.model }
        : null,
      { temperature: aiConfig.temperature },
    );

    return {
      aiConfig: {
        provider: resolved.provider as HelixAIProvider | undefined,
        model: resolved.model,
        temperature: resolved.temperature,
      },
      agent: selectedAgent
        ? { name: selectedAgent.name, instructions: selectedAgent.instructions }
        : undefined,
      skills: selectedSkills.map((skill) => ({
        name: skill.name,
        content: skill.content,
      })),
      variables: variablesMap,
    };
  }, [aiConfig, selectedAgent, selectedSkills, variablesMap]);

  const toggleSkill = useCallback((id: string) => {
    setSkillIds((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id],
    );
  }, []);

  const toggleVariable = useCallback(
    (name: string) => {
      const current = variableNames ?? variables.map((variable) => variable.name);
      const next = current.includes(name)
        ? current.filter((value) => value !== name)
        : [...current, name];
      setVariableNames(next);
    },
    [variableNames, variables],
  );

  return {
    toolName: tool.shortName,
    agents,
    skills,
    variables,
    agentId,
    setAgentId,
    skillIds,
    toggleSkill,
    variableNames,
    setVariableNames,
    toggleVariable,
    selectedAgent,
    selectedSkills,
    selectedVariables,
    variablesMap,
    requiredVariables,
    missingVariables,
    context,
    canRun: missingVariables.length === 0,
  };
}
