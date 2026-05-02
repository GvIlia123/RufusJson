import { BlockData, LinkData, LinkType } from '../types';
import { BLOCK_DEFAULT_HEIGHT, BLOCK_DEFAULT_WIDTH } from './layout';

export type Side = 'left' | 'right' | 'top' | 'bottom';

export interface Port {
  x: number;
  y: number;
  side: Side;
  index: number;
  total: number;
}

export interface RoutedLink {
  id: string;
  label: string;
  type: LinkType;
  points: [number, number][];
  fromExternal: boolean;
  toExternal: boolean;
  externalLabelPos?: [number, number]; // where to render the floating external label
}

const STUB = 24;            // length of the orthogonal stub leaving a port
const EXT_STUB = 60;        // length of an external arrow stub (label sits before this)
const PADDING = 16;         // padding around blocks for obstacle-avoidance
const FRAME_TOP = 80;       // y of usable area top (below header)
const FRAME_BOTTOM_PAD = 50;// bottom title-block height
const FRAME_LEFT = 0;       // x of usable area left
const FRAME_RIGHT_PAD = 0;  // not used now

/**
 * Compute the canonical IDEF0 side a link enters/leaves a block on, given its semantic type.
 *  - input         → enters target on LEFT,    leaves source on RIGHT (rare; usually external)
 *  - control       → enters target on TOP,     leaves source on BOTTOM (rare; usually external)
 *  - output        → enters target on LEFT (if internal) but normally goes to external on RIGHT
 *  - mechanism     → enters target on BOTTOM,  leaves source on TOP (rare; usually external)
 *  - output_to_input → leaves source RIGHT,    enters target on LEFT
 */
export function destSideForType(type: LinkType): Side {
  switch (type) {
    case 'input':
    case 'output_to_input':
      return 'left';
    case 'control':
      return 'top';
    case 'output':
      return 'right'; // when it ends at external, exits source on right
    case 'mechanism':
      return 'bottom';
    case 'flow':
      return 'left';
    case 'association':
      return 'left';
    default:
      return 'left';
  }
}

export function srcSideForType(type: LinkType): Side {
  switch (type) {
    case 'output':
    case 'output_to_input':
      return 'right';
    case 'input':
      return 'left';
    case 'control':
      return 'top';
    case 'mechanism':
      return 'bottom';
    case 'flow':
      return 'right';
    case 'association':
      return 'right';
    default:
      return 'right';
  }
}

/**
 * Get a port position on a block edge, distributed evenly across `total` ports.
 */
export function getPortPosition(
  block: BlockData,
  side: Side,
  index: number,
  total: number
): { x: number; y: number } {
  const bx = block.x ?? 0;
  const by = block.y ?? 0;
  const bw = block.width ?? BLOCK_DEFAULT_WIDTH;
  const bh = block.height ?? BLOCK_DEFAULT_HEIGHT;
  const t = (index + 1) / (total + 1);
  switch (side) {
    case 'left':   return { x: bx,        y: by + bh * t };
    case 'right':  return { x: bx + bw,   y: by + bh * t };
    case 'top':    return { x: bx + bw * t, y: by };
    case 'bottom': return { x: bx + bw * t, y: by + bh };
  }
}

interface Rect {
  x: number; y: number; w: number; h: number;
}

function blockRect(b: BlockData, pad = PADDING): Rect {
  return {
    x: (b.x ?? 0) - pad,
    y: (b.y ?? 0) - pad,
    w: (b.width ?? BLOCK_DEFAULT_WIDTH) + pad * 2,
    h: (b.height ?? BLOCK_DEFAULT_HEIGHT) + pad * 2,
  };
}

/**
 * Test if a horizontal segment (y constant) at given y between x1..x2 intersects any obstacle rect.
 */
function hSegmentIntersects(x1: number, x2: number, y: number, obstacles: Rect[]): boolean {
  const lo = Math.min(x1, x2);
  const hi = Math.max(x1, x2);
  for (const r of obstacles) {
    if (y > r.y && y < r.y + r.h && hi > r.x && lo < r.x + r.w) return true;
  }
  return false;
}

