/**
 * Connect 4 engine, ported from the Spring Boot core-api (Connect4Engine)
 * so the game runs fully in the browser. Depth-limited minimax with
 * alpha-beta pruning and a window-based board heuristic.
 */
import {
  pickRandom,
  type Difficulty,
  type GameState,
  type RandomSource,
} from "@/lib/games";

export type Connect4Piece = "RED" | "YELLOW";
export type Connect4Cell = Connect4Piece | null;
export type Connect4Board = Connect4Cell[][];
export type Connect4GameState = GameState<Connect4Board, Connect4Piece>;

export const ROWS = 6;
export const COLUMNS = 7;

const WIN_SCORE = 1_000_000;
// Center-first ordering makes alpha-beta pruning far more effective.
const COLUMN_ORDER = [3, 2, 4, 1, 5, 0, 6] as const;

const SEARCH: Record<Difficulty, { depth: number; optimalMoveChance: number }> = {
  EASY: { depth: 0, optimalMoveChance: 0 },
  MEDIUM: { depth: 4, optimalMoveChance: 0.7 },
  HARD: { depth: 6, optimalMoveChance: 1 },
};

type PlacedPiece = { row: number; column: number };

export function emptyBoard(): Connect4Board {
  return Array.from({ length: ROWS }, () => Array<Connect4Cell>(COLUMNS).fill(null));
}

export function opposite(piece: Connect4Piece): Connect4Piece {
  return piece === "RED" ? "YELLOW" : "RED";
}

function cloneBoard(board: Connect4Board): Connect4Board {
  return board.map((row) => [...row]);
}

export function availableColumns(board: Connect4Board): number[] {
  return COLUMN_ORDER.filter((column) => board[0][column] === null);
}

export function isDraw(board: Connect4Board): boolean {
  return availableColumns(board).length === 0;
}

function findOpenRow(board: Connect4Board, column: number): number {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board[row][column] === null) return row;
  }
  return -1;
}

/** Mutates the board. Throws if the column is invalid or full. */
function dropPiece(board: Connect4Board, column: number, piece: Connect4Piece): PlacedPiece {
  if (!Number.isInteger(column) || column < 0 || column >= COLUMNS) {
    throw new Error("Column must be between 0 and 6.");
  }
  const row = findOpenRow(board, column);
  if (row === -1) throw new Error("Column is full.");

  board[row][column] = piece;
  return { row, column };
}

function undoMove(board: Connect4Board, move: PlacedPiece): void {
  board[move.row][move.column] = null;
}

function countDirection(
  board: Connect4Board,
  row: number,
  column: number,
  piece: Connect4Piece,
  rowChange: number,
  columnChange: number,
): number {
  let count = 0;
  let r = row + rowChange;
  let c = column + columnChange;

  while (r >= 0 && r < ROWS && c >= 0 && c < COLUMNS && board[r][c] === piece) {
    count++;
    r += rowChange;
    c += columnChange;
  }
  return count;
}

/** Checks only the lines through the last placed piece. */
export function hasWonAt(board: Connect4Board, move: PlacedPiece, piece: Connect4Piece): boolean {
  const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ] as const;

  return directions.some(
    ([dr, dc]) =>
      1 +
        countDirection(board, move.row, move.column, piece, dr, dc) +
        countDirection(board, move.row, move.column, piece, -dr, -dc) >=
      4,
  );
}

function evaluateWindow(
  board: Connect4Board,
  row: number,
  column: number,
  rowChange: number,
  columnChange: number,
  computer: Connect4Piece,
): number {
  const opponent = opposite(computer);
  let mine = 0;
  let theirs = 0;
  let empty = 0;

  for (let offset = 0; offset < 4; offset++) {
    const piece = board[row + offset * rowChange][column + offset * columnChange];
    if (piece === computer) mine++;
    else if (piece === opponent) theirs++;
    else empty++;
  }

  if (mine === 4) return 100_000;
  if (theirs === 4) return -100_000;
  if (mine === 3 && empty === 1) return 120;
  if (theirs === 3 && empty === 1) return -150;
  if (mine === 2 && empty === 2) return 12;
  if (theirs === 2 && empty === 2) return -15;
  return 0;
}

