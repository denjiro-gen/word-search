import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act, fireEvent, within } from '@testing-library/react';
import App from '../../src/App.jsx';
import { useGameStore } from '../../src/store/gameStore.js';
import { loadPersistedState } from '../../src/utils/storage.js';

describe('WordHunt 3D Full Game Flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useGameStore.getState().resetAllData();
    useGameStore.getState().navigate('dashboard');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts an Easy game, finds a word, rejects invalid selection, uses a hint, pauses timer, and completes the puzzle', () => {
    vi.useFakeTimers();
    render(<App />);

    // Select Easy + Animals & start
    fireEvent.click(screen.getByTestId('difficulty-option-easy'));
    fireEvent.click(screen.getByTestId('category-option-animals'));
    fireEvent.click(screen.getByTestId('dashboard-play-btn'));

    const state = useGameStore.getState();
    expect(state.puzzle).not.toBeNull();
    expect(state.puzzle.difficulty).toBe('easy');
    expect(state.puzzle.words.length).toBeGreaterThanOrEqual(10);
    expect(state.puzzle.words.length).toBeLessThanOrEqual(15);
    expect(state.status).toBe('playing');
    const totalWords = state.puzzle.words.length;

    const initialTime = state.timeRemaining;

    // Timer ticks while playing
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(useGameStore.getState().timeRemaining).toBe(initialTime - 3);

    // Pause stops timer
    fireEvent.click(screen.getByTestId('pause-button'));
    expect(useGameStore.getState().status).toBe('paused');
    const pausedTime = useGameStore.getState().timeRemaining;
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(useGameStore.getState().timeRemaining).toBe(pausedTime);

    // Resume restarts timer
    const pauseDialog = screen.getByRole('dialog', { name: /game paused/i });
    fireEvent.click(within(pauseDialog).getByRole('button', { name: /resume game/i }));
    expect(useGameStore.getState().status).toBe('playing');

    // Hint deducts points & reveals start cell
    const prevHints = useGameStore.getState().hintsRemaining;
    fireEvent.click(screen.getByTestId('hint-button'));
    expect(useGameStore.getState().hintsRemaining).toBe(prevHints - 1);
    expect(useGameStore.getState().activeHint).not.toBeNull();

    // Find first word
    const firstWord = useGameStore.getState().puzzle.words[0];
    act(() => {
      const res = useGameStore.getState().submitSelection(firstWord.cells);
      expect(res.status).toBe('found');
    });
    expect(screen.getByTestId(`word-item-${firstWord.word}`)).toHaveAttribute(
      'data-found',
      'true'
    );
    const scoreAfterFirst = useGameStore.getState().score;
    expect(scoreAfterFirst).toBeGreaterThan(0);

    // Duplicate selection does NOT increase score or count twice
    act(() => {
      const dup = useGameStore.getState().submitSelection(firstWord.cells);
      expect(dup.status).toBe('already-found');
    });
    expect(useGameStore.getState().score).toBe(scoreAfterFirst);
    expect(useGameStore.getState().foundWords.length).toBe(1);

    // Invalid selection deducts penalty & resets streak
    act(() => {
      const bad = useGameStore.getState().submitSelection([
        { row: 0, col: 0 },
        { row: 0, col: 2 }, // non-adjacent
      ]);
      expect(bad.status).toBe('invalid');
    });
    expect(useGameStore.getState().wrongSelections).toBe(1);

    // Complete all remaining target words
    const remaining = useGameStore
      .getState()
      .puzzle.words.slice(1);
    for (const w of remaining) {
      act(() => {
        useGameStore.getState().submitSelection(w.cells);
      });
    }

    expect(useGameStore.getState().status).toBe('completed');
    expect(screen.getByTestId('completion-modal')).toBeInTheDocument();

    // Verify stats saved to LocalStorage
    const saved = loadPersistedState();
    expect(saved).not.toBeNull();
    expect(saved.stats.gamesCompleted).toBe(1);
    expect(saved.stats.totalWordsFound).toBe(totalWords);
    expect(saved.history.length).toBe(1);
    expect(saved.history[0].completed).toBe(true);
    expect(saved.gamification.xp).toBeGreaterThan(0);
    expect(saved.gamification.coins).toBeGreaterThan(0);
    expect(saved.gamification.totalMiles).toBeGreaterThan(0);
  });

  it('supports click-to-select interaction directly on the rendered grid', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('difficulty-option-easy'));
    fireEvent.click(screen.getByTestId('dashboard-play-btn'));

    const target = useGameStore.getState().puzzle.words[0];
    const start = target.cells[0];
    const end = target.cells[target.cells.length - 1];

    fireEvent.pointerDown(screen.getByTestId(`cell-${start.row}-${start.col}`));
    fireEvent.pointerUp(window);
    fireEvent.pointerDown(screen.getByTestId(`cell-${end.row}-${end.col}`));

    expect(useGameStore.getState().foundWords.some((fw) => fw.id === target.id)).toBe(true);
  });
});
