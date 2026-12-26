import React from 'react';

const GameCell = React.memo(function GameCell({
  letter,
  row,
  col,
  gridSize,
  isSelecting,
  isPartnerSelecting,
  isHintStart,
  foundColor,
  isFocused,
  onPointerDown,
  onKeyDown,
}) {
  // Responsive font scaling tuned for 8×8 up to massive 24×24 grids
  const fontClass =
    gridSize <= 8
      ? 'text-lg sm:text-2xl'
      : gridSize <= 10
      ? 'text-base sm:text-xl'
      : gridSize <= 12
      ? 'text-sm sm:text-lg'
      : gridSize <= 15
      ? 'text-[11px] sm:text-sm md:text-base'
      : gridSize <= 19
      ? 'text-[10px] sm:text-xs md:text-sm'
      : 'text-[9px] sm:text-[11px] md:text-xs';

  const classes = ['game-cell', fontClass];
  if (isSelecting) classes.push('game-cell--selecting');
  else if (isPartnerSelecting) classes.push('game-cell--partner-selecting');
  else if (isHintStart) classes.push('game-cell--hint');
  else if (foundColor) classes.push('game-cell--found');

  const style =
    !isSelecting && !isPartnerSelecting && !isHintStart && foundColor
      ? {
          backgroundColor: foundColor.bg,
          borderColor: foundColor.border,
          color: foundColor.text,
        }
      : undefined;

  return (
    <button
      type="button"
      data-testid={`cell-${row}-${col}`}
      data-row={row}
      data-col={col}
      tabIndex={isFocused ? 0 : -1}
      aria-label={`Letter ${letter}, row ${row + 1}, column ${col + 1}${foundColor ? ', part of found word' : ''}${isPartnerSelecting ? ', teammate selecting' : ''}${isHintStart ? ', hint start' : ''}`}
      aria-pressed={isSelecting}
      onPointerDown={(e) => onPointerDown(row, col, e)}
      onKeyDown={(e) => onKeyDown(row, col, e)}
      className={classes.join(' ')}
      style={style}
    >
      {letter}
    </button>
  );
});

export default GameCell;
