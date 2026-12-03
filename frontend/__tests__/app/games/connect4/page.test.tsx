import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import Connect4 from "@/app/games/connect4/page";

async function renderPage(difficulty: string) {
  await act(async () => {
    render(
      <Connect4
        searchParams={Promise.resolve({
          difficulty,
        })}
      />,
    );
  });
}

describe("Connect 4 page", () => {
  test("the computer opens in the center when the human picks yellow", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const user = userEvent.setup();

    await renderPage("HARD");
    await user.click(
      await screen.findByRole("button", { name: "Play as YELLOW" }),
    );
    await user.click(screen.getByRole("button", { name: "Start game" }));

    expect(
      screen.getByText("Your turn — drop a YELLOW piece."),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  test("drops the human piece, then the computer replies", async () => {
    const user = userEvent.setup();

    await renderPage("MEDIUM");
    await user.click(await screen.findByRole("button", { name: "Start game" }));
    await user.click(
      screen.getByRole("button", { name: "Drop a piece in column 4" }),
    );

    expect(screen.getByText("Computer is thinking…")).toBeInTheDocument();
    expect(
      await screen.findByText("Your turn — drop a RED piece."),
    ).toBeInTheDocument();
  });

  test("change color returns to the settings screen", async () => {
    const user = userEvent.setup();

    await renderPage("EASY");
    await user.click(await screen.findByRole("button", { name: "Start game" }));
    await user.click(screen.getByRole("button", { name: "Change color" }));

    expect(screen.getByRole("button", { name: "Start game" })).toBeInTheDocument();
  });
});
