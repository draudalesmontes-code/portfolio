import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import ContactPage from "@/app/contact/page";

describe("ContactPage", () => {
  test("shows contact details as working links", () => {
    render(<ContactPage />);

    expect(
      screen.getByRole("link", { name: "draudalesmontes@gmail.com" }),
    ).toHaveAttribute("href", "mailto:draudalesmontes@gmail.com");
    expect(
      screen.getByRole("link", { name: "+34 610 587 386" }),
    ).toHaveAttribute("href", "tel:+34610587386");
    expect(
      screen.getByRole("link", { name: "linkedin.com/in/diego-raudales" }),
    ).toHaveAttribute("href", "https://linkedin.com/in/diego-raudales");
    expect(
      screen.getByRole("link", { name: "github.com/draudalesmontes-code" }),
    ).toHaveAttribute("href", "https://github.com/draudalesmontes-code");
    expect(screen.getByText("Madrid, Spain")).toBeInTheDocument();
  });

  test("offers both CVs for download", () => {
    render(<ContactPage />);

    expect(screen.getByRole("link", { name: "CV (English)" })).toHaveAttribute(
      "href",
      "/cv/Diego_Raudales_CV_EN.pdf",
    );
    expect(screen.getByRole("link", { name: "CV (Español)" })).toHaveAttribute(
      "href",
      "/cv/Diego_Raudales_CV_ES.pdf",
    );
  });

  test("has no feedback form", () => {
    render(<ContactPage />);

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /send/i })).not.toBeInTheDocument();
  });
});
