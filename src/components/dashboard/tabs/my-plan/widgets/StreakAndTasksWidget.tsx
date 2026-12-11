"use client";

export function StreakAndTasksWidget({
  isId,
  streakDays = 0,
  completedTasks,
  totalTasks,
}: {
  isId: boolean;
  streakDays?: number;
  completedTasks: number;
  totalTasks: number;
}) {
  return (
    <div className="w-full home-grid-2">
      <div className="glass-widget glass-widget-info home-widget-pad w-full space-y-2 min-w-0">
        <span className="home-widget-label truncate">STREAK</span>
        <div className="flex items-baseline gap-1 leading-none">
          <span className="home-widget-value">{streakDays}</span>
          <span className="home-widget-unit">
            {isId ? "Hari" : streakDays === 1 ? "Day" : "Days"}
          </span>
        </div>
      </div>

      <div className="glass-widget glass-widget-info home-widget-pad w-full space-y-2 min-w-0">
        <span className="home-widget-label truncate">TASKS</span>
        <div className="flex items-baseline gap-1 leading-none">
          <span className="home-widget-value">{completedTasks}</span>
          <span className="home-widget-unit tabular-nums">/ {totalTasks}</span>
        </div>
      </div>
    </div>
  );
}
