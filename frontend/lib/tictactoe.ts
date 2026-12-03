/**
 * Tic-Tac-Toe engine, ported from the Spring Boot core-api
 * (TicTacToeEngine + MiniMax) so the game runs fully in the browser.
 */
import {
  pickRandom,
  type Difficulty,
  type GameState,
  type RandomSource,
} from "@/lib/games";

export type TicTacToeSymbol = "X" | "O";
export type TicTacToeCell = TicTacToeSymbol | null;
export type TicTacToeGameState = GameState<TicTacToeCell[], TicTacToeSymbol>;

export const BOARD_SIZE = 9;

// Every row, column, and diagonal that can win a 3x3 game.
const WINNING_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

// Probability that the computer plays the optimal minimax move;
// otherwise it plays a random legal move.
const MINIMAX_CHANCE: Record<Difficulty, number> = {
  EASY: 0,
  MEDIUM: 0.7,
  HARD: 1,
};

export function emptyBoard(): TicTacToeCell[] {
  return Array<TicTacToeCell>(BOARD_SIZE).fill(null);
}

export function opposite(symbol: TicTacToeSymbol): TicTacToeSymbol {
  return symbol === "X" ? "O" : "X";
}

export function hasWon(board: TicTacToeCell[], symbol: TicTacToeSymbol): boolean {
  return WINNING_LINES.some((line) => line.every((index) => board[index] === symbol));
}

export function isDraw(board: TicTacToeCell[]): boolean {
  return board.every((cell) => cell !== null);
}

export function availableMoves(board: TicTacToeCell[]): number[] {
  return board.flatMap((cell, index) => (cell === null ? [index] : []));
}

/**
 * Evaluates the complete game tree. The computer maximizes, the human
 * minimizes, and depth rewards faster wins and slower losses.
 */
function minimax(
  board: TicTacToeCell[],
  depth: number,
  computerTurn: boolean,
  computer: TicTacToeSymbol,
): number {
  const human = opposite(computer);
  if (hasWon(board, computer)) return 10 - depth;
  if (hasWon(board, human)) return depth - 10;

  let best = computerTurn ? -Infinity : Infinity;
  let moveFound = false;

  for (let move = 0; move < board.length; move++) {
    if (board[move] !== null) continue;
    moveFound = true;

    board[move] = computerTurn ? computer : human;
    const score = minimax(board, depth + 1, !computerTurn, computer);
    board[move] = null; // backtrack

    best = computerTurn ? Math.max(best, score) : Math.min(best, score);
  }

  // No legal move and no winner means the simulated game is a draw.
  return moveFound ? best : 0;
}

export function findBestMove(board: TicTacToeCell[], computer: TicTacToeSymbol): number {
  const scratch = [...board];
  let bestMove = -1;
  let bestScore = -Infinity;

  for (let move = 0; move < scratch.length; move++) {
    if (scratch[move] !== null) continue;

    scratch[move] = computer;
    const score = minimax(scratch, 0, false, computer);
    scratch[move] = null;

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  if (bestMove === -1) throw new Error("No available moves.");
  return bestMove;
}

export function chooseComputerMove(
  board: TicTacToeCell[],
  difficulty: Difficulty,
  computer: TicTacToeSymbol,
  random: RandomSource = Math.random,
): number {
  const moves = availableMoves(board);
  if (moves.length === 0) throw new Error("No available moves.");

  return random() < MINIMAX_CHANCE[difficulty]
    ? findBestMove(board, computer)
    : pickRandom(moves, random);
}

function withStatus(state: TicTacToeGameState): TicTacToeGameState {
  if (hasWon(state.board, state.humanPiece)) {
    return { ...state, status: "HUMAN_WON", winner: state.humanPiece };
  }
  if (hasWon(state.board, state.computerPiece)) {
    return { ...state, status: "COMPUTER_WON", winner: state.computerPiece };
  }
  if (isDraw(state.board)) {
    return { ...state, status: "DRAW", winner: null };
  }
  return { ...state, status: "IN_PROGRESS", winner: null };
}

/** The computer takes its turn. Returns the same state if the game is over. */
export function playComputerMove(
  state: TicTacToeGameState,
  random: RandomSource = Math.random,
): TicTacToeGameState {
  if (state.status !== "IN_PROGRESS") return state;

  const move = chooseComputerMove(state.board, state.difficulty, state.computerPiece, random);
  const board = [...state.board];
  board[move] = state.computerPiece;
  return withStatus({ ...state, board, computerMove: move });
}

/** Places the human's symbol. Throws on an illegal move. */
export function playHumanMove(state: TicTacToeGameState, move: number): TicTacToeGameState {
  if (state.status !== "IN_PROGRESS") throw new Error("The game is already over.");
  if (!Number.isInteger(move) || move < 0 || move >= BOARD_SIZE) {
    throw new Error("Move must be between 0 and 8.");
  }
  if (state.board[move] !== null) throw new Error("That board position is already occupied.");

  const board = [...state.board];
  board[move] = state.humanPiece;
  return withStatus({ ...state, board, computerMove: null });
}

/** X always moves first, so the computer opens when the human picks O. */
export function startGame(
  difficulty: Difficulty,
  humanPiece: TicTacToeSymbol,
  random: RandomSource = Math.random,
): TicTacToeGameState {
  const state: TicTacToeGameState = {
    difficulty,
    status: "IN_PROGRESS",
    board: emptyBoard(),
    humanPiece,
    computerPiece: opposite(humanPiece),
    winner: null,
    computerMove: null,
  };

  return state.computerPiece === "X" ? playComputerMove(state, random) : state;
}
