// BTAppEditor.Types.ts — models for the split-file App Editor.

export interface BTAppEditorInput {
  instruction: string;
}

export interface BTAppEditorFiles {
  ui: string;
  css: string;
  logic: string;
}

export type BTAppEditorFileKey = keyof BTAppEditorFiles;

export interface BTAppEditorUiMeta {
  id: string;
  purpose: string;
}

export interface BTAppEditorLogicMeta {
  name: string;
  parameters: string;
  purpose: string;
}

export interface BTAppEditorMeta {
  uiMeta: BTAppEditorUiMeta[];
  logicMeta: BTAppEditorLogicMeta[];
}

export interface BTAppEditorPatch {
  file: BTAppEditorFileKey;
  find: string;
  replace: string;
  reason: string;
}

export interface BTAppEditorFileExcerpt {
  file: BTAppEditorFileKey;
  totalLines: number;
  matchedCount: number;
  includedLines: number[];
  omittedCount: number;
  excerpt: string;
}

export interface BTAppEditorOutput {
  files: BTAppEditorFiles;
  meta: BTAppEditorMeta;
  summary: string;
}

export const BT_APP_EDITOR_EMPTY_FILES: BTAppEditorFiles = {
  ui: "",
  css: "",
  logic: "",
};
