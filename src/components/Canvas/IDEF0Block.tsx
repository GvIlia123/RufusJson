import React from 'react';
import { BlockData, DiagramType } from '../../types';
import { BLOCK_DEFAULT_HEIGHT, BLOCK_DEFAULT_WIDTH } from '../../utils/layout';

interface Props {
  block: BlockData;
  diagramType: DiagramType;
  isSelected: boolean;
  hasViolation: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onClick: (e: React.MouseEvent) => void;
}

const IDEF0Block: React.FC<Props> = ({
  block, diagramType, isSelected, hasViolation, onMouseDown, onClick,
}) => {
  const x = block.x ?? 0;
  const y = block.y ?? 0;
  const w = block.width ?? BLOCK_DEFAULT_WIDTH;
  const h = block.height ?? BLOCK_DEFAULT_HEIGHT;

  // Colors based on state
  const borderColor = isSelected ? '#1a6fd8' : '#2c2c2c';
  const borderWidth = isSelected ? 2.5 : 1.5;
  const bgColor = hasViolation ? '#fff7d6' : '#ffffff';
  const violationBorder = hasViolation && !isSelected ? '#e6a817' : borderColor;
  const textColor = '#1a1a1a';
  const lineWidth = 1.5;

  // DFD-specific entity styles
  const isDFDExternal = diagramType === 'DFD' && block.entityType === 'external';
  const isDFDStore = diagramType === 'DFD' && block.entityType === 'datastore';

  return (
    <g
      onMouseDown={onMouseDown}
      onClick={onClick}
      style={{ cursor: 'grab' }}
      filter={isSelected ? undefined : 'url(#block-shadow)'}
    >
      {/* Main rectangle */}
      {isDFDExternal ? (
        <>
          <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8}
            fill="none" stroke={borderColor} strokeWidth={lineWidth} />
          <rect x={x} y={y} width={w} height={h}
            fill={bgColor} stroke={borderColor} strokeWidth={borderWidth} />
        </>
      ) : isDFDStore ? (
        <>
          <rect x={x} y={y} width={w} height={h} fill={bgColor} stroke="none" />
          <line x1={x} y1={y} x2={x + w} y2={y} stroke={borderColor} strokeWidth={borderWidth} />
          <line x1={x} y1={y + h} x2={x + w} y2={y + h} stroke={borderColor} strokeWidth={borderWidth} />
        </>
      ) : (
        <rect
          x={x} y={y} width={w} height={h}
          fill={bgColor}
          stroke={violationBorder}
          strokeWidth={borderWidth}
          rx={0}
        />
      )}

      {/* Selection highlight */}
      {isSelected && (
        <rect
          x={x - 3} y={y - 3} width={w + 6} height={h + 6}
          fill="none"
          stroke="#1a6fd8"
          strokeWidth={1.5}
          strokeDasharray="5,3"
          rx={2}
        />
      )}

      {/* IDEF0 — "0 ?" decomposition status label in bottom-left */}
      {diagramType === 'IDEF0' && !isDFDExternal && !isDFDStore && (
        <text
          x={x + 6}
          y={y + h - 6}
          fontSize={9}
          fill="#555"
          fontFamily="'Inter', Arial, sans-serif"
        >
          0 ?
        </text>
      )}

      {/* Block number (bottom-right corner) */}
      <text
        x={x + w - 6}
        y={y + h - 6}
        textAnchor="end"
        fontSize={11}
        fill={textColor}
        fontFamily="'Inter', Arial, sans-serif"
        fontWeight="600"
      >
        {block.number}
      </text>

      {/* Cost / time mini-badge (top-left, small) */}
      {(block.cost !== undefined || block.time) && (
        <text
          x={x + 6}
          y={y + 12}
          fontSize={8}
          fill="#888"
          fontFamily="'JetBrains Mono', monospace"
        >
          {block.cost !== undefined ? `${block.cost}₽` : ''}
          {block.cost !== undefined && block.time ? ' · ' : ''}
          {block.time ?? ''}
        </text>
      )}

      {/* Block label (centered) */}
      <foreignObject x={x + 6} y={y + 16} width={w - 12} height={h - 32}>
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            fontFamily: "'Inter', Arial, sans-serif",
            fontWeight: 500,
            color: textColor,
            textAlign: 'center',
            lineHeight: 1.25,
            overflow: 'hidden',
            wordBreak: 'break-word',
            padding: '2px',
          }}
        >
          {block.name}
        </div>
      </foreignObject>

      {/* Violation badge */}
      {hasViolation && (
        <g>
          <circle cx={x + w - 8} cy={y + 8} r={6} fill="#e6a817" />
          <text x={x + w - 8} y={y + 8} textAnchor="middle" dominantBaseline="middle"
            fontSize={9} fill="white" fontWeight="bold">!</text>
        </g>
      )}
    </g>
  );
};

export default IDEF0Block;
