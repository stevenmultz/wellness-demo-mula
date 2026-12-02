export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="min-h-screen w-full max-w-xl mx-auto px-4 py-16 space-y-5"
    >
      <div className="h-7 w-36 rounded-xl skeleton-block" />
      <div className="h-44 w-full rounded-3xl skeleton-block" />
      <div className="space-y-3">
        <div className="h-12 w-full rounded-2xl skeleton-block" />
        <div className="h-12 w-full rounded-2xl skeleton-block" />
      </div>
    </div>
  );
}
