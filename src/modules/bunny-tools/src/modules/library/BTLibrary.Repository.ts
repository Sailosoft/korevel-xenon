// BTLibrary.Repository.ts — the only write/read helpers for BunnyToolsDataDB.
//
// Keeping saved-run access here makes the "explicit save only" rule explicit:
// nothing else in the module imports `btDataDB.savedRunsRepo`.

import { btDataDB } from "../../BTDataDatabase";
import type {
  BTRunContext,
  BTSavedContentType,
  BTSavedRun,
} from "../../types/BTTypes";

export interface BTSaveRunParams {
  toolId: string;
  title: string;
  input: Record<string, unknown>;
  output: Record<string, unknown> | string;
  contentType: BTSavedContentType;
  context?: BTRunContext;
  agentId?: string | null;
  skillIds?: string[];
  tags?: string[];
}

/** Explicitly save one tool result to the data database. */
export async function btSaveRun(params: BTSaveRunParams): Promise<BTSavedRun> {
  const {
    toolId,
    title,
    input,
    output,
    contentType,
    context,
    agentId,
    skillIds,
    tags,
  } = params;

  return btDataDB.savedRunsRepo.create({
    toolId,
    title,
    input,
    output,
    contentType,
    agentId: agentId ?? undefined,
    skillIds: skillIds ?? context?.skills?.map((skill) => skill.name) ?? [],
    variableSnapshot: context?.variables,
    provider: context?.aiConfig?.provider,
    model: context?.aiConfig?.model,
    starred: 0,
    tags,
  });
}

/** List saved runs, newest first. */
export async function btListSavedRuns(): Promise<BTSavedRun[]> {
  const runs = await btDataDB.savedRunsRepo.list();
  return runs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** List saved runs for a single tool. */
export async function btListSavedRunsForTool(
  toolId: string,
): Promise<BTSavedRun[]> {
  const runs = await btDataDB.savedRunsRepo.listWhere("toolId", toolId);
  return runs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Toggle the numeric 0 | 1 star flag. */
export async function btSetRunStarred(
  id: string,
  starred: boolean,
): Promise<BTSavedRun | undefined> {
  return btDataDB.savedRunsRepo.update(id, { starred: starred ? 1 : 0 });
}

/** Delete a saved run outright. No cross-database cascade is needed. */
export async function btDeleteSavedRun(id: string): Promise<void> {
  await btDataDB.savedRunsRepo.delete(id);
}

/** Count saved runs (optionally for one tool). */
export async function btCountSavedRuns(toolId?: string): Promise<number> {
  return toolId
    ? btDataDB.savedRunsRepo.count("toolId", toolId)
    : btDataDB.savedRunsRepo.count();
}
