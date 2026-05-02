import dagre from 'dagre';
import { BlockData, LinkData, DiagramType } from '../types';

export const BLOCK_DEFAULT_WIDTH = 200;
export const BLOCK_DEFAULT_HEIGHT = 120;

/**
 * Apply Dagre auto-layout to blocks that have no x/y set.
 */
export function autoLayout(
  blocks: BlockData[],
  links: LinkData[],
  _diagramType: DiagramType
): BlockData[] {
  const needsLayout = blocks.some((b) => b.x === undefined || b.y === undefined);
  if (!needsLayout) return blocks;

  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'LR', marginx: 80, marginy: 80, ranksep: 120, nodesep: 60 });
  g.setDefaultEdgeLabel(() => ({}));

  blocks.forEach((b) => {
    g.setNode(b.id, {
      width: b.width ?? BLOCK_DEFAULT_WIDTH,
      height: b.height ?? BLOCK_DEFAULT_HEIGHT,
    });
  });

  links.forEach((l) => {
    if (l.from !== 'external' && l.to !== 'external') {
      try {
        g.setEdge(l.from, l.to);
      } catch {
        // ignore
      }
    }
  });

  dagre.layout(g);

  return blocks.map((b) => {
    if (b.x !== undefined && b.y !== undefined) return b;
    const node = g.node(b.id);
    if (!node) return b;
    return {
      ...b,
      x: node.x - (b.width ?? BLOCK_DEFAULT_WIDTH) / 2 + 80,
      y: node.y - (b.height ?? BLOCK_DEFAULT_HEIGHT) / 2 + 80,
    };
  });
}

/**
 * Parse time string like "30m", "1h", "45s" to minutes.
 */
export function parseTimeToMinutes(t?: string): number {
  if (!t) return 0;
  const match = t.match(/^(\d+(?:\.\d+)?)(m|h|s|min|час|мин)$/i);
  if (!match) return 0;
  const val = parseFloat(match[1]);
  const unit = match[2].toLowerCase();
  if (unit === 'h' || unit === 'час') return val * 60;
  if (unit === 's') return val / 60;
  return val;
}
