import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getWellnessSession } from "@/wellness/security/session";
import { isUserOnboardingComplete } from "@/wellness/validators/auth";
import { LandingClient } from "@/components/home/LandingClient";

export const dynamic = "force-dynamic";

function HomeLandingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="min-h-[100dvh] bg-[#FAFAFA] text-zinc-900 flex flex-col justify-between px-6 py-10 max-w-4xl mx-auto"
    >
      <div className="h-6 w-24 rounded-lg skeleton-block" />
      <div className="space-y-4 max-w-md">
        <div className="h-10 w-3/4 rounded-xl skeleton-block" />
        <div className="h-4 w-full rounded-lg skeleton-block" />
        <div className="h-4 w-5/6 rounded-lg skeleton-block" />
        <div className="h-11 w-40 rounded-full skeleton-block mt-4" />
      </div>
      <div className="h-10 w-full rounded-2xl skeleton-block" />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeLandingSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const sessionUser = await getWellnessSession();
  if (sessionUser) {
    if (!isUserOnboardingComplete(sessionUser)) {
      redirect("/onboarding");
    }
    redirect("/dashboard");
  }

  return <LandingClient sessionUser={null} />;
}
