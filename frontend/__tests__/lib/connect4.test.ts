import { describe, expect, test } from "vitest";
import {
  availableColumns,
  chooseComputerMove,
  emptyBoard,
  findBestMove,
  playHumanMove,
  startGame,
  type Connect4Board,
} from "@/lib/connect4";

const alwaysOptimal = () => 0;

/** Rows are given top to bottom; "R"/"Y"/"." per cell. */
function board(rows: string[]): Connect4Board {
  return rows.map((row) =>
    row.split("").map((c) => (c === "R" ? "RED" : c === "Y" ? "YELLOW" : null)),
  );
}

describe("connect 4 engine", () => {
  test("orders available columns center-first and skips full columns", () => {
    const b = emptyBoard();
    for (let row = 0; row < 6; row++) b[row][3] = row % 2 ? "RED" : "YELLOW";
    expect(availableColumns(emptyBoard())).toEqual([3, 2, 4, 1, 5, 0, 6]);
    expect(availableColumns(b)).toEqual([2, 4, 1, 5, 0, 6]);
  });

  test("takes an immediate horizontal win", () => {
    const b = board([
      ".......",
      ".......",
      ".......",
      ".......",
      "YYY....",
      "RRR....",
    ]);
    expect(findBestMove(b, 4, "RED")).toBe(3);
  });

  test("blocks the opponent's immediate vertical win", () => {
    const b = board([
      ".......",
      ".......",
      ".......",
      "Y......",
      "Y.....R",
      "Y....RR",
    ]);
    expect(findBestMove(b, 4, "RED")).toBe(0);
  });

  test("EASY returns a legal column", () => {
    const column = chooseComputerMove(emptyBoard(), "EASY", "RED", () => 0.5);
    expect(column).toBeGreaterThanOrEqual(0);
    expect(column).toBeLessThan(7);
  });

  test("pieces fall to the lowest open row", () => {
    let state = startGame("EASY", "RED");
    state = playHumanMove(state, 2);
    expect(state.board[5][2]).toBe("RED");
  });

  test("detects a diagonal human win", () => {
    // RED in column 3 lands on row 2, completing (5,0)-(4,1)-(3,2)-(2,3).
    const diag = {
      ...startGame("EASY", "RED"),
      board: board([
        ".......",
        ".......",
        ".......",
        "..RY...",
        ".RYY...",
        "RYYY...",
      ]),
    };
    const won = playHumanMove(diag, 3);
    expect(won.status).toBe("HUMAN_WON");
    expect(won.winner).toBe("RED");
  });

  test("computer opens when the human picks yellow", () => {
    const state = startGame("HARD", "YELLOW", alwaysOptimal);
    expect(state.computerPiece).toBe("RED");
    expect(state.computerMove).toBe(3);
    expect(state.board[5][3]).toBe("RED");
  });

  test("rejects a full column", () => {
    const b = emptyBoard();
    for (let row = 0; row < 6; row++) b[row][0] = row % 2 ? "RED" : "YELLOW";
    const state = { ...startGame("EASY", "RED"), board: b };
    expect(() => playHumanMove(state, 0)).toThrow("Column is full.");
  });
});
