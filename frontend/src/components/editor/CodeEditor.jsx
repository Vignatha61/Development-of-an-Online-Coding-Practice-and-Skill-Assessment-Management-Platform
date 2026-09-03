import React, { useCallback, useEffect, useRef } from "react";
import Editor from "@monaco-editor/react";

const LANGUAGE_MAP = {
  java: "java",
  python: "python",
  cpp: "cpp",
  javascript: "javascript",
};

const DEFAULT_OPTIONS = {
  automaticLayout: true,

  // =========================================================
  // EDITOR BEHAVIOR
  // =========================================================

  autoIndent: "full",
  formatOnPaste: true,
  formatOnType: true,

  tabSize: 4,
  insertSpaces: true,

  // =========================================================
  // SUGGESTIONS / INTELLISENSE
  // =========================================================

  quickSuggestions: true,
  suggestOnTriggerCharacters: true,

  parameterHints: {
    enabled: true,
  },

  // =========================================================
  // CODE NAVIGATION
  // =========================================================

  folding: true,
  foldingStrategy: "auto",
  showFoldingControls: "mouseover",

  bracketPairColorization: {
    enabled: true,
  },

  guides: {
    bracketPairs: true,
    indentation: true,
  },

  // =========================================================
  // EDITOR UI
  // =========================================================

  minimap: {
    enabled: true,
  },

  lineNumbers: "on",

  glyphMargin: true,

  renderWhitespace: "selection",

  renderLineHighlight: "all",

  cursorBlinking: "smooth",

  smoothScrolling: true,

  scrollBeyondLastLine: false,

  wordWrap: "off",

  // =========================================================
  // ACCESSIBILITY
  // =========================================================

  accessibilitySupport: "auto",

  // =========================================================
  // PERFORMANCE
  // =========================================================

  largeFileOptimizations: true,
};

function CodeEditor({
  language = "java",
  value = "",
  onChange,
  theme = "vs-dark",
  height = "600px",
  readOnly = false,
}) {
  const editorRef = useRef(null);
  const monacoRef = useRef(null);

  // =========================================================
  // NORMALIZE LANGUAGE
  // =========================================================

  const normalizedLanguage =
    LANGUAGE_MAP[
      String(language).toLowerCase()
    ] || "java";

  // =========================================================
  // EDITOR MOUNT
  // =========================================================

  const handleEditorMount = useCallback(
    (editor, monaco) => {
      editorRef.current = editor;
      monacoRef.current = monaco;

      // =====================================================
      // JAVA
      // =====================================================

      monaco.languages.register({
        id: "java",
      });

      // =====================================================
      // PYTHON
      // =====================================================

      monaco.languages.register({
        id: "python",
      });

      // =====================================================
      // C++
      // =====================================================

      monaco.languages.register({
        id: "cpp",
      });

      // =====================================================
      // JAVASCRIPT
      // =====================================================

      monaco.languages.register({
        id: "javascript",
      });

      // =====================================================
      // FORMAT DOCUMENT COMMAND
      // Ctrl + Shift + F
      // =====================================================

      editor.addAction({
        id: "format-document-custom",

        label: "Format Document",

        keybindings: [
          monaco.KeyMod.Ctrl |
            monaco.KeyMod.Shift |
            monaco.KeyCode.KeyF,
        ],

        run: async (editorInstance) => {
          await editorInstance.getAction(
            "editor.action.formatDocument"
          )?.run();
        },
      });

      // =====================================================
      // SAVE SHORTCUT
      // Ctrl + S
      // =====================================================

      editor.addAction({
        id: "save-code",

        label: "Save Code",

        keybindings: [
          monaco.KeyMod.Ctrl |
            monaco.KeyCode.KeyS,
        ],

        run: (editorInstance) => {
          const currentValue =
            editorInstance.getValue();

          if (onChange) {
            onChange(currentValue);
          }
        },
      });

      // =====================================================
      // FOCUS EDITOR
      // =====================================================

      editor.focus();
    },
    [onChange]
  );

  // =========================================================
  // UPDATE EDITOR WHEN LANGUAGE CHANGES
  // =========================================================

  useEffect(() => {
    if (!editorRef.current) {
      return;
    }

    const model =
      editorRef.current.getModel();

    if (!model) {
      return;
    }

    if (
      model.getLanguageId() !==
      normalizedLanguage
    ) {
      monacoRef.current?.editor.setModelLanguage(
        model,
        normalizedLanguage
      );
    }
  }, [normalizedLanguage]);

  // =========================================================
  // HANDLE CHANGE
  // =========================================================

  const handleChange = (newValue) => {
    if (onChange) {
      onChange(newValue ?? "");
    }
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div
      style={{
        width: "100%",
        height,
        overflow: "hidden",
        borderRadius: "8px",
      }}
    >
      <Editor
        height="100%"
        language={normalizedLanguage}
        value={value}
        theme={theme}
        onMount={handleEditorMount}
        onChange={handleChange}
        options={{
          ...DEFAULT_OPTIONS,
          readOnly,
        }}
        loading="Loading Monaco Editor..."
      />
    </div>
  );
}

export default CodeEditor;