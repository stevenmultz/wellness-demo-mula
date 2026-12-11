// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { mockUsePathname } = vi.hoisted(() => ({
  mockUsePathname: vi.fn<() => string>(() => "/"),
}));

vi.mock("next/navigation", () => ({
  usePathname: mockUsePathname,
}));

import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

describe("UI Component: ThemeProvider & ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
    mockUsePathname.mockReturnValue("/");
  });

  it("defaults to Dark theme and toggles between Dark and Light, syncing DOM class and localStorage", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    const btn = screen.getByRole("button", { name: /toggle visual theme/i });
    expect(btn).toHaveTextContent("Light");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    await user.click(btn);
    expect(btn).toHaveTextContent("Dark");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("wellness-theme")).toBe("light");

    await user.click(btn);
    expect(btn).toHaveTextContent("Light");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("wellness-theme")).toBe("dark");
  });

  it("honors saved Light theme preference on /dashboard routes and allows switching back to Dark", async () => {
    localStorage.setItem("wellness-theme", "light");
    document.documentElement.classList.add("dark");
    mockUsePathname.mockReturnValue("/dashboard");

    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    const btn = screen.getByRole("button", { name: /toggle visual theme/i });
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(btn).toHaveTextContent("Dark");

    await user.click(btn);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("wellness-theme")).toBe("dark");
  });
});