function vSegmentIntersects(y1: number, y2: number, x: number, obstacles: Rect[]): boolean {
  const lo = Math.min(y1, y2);
  const hi = Math.max(y1, y2);
  for (const r of obstacles) {
    if (x > r.x && x < r.x + r.w && hi > r.y && lo < r.y + r.h) return true;
  }
  return false;
}

/**
 * Find an obstacle-free Y to route a horizontal corridor across [x1,x2].
 * Sweeps near the preferred y (preferY) outward.
 */
function findFreeY(x1: number, x2: number, preferY: number, obstacles: Rect[], yMin: number, yMax: number): number {
  if (!hSegmentIntersects(x1, x2, preferY, obstacles)) return preferY;
  // Try every 8px outward from preferY
  for (let d = 8; d < 4000; d += 8) {
    const up = preferY - d;
    const dn = preferY + d;
    if (up >= yMin && !hSegmentIntersects(x1, x2, up, obstacles)) return up;
    if (dn <= yMax && !hSegmentIntersects(x1, x2, dn, obstacles)) return dn;
  }
  return preferY;
}

function findFreeX(y1: number, y2: number, preferX: number, obstacles: Rect[], xMin: number, xMax: number): number {
  if (!vSegmentIntersects(y1, y2, preferX, obstacles)) return preferX;
  for (let d = 8; d < 4000; d += 8) {
    const left = preferX - d;
    const right = preferX + d;
    if (left >= xMin && !vSegmentIntersects(y1, y2, left, obstacles)) return left;
    if (right <= xMax && !vSegmentIntersects(y1, y2, right, obstacles)) return right;
  }
  return preferX;
}

/**
 * Build an orthogonal Manhattan path between two points with obstacle avoidance.
 */
function orthogonalPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  fromSide: Side,
  toSide: Side,
  obstacles: Rect[],
  bounds: { xMin: number; xMax: number; yMin: number; yMax: number }
): [number, number][] {
  const pts: [number, number][] = [];
  pts.push([from.x, from.y]);

  // Stub out of source
  let sx = from.x;
  let sy = from.y;
  if (fromSide === 'right') sx += STUB;
  if (fromSide === 'left')  sx -= STUB;
  if (fromSide === 'top')   sy -= STUB;
  if (fromSide === 'bottom') sy += STUB;
  pts.push([sx, sy]);

  // Stub before destination
  let tx = to.x;
  let ty = to.y;
  if (toSide === 'right')  tx += STUB;
  if (toSide === 'left')   tx -= STUB;
  if (toSide === 'top')    ty -= STUB;
  if (toSide === 'bottom') ty += STUB;

  const isSrcHoriz = fromSide === 'left' || fromSide === 'right';
  const isDstHoriz = toSide === 'left' || toSide === 'right';

  if (isSrcHoriz && isDstHoriz) {
    // Both horizontal exits — need a corridor
    const midX = findFreeX(sy, ty, (sx + tx) / 2, obstacles, bounds.xMin, bounds.xMax);
    pts.push([midX, sy]);
    pts.push([midX, ty]);
  } else if (!isSrcHoriz && !isDstHoriz) {
    // Both vertical exits — need a horizontal corridor
    const midY = findFreeY(sx, tx, (sy + ty) / 2, obstacles, bounds.yMin, bounds.yMax);
    pts.push([sx, midY]);
    pts.push([tx, midY]);
  } else if (isSrcHoriz && !isDstHoriz) {
    // Source goes sideways, then vertical to destination
    // Route: from (sx,sy) horizontally to tx, then vertical to ty
    pts.push([tx, sy]);
  } else {
    // Source goes vertical, then horizontal to dest
    pts.push([sx, ty]);
  }

  pts.push([tx, ty]);
  pts.push([to.x, to.y]);
  return dedupePoints(pts);
}

function dedupePoints(pts: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (const p of pts) {
    const last = out[out.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p);
  }
  // Remove collinear middle points
  if (out.length >= 3) {
    const cleaned: [number, number][] = [out[0]];
    for (let i = 1; i < out.length - 1; i++) {
      const prev = cleaned[cleaned.length - 1];
      const cur = out[i];
      const next = out[i + 1];
      const dx1 = cur[0] - prev[0], dy1 = cur[1] - prev[1];
      const dx2 = next[0] - cur[0], dy2 = next[1] - cur[1];
      // collinear?
      if ((dx1 === 0 && dx2 === 0) || (dy1 === 0 && dy2 === 0)) continue;
      cleaned.push(cur);
    }
    cleaned.push(out[out.length - 1]);
    return cleaned;
  }
  return out;
}

