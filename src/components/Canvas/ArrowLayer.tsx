import React, { useCallback } from 'react';
import { RoutedLink } from '../../utils/routing';
import { DiagramType, LinkType } from '../../types';

interface Props {
  routedLinks: RoutedLink[];
  diagramType: DiagramType;
  selectedIds: string[];
  onSelectLink: (id: string) => void;
  onLabelMouseDown?: (e: React.MouseEvent, id: string) => void;
  onExternalPtMouseDown?: (e: React.MouseEvent, id: string) => void;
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
 * Build an SVG `d` for an orthogonal polyline with rounded corners (radius r).
 */
function buildPath(points: [number, number][], r = 5): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`;

  let d = `M ${points[0][0]} ${points[0][1]}`;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = i < points.length - 1 ? points[i + 1] : null;

    if (next) {
      const dx1 = curr[0] - prev[0], dy1 = curr[1] - prev[1];
      const len1 = Math.abs(dx1) + Math.abs(dy1);
      const dx2 = next[0] - curr[0], dy2 = next[1] - curr[1];
      const len2 = Math.abs(dx2) + Math.abs(dy2);
      if (len1 > 0 && len2 > 0) {
        const cr = Math.min(r, len1 / 2, len2 / 2);
        const bx = curr[0] - (dx1 / len1) * cr;
        const by = curr[1] - (dy1 / len1) * cr;
        const ax = curr[0] + (dx2 / len2) * cr;
        const ay = curr[1] + (dy2 / len2) * cr;
        d += ` L ${bx} ${by} Q ${curr[0]} ${curr[1]} ${ax} ${ay}`;
      } else {
        d += ` L ${curr[0]} ${curr[1]}`;
      }
    } else {
      d += ` L ${curr[0]} ${curr[1]}`;
    }
  }

  return d;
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

const ArrowLayer: React.FC<Props> = ({ routedLinks, diagramType: _diagramType, selectedIds, onSelectLink, onLabelMouseDown, onExternalPtMouseDown }) => {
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
        const lines = wrapLabel(link.label, 22);
        let labelX: number;
        let labelY: number;
        let textAnchor: 'start' | 'middle' | 'end' = 'start';

        if (link.externalLabelPos) {
          [labelX, labelY] = link.externalLabelPos;
          const isVertical = link.type === 'control' || link.type === 'mechanism';
          textAnchor = isVertical || link.type === 'input' ? 'end' : 'start';
          if (!isVertical && lines.length > 1) labelY -= (lines.length - 1) * 12;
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

            {/* Label — draggable */}
            {lines.length > 0 && (
              <g
                style={{ cursor: onLabelMouseDown ? 'move' : 'default', userSelect: 'none' }}
                onMouseDown={(e) => { e.stopPropagation(); onLabelMouseDown?.(e, link.id); }}
              >
                <text
                  x={labelX} y={labelY} textAnchor={textAnchor} fontSize={10}
                  fontFamily="'Inter', Arial, sans-serif"
                  stroke="#f5f0e8" strokeWidth={3} fill="#f5f0e8" paintOrder="stroke"
                >
                  {lines.map((line, i) => (
                    <tspan key={i} x={labelX} dy={i === 0 ? 0 : 12}>{line}</tspan>
                  ))}
                </text>
                <text
                  x={labelX} y={labelY} textAnchor={textAnchor} fontSize={10}
                  fill={isSelected ? '#1a6fd8' : '#1a1a1a'}
                  fontFamily="'Inter', Arial, sans-serif"
                  fontWeight={isSelected ? 600 : 400}
                >
                  {lines.map((line, i) => (
                    <tspan key={i} x={labelX} dy={i === 0 ? 0 : 12}>{line}</tspan>
                  ))}
                </text>
              </g>
            )}

            {/* External endpoint drag handle (visible when selected) */}
            {isSelected && link.externalPt && (
              <circle
                cx={link.externalPt[0]} cy={link.externalPt[1]} r={5}
                fill="white" stroke="#1a6fd8" strokeWidth={1.5}
                style={{ cursor: 'grab' }}
                onMouseDown={(e) => { e.stopPropagation(); onExternalPtMouseDown?.(e, link.id); }}
              />
            )}
          </g>
        );
      })}
    </g>
  );
};

export default ArrowLayer;
