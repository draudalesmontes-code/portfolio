export const DIFFICULTIES = [
  "EASY",
  "MEDIUM",
  "HARD",
] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

export const GAMES = [
  {
    id: "tic-tac-toe",
    label: "Tic-Tac-Toe",
    path: "/games/tictactoe",
    color: "#e63946",
  },
  {
    id: "connect-4",
    label: "Connect 4",
    path: "/games/connect4",
    color: "#2f6fed",
  },
] as const;

export type Game = (typeof GAMES)[number];

export type GameStatus =
  | "IN_PROGRESS"
  | "HUMAN_WON"
  | "COMPUTER_WON"
  | "DRAW";

// Games run entirely in the browser: nothing is sent to a server or tracked.
export type GameState<TBoard, TPiece extends string> = {
  difficulty: Difficulty;
  status: GameStatus;
  board: TBoard;
  humanPiece: TPiece;
  computerPiece: TPiece;
  winner: TPiece | null;
  computerMove: number | null;
};

/** Returns a number in [0, 1). Injectable so tests can make the AI deterministic. */
export type RandomSource = () => number;

// A short pause before the computer replies, so its move reads as a turn.
export const COMPUTER_MOVE_DELAY_MS = 350;

export function isDifficulty(
  value: unknown,
): value is Difficulty {
  return (
    typeof value === "string" &&
    DIFFICULTIES.some(
      (difficulty) => difficulty === value,
    )
  );
}

export function pickRandom<T>(items: readonly T[], random: RandomSource): T {
  return items[Math.floor(random() * items.length)];
}
