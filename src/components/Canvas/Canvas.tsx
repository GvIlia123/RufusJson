import React, { useRef, useCallback, useEffect, useState, useMemo } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { DiagramType } from '../../types';
import { autoLayout } from '../../utils/layout';
import { routeLinks } from '../../utils/routing';
import { validateIDEF0 } from '../../utils/validation';
import TitleBlock from './TitleBlock';
import IDEF0Block from './IDEF0Block';
import ArrowLayer from './ArrowLayer';
import ERDBlock from './ERDBlock';
import styles from './Canvas.module.css';

const GRID_SIZE = 20;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 3;

interface DragState {
  blockId: string;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  moved: boolean;
}

interface LinkDragState {
  type: 'label' | 'externalPt';
  linkId: string;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
}

export const CANVAS_CONTENT_W = 1400;
export const CANVAS_CONTENT_H = 900;

const Canvas: React.FC = () => {
  const { document: doc, setDocument, selectedIds, setSelectedIds } = useAppStore();
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [zoom, setZoom] = useState(0.85);
  const [pan, setPan] = useState({ x: 20, y: 20 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState<DragState | null>(null);
  const [linkDrag, setLinkDrag] = useState<LinkDragState | null>(null);

  const diagramType: DiagramType = doc.document.type;

  // Apply auto layout if any block lacks coords
  const blocks = useMemo(
    () => autoLayout(doc.blocks, doc.links, diagramType),
    [doc.blocks, doc.links, diagramType]
  );

  // Validation
  const violations = useMemo(() => {
    if (diagramType === 'IDEF0') return validateIDEF0(blocks, doc.links);
    return new Set<string>();
  }, [blocks, doc.links, diagramType]);

  // Routed links
  const routedLinks = useMemo(
    () => routeLinks(doc.links, blocks, CANVAS_CONTENT_W, CANVAS_CONTENT_H, doc.document.linkSpacing, doc.document.parallelOffset),
    [doc.links, blocks, doc.document.linkSpacing, doc.document.parallelOffset]
  );

  // ---- Wheel zoom (centered at cursor) ----
  const handleWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      setZoom((prevZoom) => {
        const factor = e.deltaY > 0 ? 0.9 : 1.1;
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prevZoom * factor));
        // Adjust pan so the point under cursor stays fixed
        setPan((prevPan) => {
          const realFactor = next / prevZoom;
          return {
            x: cx - realFactor * (cx - prevPan.x),
            y: cy - realFactor * (cy - prevPan.y),
          };
        });
        return next;
      });
    },
    []
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  // ---- SVG client → world coordinate transform ----
  const clientToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const container = containerRef.current;
      if (!container) return { x: clientX, y: clientY };
      const rect = container.getBoundingClientRect();
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan, zoom]
  );

  // ---- Pan with middle-mouse or Alt+left-drag ----
  const handleMouseDown = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const isMiddle = e.button === 1;
      const isAltLeft = e.button === 0 && e.altKey;
      if (isMiddle || isAltLeft) {
        e.preventDefault();
        setIsPanning(true);
        setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      }
    },
    [pan]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (isPanning) {
        setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
        return;
      }
      if (linkDrag) {
        const dx = (e.clientX - linkDrag.startClientX) / zoom;
        const dy = (e.clientY - linkDrag.startClientY) / zoom;
        const newX = linkDrag.origX + dx;
        const newY = linkDrag.origY + dy;
        const cur = useAppStore.getState().document;
        const newLinks = cur.links.map((l) => {
          if (l.id !== linkDrag.linkId) return l;
          return linkDrag.type === 'label'
            ? { ...l, labelPos: [newX, newY] as [number, number] }
            : { ...l, externalPt: [newX, newY] as [number, number] };
        });
        const newDoc = { ...cur, links: newLinks };
        useAppStore.setState({ document: newDoc, jsonText: JSON.stringify(newDoc, null, 2) });
        return;
      }
      if (drag) {
        const dxClient = e.clientX - drag.startClientX;
        const dyClient = e.clientY - drag.startClientY;
        if (!drag.moved && Math.hypot(dxClient, dyClient) < 3) return;
        const dx = dxClient / zoom;
        const dy = dyClient / zoom;
        const snappedX = Math.round((drag.origX + dx) / GRID_SIZE) * GRID_SIZE;
        const snappedY = Math.round((drag.origY + dy) / GRID_SIZE) * GRID_SIZE;
        const cur = useAppStore.getState().document;
        const newBlocks = cur.blocks.map((b) =>
          b.id === drag.blockId ? { ...b, x: snappedX, y: snappedY } : b
        );
        const newDoc = { ...cur, blocks: newBlocks };
        useAppStore.setState({ document: newDoc, jsonText: JSON.stringify(newDoc, null, 2) });
        setDrag({ ...drag, moved: true });
      }
    },
    [isPanning, panStart, linkDrag, drag, zoom]
  );

  const handleMouseUp = useCallback(() => {
    if (isPanning) setIsPanning(false);
    if (linkDrag) {
      setDocument(useAppStore.getState().document, true);
      setLinkDrag(null);
      return;
    }
    if (drag) {
      const curDoc = useAppStore.getState().document;
      if (drag.moved) setDocument(curDoc, true);
      setDrag(null);
    }
  }, [isPanning, drag, linkDrag, setDocument]);

  // ---- Block drag start ----
  const handleBlockMouseDown = useCallback(
    (e: React.MouseEvent, blockId: string) => {
      if (e.button !== 0 || e.altKey) return;
      e.stopPropagation();
      const block = doc.blocks.find((b) => b.id === blockId);
      if (!block) return;
      setSelectedIds([blockId]);
      setDrag({
        blockId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: block.x ?? 0,
        origY: block.y ?? 0,
        moved: false,
      });
    },
    [doc.blocks, setSelectedIds]
  );

  // ---- Link label drag start ----
  const handleLabelMouseDown = useCallback(
    (e: React.MouseEvent, linkId: string) => {
      if (e.button !== 0) return;
      const rl = routedLinks.find((r) => r.id === linkId);
      if (!rl) return;
      const link = doc.links.find((l) => l.id === linkId);
      const [origX, origY] = (link?.labelPos ?? rl.externalLabelPos ?? [0, 0]) as [number, number];
      setSelectedIds([linkId]);
      setLinkDrag({ type: 'label', linkId, startClientX: e.clientX, startClientY: e.clientY, origX, origY });
    },
    [routedLinks, doc.links, setSelectedIds]
  );

  // ---- Link external-point drag start ----
  const handleExternalPtMouseDown = useCallback(
    (e: React.MouseEvent, linkId: string) => {
      if (e.button !== 0) return;
      const rl = routedLinks.find((r) => r.id === linkId);
      if (!rl?.externalPt) return;
      const [origX, origY] = rl.externalPt;
      setLinkDrag({ type: 'externalPt', linkId, startClientX: e.clientX, startClientY: e.clientY, origX, origY });
    },
    [routedLinks]
  );

  // ---- Click empty space ----
  const handleSvgClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === svgRef.current && !drag && !isPanning) {
        setSelectedIds([]);
      }
    },
    [setSelectedIds, drag, isPanning]
  );

  // ---- Delete selected ----
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement;
      const isEditable =
        tgt.tagName === 'INPUT' ||
        tgt.tagName === 'TEXTAREA' ||
        tgt.isContentEditable ||
        tgt.closest('.monaco-editor');
      if (isEditable) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
        e.preventDefault();
        const newBlocks = doc.blocks.filter((b) => !selectedIds.includes(b.id));
        const newLinks = doc.links.filter(
          (l) =>
            !selectedIds.includes(l.id) &&
            !selectedIds.includes(l.from) &&
            !selectedIds.includes(l.to)
        );
        setDocument({ ...doc, blocks: newBlocks, links: newLinks });
        setSelectedIds([]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIds, doc, setDocument, setSelectedIds]);

  // Suppress unused-var lint for clientToWorld — kept as a utility for future features
  void clientToWorld;

  // SVG attribute transform — reliable across browsers
  const transform = `translate(${pan.x},${pan.y}) scale(${zoom})`;

  return (
    <div ref={containerRef} className={styles.canvasContainer}>
      {/* Zoom controls */}
      <div className={styles.zoomControls}>
        <button onClick={() => {
          setZoom((z) => {
            const next = Math.min(MAX_ZOOM, z * 1.2);
            return next;
          });
        }} title="Zoom In">+</button>
        <span>{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z / 1.2))} title="Zoom Out">−</button>
        <button onClick={() => { setZoom(0.85); setPan({ x: 20, y: 20 }); }} title="Reset view">⊡</button>
      </div>

      {/* Hint */}
      <div className={styles.hint}>
        <span>🖱️ Колесо — масштаб · Alt+drag — панорама · Drag блока — перенос</span>
      </div>

      <svg
        ref={svgRef}
        className={`${styles.svg} canvas-svg-root`}
        style={{ cursor: isPanning ? 'grabbing' : drag ? 'grabbing' : 'default' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleSvgClick}
      >
        <defs>
          {/* Grid pattern */}
          <pattern id="grid" width={GRID_SIZE} height={GRID_SIZE} patternUnits="userSpaceOnUse">
            <path d={`M ${GRID_SIZE} 0 L 0 0 0 ${GRID_SIZE}`} fill="none" stroke="#dcd4c0" strokeWidth="0.5" />
          </pattern>
          <pattern id="grid-major" width={GRID_SIZE * 5} height={GRID_SIZE * 5} patternUnits="userSpaceOnUse">
            <rect width={GRID_SIZE * 5} height={GRID_SIZE * 5} fill="url(#grid)" />
            <path d={`M ${GRID_SIZE * 5} 0 L 0 0 0 ${GRID_SIZE * 5}`} fill="none" stroke="#c8bfa8" strokeWidth="0.8" />
          </pattern>
          {/* Arrow markers — solid filled triangles, IDEF0-style */}
          <marker
            id="arrowhead"
            markerWidth="10"
            markerHeight="8"
            refX="9"
            refY="4"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <polygon points="0 0, 10 4, 0 8" fill="#1a1a1a" />
          </marker>
          <marker
            id="arrowhead-selected"
            markerWidth="10"
            markerHeight="8"
            refX="9"
            refY="4"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <polygon points="0 0, 10 4, 0 8" fill="#1a6fd8" />
          </marker>
          {/* Drop shadow filter for blocks */}
          <filter id="block-shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="2" dy="2" stdDeviation="1.5" floodColor="#00000044" />
          </filter>
        </defs>

        <g transform={transform}>
          {/* Background paper */}
          <rect
            x={0} y={0}
            width={CANVAS_CONTENT_W} height={CANVAS_CONTENT_H}
            fill="#f5f0e8"
          />
          {/* Grid */}
          <rect
            x={0} y={0}
            width={CANVAS_CONTENT_W} height={CANVAS_CONTENT_H}
            fill="url(#grid-major)"
            opacity={0.18}
          />

          {/* Title Block (engineering frame) */}
          <TitleBlock
            doc={doc.document}
            width={CANVAS_CONTENT_W}
            height={CANVAS_CONTENT_H}
          />

          {/* Arrows */}
          <ArrowLayer
            routedLinks={routedLinks}
            diagramType={diagramType}
            selectedIds={selectedIds}
            onSelectLink={(id) => setSelectedIds([id])}
            onLabelMouseDown={handleLabelMouseDown}
            onExternalPtMouseDown={handleExternalPtMouseDown}
          />

          {/* Blocks */}
          {diagramType === 'ERD'
            ? blocks.map((b) => (
                <ERDBlock
                  key={b.id}
                  block={b}
                  isSelected={selectedIds.includes(b.id)}
                  onMouseDown={(e) => handleBlockMouseDown(e, b.id)}
                  onClick={(e) => { e.stopPropagation(); setSelectedIds([b.id]); }}
                />
              ))
            : blocks.map((b) => (
                <IDEF0Block
                  key={b.id}
                  block={b}
                  diagramType={diagramType}
                  isSelected={selectedIds.includes(b.id)}
                  hasViolation={violations.has(b.id)}
                  onMouseDown={(e) => handleBlockMouseDown(e, b.id)}
                  onClick={(e) => { e.stopPropagation(); setSelectedIds([b.id]); }}
                />
              ))
          }
        </g>
      </svg>
    </div>
  );
};

export default Canvas;
