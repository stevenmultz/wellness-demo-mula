export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      style={{
        minHeight: "100dvh",
        width: "100%",
        maxWidth: "36rem",
        margin: "0 auto",
        padding: "64px 16px",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
      }}
      className="min-h-screen w-full max-w-xl mx-auto px-4 py-16 space-y-5"
    >
      <div style={{ height: "28px", width: "144px" }} className="h-7 w-36 skeleton-block" />
      <div style={{ height: "176px", width: "100%" }} className="h-44 w-full skeleton-block" />
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }} className="space-y-3">
        <div style={{ height: "48px", width: "100%" }} className="h-12 w-full skeleton-block" />
        <div style={{ height: "48px", width: "100%" }} className="h-12 w-full skeleton-block" />
      </div>
    </div>
  );
}
