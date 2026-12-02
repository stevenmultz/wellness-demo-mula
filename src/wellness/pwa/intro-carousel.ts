/**
 * First-time unauthenticated onboarding carousel state helpers.
 * Persists completion across both cookie (`zera_intro_seen=1` for instant SSR skip)
 * and localStorage (`zera:intro-carousel-seen:v1` as resilient client fallback).
 */

export const INTRO_SEEN_COOKIE = "zera_intro_seen";
export const INTRO_SEEN_STORAGE_KEY = "zera:intro-carousel-seen:v1";
export const INTRO_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export interface IntroBypassParams {
  auth?: string | null;
  target?: string | null;
  authError?: string | null;
  deleted?: string | null;
  program?: string | null;
}

function readCookieFlag(name: string): string | null {
  if (typeof document === "undefined") return null;
  try {
    const entries = document.cookie ? document.cookie.split(";") : [];
    for (const entry of entries) {
      const idx = entry.indexOf("=");
      if (idx === -1) continue;
      const key = entry.slice(0, idx).trim();
      if (key === name) {
        return decodeURIComponent(entry.slice(idx + 1).trim());
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function hasSeenIntroClient(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.localStorage.getItem(INTRO_SEEN_STORAGE_KEY) === "1") {
      return true;
    }
  } catch {
    // Ignore storage read errors
  }
  return readCookieFlag(INTRO_SEEN_COOKIE) === "1";
}

export function persistIntroSeenClient(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(INTRO_SEEN_STORAGE_KEY, "1");
  } catch {
    // Ignore storage write errors
  }
  try {
    const secureAttr = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${INTRO_SEEN_COOKIE}=1; path=/; max-age=${INTRO_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secureAttr}`;
  } catch {
    // Ignore cookie write errors
  }
}

/**
 * Allows direct sign-in links, password resets, OAuth error redirects, program deep-links,
 * and post-deletion notices to jump straight to AuthGatewayCard, while preserving the 3-step
 * intro carousel for first-time cold PWA launches (`/` or `/?auth=signin&target=dashboard`).
 */
export function shouldBypassIntroForSearchParams(params: IntroBypassParams): boolean {
  if (params.deleted === "true") return true;
  if (Boolean(params.authError)) return true;
  if (Boolean(params.program)) return true;
  if (params.auth === "signup" || params.auth === "forgot" || params.auth === "password") {
    return true;
  }
  if (params.auth === "signin" && params.target !== "dashboard") {
    return true;
  }
  return false;
}
