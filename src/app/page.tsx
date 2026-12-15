import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/wellness/config";
import { LandingClient } from "@/components/home/LandingClient";
import { DashboardPageShell } from "@/components/dashboard/DashboardPageShell";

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

  const hasAuthIntent = Boolean(
    firstParam(resolvedSearch.auth) ||
      firstParam(resolvedSearch.target) ||
      firstParam(resolvedSearch.authError) ||
      firstParam(resolvedSearch.deleted) ||
      firstParam(resolvedSearch.program)
  );

  // Authenticated cookie path without landing/auth intent: render Dashboard directly on `/`
  // (eliminating the 307 redirect hop to `/dashboard` and loading Home data in parallel).
  if (hasSessionCookie && !hasAuthIntent) {
    return (
      <DashboardPageShell
        unauthenticatedFallback={<LandingClient sessionUser={null} />}
      />
    );
  }

  return <LandingClient sessionUser={null} />;
}
