import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import ErrorPage from "./error";

afterEach(cleanup);

describe("error page", () => {
  it("says nothing is lost and offers a retry and a way home", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const retry = vi.fn();
    render(<ErrorPage error={new Error("boom")} retry={retry} />);

    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeTruthy();
    expect(screen.getByText(/nothing is lost/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Back to your posters" }).getAttribute("href")).toBe(
      "/",
    );
  });

  it("logs the error, whatever was thrown", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(<ErrorPage error="not an Error object" retry={() => undefined} />);
    expect(log).toHaveBeenCalledWith("not an Error object");
  });
});
