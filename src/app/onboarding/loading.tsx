export default function OnboardingLoading() {
  return (
    <div
      role="status"
      aria-label="Loading onboarding"
      style={{
        minHeight: "100dvh",
        width: "100%",
        maxWidth: "28rem",
        margin: "0 auto",
        padding: "64px 20px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: "20px",
      }}
      className="min-h-screen w-full max-w-md mx-auto px-5 py-16 flex flex-col justify-center space-y-5"
    >
      <div style={{ height: "16px", width: "96px" }} className="h-4 w-24 skeleton-block" />
      <div style={{ height: "32px", width: "75%" }} className="h-8 w-3/4 skeleton-block" />
      <div style={{ height: "48px", width: "100%" }} className="h-12 w-full skeleton-block" />
      <div style={{ height: "44px", width: "100%" }} className="h-11 w-full skeleton-block" />
    </div>
  );
}
