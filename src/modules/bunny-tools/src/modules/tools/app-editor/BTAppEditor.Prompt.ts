// BTAppEditor.Prompt.ts — prompts for the split-file App Editor.

export const BT_APP_EDITOR_SYSTEM = `You are a careful front-end prototyper. Build a small working app split into three separate files:
- ui: an HTML fragment (no <html>/<head>/<body>/<script>/<style> tags) with explicit ids/data-bt-id attributes on every interactive element.
- css: scoped styles for the snippet.
- logic: plain browser JavaScript (no imports, no frameworks) that interacts with UI elements by their ids.
Also return uiMeta (every UI id and its purpose) and logicMeta (every function name, its parameters, and purpose) so each file can be understood through metadata without reading the other file's code. Keep the app self-contained and functional immediately.`;

export const BT_APP_EDITOR_TEMPLATE = `Build a small app from this request:

{{instruction}}

Return ui, css, logic, uiMeta, logicMeta, and a short summary.`;

export const BT_APP_EDITOR_REFINE_SYSTEM = `You are a precise code patcher for a split UI/CSS/logic app. You receive cross-file metadata and targeted line excerpts (first 10 and last 10 matching lines), NOT full files. Return the smallest safe find/replace patches anchored on exact existing snippets from the excerpts. Never replace a whole file. Each find string must match exactly one place in the target file. Use the metadata to understand references between UI ids and logic functions without requesting the rest of the code. When metadata changes are needed, return updated uiMeta/logicMeta arrays.`;
