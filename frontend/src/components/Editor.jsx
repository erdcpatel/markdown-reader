import React from 'react';
import Editor, { loader } from '@monaco-editor/react';

loader.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.43.0/min/vs' } });

export default function CodeEditor({ value, onChange, onSave, language = 'markdown', isDark = false }) {
  const handleMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      if (onSave) onSave();
    });
  };

  return (
    <div className="h-full w-full overflow-hidden">
      <Editor
        height="100%"
        defaultLanguage={language}
        value={value}
        theme={isDark ? 'vs-dark' : 'vs'}
        onChange={(val) => onChange(val ?? '')}
        onMount={handleMount}
        options={{
          minimap: { enabled: false },
          fontSize: 13.5,
          fontFamily: "'JetBrains Mono', 'SF Mono', Monaco, monospace",
          wordWrap: 'on',
          scrollBeyondLastLine: false,
          padding: { top: 20, bottom: 20 },
          lineNumbersMinChars: 3,
          smoothScrolling: true,
        }}
      />
    </div>
  );
}
