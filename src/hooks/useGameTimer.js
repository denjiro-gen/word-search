import { useEffect, useRef } from 'react';

/**
 * Reliable countdown timer hook immune to React re-render drift.
 * Calls `onTick` once every 1000ms strictly while `isRunning` is true.
 */
export function useGameTimer(isRunning, onTick) {
  const onTickRef = useRef(onTick);

  useEffect(() => {
    onTickRef.current = onTick;
  }, [onTick]);

  useEffect(() => {
    if (!isRunning) return undefined;

    const intervalId = window.setInterval(() => {
      onTickRef.current?.();
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isRunning]);
}
