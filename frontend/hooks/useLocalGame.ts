"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COMPUTER_MOVE_DELAY_MS, type GameStatus } from "@/lib/games";

type PlayableState = { status: GameStatus };

/**
 * Holds an in-browser game and schedules the computer's reply after the
 * human moves. Nothing is persisted: closing the page discards the game.
 */
export function useLocalGame<S extends PlayableState>(
  playComputerMove: (state: S) => S,
) {
  const [game, setGame] = useState<S | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelPendingMove = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    setIsThinking(false);
  }, []);

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  /** Replaces the current game, e.g. on "Start" or "New game". */
  function begin(state: S) {
    cancelPendingMove();
    setGame(state);
  }

  /** Shows the human's move, then lets the computer answer after a pause. */
  function play(afterHumanMove: S) {
    setGame(afterHumanMove);
    if (afterHumanMove.status !== "IN_PROGRESS") return;

    setIsThinking(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setGame(playComputerMove(afterHumanMove));
      setIsThinking(false);
    }, COMPUTER_MOVE_DELAY_MS);
  }

  /** Back to the settings screen. */
  function reset() {
    cancelPendingMove();
    setGame(null);
  }

  return { game, isThinking, begin, play, reset };
}
