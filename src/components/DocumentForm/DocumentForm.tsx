import React from 'react';
import { useAppStore } from '../../store/useAppStore';
import { DocumentMeta, DiagramType, NotationStatus } from '../../types';
import styles from './DocumentForm.module.css';

const STATUSES: NotationStatus[] = ['WORKING', 'DRAFT', 'RECOMMENDED', 'PUBLICATION'];

const DocumentForm: React.FC = () => {
  const { document: doc, setDocument, toggleDocumentForm } = useAppStore();
  const meta = doc.document;

  const update = (field: keyof DocumentMeta, value: string) => {
    setDocument({ ...doc, document: { ...doc.document, [field]: value } });
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.panel}>
        <div className={styles.header}>
          <h2>📄 Свойства документа</h2>
          <button className={styles.closeBtn} onClick={toggleDocumentForm}>✕</button>
        </div>

        <div className={styles.form}>
          <div className={styles.row}>
            <label>Автор</label>
            <input
              value={meta.author}
              onChange={(e) => update('author', e.target.value)}
              placeholder="Гвоздев Илья"
            />
          </div>
          <div className={styles.row}>
            <label>Проект</label>
            <input
              value={meta.project}
              onChange={(e) => update('project', e.target.value)}
              placeholder="labwork1"
            />
          </div>
          <div className={styles.row}>
            <label>Название диаграммы</label>
            <input
              value={meta.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="Учёт пациентов..."
            />
          </div>
          <div className={styles.row}>
            <label>Дата</label>
            <input
              value={meta.date}
              onChange={(e) => update('date', e.target.value)}
              placeholder="05.04.2026"
            />
          </div>
          <div className={styles.row}>
            <label>Ревизия (REV)</label>
            <input
              value={meta.rev ?? ''}
              onChange={(e) => update('rev', e.target.value)}
              placeholder="05.04.2026"
            />
          </div>
          <div className={styles.row}>
            <label>Узел (NODE)</label>
            <input
              value={meta.node}
              onChange={(e) => update('node', e.target.value)}
              placeholder="A-0"
            />
          </div>
          <div className={styles.row}>
            <label>Номер (NUMBER)</label>
            <input
              value={meta.number ?? ''}
              onChange={(e) => update('number', e.target.value)}
              placeholder=""
            />
          </div>
          <div className={styles.row}>
            <label>Читатель (READER)</label>
            <input
              value={meta.reader ?? ''}
              onChange={(e) => update('reader', e.target.value)}
            />
          </div>
          <div className={styles.row}>
            <label>NOTES</label>
            <input
              value={meta.notes ?? '1 2 3 4 5 6 7 8 9 10'}
              onChange={(e) => update('notes', e.target.value)}
            />
          </div>
          <div className={styles.row}>
            <label>Тип нотации</label>
            <select
              value={meta.type}
              onChange={(e) => update('type', e.target.value as DiagramType)}
            >
              <option value="IDEF0">IDEF0</option>
              <option value="DFD">DFD</option>
              <option value="ERD">ERD</option>
            </select>
          </div>
          <div className={styles.row}>
            <label>Статус</label>
            <select
              value={meta.status ?? 'WORKING'}
              onChange={(e) => update('status', e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.footer}>
          <button className={styles.doneBtn} onClick={toggleDocumentForm}>
            Сохранить
          </button>
        </div>
      </div>
    </div>
  );
};

export default DocumentForm;
