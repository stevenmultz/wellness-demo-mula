import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME } from "@/wellness/config";
import { getWellnessSession } from "@/wellness/security/session";
import { isUserOnboardingComplete } from "@/wellness/validators/auth";
import {
  INTRO_SEEN_COOKIE,
  shouldBypassIntroForSearchParams,
} from "@/wellness/pwa/intro-carousel";
import { LandingClient } from "@/components/home/LandingClient";

export const dynamic = "force-dynamic";

function firstParam(val: string | string[] | undefined): string | null {
  if (typeof val === "string") return val;
  if (Array.isArray(val)) return val[0] ?? null;
  return null;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [cookieStore, resolvedSearch] = await Promise.all([cookies(), searchParams]);
  const hasSessionCookie = Boolean(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  // Authenticated cookie path: verify DB session and route straight to dashboard or onboarding.
  if (hasSessionCookie) {
    const sessionUser = await getWellnessSession();
    if (sessionUser) {
      if (!isUserOnboardingComplete(sessionUser)) {
        redirect("/onboarding");
      }
      redirect("/dashboard");
    }
  }

  // Zero-DB instant path for unauthenticated / first-time visitors:
  // Stream the static 3-step carousel or Sign-In gateway on Frame 1 with zero DB wait.
  const introCookieSeen = cookieStore.get(INTRO_SEEN_COOKIE)?.value === "1";
  const bypassIntro = shouldBypassIntroForSearchParams({
    auth: firstParam(resolvedSearch.auth),
    target: firstParam(resolvedSearch.target),
    authError: firstParam(resolvedSearch.authError),
    deleted: firstParam(resolvedSearch.deleted),
    program: firstParam(resolvedSearch.program),
  });

  const initialShowIntro = !hasSessionCookie && !introCookieSeen && !bypassIntro;

  return <LandingClient sessionUser={null} initialShowIntro={initialShowIntro} />;
}
