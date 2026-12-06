import type { Task } from "../src/shared/contracts";
import {
  developmentElapsedMs,
  formatDevelopmentDuration,
  pauseDevelopmentTiming,
  resumeDevelopmentTiming,
} from "../src/shared/development-timing";

describe("durable development timing", () => {
  test("formats accumulated time as hours, minutes, and seconds", () => {
    expect(formatDevelopmentDuration((1 * 3600 + 2 * 60 + 3) * 1000)).toBe(
      "01:02:03",
    );
  });

  test("does not reset when output activity changes", () => {
    const timing = resumeDevelopmentTiming(undefined, "2026-11-05T00:00:00Z");
    const task = {
      developmentTiming: timing,
      activity: { lastOutputAt: "2026-11-05T00:59:59Z" },
    } as Task;
    expect(
      developmentElapsedMs(task, Date.parse("2026-11-05T01:02:03Z")),
    ).toBe((1 * 3600 + 2 * 60 + 3) * 1000);
  });

  test("continues across retries without counting the paused gap", () => {
    let timing = resumeDevelopmentTiming(undefined, "2026-11-05T00:00:00Z");
    timing = pauseDevelopmentTiming(timing, "2026-11-05T00:10:00Z")!;
    timing = resumeDevelopmentTiming(timing, "2026-11-05T01:00:00Z");
    timing = pauseDevelopmentTiming(timing, "2026-11-05T01:05:30Z")!;

    expect(timing.startedAt).toBe("2026-11-05T00:00:00Z");
    expect(timing.elapsedMs).toBe((15 * 60 + 30) * 1000);
    expect(formatDevelopmentDuration(timing.elapsedMs)).toBe("00:15:30");
  });

  test("uses historical development and test runs for older tasks", () => {
    const task = {
      runs: [
        {
          stage: "development",
          startedAt: "2026-11-05T00:00:00Z",
          finishedAt: "2026-11-05T00:02:00Z",
        },
        {
          stage: "test",
          startedAt: "2026-11-05T00:02:00Z",
          finishedAt: "2026-11-05T00:03:05Z",
        },
      ],
    } as Task;
    expect(formatDevelopmentDuration(developmentElapsedMs(task))).toBe(
      "00:03:05",
    );
  });
});
