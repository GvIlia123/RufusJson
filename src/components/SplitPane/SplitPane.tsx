import React, { useCallback, useRef, useState } from 'react';
import styles from './SplitPane.module.css';

interface Props {
  left: React.ReactNode;
  right: React.ReactNode;
  defaultSplit?: number; // percentage 0-100
}

const SplitPane: React.FC<Props> = ({ left, right, defaultSplit = 35 }) => {
  const [split, setSplit] = useState(defaultSplit);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    setSplit(Math.min(70, Math.max(20, pct)));
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  React.useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  return (
    <div ref={containerRef} className={styles.container}>
      <div className={styles.pane} style={{ width: `${split}%` }}>
        {left}
      </div>

      <div
        className={`${styles.divider} ${isDragging ? styles.dividerActive : ''}`}
        onMouseDown={handleMouseDown}
      >
        <div className={styles.dividerHandle} />
      </div>

      <div className={styles.pane} style={{ width: `${100 - split}%` }}>
        {right}
      </div>
    </div>
  );
};

export default SplitPane;
