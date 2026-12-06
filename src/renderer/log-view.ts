import type { LogEntry } from "../shared/contracts";

export type LogViewMode = "key" | "test" | "error" | "raw";

export interface DisplayLogEntry extends LogEntry {
  repeatCount: number;
}

const INTERNAL_NOISE = [
  /codex_mcp::/i,
  /rmcp::(?:transport|client)/i,
  /MCP server startup failed/i,
  /figd_tokens must be passed/i,
  /X-Figma-Token header/i,
  /streamable_http/i,
  /EventNotificationTransport/i,
  /Transport channel closed/i,
  /shell_snapshot/i,
  /hook_runtime/i,
  /ignoring interface\.icon_large/i,
  /Failed to create shell snapshot/i,
  /LF will be replaced by CRLF/i,
  /CRLF will be replaced by LF/i,
];

const DIAGNOSTIC = [
  /\berror\s+TS\d{4}\b/i,
  /\bTS\d{4}:\s/i,
  /\b(?:ESLint|TSLint)\b.*(?:error|失败|报错)/i,
  /Parsing error:/i,
  /MODULE_NOT_FOUND/i,
  /Module not found/i,
  /ProcessExecutionError/i,
  /命令退出码\s*[^0]/,
  /(?:^|\s)(?:error|fatal):\s/i,
  /npm ERR!/i,
  /(?:失败|报错|阻塞|未通过)/,
];

const COMMAND_ECHO = [
  /^>\s+[^\n]+@[\w.-]+\s+[^\n]+\n>\s+/,
  /^(?:"[^"]+"|[A-Za-z]:\\[^\n]+)\s+(?:-Command|\/c)\b/i,
  /^diff --git\s/m,
];

function isStructuredPayload(message: string) {
  const trimmed = message.trim();
  if (!/^[{[]/.test(trimmed)) return false;
  try {
    JSON.parse(trimmed);
    return true;
  } catch {
    return (
      trimmed.length > 1200 &&
      /"(?:type|checks|evidence|covers|verifies|sha256)"\s*:/.test(trimmed)
    );
  }
}

export function isUsefulDiagnostic(entry: LogEntry) {
  return (
    entry.level === "error" ||
    DIAGNOSTIC.some((pattern) => pattern.test(entry.message))
  );
}

export function isInternalLogNoise(entry: LogEntry) {
  const message = entry.message.trim();
  if (!message) return true;
  if (INTERNAL_NOISE.some((pattern) => pattern.test(message))) return true;
  if (isStructuredPayload(message)) return true;
  if (/^\s+at\s+(?:async\s+)?[\w.[\]<>]+\s*\(/.test(message)) return true;
  if (
    !isUsefulDiagnostic(entry) &&
    COMMAND_ECHO.some((pattern) => pattern.test(message))
  )
    return true;
  if (
    !isUsefulDiagnostic(entry) &&
    message.length > 5000 &&
    message.split(/\r?\n/).length > 40
  )
    return true;
  return false;
}

function visibleInMode(entry: LogEntry, mode: LogViewMode) {
  if (mode === "raw") return true;
  if (isInternalLogNoise(entry)) return false;
  if (mode === "test") return entry.stage === "test";
  if (mode === "error") return isUsefulDiagnostic(entry);
  return true;
}

function duplicateKey(entry: LogEntry) {
  return `${entry.stage}\u0000${entry.level}\u0000${entry.message
    .trim()
    .replace(/\b\d{2}:\d{2}:\d{2}(?:\.\d+)?\b/g, "<time>")
    .replace(/\b(?:attempt|retry|重试)\s*[=:]?\s*\d+\b/gi, "<attempt>")}`;
}

export function buildDisplayLogs(
  entries: LogEntry[],
  mode: LogViewMode,
): DisplayLogEntry[] {
  const visible = entries.filter((entry) => visibleInMode(entry, mode));
  return visible.reduce<DisplayLogEntry[]>((result, entry) => {
    const previous = result.at(-1);
    if (
      mode !== "raw" &&
      previous &&
      duplicateKey(previous) === duplicateKey(entry)
    ) {
      previous.repeatCount += 1;
      return result;
    }
    result.push({ ...entry, repeatCount: 1 });
    return result;
  }, []);
}
