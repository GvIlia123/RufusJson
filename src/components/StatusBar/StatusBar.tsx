import React from 'react';
import { useAppStore } from '../../store/useAppStore';
import { validateIDEF0 } from '../../utils/validation';
import styles from './StatusBar.module.css';

const StatusBar: React.FC = () => {
  const { document: doc, jsonError, selectedIds } = useAppStore();
  const blockCount = doc.blocks.length;
  const linkCount = doc.links.length;
  const violations =
    doc.document.type === 'IDEF0' ? validateIDEF0(doc.blocks, doc.links) : new Set<string>();

  return (
    <div className={styles.statusBar}>
      <span className={styles.item}>
        <span className={styles.label}>Тип:</span>
        <span className={styles.value}>{doc.document.type}</span>
      </span>
      <span className={styles.divider} />
      <span className={styles.item}>
        <span className={styles.label}>Блоков:</span>
        <span className={styles.value}>{blockCount}</span>
      </span>
      <span className={styles.divider} />
      <span className={styles.item}>
        <span className={styles.label}>Связей:</span>
        <span className={styles.value}>{linkCount}</span>
      </span>
      {violations.size > 0 && (
        <>
          <span className={styles.divider} />
          <span className={`${styles.item} ${styles.warn}`}>
            ⚠ Нарушений IDEF0: {violations.size}
          </span>
        </>
      )}
      {selectedIds.length > 0 && (
        <>
          <span className={styles.divider} />
          <span className={styles.item}>
            Выделено: {selectedIds.length}
          </span>
        </>
      )}
      <span className={styles.spacer} />
      {jsonError ? (
        <span className={`${styles.item} ${styles.error}`}>JSON: ошибка</span>
      ) : (
        <span className={`${styles.item} ${styles.ok}`}>JSON: валидный</span>
      )}
      <span className={styles.divider} />
      <span className={styles.item}>
        {doc.document.author} · {doc.document.project}
      </span>
    </div>
  );
};

export default StatusBar;