/**
 * Main routing function. Computes pixel-coordinate polylines for every link.
 */
export function routeLinks(
  links: LinkData[],
  blocks: BlockData[],
  canvasWidth: number,
  canvasHeight: number
): RoutedLink[] {
  const blockMap = new Map(blocks.map((b) => [b.id, b]));

  // ---- 1. Distribute ports among each (block, side) pair, deterministic by link ID ----
  type PortKey = string;
  const portCounts = new Map<PortKey, number>();
  const portIdx = new Map<string, number>(); // `${linkId}-from` / `${linkId}-to` → index

  // First pass: count
  for (const l of links) {
    if (l.from !== 'external' && blockMap.has(l.from)) {
      const k = `${l.from}-${srcSideForType(l.type)}`;
      portCounts.set(k, (portCounts.get(k) ?? 0) + 1);
    }
    if (l.to !== 'external' && blockMap.has(l.to)) {
      const k = `${l.to}-${destSideForType(l.type)}`;
      portCounts.set(k, (portCounts.get(k) ?? 0) + 1);
    }
  }
  // Second pass: assign indices
  const assigned = new Map<PortKey, number>();
  for (const l of links) {
    if (l.from !== 'external' && blockMap.has(l.from)) {
      const k = `${l.from}-${srcSideForType(l.type)}`;
      const i = assigned.get(k) ?? 0;
      assigned.set(k, i + 1);
      portIdx.set(`${l.id}-from`, i);
    }
    if (l.to !== 'external' && blockMap.has(l.to)) {
      const k = `${l.to}-${destSideForType(l.type)}`;
      const i = assigned.get(k) ?? 0;
      assigned.set(k, i + 1);
      portIdx.set(`${l.id}-to`, i);
    }
  }

  // ---- 2. Build obstacle list (each block as padded rect) ----
  const obstacles: Rect[] = blocks.map((b) => blockRect(b));

  const bounds = {
    xMin: FRAME_LEFT + 4,
    xMax: canvasWidth - 4,
    yMin: FRAME_TOP + 4,
    yMax: canvasHeight - FRAME_BOTTOM_PAD - 4,
  };

  // ---- 3. Route each link ----
  return links.map((link): RoutedLink => {
    const fromBlock = link.from !== 'external' ? blockMap.get(link.from) : undefined;
    const toBlock = link.to !== 'external' ? blockMap.get(link.to) : undefined;

    let fromPt: { x: number; y: number };
    let toPt: { x: number; y: number };
    let fromSide: Side;
    let toSide: Side;
    let externalLabelPos: [number, number] | undefined;

    // Compute internal port position (for the non-external endpoint)
    if (toBlock) {
      const side = destSideForType(link.type);
      toSide = side;
      const k = `${link.to}-${side}`;
      const total = portCounts.get(k) ?? 1;
      const idx = portIdx.get(`${link.id}-to`) ?? 0;
      toPt = getPortPosition(toBlock, side, idx, total);
    } else {
      // External destination — placeholder, computed below
      toSide = 'left';
      toPt = { x: 0, y: 0 };
    }

    if (fromBlock) {
      const side = srcSideForType(link.type);
      fromSide = side;
      const k = `${link.from}-${side}`;
      const total = portCounts.get(k) ?? 1;
      const idx = portIdx.get(`${link.id}-from`) ?? 0;
      fromPt = getPortPosition(fromBlock, side, idx, total);
    } else {
      fromSide = 'right';
      fromPt = { x: 0, y: 0 };
    }

    // ---- External endpoint placement ----
    // For top/bottom external arrows we stagger by port index so labels don't overlap.
    // Stagger step grows the stub length per index, giving each label its own row.
    const STAGGER = 28;

    if (!fromBlock && toBlock) {
      // Arrow comes from outside the diagram into the block.
      const side = toSide;
      const portPos = toPt;
      const k = `${link.to}-${side}`;
      const total = portCounts.get(k) ?? 1;
      const idx = portIdx.get(`${link.id}-to`) ?? 0;
      // Stagger amount: outer ports get longer stubs so labels don't collide.
      // Center port has shortest stub; outermost has longest.
      const center = (total - 1) / 2;
      const distFromCenter = Math.abs(idx - center);
      const stubLen = EXT_STUB + STUB + distFromCenter * STAGGER;

      if (side === 'left') {
        fromPt = { x: Math.max(bounds.xMin + 8, portPos.x - stubLen), y: portPos.y };
        fromSide = 'right';
        externalLabelPos = [fromPt.x + 4, portPos.y - 6];
      } else if (side === 'top') {
        fromPt = { x: portPos.x, y: Math.max(bounds.yMin + 8, portPos.y - stubLen) };
        fromSide = 'bottom';
        externalLabelPos = [portPos.x + 4, fromPt.y - 4];
      } else if (side === 'bottom') {
        fromPt = { x: portPos.x, y: Math.min(bounds.yMax - 8, portPos.y + stubLen) };
        fromSide = 'top';
        externalLabelPos = [portPos.x + 4, fromPt.y + 14];
      } else {
        fromPt = { x: Math.min(bounds.xMax - 8, portPos.x + stubLen), y: portPos.y };
        fromSide = 'left';
        externalLabelPos = [fromPt.x - 4, portPos.y - 6];
      }
    } else if (fromBlock && !toBlock) {
      // Arrow goes from a block out to external.
      const side = fromSide;
      const portPos = fromPt;
      const k = `${link.from}-${side}`;
      const total = portCounts.get(k) ?? 1;
      const idx = portIdx.get(`${link.id}-from`) ?? 0;
      const center = (total - 1) / 2;
      const distFromCenter = Math.abs(idx - center);
      const stubLen = EXT_STUB + STUB + distFromCenter * STAGGER;

      if (side === 'right') {
        toPt = { x: Math.min(bounds.xMax - 8, portPos.x + stubLen), y: portPos.y };
        toSide = 'left';
        externalLabelPos = [toPt.x + 4, portPos.y - 6];
      } else if (side === 'left') {
        toPt = { x: Math.max(bounds.xMin + 8, portPos.x - stubLen), y: portPos.y };
        toSide = 'right';
        externalLabelPos = [toPt.x - 80, portPos.y - 6];
      } else if (side === 'top') {
        toPt = { x: portPos.x, y: Math.max(bounds.yMin + 8, portPos.y - stubLen) };
        toSide = 'bottom';
        externalLabelPos = [portPos.x + 4, toPt.y - 4];
      } else {
        toPt = { x: portPos.x, y: Math.min(bounds.yMax - 8, portPos.y + stubLen) };
        toSide = 'top';
        externalLabelPos = [portPos.x + 4, toPt.y + 14];
      }
    } else if (!fromBlock && !toBlock) {
      // Both external — degenerate; just connect with a straight line at center.
      fromPt = { x: bounds.xMin + 60, y: bounds.yMin + 100 };
      toPt = { x: bounds.xMax - 60, y: bounds.yMin + 100 };
      fromSide = 'right';
      toSide = 'left';
    }

    // For external endpoints we don't want obstacle-avoidance to push the line through the block grid;
    // but for internal-to-internal, we do.
    const useObstacles = !!fromBlock && !!toBlock
      ? obstacles.filter((r) => {
          // Exclude src and dest blocks themselves from obstacle list
          const fbx = (fromBlock!.x ?? 0) - PADDING;
          const fby = (fromBlock!.y ?? 0) - PADDING;
          const tbx = (toBlock!.x ?? 0) - PADDING;
          const tby = (toBlock!.y ?? 0) - PADDING;
          return !((Math.abs(r.x - fbx) < 1 && Math.abs(r.y - fby) < 1) ||
                   (Math.abs(r.x - tbx) < 1 && Math.abs(r.y - tby) < 1));
        })
      : [];

    const points = orthogonalPath(fromPt, toPt, fromSide, toSide, useObstacles, bounds);

    return {
      id: link.id,
      label: link.label,
      type: link.type,
      points,
      fromExternal: link.from === 'external',
      toExternal: link.to === 'external',
      externalLabelPos,
    };
  });
}
