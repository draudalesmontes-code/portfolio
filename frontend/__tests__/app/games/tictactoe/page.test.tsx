import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import TicTacToe from "@/app/games/tictactoe/page";

async function renderPage(difficulty: string) {
  await act(async () => {
    render(
      <TicTacToe
        searchParams={Promise.resolve({
          difficulty,
        })}
      />,
    );
  });
}

describe("TicTacToe page", () => {
  test("runs in the browser without calling any server", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const user = userEvent.setup();

    await renderPage("HARD");
    await user.click(await screen.findByRole("button", { name: "Start game" }));
    await user.click(screen.getByRole("button", { name: "Play position 5" }));

    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  test("the computer opens when the human picks O", async () => {
    const user = userEvent.setup();

    await renderPage("HARD");
    await user.click(await screen.findByRole("button", { name: "O" }));
    await user.click(screen.getByRole("button", { name: "Start game" }));

    const placed = screen
      .getAllByRole("button", { name: /^Position \d: X$/ });
    expect(placed).toHaveLength(1);
    expect(placed[0]).toBeDisabled();
    expect(screen.getByText("Your turn — play O.")).toBeInTheDocument();
  });

  test("shows the human move, then the computer replies", async () => {
    const user = userEvent.setup();

    await renderPage("MEDIUM");
    await user.click(await screen.findByRole("button", { name: "Start game" }));
    await user.click(screen.getByRole("button", { name: "Play position 2" }));

    expect(
      screen.getByRole("button", { name: "Position 2: X" }),
    ).toBeDisabled();
    expect(screen.getByText("Computer is thinking…")).toBeInTheDocument();

    expect(
      await screen.findAllByRole("button", { name: /^Position \d: O$/ }),
    ).toHaveLength(1);
    expect(screen.getByText("Your turn — play X.")).toBeInTheDocument();
  });

  test("change symbol returns to the settings screen", async () => {
    const user = userEvent.setup();

    await renderPage("EASY");
    await user.click(await screen.findByRole("button", { name: "Start game" }));
    await user.click(screen.getByRole("button", { name: "Change symbol" }));

    expect(screen.getByRole("button", { name: "Start game" })).toBeInTheDocument();
  });
});
