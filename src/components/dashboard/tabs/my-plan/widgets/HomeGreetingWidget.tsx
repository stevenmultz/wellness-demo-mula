"use client";

export function HomeGreetingWidget({
  isId,
  userName,
}: {
  isId: boolean;
  userName?: string | null;
}) {
  const firstName = (userName?.trim().split(/\s+/)[0] || "Member").toUpperCase();

  return (
    <div className="glass-widget glass-widget-info home-widget-pad w-full space-y-1.5">
      <p className="home-widget-label">HI, {firstName}</p>
      <p className="text-base sm:text-lg font-geometric font-semibold tracking-tight text-zinc-950 dark:text-white leading-snug">
        {isId
          ? "Siap menaklukkan targetmu hari ini?"
          : "Ready to lock in today’s discipline?"}
      </p>
    </div>
  );
}
