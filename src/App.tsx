import React, { useEffect } from 'react';
import { useAppStore } from './store/useAppStore';
import Toolbar from './components/Toolbar/Toolbar';
import SplitPane from './components/SplitPane/SplitPane';
import JsonEditor from './components/JsonEditor/JsonEditor';
import Canvas from './components/Canvas/Canvas';
import DocumentForm from './components/DocumentForm/DocumentForm';
import AnalysisPanel from './components/Analysis/AnalysisPanel';
import StatusBar from './components/StatusBar/StatusBar';
import styles from './App.module.css';

const App: React.FC = () => {
  const {
    showAnalysis,
    showDocumentForm,
    undo,
    redo,
  } = useAppStore();

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      // Don't intercept when user is typing in an input/textarea/monaco
      const isEditable =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable ||
        target.closest('.monaco-editor');

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (isEditable) return;
        e.preventDefault();
        undo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        if (isEditable) return;
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  return (
    <div className={styles.app}>
      <Toolbar />
      <div className={styles.workspace}>
        <SplitPane
          left={<JsonEditor />}
          right={<Canvas />}
          defaultSplit={32}
        />
      </div>
      <StatusBar />

      {showDocumentForm && <DocumentForm />}
      {showAnalysis && <AnalysisPanel />}
    </div>
  );
};

export default App;
