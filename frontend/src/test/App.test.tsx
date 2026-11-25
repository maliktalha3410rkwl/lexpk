import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../App";

describe("LexPK Landing & i18n", () => {
  it("renders landing page with legal disclaimer and switches to Urdu RTL", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(
      screen.getByText(/Draft Pakistani Legal Documents in English & Urdu/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/not a law firm/i)).toBeInTheDocument();

    const langBtn = screen.getByRole("button", { name: "اردو" });
    await user.click(langBtn);
    expect(document.documentElement.dir).toBe("rtl");
  });
});
