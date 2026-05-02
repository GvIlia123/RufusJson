import React from 'react';
import { useAppStore } from '../../store/useAppStore';
import { computeAnalysis } from '../../utils/validation';
import styles from './AnalysisPanel.module.css';

const AnalysisPanel: React.FC = () => {
  const { document: doc, toggleAnalysis } = useAppStore();
  const analysis = computeAnalysis(doc.blocks);

  const formatTime = (min: number) => {
    if (min >= 60) return `${(min / 60).toFixed(1)}ч`;
    return `${min.toFixed(0)}мин`;
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.panel}>
        <div className={styles.header}>
          <h2>Функционально-стоимостной анализ (ABC)</h2>
          <button className={styles.closeBtn} onClick={toggleAnalysis}>✕</button>
        </div>

        <div className={styles.summary}>
          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>Общая стоимость</span>
            <span className={styles.summaryValue}>{analysis.totalCost.toLocaleString('ru-RU')} ₽</span>
          </div>
          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>Общее время</span>
            <span className={styles.summaryValue}>{formatTime(analysis.totalTime)}</span>
          </div>
          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>Кол-во процессов</span>
            <span className={styles.summaryValue}>{analysis.blocks.length}</span>
          </div>
        </div>

        <table className={styles.table}>
          <thead>
            <tr>
              <th>Процесс</th>
              <th>Стоимость</th>
              <th>% от общего</th>
              <th>Время</th>
              <th>% от общего</th>
              <th>ABC категория</th>
            </tr>
          </thead>
          <tbody>
            {[...analysis.blocks].sort((a, b) => b.cost - a.cost).map((b) => {
              const category =
                b.costPercent >= 70 ? 'A' : b.costPercent >= 20 ? 'B' : 'C';
              return (
                <tr key={b.id}>
                  <td>{b.name}</td>
                  <td>{b.cost.toLocaleString('ru-RU')} ₽</td>
                  <td>
                    <div className={styles.barCell}>
                      <div className={styles.bar} style={{ width: `${b.costPercent}%` }} />
                      <span>{b.costPercent.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td>{formatTime(b.time)}</td>
                  <td>
                    <div className={styles.barCell}>
                      <div className={styles.barTime} style={{ width: `${b.timePercent}%` }} />
                      <span>{b.timePercent.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td>
                    <span className={`${styles.badge} ${styles['badge' + category]}`}>
                      {category}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <p className={styles.note}>
          * ABC-анализ: категория A — наиболее значимые процессы (≥70% стоимости), B — средние (≥20%), C — низкозначимые.
        </p>
      </div>
    </div>
  );
};

export default AnalysisPanel;
