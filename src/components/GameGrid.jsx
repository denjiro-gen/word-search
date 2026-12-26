import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameCell from './GameCell.jsx';
import { computeLinePath } from '../engine/selectionEngine.js';
import { cellKey } from '../utils/helpers.js';
import { useGameStore } from '../store/gameStore.js';
import { getShopItemById } from '../data/shopCatalog.js';

/**
 * Interactive square word search grid supporting:
 *  - Mouse drag selection
 *  - Touch drag selection (Android / iOS) via elementFromPoint + math fallback
 *  - Click-start, click-end selection (great for accessibility & trackpads)
 *  - Full keyboard navigation (Arrow keys + Enter/Space to anchor/submit, Escape to cancel)
 *  - Live SVG capsule line overlay for found words and current selection
 */
export default function GameGrid({
  grid,
  gridSize,
  foundWords,
  activeHint,
  partnerSelection = null,
  disabled = false,
  lastFeedback,
  onSubmitSelection,
  onSelectionChange,
}) {
  const gridRef = useRef(null);
  const [dragStart, setDragStart] = useState(null);
  const [dragCurrent, setDragCurrent] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [focusedCell, setFocusedCell] = useState({ row: 0, col: 0 });
  const [errorFlash, setErrorFlash] = useState(false);
  const movedDuringPointer = useRef(false);
  const equippedSelectionEffect = useGameStore((s) => s.gamification.equippedSelectionEffect);
  const selectionStroke = getShopItemById(equippedSelectionEffect)?.strokeColor || '#7C5CFC';

  // Compute current active line path
  const activePath = useMemo(() => {
    if (!dragStart) return [];
    return computeLinePath(dragStart, dragCurrent || dragStart);
  }, [dragStart, dragCurrent]);

  const activeSet = useMemo(() => {
    const s = new Set();
    for (const c of activePath) s.add(cellKey(c.row, c.col));
    return s;
  }, [activePath]);

  const partnerSet = useMemo(() => {
    const s = new Set();
    if (Array.isArray(partnerSelection?.cells)) {
      for (const c of partnerSelection.cells) s.add(cellKey(c.row, c.col));
    }
    return s;
  }, [partnerSelection]);

  // Broadcast live selection path to cooperative partner (optional prop)
  useEffect(() => {
    if (!onSelectionChange) return;
    onSelectionChange(activePath);
  }, [activePath, onSelectionChange]);

  // Build map from cell coordinate -> found word style
  const foundCellMap = useMemo(() => {
    const map = new Map();
    for (const fw of foundWords) {
      for (const c of fw.cells) {
        map.set(cellKey(c.row, c.col), fw.color);
      }
    }
    return map;
  }, [foundWords]);

  // Trigger subtle shake/border flash on invalid selection
  useEffect(() => {
    if (lastFeedback?.type === 'invalid') {
      setErrorFlash(true);
      const t = window.setTimeout(() => setErrorFlash(false), 380);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [lastFeedback]);

  // Cancel active selection when paused or game ends
  useEffect(() => {
    if (disabled) {
      setDragStart(null);
      setDragCurrent(null);
      setIsDragging(false);
    }
  }, [disabled]);

  const resolveCellFromPoint = useCallback(
    (clientX, clientY) => {
      // First try exact DOM hit-test
      const el = document.elementFromPoint(clientX, clientY);
      const btn = el?.closest?.('[data-row][data-col]');
      if (btn) {
        return {
          row: Number(btn.getAttribute('data-row')),
          col: Number(btn.getAttribute('data-col')),
        };
      }
      // Fallback: compute from grid bounding rect
      if (!gridRef.current) return null;
      const rect = gridRef.current.getBoundingClientRect();
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }
      const relX = (clientX - rect.left) / rect.width;
      const relY = (clientY - rect.top) / rect.height;
      const col = Math.max(0, Math.min(gridSize - 1, Math.floor(relX * gridSize)));
      const row = Math.max(0, Math.min(gridSize - 1, Math.floor(relY * gridSize)));
      return { row, col };
    },
    [gridSize]
  );

  const handleCellPointerDown = useCallback(
    (row, col, e) => {
      if (disabled) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();

      // If user clicked a start cell earlier and now taps a different cell (click-to-select)
      if (!isDragging && dragStart && (dragStart.row !== row || dragStart.col !== col)) {
        const path = computeLinePath(dragStart, { row, col });
        setDragStart(null);
        setDragCurrent(null);
        onSubmitSelection(path);
        return;
      }

      movedDuringPointer.current = false;
      setDragStart({ row, col });
      setDragCurrent({ row, col });
      setIsDragging(true);
      setFocusedCell({ row, col });
    },
    [disabled, dragStart, isDragging, onSubmitSelection]
  );

  // Window-level pointer move/up so fast drags never miss release events
  useEffect(() => {
    if (!isDragging) return undefined;

    const handleMove = (e) => {
      const cell = resolveCellFromPoint(e.clientX, e.clientY);
      if (!cell) return;
      if (dragStart && (cell.row !== dragStart.row || cell.col !== dragStart.col)) {
        movedDuringPointer.current = true;
      }
      setDragCurrent((prev) =>
        prev && prev.row === cell.row && prev.col === cell.col ? prev : cell
      );
    };

    const handleUp = () => {
      setIsDragging(false);
      if (!dragStart) return;
      const path = computeLinePath(dragStart, dragCurrent || dragStart);
      if (path.length >= 2) {
        onSubmitSelection(path);
        setDragStart(null);
        setDragCurrent(null);
      } else if (movedDuringPointer.current) {
        setDragStart(null);
        setDragCurrent(null);
      }
      // Single click keeps dragStart armed for click-start -> click-end selection!
    };

    const handleCancel = () => {
      setIsDragging(false);
      setDragStart(null);
      setDragCurrent(null);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, [isDragging, dragStart, dragCurrent, resolveCellFromPoint, onSubmitSelection]);

  // Keyboard navigation & selection support
  const handleCellKeyDown = useCallback(
    (row, col, e) => {
      if (disabled) return;
      let nextRow = row;
      let nextCol = col;

      if (e.key === 'ArrowRight') nextCol = Math.min(gridSize - 1, col + 1);
      else if (e.key === 'ArrowLeft') nextCol = Math.max(0, col - 1);
      else if (e.key === 'ArrowDown') nextRow = Math.min(gridSize - 1, row + 1);
      else if (e.key === 'ArrowUp') nextRow = Math.max(0, row - 1);
      else if (e.key === 'Escape') {
        setDragStart(null);
        setDragCurrent(null);
        setIsDragging(false);
        return;
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!dragStart) {
          setDragStart({ row, col });
          setDragCurrent({ row, col });
        } else {
          const path = computeLinePath(dragStart, { row, col });
          if (path.length >= 2) {
            onSubmitSelection(path);
          }
          setDragStart(null);
          setDragCurrent(null);
        }
        return;
      } else {
        return;
      }

      e.preventDefault();
      setFocusedCell({ row: nextRow, col: nextCol });
      if (dragStart) {
        setDragCurrent({ row: nextRow, col: nextCol });
      }
      const nextEl = gridRef.current?.querySelector(
        `[data-row="${nextRow}"][data-col="${nextCol}"]`
      );
      nextEl?.focus();
    },
    [disabled, dragStart, gridSize, onSubmitSelection]
  );

  // Selected preview text pill
  const activeLetters = useMemo(() => {
    if (activePath.length === 0) return '';
    return activePath.map((c) => grid[c.row]?.[c.col] || '').join('');
  }, [activePath, grid]);

  // SVG coordinate helper (0..100 normalized viewBox)
  const cellCenterPct = (index) => ((index + 0.5) / gridSize) * 100;
  const lineWidthPct = Math.max(2.2, (100 / gridSize) * 0.68);
  const gapPx = gridSize <= 8 ? 5 : gridSize <= 12 ? 3 : gridSize <= 17 ? 2 : 1;
  const minBoardPx = gridSize >= 20 ? 520 : gridSize >= 16 ? 420 : 0;

  return (
    <div className="w-full">
      {/* Live selection preview badge */}
      <div className="mb-2.5 flex min-h-[2rem] items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          {activeLetters ? (
            <span
              className="inline-flex items-center gap-2 rounded-full border border-[#7C5CFC]/50 bg-[#7C5CFC]/20 px-3 py-1 font-mono text-xs font-bold tracking-[0.18em] text-white sm:text-sm"
              aria-live="polite"
            >
              {activeLetters}
            </span>
          ) : partnerSelection?.cells?.length > 0 ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-[#39D5C8]/45 bg-[#39D5C8]/15 px-3 py-1 text-xs font-semibold text-[#99F6E4]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#39D5C8]" />
              {partnerSelection.name} is exploring…
            </span>
          ) : (
            <span className="text-xs text-[#94A3B8]">
              Drag across letters or tap start &amp; end cells
            </span>
          )}
        </div>
        {dragStart && !isDragging && (
          <button
            type="button"
            onClick={() => {
              setDragStart(null);
              setDragCurrent(null);
            }}
            className="text-xs font-semibold text-[#FB7185] hover:underline"
          >
            Cancel
          </button>
        )}
      </div>

      {/* Square board container (smoothly scrollable only on very small phones for 16+ grids) */}
      <div className="w-full overflow-x-auto pb-1">
      <div
        className={`word-grid-shell ${errorFlash ? 'game-grid-wrap--error' : ''}`}
        style={minBoardPx ? { minWidth: `min(100%, ${minBoardPx}px)` } : undefined}
        role="application"
        aria-label={`Word search grid, ${gridSize} by ${gridSize}`}
      >
        <div
          ref={gridRef}
          className="word-grid-inner"
          style={{
            gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
            '--grid-gap': `${gapPx}px`,
          }}
        >
          {/* SVG capsule highlight overlay for found words and live drag */}
          <svg
            className="word-grid-svg"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {foundWords.map((fw) => {
              const first = fw.cells[0];
              const last = fw.cells[fw.cells.length - 1];
              return (
                <line
                  key={fw.id}
                  x1={cellCenterPct(first.col)}
                  y1={cellCenterPct(first.row)}
                  x2={cellCenterPct(last.col)}
                  y2={cellCenterPct(last.row)}
                  stroke={fw.color.stroke}
                  strokeWidth={lineWidthPct}
                  strokeLinecap="round"
                  opacity="0.22"
                />
              );
            })}
            {partnerSelection?.cells?.length >= 2 && (
              <line
                x1={cellCenterPct(partnerSelection.cells[0].col)}
                y1={cellCenterPct(partnerSelection.cells[0].row)}
                x2={cellCenterPct(partnerSelection.cells[partnerSelection.cells.length - 1].col)}
                y2={cellCenterPct(partnerSelection.cells[partnerSelection.cells.length - 1].row)}
                stroke={partnerSelection.color || '#39D5C8'}
                strokeWidth={lineWidthPct * 0.9}
                strokeLinecap="round"
                strokeDasharray="2 2"
                opacity="0.55"
              />
            )}
            {activePath.length >= 2 && (
              <line
                x1={cellCenterPct(activePath[0].col)}
                y1={cellCenterPct(activePath[0].row)}
                x2={cellCenterPct(activePath[activePath.length - 1].col)}
                y2={cellCenterPct(activePath[activePath.length - 1].row)}
                stroke={selectionStroke}
                strokeWidth={lineWidthPct}
                strokeLinecap="round"
                opacity="0.48"
              />
            )}
          </svg>

          {grid.map((rowArr, r) =>
            rowArr.map((letter, c) => {
              const key = cellKey(r, c);
              const isHintStart =
                activeHint?.start?.row === r && activeHint?.start?.col === c;
              return (
                <GameCell
                  key={key}
                  letter={letter}
                  row={r}
                  col={c}
                  gridSize={gridSize}
                  isSelecting={activeSet.has(key)}
                  isPartnerSelecting={partnerSet.has(key)}
                  isHintStart={isHintStart}
                  foundColor={foundCellMap.get(key)}
                  isFocused={focusedCell.row === r && focusedCell.col === c}
                  onPointerDown={handleCellPointerDown}
                  onKeyDown={handleCellKeyDown}
                />
              );
            })
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
