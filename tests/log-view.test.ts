import type { LogEntry } from "../src/shared/contracts";
import {
  buildDisplayLogs,
  isInternalLogNoise,
  isUsefulDiagnostic,
} from "../src/renderer/log-view";

function log(message: string, options: Partial<LogEntry> = {}): LogEntry {
  return {
    time: "2026-11-05T10:00:00.000Z",
    stage: "development",
    level: "info",
    message,
    ...options,
  };
}

test("key logs hide internal transports and structured payloads", () => {
  const entries = [
    log("开始检查修改范围"),
    log("WARN codex_mcp::rmcp_client: MCP server startup failed"),
    log(JSON.stringify({ type: "item.completed", checks: [] })),
    log("修改已保存", { level: "success" }),
  ];

  expect(
    buildDisplayLogs(entries, "key").map((entry) => entry.message),
  ).toEqual(["开始检查修改范围", "修改已保存"]);
  expect(buildDisplayLogs(entries, "raw")).toHaveLength(4);
});

test("error logs retain compiler diagnostics even when recorded as info", () => {
  const diagnostic = log(
    "src/page.tsx(12,4): error TS2339: Property 'name' does not exist",
    { stage: "test" },
  );
  expect(isUsefulDiagnostic(diagnostic)).toBe(true);
  expect(buildDisplayLogs([diagnostic], "error")).toHaveLength(1);
});

test("known MCP shutdown errors stay available only in raw logs", () => {
  const transport = log(
    "codex_mcp::transport::worker quit with fatal: Transport channel closed",
    { level: "error" },
  );
  expect(isInternalLogNoise(transport)).toBe(true);
  expect(buildDisplayLogs([transport], "error")).toHaveLength(0);
  expect(buildDisplayLogs([transport], "raw")).toHaveLength(1);
});

test("test view selects test stage and collapses adjacent retries", () => {
  const entries = [
    log("执行定向测试", { stage: "test" }),
    log("执行定向测试", {
      time: "2026-11-05T10:00:01.000Z",
      stage: "test",
    }),
    log("开发实现完成"),
  ];
  const result = buildDisplayLogs(entries, "test");
  expect(result).toHaveLength(1);
  expect(result[0].repeatCount).toBe(2);
});
