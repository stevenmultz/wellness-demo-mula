// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { mockPrefetch } = vi.hoisted(() => ({
  mockPrefetch: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ prefetch: mockPrefetch, push: vi.fn(), refresh: vi.fn() }),
}));

import { IntroOnboardingCarousel } from "@/components/home/IntroOnboardingCarousel";
import {
  INTRO_SEEN_COOKIE,
  INTRO_SEEN_STORAGE_KEY,
  hasSeenIntroClient,
  shouldBypassIntroForSearchParams,
} from "@/wellness/pwa/intro-carousel";

describe("UI Component & State: 3-Step Static Swipeable IntroOnboardingCarousel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    document.cookie = `${INTRO_SEEN_COOKIE}=; path=/; max-age=0`;
  });

  it("renders Slide 1 immediately, advances through Steps 1-3 via Next, and persists cookie + localStorage on Get Started", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(<IntroOnboardingCarousel onComplete={onComplete} />);

    // Step 1
    expect(
      screen.getByRole("heading", {
        name: /log your sleep, water, meals, and daily steps\./i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Slide 1" })).toHaveAttribute("aria-selected", "true");

    // Step 2
    await user.click(screen.getByRole("button", { name: /^next$/i }));
    expect(
      screen.getByRole("heading", {
        name: /join our online or hybrid training programs\./i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Slide 2" })).toHaveAttribute("aria-selected", "true");

    // Step 3
    await user.click(screen.getByRole("button", { name: /^next$/i }));
    expect(
      screen.getByRole("heading", {
        name: /connect with a supportive community and ask questions directly with your coach\./i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Slide 3" })).toHaveAttribute("aria-selected", "true");

    // Final CTA persists completion state and invokes onComplete
    await user.click(screen.getByRole("button", { name: /get started/i }));
    expect(onComplete).toHaveBeenCalledOnce();
    expect(window.localStorage.getItem(INTRO_SEEN_STORAGE_KEY)).toBe("1");
    expect(document.cookie).toContain(`${INTRO_SEEN_COOKIE}=1`);
    expect(hasSeenIntroClient()).toBe(true);
  });

  it("supports horizontal touch swipe gestures between slides and persists on Skip", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    const { container } = render(<IntroOnboardingCarousel onComplete={onComplete} />);
    const viewport = container.querySelector("main")!;

    // Swipe left (> 48px) -> advance to Slide 2
    fireEvent.touchStart(viewport, { touches: [{ clientX: 260, clientY: 300 }] });
    fireEvent.touchMove(viewport, { touches: [{ clientX: 140, clientY: 302 }] });
    fireEvent.touchEnd(viewport);
    expect(screen.getByRole("tab", { name: "Slide 2" })).toHaveAttribute("aria-selected", "true");

    // Swipe right (> 48px) -> return to Slide 1
    fireEvent.touchStart(viewport, { touches: [{ clientX: 120, clientY: 300 }] });
    fireEvent.touchMove(viewport, { touches: [{ clientX: 240, clientY: 301 }] });
    fireEvent.touchEnd(viewport);
    expect(screen.getByRole("tab", { name: "Slide 1" })).toHaveAttribute("aria-selected", "true");

    // Skip persists completion immediately
    await user.click(screen.getByRole("button", { name: /^skip$/i }));
    expect(onComplete).toHaveBeenCalledOnce();
    expect(window.localStorage.getItem(INTRO_SEEN_STORAGE_KEY)).toBe("1");
    expect(document.cookie).toContain(`${INTRO_SEEN_COOKIE}=1`);
  });

  it("evaluates intro bypass search params accurately for PWA cold boot vs direct auth deep-links", () => {
    expect(shouldBypassIntroForSearchParams({})).toBe(false);
    expect(
      shouldBypassIntroForSearchParams({ auth: "signin", target: "dashboard" })
    ).toBe(false);

    expect(shouldBypassIntroForSearchParams({ auth: "signin" })).toBe(true);
    expect(
      shouldBypassIntroForSearchParams({ auth: "signin", target: "admin" })
    ).toBe(true);
    expect(shouldBypassIntroForSearchParams({ auth: "signup" })).toBe(true);
    expect(shouldBypassIntroForSearchParams({ deleted: "true" })).toBe(true);
    expect(
      shouldBypassIntroForSearchParams({ authError: "google_oauth_cancelled" })
    ).toBe(true);
    expect(shouldBypassIntroForSearchParams({ program: "morning-reset" })).toBe(true);
  });
});
