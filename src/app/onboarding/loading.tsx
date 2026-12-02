export default function OnboardingLoading() {
  return (
    <div
      role="status"
      aria-label="Loading onboarding"
      className="min-h-screen w-full max-w-md mx-auto px-5 py-16 flex flex-col justify-center space-y-5"
    >
      <div className="h-4 w-24 rounded-md skeleton-block" />
      <div className="h-8 w-3/4 rounded-xl skeleton-block" />
      <div className="h-12 w-full rounded-2xl skeleton-block" />
      <div className="h-11 w-full rounded-full skeleton-block" />
    </div>
  );
}
