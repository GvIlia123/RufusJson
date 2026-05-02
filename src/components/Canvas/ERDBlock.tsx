import React from 'react';
import { BlockData } from '../../types';
import { BLOCK_DEFAULT_HEIGHT, BLOCK_DEFAULT_WIDTH } from '../../utils/layout';

interface Props {
  block: BlockData;
  isSelected: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onClick: (e: React.MouseEvent) => void;
}

const ATTR_ROW_H = 18;
const HEADER_H = 28;

const ERDBlock: React.FC<Props> = ({ block, isSelected, onMouseDown, onClick }) => {
  const x = block.x ?? 0;
  const y = block.y ?? 0;
  const attrs = block.attributes ?? [];
  const h = HEADER_H + attrs.length * ATTR_ROW_H + 8;
  const w = block.width ?? Math.max(BLOCK_DEFAULT_WIDTH, 160);

  const borderColor = isSelected ? '#1a6fd8' : '#2c2c2c';
  const borderWidth = isSelected ? 2.5 : 1.5;

  return (
    <g onMouseDown={onMouseDown} onClick={onClick} style={{ cursor: 'grab' }}>
      {/* Header */}
      <rect x={x} y={y} width={w} height={HEADER_H} fill="#2c3e50" stroke={borderColor} strokeWidth={borderWidth} />
      <text x={x + w / 2} y={y + HEADER_H / 2 + 1} textAnchor="middle" dominantBaseline="middle"
        fontSize={12} fill="white" fontWeight="700" fontFamily="'Inter', Arial, sans-serif">
        {block.name}
      </text>

      {/* Body */}
      <rect x={x} y={y + HEADER_H} width={w} height={h - HEADER_H} fill="#ffffff" stroke={borderColor} strokeWidth={borderWidth} />

      {/* Attributes */}
      {attrs.map((attr, i) => (
        <g key={i}>
          {i > 0 && (
            <line x1={x + 1} y1={y + HEADER_H + i * ATTR_ROW_H + 4} x2={x + w - 1} y2={y + HEADER_H + i * ATTR_ROW_H + 4}
              stroke="#eee" strokeWidth={0.5} />
          )}
          {/* PK/FK badge */}
          {(attr.isPK || attr.isFK) && (
            <rect x={x + 4} y={y + HEADER_H + i * ATTR_ROW_H + 5} width={22} height={12}
              fill={attr.isPK ? '#f39c12' : '#3498db'} rx={2} />
          )}
          {(attr.isPK || attr.isFK) && (
            <text x={x + 15} y={y + HEADER_H + i * ATTR_ROW_H + 13}
              textAnchor="middle" fontSize={7} fill="white" fontWeight="bold">
              {attr.isPK ? 'PK' : 'FK'}
            </text>
          )}
          <text x={x + (attr.isPK || attr.isFK ? 30 : 8)} y={y + HEADER_H + i * ATTR_ROW_H + 14}
            fontSize={11} fill="#333" fontFamily="'Inter', Arial, sans-serif"
            fontStyle={attr.nullable ? 'italic' : 'normal'}>
            {attr.name}
          </text>
          <text x={x + w - 4} y={y + HEADER_H + i * ATTR_ROW_H + 14}
            textAnchor="end" fontSize={9} fill="#888" fontFamily="'JetBrains Mono', monospace">
            {attr.type}
          </text>
        </g>
      ))}

      {/* Selection outline */}
      {isSelected && (
        <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6}
          fill="none" stroke="#1a6fd8" strokeWidth={1.5} strokeDasharray="5,3" rx={2} />
      )}
    </g>
  );
};

export default ERDBlock;
