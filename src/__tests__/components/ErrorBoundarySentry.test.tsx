// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { mockCaptureException } = vi.hoisted(() => ({
  mockCaptureException: vi.fn(),
}));

vi.mock("@sentry/nextjs", () => ({
  captureException: mockCaptureException,
}));

import AppError from "@/app/error";
import GlobalError from "@/app/global-error";
import {
  AUTO_RELOAD_STORAGE_KEY,
  isRecoverableNavigationError,
} from "@/wellness/pwa/error-recovery";

describe("Observability & Recovery: Error Boundaries and Classifier", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  it("reports caught render errors to Sentry and invokes reset on Try Again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const user = userEvent.setup();
    const reset = vi.fn();
    const boom = new Error("Test render failure");

    render(<AppError error={boom} reset={reset} />);

    expect(mockCaptureException).toHaveBeenCalledWith(boom);
    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(reset).toHaveBeenCalledOnce();
  });

  it("classifies CSS ChunkLoadError, WebKit module failure, and DOM NotFoundError as recoverable", () => {
    expect(isRecoverableNavigationError(new Error("Loading CSS chunk 42 failed."))).toBe(true);
    expect(isRecoverableNavigationError(new Error("Importing a module script failed."))).toBe(true);

    const domErr = new Error(
      "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node."
    );
    domErr.name = "NotFoundError";
    expect(isRecoverableNavigationError(domErr)).toBe(true);

    const namedChunkErr = new Error("Script failure");
    namedChunkErr.name = "ChunkLoadError";
    expect(isRecoverableNavigationError(namedChunkErr)).toBe(true);

    expect(isRecoverableNavigationError(new Error("Unexpected render error"))).toBe(false);
    expect(isRecoverableNavigationError(undefined)).toBe(false);
  });

  it("suppresses Connection interrupted during guarded GlobalError auto-reload and shows Update ready within cooldown", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const reset = vi.fn();
    const chunkErr = new Error("Loading CSS chunk 104 failed.");

    const { unmount } = render(<GlobalError error={chunkErr} reset={reset} />);
    expect(screen.getByRole("status", { name: /updating/i })).toBeInTheDocument();
    expect(screen.queryByText(/connection interrupted/i)).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem(AUTO_RELOAD_STORAGE_KEY)).toBeTruthy();
    unmount();

    // Within 15s cooldown: falls back to calm "Update ready" card instead of looping
    render(<GlobalError error={chunkErr} reset={reset} />);
    expect(screen.getByText(/update ready/i)).toBeInTheDocument();
    expect(screen.queryByText(/connection interrupted/i)).not.toBeInTheDocument();
  });

  it("renders Connection interrupted fallback for non-recoverable GlobalError failures", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(<GlobalError error={new Error("Unexpected root error")} reset={vi.fn()} />);

    expect(screen.getByText(/connection interrupted/i)).toBeInTheDocument();
    expect(screen.getByText(/your progress is safe/i)).toBeInTheDocument();
  });
});
