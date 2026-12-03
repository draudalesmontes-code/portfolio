import { describe, expect, test } from "vitest";
import {
  chooseComputerMove,
  emptyBoard,
  findBestMove,
  hasWon,
  isDraw,
  playComputerMove,
  playHumanMove,
  startGame,
  type TicTacToeCell,
} from "@/lib/tictactoe";

// Always passes the minimax roll and always picks the first random option.
const alwaysOptimal = () => 0;
// Always fails the minimax roll (unless HARD), so the move is random.
const alwaysRandom = () => 0.99;

function board(cells: string): TicTacToeCell[] {
  return cells.split("").map((c) => (c === "." ? null : (c as "X" | "O")));
}

describe("tic-tac-toe engine", () => {
  test("detects wins on rows, columns and diagonals", () => {
    expect(hasWon(board("XXX......"), "X")).toBe(true);
    expect(hasWon(board("O..O..O.."), "O")).toBe(true);
    expect(hasWon(board("X...X...X"), "X")).toBe(true);
    expect(hasWon(board("XX.......") , "X")).toBe(false);
  });

  test("detects a full board as a draw", () => {
    expect(isDraw(board("XOXXOOOXX"))).toBe(true);
    expect(isDraw(board("XOXXOOOX."))).toBe(false);
  });

  test("minimax takes an immediate win", () => {
    // O can win at index 2.
    expect(findBestMove(board("OO.XX...."), "O")).toBe(2);
  });

  test("minimax blocks the opponent's immediate win", () => {
    // X threatens index 2; O must block.
    expect(findBestMove(board("XX..O...."), "O")).toBe(2);
  });

  test("EASY plays a random legal move", () => {
    const move = chooseComputerMove(board("XX..O...."), "EASY", "O", alwaysRandom);
    expect(board("XX..O....")[move]).toBeNull();
  });

  test("HARD never loses: computer as O vs every human opening", () => {
    for (let opening = 0; opening < 9; opening++) {
      let state = playHumanMove(startGame("HARD", "X", alwaysOptimal), opening);
      state = playComputerMove(state, alwaysOptimal);
      // Human keeps playing the first free cell; computer must never lose.
      while (state.status === "IN_PROGRESS") {
        const free = state.board.indexOf(null);
        state = playHumanMove(state, free);
        state = playComputerMove(state, alwaysOptimal);
      }
      expect(state.status).not.toBe("HUMAN_WON");
    }
  });

  test("computer opens when the human picks O", () => {
    const state = startGame("HARD", "O", alwaysOptimal);
    expect(state.computerPiece).toBe("X");
    expect(state.board.filter((c) => c === "X")).toHaveLength(1);
    expect(state.computerMove).not.toBeNull();
  });

  test("human opens when they pick X", () => {
    const state = startGame("MEDIUM", "X");
    expect(state.board).toEqual(emptyBoard());
  });

  test("rejects illegal human moves", () => {
    const state = playHumanMove(startGame("EASY", "X"), 4);
    expect(() => playHumanMove(state, 4)).toThrow("already occupied");
    expect(() => playHumanMove(state, 9)).toThrow("between 0 and 8");
  });

  test("reports the human win", () => {
    const state = {
      ...startGame("EASY", "X"),
      board: board("XX.OO...."),
    };
    const result = playHumanMove(state, 2);
    expect(result.status).toBe("HUMAN_WON");
    expect(result.winner).toBe("X");
    expect(playComputerMove(result)).toBe(result);
  });
});
