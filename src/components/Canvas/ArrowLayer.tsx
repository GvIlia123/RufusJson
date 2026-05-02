import React, { useCallback } from 'react';
import { RoutedLink } from '../../utils/routing';
import { DiagramType, LinkType } from '../../types';

interface Props {
  routedLinks: RoutedLink[];
  diagramType: DiagramType;
  selectedIds: string[];
  onSelectLink: (id: string) => void;
}

const LINK_COLORS: Record<LinkType, string> = {
  input: '#1a1a1a',
  control: '#1a1a1a',
  output: '#1a1a1a',
  mechanism: '#1a1a1a',
  output_to_input: '#1a1a1a',
  flow: '#1a6fd8',
  association: '#888',
};

/**
 * Build an SVG `d` for a polyline.
 */
function buildPath(points: [number, number][]): string {
  if (points.length === 0) return '';
  const [first, ...rest] = points;
  return `M ${first[0]} ${first[1]} ` + rest.map(([x, y]) => `L ${x} ${y}`).join(' ');
}

/**
 * Wrap a label across multiple lines, max ~22 chars per line.
 */
function wrapLabel(text: string, maxLen = 22): string[] {
  if (!text) return [];
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (test.length > maxLen && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

const ArrowLayer: React.FC<Props> = ({ routedLinks, diagramType: _diagramType, selectedIds, onSelectLink }) => {
  const handleLinkClick = useCallback(
    (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      onSelectLink(id);
    },
    [onSelectLink]
  );

  return (
    <g className="arrow-layer">
      {routedLinks.map((link) => {
        if (link.points.length < 2) return null;
        const isSelected = selectedIds.includes(link.id);
        const color = isSelected ? '#1a6fd8' : LINK_COLORS[link.type] ?? '#1a1a1a';
        const strokeWidth = isSelected ? 2 : 1.4;
        const pathD = buildPath(link.points);

        // ---- Label position ----
        // For arrows with external endpoint we use the supplied externalLabelPos
        // which sits next to the stub (per IDEF0 reference style).
        let labelX: number;
        let labelY: number;
        let textAnchor: 'start' | 'middle' | 'end' = 'middle';

        if (link.externalLabelPos) {
          [labelX, labelY] = link.externalLabelPos;
          textAnchor = 'start';
        } else {
          // Use mid-segment label (longest segment middle)
          let bestLen = 0;
          let mid: [number, number] = link.points[0];
          let isHorizontal = true;
          for (let i = 1; i < link.points.length; i++) {
            const a = link.points[i - 1];
            const b = link.points[i];
            const dx = b[0] - a[0];
            const dy = b[1] - a[1];
            const len = Math.abs(dx) + Math.abs(dy);
            if (len > bestLen) {
              bestLen = len;
              mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
              isHorizontal = Math.abs(dx) >= Math.abs(dy);
            }
          }
          labelX = mid[0];
          labelY = isHorizontal ? mid[1] - 6 : mid[1];
          textAnchor = isHorizontal ? 'middle' : 'start';
          if (!isHorizontal) labelX = mid[0] + 6;
        }

        const lines = wrapLabel(link.label, 22);

        return (
          <g key={link.id} className="link-group" onClick={(e) => handleLinkClick(e, link.id)}>
            {/* Hit area */}
            <path
              d={pathD}
              stroke="transparent"
              strokeWidth={14}
              fill="none"
              strokeLinejoin="miter"
              style={{ cursor: 'pointer' }}
            />
            {/* Visible path */}
            <path
              d={pathD}
              stroke={color}
              strokeWidth={strokeWidth}
              fill="none"
              strokeLinejoin="miter"
              strokeLinecap="butt"
              markerEnd={isSelected ? 'url(#arrowhead-selected)' : 'url(#arrowhead)'}
            />

            {/* Label */}
            {lines.length > 0 && (
              <g style={{ pointerEvents: 'none', userSelect: 'none' }}>
                {/* Halo for legibility */}
                <text
                  x={labelX}
                  y={labelY}
                  textAnchor={textAnchor}
                  fontSize={10}
                  fontFamily="'Inter', Arial, sans-serif"
                  stroke="#f5f0e8"
                  strokeWidth={3}
                  fill="#f5f0e8"
                  paintOrder="stroke"
                >
                  {lines.map((line, i) => (
                    <tspan key={i} x={labelX} dy={i === 0 ? 0 : 12}>
                      {line}
                    </tspan>
                  ))}
                </text>
                <text
                  x={labelX}
                  y={labelY}
                  textAnchor={textAnchor}
                  fontSize={10}
                  fill={isSelected ? '#1a6fd8' : '#1a1a1a'}
                  fontFamily="'Inter', Arial, sans-serif"
                  fontWeight={isSelected ? 600 : 400}
                >
                  {lines.map((line, i) => (
                    <tspan key={i} x={labelX} dy={i === 0 ? 0 : 12}>
                      {line}
                    </tspan>
                  ))}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
};

export default ArrowLayer;
