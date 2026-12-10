"use client";

// BTVariableCodeEditor.tsx — SSR-safe CodeMirror 6 editor for code-typed
// variables. Everything is dynamic-imported inside an effect so nothing touches
// the DOM (or pulls in CodeMirror) during server rendering.
//
// Deliberately self-contained: Bunny Tools must not import feature code from
// bunny-dev / bunny-studio, so this replicates the minimal editor pattern.

import { useEffect, useRef } from "react";
import type { EditorView } from "@codemirror/view";

export type BTCodeLanguage =
  | "javascript"
  | "typescript"
  | "json"
  | "yaml"
  | "css"
  | "text";

export interface BTVariableCodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  language?: BTCodeLanguage;
  readOnly?: boolean;
  height?: number | string;
  className?: string;
}

async function btLanguageExtension(language: BTCodeLanguage) {
  switch (language) {
    case "javascript": {
      const { javascript } = await import("@codemirror/lang-javascript");
      return javascript();
    }
    case "typescript": {
      const { javascript } = await import("@codemirror/lang-javascript");
      return javascript({ typescript: true });
    }
    case "json": {
      const { json } = await import("@codemirror/lang-json");
      return json();
    }
    case "yaml": {
      const { yaml } = await import("@codemirror/lang-yaml");
      return yaml();
    }
    case "css": {
      const { css } = await import("@codemirror/lang-css");
      return css();
    }
    default:
      return [];
  }
}

export function BTVariableCodeEditor({
  value,
  onChange,
  language = "text",
  readOnly = false,
  height = 220,
  className = "",
}: BTVariableCodeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    let destroyed = false;
    let view: EditorView | null = null;

    void (async () => {
      const [{ EditorView: EditorViewCtor, basicSetup }, { EditorState }, { keymap }, { indentWithTab }, { oneDark }] =
        await Promise.all([
          import("codemirror"),
          import("@codemirror/state"),
          import("@codemirror/view"),
          import("@codemirror/commands"),
          import("@codemirror/theme-one-dark"),
        ]);

      const languageExt = await btLanguageExtension(language);
      if (destroyed || !containerRef.current) return;

      const updateListener = EditorViewCtor.updateListener.of((update) => {
        if (update.docChanged) {
          onChangeRef.current?.(update.state.doc.toString());
        }
      });

      const state = EditorState.create({
        doc: value,
        extensions: [
          basicSetup,
          languageExt,
          oneDark,
          updateListener,
          keymap.of([indentWithTab]),
          EditorState.readOnly.of(readOnly),
          EditorViewCtor.editable.of(!readOnly),
          EditorViewCtor.theme({
            "&": { fontSize: "13px", height: "100%" },
            ".cm-scroller": {
              fontFamily: '"JetBrains Mono", "Fira Code", Consolas, monospace',
            },
          }),
        ],
      });

      view = new EditorViewCtor({ state, parent: containerRef.current });
      viewRef.current = view;
    })();

    return () => {
      destroyed = true;
      view?.destroy();
      viewRef.current = null;
    };
    // The editor is rebuilt only when the language or read-only flag changes;
    // `value` is synced below so typing does not recreate the view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, readOnly]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current === value) return;
    view.dispatch({
      changes: { from: 0, to: current.length, insert: value },
    });
  }, [value]);

  return (
    <div
      ref={containerRef}
      className={`overflow-auto rounded-lg bg-[#282c34] ${className}`}
      style={{ height }}
    />
  );
}

export default BTVariableCodeEditor;
