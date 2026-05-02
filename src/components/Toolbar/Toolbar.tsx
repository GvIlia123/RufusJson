import React, { useRef } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { exportAsJSON, exportAsPNG } from '../../utils/export';
import { DiagramType } from '../../types';
import styles from './Toolbar.module.css';

const DIAGRAM_TYPES: DiagramType[] = ['IDEF0', 'DFD', 'ERD'];

const Toolbar: React.FC = () => {
  const {
    document: doc,
    setDocument,
    undo,
    redo,
    canUndo,
    canRedo,
    toggleAnalysis,
    toggleDocumentForm,
    showAnalysis,
    showDocumentForm,
  } = useAppStore();
  const svgRef = useRef<SVGSVGElement | null>(null);

  const handleTypeChange = (type: DiagramType) => {
    setDocument({ ...doc, document: { ...doc.document, type } });
  };

  const handleExportPNG = async () => {
    const svg = document.querySelector<SVGSVGElement>('.canvas-svg-root');
    if (svg) await exportAsPNG(svg);
  };

  const handleImportJSON = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      try {
        const parsed = JSON.parse(text);
        if (parsed.document && parsed.blocks && parsed.links) {
          setDocument(parsed);
        }
      } catch {
        alert('Ошибка: невалидный JSON файл');
      }
    };
    input.click();
  };

  return (
    <div className={styles.toolbar}>
      {/* Logo */}
      <div className={styles.logo}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7c8aff" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
        <span>IDEF0 Studio</span>
      </div>

      <div className={styles.divider} />

      {/* Notation type switcher */}
      <div className={styles.typeGroup}>
        {DIAGRAM_TYPES.map((t) => (
          <button
            key={t}
            className={`${styles.typeBtn} ${doc.document.type === t ? styles.typeBtnActive : ''}`}
            onClick={() => handleTypeChange(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <div className={styles.divider} />

      {/* History */}
      <div className={styles.group}>
        <button
          className={styles.iconBtn}
          onClick={undo}
          disabled={!canUndo()}
          title="Отменить (Ctrl+Z)"
        >
          <UndoIcon />
        </button>
        <button
          className={styles.iconBtn}
          onClick={redo}
          disabled={!canRedo()}
          title="Повторить (Ctrl+Y)"
        >
          <RedoIcon />
        </button>
      </div>

      <div className={styles.divider} />

      {/* Document properties */}
      <button
        className={`${styles.btn} ${showDocumentForm ? styles.btnActive : ''}`}
        onClick={toggleDocumentForm}
        title="Свойства документа"
      >
        <DocIcon /> Документ
      </button>

      {/* Analysis */}
      <button
        className={`${styles.btn} ${showAnalysis ? styles.btnActive : ''}`}
        onClick={toggleAnalysis}
        title="ABC-анализ стоимости и времени"
      >
        <AnalysisIcon /> Анализ
      </button>

      <div className={styles.spacer} />

      {/* Export */}
      <div className={styles.group}>
        <button className={styles.btn} onClick={() => exportAsJSON(doc)} title="Скачать JSON">
          <JsonIcon /> JSON
        </button>
        <button className={styles.btn} onClick={handleExportPNG} title="Скачать PNG">
          <PngIcon /> PNG
        </button>
        <button className={styles.btn} onClick={handleImportJSON} title="Импорт JSON">
          <ImportIcon /> Импорт
        </button>
      </div>
    </div>
  );
};

// SVG icon components
const UndoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 7v6h6" /><path d="M21 17a9 9 0 00-9-9 9 9 0 00-6 2.3L3 13" />
  </svg>
);
const RedoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 7v6h-6" /><path d="M3 17a9 9 0 019-9 9 9 0 016 2.3l3 2.7" />
  </svg>
);
const DocIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
    <polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);
const AnalysisIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
    <line x1="2" y1="20" x2="22" y2="20" />
  </svg>
);
const JsonIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
  </svg>
);
const PngIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);
const ImportIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

export default Toolbar;