function evaluateBoard(board: Connect4Board, computer: Connect4Piece): number {
  const opponent = opposite(computer);
  const center = Math.floor(COLUMNS / 2);
  let score = 0;

  for (let row = 0; row < ROWS; row++) {
    if (board[row][center] === computer) score += 6;
    else if (board[row][center] === opponent) score -= 6;
  }

  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column <= COLUMNS - 4; column++) {
      score += evaluateWindow(board, row, column, 0, 1, computer);
    }
  }
  for (let row = 0; row <= ROWS - 4; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      score += evaluateWindow(board, row, column, 1, 0, computer);
    }
  }
  for (let row = 0; row <= ROWS - 4; row++) {
    for (let column = 0; column <= COLUMNS - 4; column++) {
      score += evaluateWindow(board, row, column, 1, 1, computer);
    }
  }
  for (let row = 0; row <= ROWS - 4; row++) {
    for (let column = 3; column < COLUMNS; column++) {
      score += evaluateWindow(board, row, column, 1, -1, computer);
    }
  }

  return score;
}

function minimax(
  board: Connect4Board,
  depth: number,
  maximizing: boolean,
  computer: Connect4Piece,
  alpha: number,
  beta: number,
): number {
  if (depth === 0 || isDraw(board)) return evaluateBoard(board, computer);

  const current = maximizing ? computer : opposite(computer);
  let best = maximizing ? -Infinity : Infinity;

  for (const column of availableColumns(board)) {
    const move = dropPiece(board, column, current);
    const score = hasWonAt(board, move, current)
      ? maximizing
        ? WIN_SCORE + depth
        : -WIN_SCORE - depth
      : minimax(board, depth - 1, !maximizing, computer, alpha, beta);
    undoMove(board, move);

    if (maximizing) {
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, score);
      beta = Math.min(beta, best);
    }
    if (beta <= alpha) break;
  }

  return best;
}

export function findBestMove(board: Connect4Board, depth: number, computer: Connect4Piece): number {
  const scratch = cloneBoard(board);
  let bestMove = -1;
  let bestScore = -Infinity;

  for (const column of availableColumns(scratch)) {
    const move = dropPiece(scratch, column, computer);
    const score = hasWonAt(scratch, move, computer)
      ? WIN_SCORE
      : minimax(scratch, depth - 1, false, computer, -Infinity, Infinity);
    undoMove(scratch, move);

    if (score > bestScore) {
      bestScore = score;
      bestMove = column;
    }
  }

  if (bestMove === -1) throw new Error("No available moves.");
  return bestMove;
}

export function chooseComputerMove(
  board: Connect4Board,
  difficulty: Difficulty,
  computer: Connect4Piece,
  random: RandomSource = Math.random,
): number {
  const available = availableColumns(board);
  if (available.length === 0) throw new Error("No available moves.");

  if (difficulty === "EASY") return pickRandom(available, random);

  const { depth, optimalMoveChance } = SEARCH[difficulty];
  const bestMove = findBestMove(board, depth, computer);
  if (random() < optimalMoveChance) return bestMove;

  const others = available.filter((column) => column !== bestMove);
  return others.length === 0 ? bestMove : pickRandom(others, random);
}

function applyMove(
  state: Connect4GameState,
  column: number,
  piece: Connect4Piece,
): Connect4GameState {
  const board = cloneBoard(state.board);
  const move = dropPiece(board, column, piece);

  if (hasWonAt(board, move, piece)) {
    const status = piece === state.humanPiece ? "HUMAN_WON" : "COMPUTER_WON";
    return { ...state, board, status, winner: piece };
  }
  if (isDraw(board)) {
    return { ...state, board, status: "DRAW", winner: null };
  }
  return { ...state, board };
}

/** Drops the human's piece. Throws on an illegal move. */
export function playHumanMove(state: Connect4GameState, column: number): Connect4GameState {
  if (state.status !== "IN_PROGRESS") throw new Error("The game is already over.");
  return { ...applyMove(state, column, state.humanPiece), computerMove: null };
}

/** The computer takes its turn. Returns the same state if the game is over. */
export function playComputerMove(
  state: Connect4GameState,
  random: RandomSource = Math.random,
): Connect4GameState {
  if (state.status !== "IN_PROGRESS") return state;

  const column = chooseComputerMove(state.board, state.difficulty, state.computerPiece, random);
  return { ...applyMove(state, column, state.computerPiece), computerMove: column };
}

/** Red always moves first, so the computer opens when the human picks Yellow. */
export function startGame(
  difficulty: Difficulty,
  humanPiece: Connect4Piece,
  random: RandomSource = Math.random,
): Connect4GameState {
  const state: Connect4GameState = {
    difficulty,
    status: "IN_PROGRESS",
    board: emptyBoard(),
    humanPiece,
    computerPiece: opposite(humanPiece),
    winner: null,
    computerMove: null,
  };

  return state.computerPiece === "RED" ? playComputerMove(state, random) : state;
}
