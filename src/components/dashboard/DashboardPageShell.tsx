import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getWellnessSession, peekVerifiedSessionUserId } from "@/wellness/security/session";
import { isUserOnboardingComplete } from "@/wellness/validators/auth";
import {
  buildDashboardHomePayload,
  fetchDashboardHomeRawByUserId,
  serializeDashboardUser,
} from "@/wellness/services/dashboard-loader";
import { DashboardClient } from "./DashboardClient";
import { DashboardSkeleton } from "./DashboardSkeleton";

/**
 * Shared SSR Dashboard shell for both `/` (authenticated entry) and `/dashboard`.
 * Runs session verification and Home data queries in parallel via `peekVerifiedSessionUserId()`
 * so the real Home page renders immediately on Frame 1 without a client `/api/dashboard/home` waterfall.
 */
export function DashboardPageShell({
  unauthenticatedFallback,
}: {
  unauthenticatedFallback?: ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent unauthenticatedFallback={unauthenticatedFallback} />
    </Suspense>
  );
}

async function DashboardContent({
  unauthenticatedFallback,
}: {
  unauthenticatedFallback?: ReactNode;
}) {
  const canPeekSession = typeof peekVerifiedSessionUserId === "function";
  const peekedUserId = canPeekSession ? await peekVerifiedSessionUserId() : null;

  if (canPeekSession && !peekedUserId) {
    if (unauthenticatedFallback !== undefined) {
      return <>{unauthenticatedFallback}</>;
    }
    redirect("/?auth=signin&target=dashboard");
  }

  // Launch verified DB session check in parallel with Home data queries for this userId
  const [session, prefetchedHomeRaw] = await Promise.all([
    getWellnessSession(),
    peekedUserId ? fetchDashboardHomeRawByUserId(peekedUserId) : Promise.resolve(null),
  ]);

  if (!session) {
    if (unauthenticatedFallback !== undefined) {
      return <>{unauthenticatedFallback}</>;
    }
    redirect("/?auth=signin&target=dashboard");
  }

  if (!isUserOnboardingComplete(session)) {
    redirect("/onboarding");
  }

  const homeRaw =
    prefetchedHomeRaw && peekedUserId === session.userId
      ? prefetchedHomeRaw
      : await fetchDashboardHomeRawByUserId(session.userId);
  const homePayload = buildDashboardHomePayload(homeRaw, session);
  const user = serializeDashboardUser(session);

  return (
    <DashboardClient
      user={user}
      myPrograms={[]}
      allPrograms={[]}
      dailyPlans={[]}
      initialBodyMetricLogs={homePayload.bodyMetricLogs}
      initialDailyLogs={homePayload.initialDailyLogs}
      initialLoggedDateKeys={homePayload.initialLoggedDateKeys}
      trackingAccess={homePayload.trackingAccess}
      trackingPassPlans={homePayload.trackingPassPlans}
      initialAsyncLoad={true}
      initialHomeLoaded={true}
    />
  );
}
