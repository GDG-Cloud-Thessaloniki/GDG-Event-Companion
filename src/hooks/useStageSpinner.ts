import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EMPTY_POOL,
  loadPoolState,
  Participant,
  PoolState,
  savePoolState,
} from '../utils/spinnerPool';

export interface ConfettiPiece {
  id: number;
  left: number;
  color: string;
  delay: number;
  size: number;
}

const CONFETTI_COLORS = ['#4285F4', '#34A853', '#F9AB00', '#EA4335'];

export function useStageSpinner(eventId: string, activityId: string) {
  const [poolState, setPoolState] = useState<PoolState>(() =>
    loadPoolState(eventId, activityId)
  );
  const [isSpinning, setIsSpinning] = useState(false);
  const [displayCandidate, setDisplayCandidate] = useState<Participant | null>(
    () => loadPoolState(eventId, activityId).winners[0] ?? null
  );
  const [lastWinner, setLastWinner] = useState<Participant | null>(
    () => loadPoolState(eventId, activityId).winners[0] ?? null
  );
  const [confettiPieces, setConfettiPieces] = useState<ConfettiPiece[]>([]);

  const spinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const loaded = loadPoolState(eventId, activityId);
    setPoolState(loaded);
    setLastWinner(loaded.winners[0] ?? null);
    setDisplayCandidate(loaded.winners[0] ?? null);
    setConfettiPieces([]);
  }, [eventId, activityId]);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
      }
    };
  }, []);

  const persistPool = useCallback(
    (next: PoolState) => {
      setPoolState(next);
      savePoolState(eventId, activityId, next);
    },
    [eventId, activityId]
  );

  const triggerConfetti = useCallback(() => {
    const pieces: ConfettiPiece[] = Array.from({ length: 42 }, (_, idx) => ({
      id: Date.now() + idx,
      left: Math.random() * 100,
      color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
      delay: Math.random() * 0.4,
      size: 8 + Math.floor(Math.random() * 8),
    }));
    setConfettiPieces(pieces);
    window.setTimeout(() => setConfettiPieces([]), 2800);
  }, []);

  const spinFromState = useCallback(
    (currentState: PoolState) => {
      if (currentState.pool.length === 0 || isSpinning) return;

      setIsSpinning(true);
      setConfettiPieces([]);

      const winnerIdx = Math.floor(Math.random() * currentState.pool.length);
      const chosen = currentState.pool[winnerIdx];
      const totalSteps = 28;
      let step = 0;

      const tick = () => {
        step += 1;
        if (step < totalSteps) {
          const randIdx = Math.floor(Math.random() * currentState.pool.length);
          setDisplayCandidate(currentState.pool[randIdx]);
          const progress = step / totalSteps;
          const delayMs = 40 + Math.round(progress * progress * 240);
          spinTimerRef.current = window.setTimeout(tick, delayMs);
        } else {
          setDisplayCandidate(chosen);
          setLastWinner(chosen);
          setIsSpinning(false);
          triggerConfetti();

          const nextPool = currentState.pool.filter((_, idx) => idx !== winnerIdx);
          persistPool({
            ...currentState,
            pool: nextPool,
            winners: [chosen, ...currentState.winners],
          });
        }
      };

      tick();
    },
    [isSpinning, persistPool, triggerConfetti]
  );

  const spin = useCallback(() => {
    spinFromState(poolState);
  }, [poolState, spinFromState]);

  const markAbsentAndRespin = useCallback(() => {
    if (!lastWinner || isSpinning) return;
    const updatedWinners = poolState.winners.filter(
      (w) => !(w.name === lastWinner.name && w.email === lastWinner.email)
    );
    const updatedState: PoolState = {
      ...poolState,
      winners: updatedWinners,
      absent: [lastWinner, ...poolState.absent],
    };
    persistPool(updatedState);
    setLastWinner(null);
    if (updatedState.pool.length > 0) {
      spinFromState(updatedState);
    } else {
      setDisplayCandidate(null);
    }
  }, [isSpinning, lastWinner, persistPool, poolState, spinFromState]);

  const resetPool = useCallback(() => {
    if (isSpinning) return;
    const next: PoolState =
      poolState.initialPool.length > 0
        ? {
            ...poolState,
            pool: [...poolState.initialPool],
            winners: [],
            absent: [],
          }
        : EMPTY_POOL;
    persistPool(next);
    setLastWinner(null);
    setDisplayCandidate(null);
  }, [isSpinning, persistPool, poolState]);

  const setNewPool = useCallback(
    (participants: Participant[]) => {
      persistPool({
        initialPool: participants,
        pool: participants,
        winners: [],
        absent: [],
      });
      setLastWinner(null);
      setDisplayCandidate(null);
    },
    [persistPool]
  );

  return {
    poolState,
    isSpinning,
    displayCandidate,
    lastWinner,
    confettiPieces,
    spin,
    markAbsentAndRespin,
    resetPool,
    setNewPool,
  };
}
