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
  externalLabelPos?: [number, number];
  externalPt?: [number, number]; // position of the free (external) endpoint for drag handle
}

const STUB = 20;
const EXT_STUB = 50;
const PADDING = 16;
const FRAME_TOP = 80;
const FRAME_BOTTOM_PAD = 50;
const FRAME_LEFT = 0;
const FRAME_RIGHT_PAD = 0;
const STAGGER = 44;
const X_STEP = 36;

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
    // Both vertical exits — place horizontal corridor near the destination (block face)
    // so arrows bend close to the block, matching IDEF0 standard style.
    const midY = findFreeY(sx, tx, ty, obstacles, bounds.yMin, bounds.yMax);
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

/** Which side does the arrow exit `a` when heading toward `b`. */
function inferExtSide(a: { x: number; y: number }, b: { x: number; y: number }): Side {
  const dx = b.x - a.x, dy = b.y - a.y;
  return Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 'bottom' : 'top') : (dx > 0 ? 'right' : 'left');
}

/** True when two blocks share any x-range (one above the other). */
function blocksOverlapX(a: BlockData, b: BlockData): boolean {
  const aL = a.x ?? 0, aR = aL + (a.width ?? BLOCK_DEFAULT_WIDTH);
  const bL = b.x ?? 0, bR = bL + (b.width ?? BLOCK_DEFAULT_WIDTH);
  return Math.min(aR, bR) > Math.max(aL, bL);
}

/** Which face a link exits its source block, respecting explicit override and auto-detection. */
function resolvedSrcSide(l: LinkData, bm: Map<string, BlockData>): Side {
  if (l.fromSide) return l.fromSide;
  if (l.from !== 'external' && l.to !== 'external') {
    const src = bm.get(l.from), dst = bm.get(l.to);
    if (src && dst && blocksOverlapX(src, dst)) {
      if (l.type === 'input')  return 'left';
      if (l.type === 'output') return 'right';
    }
  }
  return srcSideForType(l.type);
}

/** Which face a link enters its target block, respecting explicit override and auto-detection. */
function resolvedDstSide(l: LinkData, bm: Map<string, BlockData>): Side {
  if (l.toSide) return l.toSide;
  if (l.from !== 'external' && l.to !== 'external') {
    const src = bm.get(l.from), dst = bm.get(l.to);
    if (src && dst && blocksOverlapX(src, dst)) {
      if (l.type === 'input')  return 'left';
      if (l.type === 'output') return 'right';
    }
  }
  return destSideForType(l.type);
}

/**
 * Build a П-shaped (loop) path for block-to-block connections that exit and enter
 * the same face. Each arrow in a parallel group is offset by groupIdx * parallelOffset
 * so that multiple arrows form clearly separated nested rings.
 */
function loopPath(
  fromPt: { x: number; y: number },
  toPt:   { x: number; y: number },
  side: Side,
  src: BlockData,
  dst: BlockData,
  spacing: number,
  groupIdx: number,
  parallelOffset: number
): [number, number][] {
  const off = groupIdx * parallelOffset;
  if (side === 'left') {
    const corridorX = Math.min(src.x ?? 0, dst.x ?? 0) - spacing - off;
    return dedupePoints([[fromPt.x, fromPt.y], [corridorX, fromPt.y], [corridorX, toPt.y], [toPt.x, toPt.y]]);
  }
  if (side === 'right') {
    const corridorX = Math.max(
      (src.x ?? 0) + (src.width  ?? BLOCK_DEFAULT_WIDTH),
      (dst.x ?? 0) + (dst.width  ?? BLOCK_DEFAULT_WIDTH)
    ) + spacing + off;
    return dedupePoints([[fromPt.x, fromPt.y], [corridorX, fromPt.y], [corridorX, toPt.y], [toPt.x, toPt.y]]);
  }
  if (side === 'top') {
    const corridorY = Math.min(src.y ?? 0, dst.y ?? 0) - spacing - off;
    return dedupePoints([[fromPt.x, fromPt.y], [fromPt.x, corridorY], [toPt.x, corridorY], [toPt.x, toPt.y]]);
  }
  // bottom
  const corridorY = Math.max(
    (src.y ?? 0) + (src.height ?? BLOCK_DEFAULT_HEIGHT),
    (dst.y ?? 0) + (dst.height ?? BLOCK_DEFAULT_HEIGHT)
  ) + spacing + off;
  return dedupePoints([[fromPt.x, fromPt.y], [fromPt.x, corridorY], [toPt.x, corridorY], [toPt.x, toPt.y]]);
}

