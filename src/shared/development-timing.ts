import type { DevelopmentTiming, Task } from "./contracts";

function timestamp(value?: string) {
  if (!value) return undefined;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function resumeDevelopmentTiming(
  current: DevelopmentTiming | undefined,
  now = new Date().toISOString(),
): DevelopmentTiming {
  if (!current) {
    return {
      startedAt: now,
      activeStartedAt: now,
      elapsedMs: 0,
    };
  }
  if (current.activeStartedAt) return current;
  return {
    ...current,
    activeStartedAt: now,
    finishedAt: undefined,
  };
}

export function pauseDevelopmentTiming(
  current: DevelopmentTiming | undefined,
  now = new Date().toISOString(),
): DevelopmentTiming | undefined {
  if (!current) return undefined;
  const activeAt = timestamp(current.activeStartedAt);
  const finishedAt = timestamp(now) ?? Date.now();
  return {
    ...current,
    elapsedMs:
      Math.max(0, current.elapsedMs || 0) +
      (activeAt === undefined ? 0 : Math.max(0, finishedAt - activeAt)),
    activeStartedAt: undefined,
    finishedAt: now,
  };
}

export function developmentElapsedMs(task: Task, now = Date.now()) {
  const timing = task.developmentTiming;
  if (timing) {
    const activeAt = timestamp(timing.activeStartedAt);
    return (
      Math.max(0, timing.elapsedMs || 0) +
      (activeAt === undefined ? 0 : Math.max(0, now - activeAt))
    );
  }

  // Best-effort display for tasks created before durable timing was introduced.
  return (task.runs ?? [])
    .filter((run) => run.stage === "development" || run.stage === "test")
    .reduce((total, run) => {
      const startedAt = timestamp(run.startedAt);
      const finishedAt = timestamp(run.finishedAt);
      return total +
        (startedAt === undefined || finishedAt === undefined
          ? 0
          : Math.max(0, finishedAt - startedAt));
    }, 0);
}

export function formatDevelopmentDuration(elapsedMs: number) {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}
