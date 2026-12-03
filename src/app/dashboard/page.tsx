import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getWellnessSession, peekVerifiedSessionUserId } from "@/wellness/security/session";
import { isUserOnboardingComplete } from "@/wellness/validators/auth";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { serializeDashboardUser } from "@/wellness/services/dashboard-loader";
import { resolveTrackingAccessStatus } from "@/wellness/services/tracking-entitlement";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const canPeekSession = typeof peekVerifiedSessionUserId === "function";
  const peekedUserId = canPeekSession ? await peekVerifiedSessionUserId() : null;

  if (canPeekSession && !peekedUserId) {
    redirect("/?auth=signin&target=dashboard");
  }

  const session = await getWellnessSession();
  if (!session) {
    redirect("/?auth=signin&target=dashboard");
  }
  if (!isUserOnboardingComplete(session)) {
    redirect("/onboarding");
  }

  const user = serializeDashboardUser(session);
  const trackingAccess = resolveTrackingAccessStatus({
    trackingAccessUntil: session.trackingAccessUntil,
    hasActiveCohort: false,
    hasAnyEnrollmentOrLog: Boolean(session.trackingAccessUntil),
    now: new Date(),
  });

  return (
    <DashboardClient
      user={user}
      myPrograms={[]}
      allPrograms={[]}
      dailyPlans={[]}
      initialBodyMetricLogs={[]}
      initialDailyLogs={[]}
      initialLoggedDateKeys={[]}
      trackingAccess={trackingAccess}
      trackingPassPlans={[]}
      initialAsyncLoad={true}
    />
  );
}