function sideAvailable(side: Side, portPos: { x: number; y: number }, bounds: { xMin: number; xMax: number; yMin: number; yMax: number }): number {
  if (side === 'top')    return portPos.y - (bounds.yMin + 20);
  if (side === 'bottom') return (bounds.yMax - 20) - portPos.y;
  if (side === 'left')   return portPos.x - (bounds.xMin + 20);
  return (bounds.xMax - 20) - portPos.x;
}

function computeStubLen(side: Side, portPos: { x: number; y: number }, total: number, idx: number, bounds: { xMin: number; xMax: number; yMin: number; yMax: number }): number {
  const available = sideAvailable(side, portPos, bounds);
  const base = EXT_STUB + STUB;
  const eff = total <= 1 ? STAGGER : Math.min(STAGGER, Math.max(20, (available - base) / (total - 1)));
  return base + idx * eff;
}

/**
 * Main routing function. Computes pixel-coordinate polylines for every link.
 */
export function routeLinks(
  links: LinkData[],
  blocks: BlockData[],
  canvasWidth: number,
  canvasHeight: number,
  linkSpacing = 100,
  parallelOffset = 30
): RoutedLink[] {
  const blockMap = new Map(blocks.map((b) => [b.id, b]));

  // ---- 0. Pre-pass: assign each loop link its 1-based index and group size ----
  // Group key: "fromId→toId:side". Index starts from 1 so every arrow is offset from base.
  const loopGroupIdx = new Map<string, number>();  // 1-based index within group
  const loopGroupSize = new Map<string, number>();  // total arrows in group
  {
    const groupCount = new Map<string, number>();
    const linkGroupKey = new Map<string, string>();
    for (const l of links) {
      if (l.from === 'external' || l.to === 'external') continue;
      if (!blockMap.has(l.from) || !blockMap.has(l.to)) continue;
      const fSide = resolvedSrcSide(l, blockMap);
      const dSide = resolvedDstSide(l, blockMap);
      if (fSide !== dSide) continue;
      const key = `${l.from}→${l.to}:${fSide}`;
      const cnt = (groupCount.get(key) ?? 0) + 1;
      loopGroupIdx.set(l.id, cnt);
      linkGroupKey.set(l.id, key);
      groupCount.set(key, cnt);
    }
    for (const l of links) {
      const key = linkGroupKey.get(l.id);
      if (key !== undefined) loopGroupSize.set(l.id, groupCount.get(key) ?? 1);
    }
  }

  // ---- 1. Distribute ports among each (block, side) pair, deterministic by link ID ----
  type PortKey = string;
  const portCounts = new Map<PortKey, number>();
  const portIdx = new Map<string, number>(); // `${linkId}-from` / `${linkId}-to` → index

  // First pass: count
  for (const l of links) {
    if (l.from !== 'external' && blockMap.has(l.from)) {
      const k = `${l.from}-${resolvedSrcSide(l, blockMap)}`;
      portCounts.set(k, (portCounts.get(k) ?? 0) + 1);
    }
    if (l.to !== 'external' && blockMap.has(l.to)) {
      const k = `${l.to}-${resolvedDstSide(l, blockMap)}`;
      portCounts.set(k, (portCounts.get(k) ?? 0) + 1);
    }
  }
  // Second pass: assign indices
  const assigned = new Map<PortKey, number>();
  for (const l of links) {
    if (l.from !== 'external' && blockMap.has(l.from)) {
      const k = `${l.from}-${resolvedSrcSide(l, blockMap)}`;
      const i = assigned.get(k) ?? 0;
      assigned.set(k, i + 1);
      portIdx.set(`${l.id}-from`, i);
    }
    if (l.to !== 'external' && blockMap.has(l.to)) {
      const k = `${l.to}-${resolvedDstSide(l, blockMap)}`;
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

    // Compute internal port position (respects fromSide/toSide overrides and auto-detection)
    if (toBlock) {
      const side = resolvedDstSide(link, blockMap);
      toSide = side;
      const k = `${link.to}-${side}`;
      const total = portCounts.get(k) ?? 1;
      const idx = portIdx.get(`${link.id}-to`) ?? 0;
      toPt = getPortPosition(toBlock, side, idx, total);
    } else {
      toSide = 'left';
      toPt = { x: 0, y: 0 };
    }

    if (fromBlock) {
      const side = resolvedSrcSide(link, blockMap);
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
    let externalPt: [number, number] | undefined;

    if (!fromBlock && toBlock) {
      if (link.externalPt) {
        fromPt = { x: link.externalPt[0], y: link.externalPt[1] };
        fromSide = inferExtSide(fromPt, toPt);
        externalLabelPos = [fromPt.x - 4, fromPt.y + 4];
      } else {
        const side = toSide;
        const portPos = toPt;
        const k = `${link.to}-${side}`;
        const total = portCounts.get(k) ?? 1;
        const idx = portIdx.get(`${link.id}-to`) ?? 0;
        const stubLen = computeStubLen(side, portPos, total, idx, bounds);

        if (side === 'left') {
          // Fixed stub (linkSpacing), label at external end — gives IDEF0 shelf look
          fromPt = { x: Math.max(bounds.xMin + 8, portPos.x - linkSpacing), y: portPos.y };
          fromSide = 'right';
          externalLabelPos = [fromPt.x + 4, portPos.y - 6];
        } else if (side === 'top') {
          const xShift = Math.min((total - 1 - idx) * X_STEP, Math.max(0, portPos.x - bounds.xMin - 12));
          const fromX = Math.max(bounds.xMin + 8, portPos.x - xShift);
          fromPt = { x: fromX, y: Math.max(bounds.yMin + 8, portPos.y - stubLen) };
          fromSide = 'bottom';
          externalLabelPos = [fromX - 4, fromPt.y + 12];
        } else if (side === 'bottom') {
          const xShift = Math.min((total - 1 - idx) * X_STEP, Math.max(0, portPos.x - bounds.xMin - 12));
          const fromX = Math.max(bounds.xMin + 8, portPos.x - xShift);
          fromPt = { x: fromX, y: Math.min(bounds.yMax - 8, portPos.y + stubLen) };
          fromSide = 'top';
          externalLabelPos = [fromX - 4, fromPt.y + 4];
        } else {
          // side === 'right': unusual (external arriving from the right)
          fromPt = { x: Math.min(bounds.xMax - 8, portPos.x + linkSpacing), y: portPos.y };
          fromSide = 'left';
          externalLabelPos = [fromPt.x - 4, portPos.y - 6];
        }
      }
      externalPt = [fromPt.x, fromPt.y];

    } else if (fromBlock && !toBlock) {
      if (link.externalPt) {
        toPt = { x: link.externalPt[0], y: link.externalPt[1] };
        toSide = inferExtSide(toPt, fromPt);
        externalLabelPos = [toPt.x + 4, toPt.y + 4];
      } else {
        const side = fromSide;
        const portPos = fromPt;
        const k = `${link.from}-${side}`;
        const total = portCounts.get(k) ?? 1;
        const idx = portIdx.get(`${link.id}-from`) ?? 0;
        const stubLen = computeStubLen(side, portPos, total, idx, bounds);

        if (side === 'right') {
          // Fixed stub (linkSpacing), label near block edge — output label column
          toPt = { x: Math.min(bounds.xMax - 8, portPos.x + linkSpacing), y: portPos.y };
          toSide = 'left';
          externalLabelPos = [portPos.x + 8, portPos.y - 6];
        } else if (side === 'left') {
          toPt = { x: Math.max(bounds.xMin + 8, portPos.x - linkSpacing), y: portPos.y };
          toSide = 'right';
          externalLabelPos = [toPt.x + 4, portPos.y - 6];
        } else if (side === 'top') {
          const xShift = Math.min((total - 1 - idx) * X_STEP, Math.max(0, portPos.x - bounds.xMin - 12));
          const toX = Math.max(bounds.xMin + 8, portPos.x - xShift);
          toPt = { x: toX, y: Math.max(bounds.yMin + 8, portPos.y - stubLen) };
          toSide = 'bottom';
          externalLabelPos = [toX - 4, toPt.y + 12];
        } else {
          const xShift = Math.min((total - 1 - idx) * X_STEP, Math.max(0, portPos.x - bounds.xMin - 12));
          const toX = Math.max(bounds.xMin + 8, portPos.x - xShift);
          toPt = { x: toX, y: Math.min(bounds.yMax - 8, portPos.y + stubLen) };
          toSide = 'top';
          externalLabelPos = [toX - 4, toPt.y + 4];
        }
      }
      externalPt = [toPt.x, toPt.y];

    } else if (!fromBlock && !toBlock) {
      // Both external — degenerate; just connect with a straight line at center.
      fromPt = { x: bounds.xMin + 60, y: bounds.yMin + 100 };
      toPt = { x: bounds.xMax - 60, y: bounds.yMin + 100 };
      fromSide = 'right';
      toSide = 'left';
    }

    // For external endpoints we don't want obstacle-avoidance to push the line through the block grid;
    // but for internal-to-internal, we do.
    // П-shaped loop when both block-faces are the same side (e.g. left→left, right→right)
    let points: [number, number][];
    if (fromBlock && toBlock && fromSide === toSide) {
      const gIdx = loopGroupIdx.get(link.id) ?? 1;
      const gTotal = loopGroupSize.get(link.id) ?? 1;
      // Redistribute port positions within the loop group using group-local i/(N+1) fraction
      const t = gIdx / (gTotal + 1);
      if (fromSide === 'left' || fromSide === 'right') {
        fromPt = { x: fromPt.x, y: (fromBlock.y ?? 0) + (fromBlock.height ?? BLOCK_DEFAULT_HEIGHT) * t };
        toPt   = { x: toPt.x,   y: (toBlock.y   ?? 0) + (toBlock.height   ?? BLOCK_DEFAULT_HEIGHT) * t };
      } else {
        fromPt = { x: (fromBlock.x ?? 0) + (fromBlock.width ?? BLOCK_DEFAULT_WIDTH) * t, y: fromPt.y };
        toPt   = { x: (toBlock.x   ?? 0) + (toBlock.width   ?? BLOCK_DEFAULT_WIDTH) * t, y: toPt.y   };
      }
      points = loopPath(fromPt, toPt, fromSide, fromBlock, toBlock, linkSpacing, gIdx, parallelOffset);
    } else {
      const useObstacles = !!fromBlock && !!toBlock
        ? obstacles.filter((r) => {
            const fbx = (fromBlock!.x ?? 0) - PADDING;
            const fby = (fromBlock!.y ?? 0) - PADDING;
            const tbx = (toBlock!.x ?? 0) - PADDING;
            const tby = (toBlock!.y ?? 0) - PADDING;
            return !((Math.abs(r.x - fbx) < 1 && Math.abs(r.y - fby) < 1) ||
                     (Math.abs(r.x - tbx) < 1 && Math.abs(r.y - tby) < 1));
          })
        : [];
      points = orthogonalPath(fromPt, toPt, fromSide, toSide, useObstacles, bounds);
    }

    if (link.labelPos) externalLabelPos = link.labelPos;

    return {
      id: link.id,
      label: link.label,
      type: link.type,
      points,
      fromExternal: link.from === 'external',
      toExternal: link.to === 'external',
      externalLabelPos,
      externalPt,
    };
  });
}
