import React, { useCallback, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { useAppStore } from '../../store/useAppStore';
import styles from './JsonEditor.module.css';

const JsonEditor: React.FC = () => {
  const { jsonText, jsonError, setJsonText } = useAppStore();
  const editorRef = useRef<unknown>(null);

  const handleEditorMount = useCallback((editor: unknown) => {
    editorRef.current = editor;
  }, []);

  const handleChange = useCallback((value: string | undefined) => {
    if (value !== undefined) {
      setJsonText(value);
    }
  }, [setJsonText]);

  return (
    <div className={styles.editorContainer}>
      <div className={styles.editorHeader}>
        <span className={styles.editorTitle}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="16 18 22 12 16 6"></polyline>
            <polyline points="8 6 2 12 8 18"></polyline>
          </svg>
          JSON Editor
        </span>
        {jsonError && (
          <span className={styles.errorBadge} title={jsonError}>
            ⚠ Ошибка
          </span>
        )}
        {!jsonError && (
          <span className={styles.okBadge}>✓ Валидный</span>
        )}
      </div>

      <div className={styles.monacoWrapper}>
        <Editor
          height="100%"
          defaultLanguage="json"
          value={jsonText}
          onChange={handleChange}
          onMount={handleEditorMount}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: "'JetBrains Mono', 'Courier New', monospace",
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            formatOnPaste: true,
            formatOnType: true,
            tabSize: 2,
            automaticLayout: true,
            scrollbar: {
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8,
            },
          }}
        />
      </div>

      {jsonError && (
        <div className={styles.errorPanel}>
          <strong>Ошибка синтаксиса:</strong> {jsonError}
        </div>
      )}
    </div>
  );
};

export default JsonEditor;
