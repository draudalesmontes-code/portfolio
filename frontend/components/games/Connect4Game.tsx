"use client";

import { useState } from "react";
import Connect4Board from "@/components/games/Connect4Board";
import type { Difficulty } from "@/lib/games";
import {
  emptyBoard,
  playComputerMove,
  playHumanMove,
  startGame as createGame,
  type Connect4GameState,
  type Connect4Piece,
} from "@/lib/connect4";
import { useLocalGame } from "@/hooks/useLocalGame";

type Connect4GameProps = {
  difficulty: Difficulty;
  compact?: boolean;
  onBack?: () => void;
};

const EMPTY_BOARD = emptyBoard();

function gameMessage(
  game: Connect4GameState | null,
  isThinking: boolean,
): string {
  if (!game) {
    return "Choose your color, then start the game.";
  }
  if (isThinking) {
    return "Computer is thinking…";
  }
  if (game.status === "HUMAN_WON") {
    return `You won as ${game.humanPiece}!`;
  }
  if (game.status === "COMPUTER_WON") {
    return `The computer won as ${game.computerPiece}.`;
  }
  if (game.status === "DRAW") {
    return "Draw game.";
  }
  return `Your turn — drop a ${game.humanPiece} piece.`;
}

export default function Connect4Game({
  difficulty,
  compact = false,
  onBack,
}: Connect4GameProps) {
  const [humanPiece, setHumanPiece] =
    useState<Connect4Piece>("RED");
  const { game, isThinking, begin, play, reset } =
    useLocalGame<Connect4GameState>((state) => playComputerMove(state));

  const board = game?.board ?? EMPTY_BOARD;
  const gameIsFinished =
    game !== null && game.status !== "IN_PROGRESS";
  const headingColor = compact ? "text-[#f4f1e9]" : "text-[#161514]";
  const mutedColor = compact ? "text-cyan-300" : "text-[#6a4a4f]";
  const promptColor = compact ? "text-[#f4f1e9]" : "text-[#161514]";

  function startGame() {
    begin(createGame(difficulty, humanPiece));
  }

  function makeMove(column: number) {
    if (
      !game ||
      isThinking ||
      game.status !== "IN_PROGRESS" ||
      board[0]?.[column] !== null
    ) {
      return;
    }
    play(playHumanMove(game, column));
  }

  function changeSettings() {
    reset();
  }

  return (
    <section
      className={`flex w-full flex-col items-center ${
        compact ? "gap-3 px-3 py-4" : "gap-8"
      }`}
      aria-label="Connect 4 game"
    >
      <div className="text-center">
        <h2
          className={`font-arcade ${headingColor} ${
            compact ? "text-sm" : "text-3xl sm:text-5xl"
          }`}
        >
          Connect 4
        </h2>
        <p className={`mt-2 font-arcade text-[9px] ${mutedColor}`}>
          {difficulty} difficulty
        </p>
      </div>

      {!game && (
        <div
          aria-label="Game settings"
          className="flex flex-col items-center gap-3"
        >
          <p className={`font-arcade text-[9px] ${promptColor}`}>
            Choose your color
          </p>
          <div className="flex gap-3">
            {(["RED", "YELLOW"] as const).map((piece) => (
              <button
                key={piece}
                type="button"
                aria-pressed={humanPiece === piece}
                aria-label={`Play as ${piece}`}
                onClick={() => setHumanPiece(piece)}
                className={`rounded-full border-4 border-[#161514] shadow-[4px_4px_0_0_#161514] ${
                  compact ? "size-12" : "size-16"
                } ${
                  piece === "RED"
                    ? "bg-[#e63946]"
                    : "bg-[#ffd23f]"
                } ${
                  humanPiece === piece
                    ? "scale-110"
                    : "opacity-60"
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            disabled={isThinking}
            onClick={startGame}
            className="rounded-full border-4 border-[#161514] bg-[#5ad469] px-5 py-2 font-arcade text-[9px] text-[#161514] shadow-[4px_4px_0_0_#161514] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Start game
          </button>
        </div>
      )}

      <p
        aria-live="polite"
        className={`min-h-5 max-w-sm text-center font-arcade text-[9px] leading-5 ${mutedColor}`}
      >
        {gameMessage(game, isThinking)}
      </p>


      <Connect4Board
        board={board}
        compact={compact}
        disabled={!game || isThinking || gameIsFinished}
        onMove={makeMove}
      />

      <div className="flex flex-wrap justify-center gap-3">
        {game && (
          <>
            <button
              type="button"
              disabled={isThinking}
              onClick={startGame}
              className="rounded-full border-4 border-[#161514] bg-[#ffd23f] px-4 py-2 font-arcade text-[9px] text-[#161514] shadow-[4px_4px_0_0_#161514] disabled:cursor-not-allowed disabled:opacity-60"
            >
              New game
            </button>
            <button
              type="button"
              disabled={isThinking}
              onClick={changeSettings}
              className="rounded-full border-4 border-[#161514] bg-white px-4 py-2 font-arcade text-[9px] text-[#161514] shadow-[4px_4px_0_0_#161514] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Change color
            </button>
          </>
        )}
        {onBack && (
          <button
            type="button"
            disabled={isThinking}
            onClick={onBack}
            className="rounded-full border-4 border-[#161514] bg-cyan-300 px-4 py-2 font-arcade text-[9px] text-[#161514] shadow-[4px_4px_0_0_#161514] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Game menu
          </button>
        )}
      </div>
    </section>
  );
}
