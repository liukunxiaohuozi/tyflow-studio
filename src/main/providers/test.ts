import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import type {
  Task,
  Stage,
  Settings,
  RepositoryInfo,
  FailureCategory,
  CheckResult,
  Plan,
  TestCase,
} from "../../shared/contracts";
import { changedFilesSince } from "./scm";
import { ProcessExecutionError, runCommand, resolveCommand } from "../process";
import { canReuseTestExecution, validateEvidence } from "../policy";
import { resultJsonSchema, resultSchema } from "./agent-schemas";
import { WorkflowEngine, fingerprint } from "../workflow/engine";
import { ProviderFailure } from "../workflow/failures";
import { assertTestScope } from "../test-scope";
import { requiredTestBrowsers } from "../../shared/browser-test";

const dependencyConfigPattern =
  /(?:^|\/)(?:package\.json|package-lock\.json|pnpm-lock\.yaml|yarn\.lock|tsconfig(?:\.[^/]+)?\.json)$/i;
const lintConfigPattern =
  /(?:^|\/)(?:package\.json|package-lock\.json|pnpm-lock\.yaml|yarn\.lock|eslint\.config\.[^/]+|\.eslintrc(?:\.[^/]+)?)$/i;
const testConfigPattern =
  /(?:^|\/)(?:package\.json|package-lock\.json|pnpm-lock\.yaml|yarn\.lock|tsconfig(?:\.[^/]+)?\.json|jest(?:\.[^/]+)?\.config\.[^/]+|babel\.config\.[^/]+|\.babelrc(?:\.[^/]+)?|tests?\/setup[^/]*)$/i;
const typeScriptParserCodes = new Set([
  "TS1005",
  "TS1011",
  "TS1109",
  "TS1128",
  "TS1139",
  "TS1160",
]);

interface TypeScriptDiagnostic {
  file: string;
  code: string;
  message: string;
}

function parseTypeScriptDiagnostics(lines: string[]) {
  const diagnostics: TypeScriptDiagnostic[] = [];
  for (const raw of lines) {
    const line = raw.replace(/\u001b\[[0-9;]*m/g, "").trim();
    const match = line.match(/^(.+)\(\d+,\d+\):\s+error\s+(TS\d+):\s+(.+)$/i);
    if (match)
      diagnostics.push({
        file: match[1].trim(),
        code: match[2].toUpperCase(),
        message: match[3].trim(),
      });
  }
  return diagnostics;
}

function packageIdentity(directory: string, diagnosticFile: string) {
  const root = path.resolve(directory);
  let physicalRoot = root;
  try {
    physicalRoot = fs.realpathSync.native(root);
  } catch {
    // Fall back to the configured project path when no physical alias exists.
  }
  let current = path.dirname(
    path.isAbsolute(diagnosticFile)
      ? path.resolve(diagnosticFile)
      : path.resolve(root, diagnosticFile),
  );
  let relative = path.relative(physicalRoot, current);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    const normalized = diagnosticFile.replace(/\\/g, "/");
    const marker = normalized.toLowerCase().indexOf("/node_modules/");
    if (marker < 0) return undefined;
    current = path.dirname(
      path.join(physicalRoot, normalized.slice(marker + 1)),
    );
    relative = path.relative(physicalRoot, current);
    if (relative.startsWith("..") || path.isAbsolute(relative))
      return undefined;
  }
  while (current !== physicalRoot) {
    const manifest = path.join(current, "package.json");
    if (fs.existsSync(manifest)) {
      try {
        const value = JSON.parse(fs.readFileSync(manifest, "utf8")) as {
          name?: string;
          version?: string;
        };
        if (value.name && value.version)
          return `${value.name}@${value.version}`;
      } catch {
        return undefined;
      }
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return undefined;
}

function installedTypeScriptVersion(directory: string) {
  try {
    const value = JSON.parse(
      fs.readFileSync(
        path.join(directory, "node_modules", "typescript", "package.json"),
        "utf8",
      ),
    ) as { version?: string };
    return value.version;
  } catch {
    return undefined;
  }
}

function projectRelativePath(directory: string, value: string) {
  const root = path.resolve(directory);
  let physicalRoot = root;
  try {
    physicalRoot = fs.realpathSync.native(root);
  } catch {
    // The configured root remains authoritative when no physical alias exists.
  }
  const normalized = value.trim().replace(/\\/g, "/");
  if (!path.isAbsolute(value) && !/^[a-z]:\//i.test(normalized))
    return normalized.replace(/^\.\//, "");
  const absolute = path.resolve(value);
  for (const candidateRoot of [root, physicalRoot]) {
    const relative = path.relative(candidateRoot, absolute);
    if (!relative.startsWith("..") && !path.isAbsolute(relative))
      return relative.replace(/\\/g, "/");
  }
  return undefined;
}

interface LintFailureReport {
  errors: number;
  files: string[];
}

interface TestCommandFailureReport {
  detail: string;
  summary: string;
  exitCode: number | null;
  completeJestSummary: boolean;
  failures: Array<{ file: string; reasons: string[] }>;
}

/** Engineering commands may legitimately take longer than ten minutes. */
export const ENGINEERING_COMMAND_TIMEOUT: number | null = null;

export function selectEngineeringScripts(input: {
  available: string[];
  deliveryLevel?: Plan["deliveryLevel"];
  workflowMode?: Task["workflowMode"];
  changedFiles: string[];
}) {
  const quick = input.workflowMode === "quick";
  const configurationChanged = input.changedFiles.some((file) =>
    [dependencyConfigPattern, lintConfigPattern, testConfigPattern].some(
      (pattern) => pattern.test(file.replace(/\\/g, "/")),
    ),
  );
  const full =
    !quick &&
    (!input.deliveryLevel ||
      input.deliveryLevel === "L3" ||
      configurationChanged);
  const candidates = quick
    ? ["test:change"]
    : full
      ? ["typecheck", "tsc", "lint:js", "test", "build"]
      : ["test:change"];
  const selected = candidates.filter((name) => input.available.includes(name));
  return {
    full,
    configurationChanged,
    scripts: selected.filter(
      (name) => name !== "tsc" || !selected.includes("typecheck"),
    ),
  };
}

function cleanCommandLine(value: string) {
  return value.replace(/\u001b\[[0-9;]*m/g, "").trimEnd();
}

function elapsedLabel(durationMs: number) {
  const seconds = Math.max(0, Math.round(durationMs / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${minutes}分${seconds % 60}秒`;
}

function isNonFatalBuildNotice(line: string) {
  return (
    /^Browserslist:/i.test(line) ||
    /^(?:npx|pnpm\s+dlx)\s+.*browserslist/i.test(line) ||
    /^Why you should do it regularly:/i.test(line) ||
    /^\[BABEL\]\s+Note:/i.test(line) ||
    /^\[info\]\s+\[webpackbar\]/i.test(line) ||
    /^(?:i\s+)?Compiling Webpack$/i.test(line) ||
    /^info\s+-\s+Memory Usage:/i.test(line)
  );
}

export function engineeringCommandFailureReport(input: {
  script: string;
  directory: string;
  changedFiles: string[];
  lines: string[];
  error: unknown;
}): TestCommandFailureReport {
  const allLines = input.lines.map(cleanCommandLine);
  let summaryStart = -1;
  for (let index = allLines.length - 1; index >= 0; index--)
    if (/Summary of all failing tests/i.test(allLines[index])) {
      summaryStart = index;
      break;
    }
  const lines = summaryStart >= 0 ? allLines.slice(summaryStart + 1) : allLines;
  const suites = lines
    .find((line) => /^Test Suites:/i.test(line.trim()))
    ?.match(/(\d+)\s+failed.*?(\d+)\s+passed.*?(\d+)\s+total/i);
  const tests = lines
    .find((line) => /^Tests:/i.test(line.trim()))
    ?.match(/(\d+)\s+failed.*?(\d+)\s+passed.*?(\d+)\s+total/i);
  const failedFiles: Array<{
    file: string;
    tests: number;
    suiteFailed: boolean;
    reasons: string[];
  }> = [];
  let current: (typeof failedFiles)[number] | undefined;
  for (const raw of lines) {
    const line = raw.trim();
    const failed = line.match(/^FAIL\s+(.+?)(?:\s+\([\d.]+\s*s\))?$/i);
    if (failed) {
      current = {
        file:
          projectRelativePath(input.directory, failed[1].trim()) ??
          failed[1].trim().replace(/\\/g, "/"),
        tests: 0,
        suiteFailed: false,
        reasons: [],
      };
      failedFiles.push(current);
      continue;
    }
    if (!current) continue;
    const test = line.match(/^●\s+(.+)$/);
    if (test) {
      if (/test suite failed to run/i.test(test[1])) current.suiteFailed = true;
      else current.tests++;
      continue;
    }
    if (
      /^(?:TypeError|ReferenceError|SyntaxError|RangeError|Error):\s+.+/i.test(
        line,
      ) &&
      current.reasons.length < 2 &&
      !current.reasons.includes(line)
    )
      current.reasons.push(line);
  }
  const exitCode =
    input.error instanceof ProcessExecutionError ? input.error.exitCode : null;
  if (
    input.error instanceof ProcessExecutionError &&
    input.error.reason === "TOTAL_TIMEOUT"
  ) {
    const elapsed = elapsedLabel(input.error.durationMs);
    return {
      detail: [
        `npm run ${input.script} 在执行 ${elapsed} 后被 Studio 的总时限终止。`,
        "这表示 Studio 停止了仍在运行的命令，不代表最后一条日志是失败根因。代码和已完成检查均已保留。",
      ].join("\n"),
      summary: `npm run ${input.script} 执行超时（${elapsed}）`,
      exitCode: null,
      completeJestSummary: false,
      failures: [],
    };
  }
  if (failedFiles.length || suites || tests) {
    const failedSuiteCount = suites ? Number(suites[1]) : failedFiles.length;
    const passedSuiteCount = suites ? Number(suites[2]) : undefined;
    const failedTestCount = tests
      ? Number(tests[1])
      : failedFiles.reduce((total, item) => total + item.tests, 0);
    const passedTestCount = tests ? Number(tests[2]) : undefined;
    const changed = new Set(
      input.changedFiles.map((file) => file.replace(/\\/g, "/").toLowerCase()),
    );
    const directlyChanged = failedFiles.filter((item) =>
      changed.has(item.file.toLowerCase()),
    );
    const result = [
      `npm run ${input.script} 执行失败：${failedSuiteCount} 个测试套件、${failedTestCount} 条用例未通过` +
        (passedSuiteCount !== undefined && passedTestCount !== undefined
          ? `；另有 ${passedSuiteCount} 个套件、${passedTestCount} 条用例通过。`
          : "。"),
      "失败文件与首要原因：",
      ...failedFiles.slice(0, 12).map((item) => {
        const amount = item.suiteFailed
          ? "套件启动失败"
          : item.tests
            ? `${item.tests} 条失败`
            : "存在失败";
        return `- ${item.file}（${amount}）：${item.reasons.join("；") || "请展开原始日志查看该套件的首条断言"}`;
      }),
      directlyChanged.length
        ? `范围判断：其中 ${directlyChanged.length} 个失败文件被本次任务直接修改，应优先按失败断言修复并重测。`
        : "范围判断：以上失败文件均未被本次任务直接修改。这不等于可以直接忽略，仍可能是共享模块、配置或运行环境引发的回归；应先对照任务开始前的同提交基线。",
      "处理建议：若基线通过，点击“修复并重测”处理本次回归；若同一提交在任务开始前也失败，应保留为历史测试问题后继续验证本次定向用例。无需补充需求描述，也不要因这次失败盲目升级 TypeScript。",
    ];
    return {
      detail: result.join("\n"),
      summary: `${failedSuiteCount} 个测试套件、${failedTestCount} 条用例失败；${failedFiles.map((item) => item.file).join("、")}`,
      exitCode,
      completeJestSummary: Boolean(suites && tests),
      failures: failedFiles.map((item) => ({
        file: item.file,
        reasons: item.reasons,
      })),
    };
  }
  const relevant = allLines
    .map((line) => line.trim())
    .filter(
      (line) =>
        line &&
        !/^at\s+/i.test(line) &&
        !/^node\.js\s+v\d+/i.test(line) &&
        !/^npm (?:warn|notice)/i.test(line) &&
        !isNonFatalBuildNotice(line) &&
        /(?:\b(?:error|failed|failure|fatal|exception|cannot|unable|not found|killed)\b|TS\d{4}|MODULE_NOT_FOUND|ELIFECYCLE|ENOMEM|heap out of memory)/i.test(
          line,
        ),
    )
    .slice(-8);
  const reason = relevant.length
    ? relevant.join("\n")
    : "命令异常退出，但日志中没有发现明确的错误诊断。最后输出仅包含普通进度或非致命警告，请查看原始日志或重试；不要把 Browserslist、Babel 优化提示当作失败根因。";
  return {
    detail: `npm run ${input.script} 执行失败${exitCode === null ? "" : `（退出码 ${exitCode}）`}。\n关键输出：\n${reason}`,
    summary:
      relevant.at(-1) ??
      `npm run ${input.script} 异常退出，未捕获到明确错误`,
    exitCode,
    completeJestSummary: false,
    failures: [],
  };
}

function hasFocusedRegressionProof(task: Task) {
  return [...(task.runs ?? [])]
    .reverse()
    .some(
      (run) =>
        run.stage === "development" &&
        run.status === "passed" &&
        run.checks.some(
          (check) =>
            check.state === "passed" &&
            check.purpose === "regression" &&
            check.evidence?.some(
              (evidence) =>
                evidence.kind === "command" && evidence.exitCode === 0,
            ),
        ),
    );
}

function unrelatedTestInfrastructureAdvisory(input: {
  script: string;
  changedFiles: string[];
  error: unknown;
  report: TestCommandFailureReport;
  focusedRegressionPassed: boolean;
}) {
  if (
    !/^test$/i.test(input.script) ||
    !(input.error instanceof ProcessExecutionError) ||
    !input.error.exitCode ||
    !input.report.completeJestSummary ||
    !input.report.failures.length ||
    !input.focusedRegressionPassed
  )
    return undefined;
  const changed = new Set(
    input.changedFiles.map((file) => file.replace(/\\/g, "/").toLowerCase()),
  );
  if (
    [...changed].some((file) => testConfigPattern.test(file)) ||
    input.report.failures.some((failure) =>
      changed.has(failure.file.toLowerCase()),
    )
  )
    return undefined;
  const infrastructureFailure =
    /mock\w*\.[\w$]+ is not a function|React is not defined|Cannot transform the imported binding|Jest encountered an unexpected token|Test suite failed to run/i;
  if (
    input.report.failures.some(
      (failure) =>
        !failure.reasons.length ||
        failure.reasons.some((reason) => !infrastructureFailure.test(reason)),
    )
  )
    return undefined;
  const files = input.report.failures.map((failure) => failure.file);
  return {
    detail:
      `全仓范围外测试环境告警（不阻断本次定向验证）：${input.report.detail}\n` +
      "本次需求已有命令成功的聚焦回归证据；上述失败全部位于本次未修改的测试文件，原因均为 Mock、React 运行时或 Jest 转换环境问题，并非当前需求断言失败。" +
      "Studio 将继续执行批准的自动化用例，同时保留这些全仓问题供单独治理；如果后续定向用例失败，仍会阻断交付。",
    summary: `全量 npm run test 的 ${files.length} 个范围外测试文件存在测试环境问题：${files.join("、")}`,
    exitCode: input.error.exitCode,
  };
}

function parseLintFailure(directory: string, lines: string[]) {
  let currentFile: string | undefined;
  let errorCount = 0;
  let summaryCount: number | undefined;
  let unscopedError = false;
  const files = new Set<string>();
  for (const raw of lines) {
    const line = raw.replace(/\u001b\[[0-9;]*m/g, "").trimEnd();
    const trimmed = line.trim();
    const directSummary = trimmed.match(/^(\d+)\s+errors?$/i);
    const standardSummary = trimmed.match(
      /^✖\s+\d+\s+problems?\s+\((\d+)\s+errors?,\s*\d+\s+warnings?\)$/i,
    );
    if (directSummary || standardSummary) {
      summaryCount = Number((directSummary ?? standardSummary)![1]);
      continue;
    }
    const fileHeader = trimmed.match(
      /^(.+\.(?:[cm]?[jt]sx?|vue|svelte))(?::\d+:\d+)?$/i,
    );
    if (fileHeader) {
      currentFile = projectRelativePath(directory, fileHeader[1]);
      continue;
    }
    const friendlyError = /^\s*[✖x]\s+\d+:\d+\s+/i.test(line);
    const standardError = /^\s*\d+:\d+\s+error\s+/i.test(line);
    if (!friendlyError && !standardError) continue;
    errorCount++;
    if (currentFile) files.add(currentFile);
    else unscopedError = true;
  }
  if (
    unscopedError ||
    !errorCount ||
    summaryCount !== errorCount ||
    !files.size
  )
    return undefined;
  return {
    errors: errorCount,
    files: [...files].sort(),
  } satisfies LintFailureReport;
}

export function dependencyTypeScriptAdvisory(input: {
  script: string;
  directory: string;
  changedFiles: string[];
  lines: string[];
  error: unknown;
}) {
  if (
    !/^(?:tsc|typecheck)$/i.test(input.script) ||
    !(input.error instanceof ProcessExecutionError) ||
    !input.error.exitCode ||
    input.changedFiles.some((file) => {
      const normalized = file.replace(/\\/g, "/");
      return (
        !/(?:^|\/)node_modules\//i.test(normalized) &&
        dependencyConfigPattern.test(normalized)
      );
    })
  )
    return undefined;
  const diagnostics = parseTypeScriptDiagnostics(input.lines);
  if (
    !diagnostics.length ||
    diagnostics.some(
      (diagnostic) =>
        !typeScriptParserCodes.has(diagnostic.code) ||
        !/(?:^|[\\/])node_modules[\\/]/i.test(diagnostic.file),
    )
  )
    return undefined;
  const first = diagnostics[0];
  const compiler = installedTypeScriptVersion(input.directory);
  const dependency = packageIdentity(input.directory, first.file);
  const subject = dependency ? `依赖 ${dependency}` : "node_modules 依赖声明";
  const compilerText = compiler ? `TypeScript ${compiler}` : "当前 TypeScript";
  return {
    detail:
      `外部依赖兼容告警（不阻断本次功能验证）：项目 ${compilerText} 无法解析${subject}。` +
      `首条诊断：${first.code} ${first.message}（${first.file}）。` +
      "本次任务未修改 package.json、锁文件或 tsconfig，且语法诊断全部来自 node_modules；Studio 将其作为任务基线中的依赖环境问题保留，需求对应的定向测试仍须通过。" +
      "Studio 不会在当前功能任务中静默升级依赖，因为这会改变锁文件、全仓类型检查和构建结果。若它确实阻断本次改动，应先列出 TypeScript、相关类型包及受影响页面或插件，再经确认后升级并完整回归；也可将该类型依赖固定到与当前编译器兼容的版本。",
    summary: `${compilerText} 无法解析${subject}；${diagnostics.length} 条诊断均位于 node_modules`,
    exitCode: input.error.exitCode,
  };
}

export function historicalLintAdvisory(input: {
  script: string;
  directory: string;
  changedFiles: string[];
  lines: string[];
  error: unknown;
}) {
  if (
    !/^lint(?::js)?$/i.test(input.script) ||
    !(input.error instanceof ProcessExecutionError) ||
    !input.error.exitCode
  )
    return undefined;
  const changed = new Set(
    input.changedFiles.map((file) => file.replace(/\\/g, "/").toLowerCase()),
  );
  if (
    [...changed].some(
      (file) =>
        !/(?:^|\/)node_modules\//i.test(file) && lintConfigPattern.test(file),
    )
  )
    return undefined;
  const report = parseLintFailure(input.directory, input.lines);
  if (
    !report ||
    report.files.some(
      (file) =>
        changed.has(file.toLowerCase()) ||
        !fs.existsSync(path.resolve(input.directory, file)),
    )
  )
    return undefined;
  return {
    detail:
      `全仓库历史 ESLint 告警（不阻断本次功能验证）：${report.errors} 条 ESLint 错误全部位于本次任务未修改的 ${report.files.length} 个文件。` +
      `涉及文件：${report.files.join("、")}。` +
      "Studio 已完整核对错误数量与文件归属；本次修改文件仍须通过定向检查和需求测试。后续可另建代码治理任务处理这些历史错误。",
    summary: `${report.errors} 条 ESLint 错误全部位于任务范围外的 ${report.files.length} 个文件`,
    exitCode: input.error.exitCode,
  };
}

function userBrowserCases(plan: Plan) {
  return plan.testCases.filter(
    (test) => requiredTestBrowsers({ ...plan, testCases: [test] }).length > 0,
  );
}

function userBrowserCheck(test: TestCase): CheckResult {
  return {
    name: `用户验证 · ${test.id} · ${test.title}`,
    purpose: "manual",
    state: "unexecuted",
    detail: `请在常用浏览器中按步骤自行验证：${test.steps.join("；")}。预期：${test.expected}。无需打开 Studio 专用浏览器或重新登录。`,
    covers: test.covers,
    verifies: test.verifies,
  };
}
export interface TestHost {
  validateBrowserCheck?(task: Task, check: CheckResult): void;
  prepareBrowser?(task: Task, signal: AbortSignal): Promise<void>;
  workflow: WorkflowEngine;
  settings(): Settings;
  assertSnapshot(task: Task): Promise<RepositoryInfo>;
  workspaceFileState(task: Task): Promise<Record<string, string>>;
  sourceSnapshot(task: Task): Promise<string>;
  planHash(task: Task): string;
  contextHash(task: Task): string;
  browserContextHash?(task: Task): string;
  context(task: Task): string;
  agent(
    task: Task,
    stage: Stage,
    prompt: string,
    schema: unknown,
    signal: AbortSignal,
  ): Promise<unknown>;
  checkpoint<T>(
    task: Task,
    id: string,
    label: string,
    category: FailureCategory,
    signal: AbortSignal,
    key: string,
    work: () => Promise<T>,
    options?: { reuse?: boolean },
  ): Promise<T>;
  log(
    task: Task,
    stage: Stage,
    message: string,
    level?: "info" | "error" | "success",
  ): void;
  publish(task: Task): unknown;
  safe(message: string): string;
}
export interface TestProvider {
  verify(task: Task, signal: AbortSignal): Promise<void>;
}
export class SkillTestProvider implements TestProvider {
  constructor(private host: TestHost) {}
  async verify(task: Task, signal: AbortSignal) {
    task.stage = "test";
    task.status = "testing";
    const info = await this.host.checkpoint(
      task,
      "test:environment",
      "测试环境与执行身份",
      "environment",
      signal,
      fingerprint(task.snapshot),
      async () => {
        const info = await this.host.assertSnapshot(task);
        if (!fs.existsSync(this.host.settings().agent.testSkill))
          throw new ProviderFailure(
            "environment",
            "TEST_SKILL_MISSING",
            "自动化测试 Skill 文件不存在，请先配置",
          );
        return info;
      },
      { reuse: false },
    );
    const settings = this.host.settings();
    if (!fs.existsSync(settings.agent.testSkill))
      throw new Error("自动化测试 Skill 文件不存在，请先配置");
    const beforeTestState = await this.host.workspaceFileState(task);
    let failure: unknown;
    try {
      await this.verifyFrozen(task, signal, info, settings, beforeTestState);
    } catch (error) {
      failure = error;
      throw error;
    } finally {
      // A cancelled signal must not suppress the read-only safety audit.
      const boundary = task.activity?.checkpointId ?? "测试退出";
      try {
        await this.host.checkpoint(
          task,
          "test:policy",
          "测试范围与证据硬闸",
          "policy",
          new AbortController().signal,
          fingerprint("test-scope-v2", beforeTestState),
          async () => {
            await this.assertScope(task, beforeTestState, boundary);
            return task.gateReviews?.evidence ?? [];
          },
          { reuse: false },
        );
      } catch (error) {
        delete task.testExecution;
        this.host.workflow.invalidate(
          task,
          ["test:command", "test:agent", "test:case"],
          "测试期间源码发生变化或范围审查未完成，已有测试结果不能继续复用",
        );
        if (failure)
          this.host.log(
            task,
            "test",
            `原始执行失败：${this.host.safe(String(failure))}；同时发现测试范围或证据审查问题。`,
            "error",
          );
        this.host.publish(task);
        throw error;
      }
    }
    const manualCount = userBrowserCases(task.snapshot!.plan).length;
    this.host.log(
      task,
      "test",
      manualCount
        ? `可自动执行的检查已通过；${manualCount} 项页面流程等待用户在常用浏览器中自行验证。`
        : "本次必要检查已通过。",
      "success",
    );
  }
  private async assertScope(
    task: Task,
    before: Record<string, string>,
    boundary: string,
  ) {
    assertTestScope(
      task,
      before,
      await this.host.workspaceFileState(task),
      boundary,
    );
  }
  private async verifyFrozen(
    task: Task,
    signal: AbortSignal,
    info: RepositoryInfo,
    settings: Settings,
    beforeTestState: Record<string, string>,
  ) {
    const project = task.snapshot!.project;
    const manualCases = userBrowserCases(task.snapshot!.plan);
    const manualIds = new Set(manualCases.map((test) => test.id));
    const automatedCases = task.snapshot!.plan.testCases.filter(
      (test) => !manualIds.has(test.id),
    );
    const sourceSnapshot = await this.host.sourceSnapshot(task);
    const planHash = this.host.planHash(task);
    const skillHash = createHash("sha256")
      .update(fs.readFileSync(settings.agent.testSkill))
      .digest("hex");
    const runtime = settings.projects.find((p) => p.id === task.projectId);
    const contextHash = fingerprint(
      "test-provider-v2",
      task.workflowMode === "quick",
      this.host.contextHash(task),
      runtime?.startScript,
      runtime?.targetUrl,
      process.version,
      settings.agent.command,
    );
    const executionContext = contextHash;
    const changedFiles = (
      await changedFilesSince(project.directory, task.snapshot!.baseCommit)
    ).map((file) => file.path);
    task.testRequest = {
      contractVersion: 1,
      verificationMode: "orchestrated",
      projectId: project.id,
      sourceSnapshot,
      planHash,
      requirements: task.snapshot!.plan.requirements ?? [],
      planSteps: task.snapshot!.plan.planSteps ?? [],
      testCases: task.snapshot!.plan.testCases,
      changedFiles,
      profile: "change",
    };
    const reusableExecution = task.testExecution;
    const browserProofValid = (check: CheckResult) => {
      try {
        this.host.validateBrowserCheck?.(task, check);
        return true;
      } catch {
        return false;
      }
    };
    if (
      reusableExecution &&
      canReuseTestExecution(reusableExecution, {
        sourceSnapshot,
        planHash,
        skillHash,
        contextHash: executionContext,
      }) &&
      task.snapshot!.plan.testCases.length > 0 &&
      automatedCases.every((c) =>
        reusableExecution.checks.some(
          (check) =>
            check.name === `Skill · ${c.id}` &&
            check.state === "passed" &&
            browserProofValid({ ...check, name: c.id }),
        ),
      ) &&
      validateEvidence(
        reusableExecution.checks
          .filter((c) => c.name.startsWith("Skill · "))
          .map((c) => ({ ...c, name: c.name.slice(8) })),
        project.directory,
        new Set(
          automatedCases.filter((c) => c.priority !== "P2").map((c) => c.id),
        ),
      ).every((c) => c.state === "passed")
    ) {
      reusableExecution.reused = true;
      task.checks = structuredClone(reusableExecution.checks);
      task.gateReviews = {
        ...(task.gateReviews ?? {}),
        evidence: structuredClone(reusableExecution.evidenceChecks),
      };
      this.host.log(
        task,
        "test",
        "代码快照、计划和测试 Skill 均未变化，复用已有测试结果。",
        "success",
      );
      this.host.publish(task);
      return;
    }
    // An earlier envelope is not a verdict for a new/failed verification attempt.
    delete task.testExecution;
    task.checks = [];
    this.host.publish(task);
    // Avoid scripts such as lint:prettier that implicitly rewrite the whole repository.
    const quick = task.workflowMode === "quick";
    const selection = selectEngineeringScripts({
      available: info.scripts,
      deliveryLevel: task.snapshot!.plan.deliveryLevel,
      workflowMode: task.workflowMode,
      changedFiles,
    });
    const unique = selection.scripts;
    if (!selection.full)
      this.host.log(
        task,
        "test",
        "定向验证：仅运行本次用例和已配置的 test:change；不重复运行全仓测试或生产构建。L3、依赖或工程配置变化时才执行全量命令。",
        "info",
      );
    if (!unique.length && selection.full) {
      task.checks.push({
        name: "工程验证命令",
        state: "blocked",
        detail:
          "未发现 typecheck / tsc / lint:js / test / build，请补充项目测试脚本",
      });
      this.host.publish(task);
      throw new ProviderFailure(
        "environment",
        "TEST_COMMAND_MISSING",
        "未发现可执行的工程验证脚本",
      );
    }
    const caseKey = fingerprint(
      sourceSnapshot,
      planHash,
      skillHash,
      contextHash,
      process.platform,
    );
    // Source-only engineering commands must not be invalidated by plan wording,
    // supplements, browser identity or test-Skill changes.
    const engineeringKey = fingerprint(
      "engineering-command-v3",
      sourceSnapshot,
      process.platform,
      process.version,
      settings.agent.command,
    );
    for (const script of unique) {
      this.host.log(task, "test", `执行 npm run ${script}`);
      let failureReport: TestCommandFailureReport | undefined;
      try {
        const commandResult = await this.host.checkpoint(
          task,
          `test:command:${script}`,
          `工程检查 · ${script}`,
          "test",
          signal,
          fingerprint(engineeringKey, script),
          async () => {
            const lines: string[] = [];
            let advisory: ReturnType<typeof dependencyTypeScriptAdvisory>;
            try {
              await runCommand(
                resolveCommand("npm", settings.agent.command),
                ["run", script],
                {
                  cwd: project.directory,
                  signal,
                  env: { CI: "true", BROWSER: "none" },
                  timeout: ENGINEERING_COMMAND_TIMEOUT,
                  // stderr is a stream, not a verdict (Jest prints passing summaries there).
                  onLine: (line) => {
                    lines.push(line);
                    if (lines.length > 2_000) lines.shift();
                    this.host.log(task, "test", line, "info");
                  },
                },
              );
            } catch (error) {
              const advisoryInput = {
                script,
                directory: project.directory,
                changedFiles,
                lines,
                error,
              };
              failureReport = engineeringCommandFailureReport(advisoryInput);
              advisory =
                dependencyTypeScriptAdvisory(advisoryInput) ??
                historicalLintAdvisory(advisoryInput) ??
                unrelatedTestInfrastructureAdvisory({
                  script,
                  changedFiles,
                  error,
                  report: failureReport,
                  focusedRegressionPassed: hasFocusedRegressionProof(task),
                });
              if (!advisory) {
                throw new ProviderFailure(
                  "test",
                  "TEST_COMMAND_FAILED",
                  failureReport.detail,
                );
              }
              failureReport = undefined;
              this.host.log(task, "test", advisory.detail, "info");
            }
            await this.assertScope(
              task,
              beforeTestState,
              `工程检查 npm run ${script}`,
            );
            return {
              command: `npm run ${script}`,
              exitCode: advisory?.exitCode ?? 0,
              advisory,
              sourceSnapshot,
              planHash,
              skillHash,
              completedAt: new Date().toISOString(),
            };
          },
        );
        task.checks.push(
          commandResult.advisory
            ? {
                name: `npm run ${script}`,
                state: "failed",
                purpose: "quality",
                disposition: "historical-advisory",
                detail: commandResult.advisory.detail,
                evidence: [
                  {
                    kind: "command",
                    command: `npm run ${script}`,
                    exitCode: commandResult.advisory.exitCode,
                    summary: commandResult.advisory.summary,
                  },
                ],
              }
            : {
                name: `npm run ${script}`,
                state: "passed",
                detail:
                  "命令退出码 0；输出见本次测试日志，命令身份见对应检查点",
              },
        );
      } catch (error) {
        task.checks.push({
          name: `npm run ${script}`,
          state: "failed",
          detail: failureReport?.detail ?? this.host.safe(String(error)),
          ...(failureReport
            ? {
                evidence: [
                  {
                    kind: "command" as const,
                    command: `npm run ${script}`,
                    ...(failureReport.exitCode === null
                      ? {}
                      : { exitCode: failureReport.exitCode }),
                    summary: failureReport.summary,
                  },
                ],
              }
            : {}),
        });
        this.host.publish(task);
        throw error;
      }
      this.host.publish(task);
    }
    const strictEvidence = new Set(
      automatedCases.filter((c) => c.priority !== "P2").map((c) => c.id),
    );
    const approved = automatedCases;
    const valid = new Map<string, CheckResult>();
    for (const c of approved) {
      const previous = this.host.workflow.cached<CheckResult>(
        task,
        `test:case:${c.id}`,
        caseKey,
      );
      if (
        previous &&
        browserProofValid(previous) &&
        validateEvidence([previous], project.directory, strictEvidence).every(
          (g) => g.state === "passed",
        )
      )
        valid.set(c.id, previous);
      else if (previous)
        this.host.workflow.invalidate(
          task,
          [`test:case:${c.id}`],
          "用例证据缺失或已改变，需重新验证",
        );
    }
    const pending = approved.filter((c) => !valid.has(c.id));
    let generated: CheckResult[] = [];
    if (pending.length) {
      const report = await this.host.checkpoint(
        task,
        "test:agent",
        "测试 Provider 执行待验证用例",
        "agent",
        signal,
        fingerprint(
          caseKey,
          pending.map((c) => c.id),
        ),
        async () =>
          resultSchema.parse(
            await this.host.agent(
              task,
              "test",
              this.host.context(task) +
                (quick
                  ? "\nL1 targeted verification only: no full test/build, dependency or browser installation. Use focused source assertions or relevant existing tests. Do not expand the approved cases. If actual browser verification is required but unavailable, report blocked, not passed.\n"
                  : "") +
                `User requested automated testing intervention. Read and follow the skill at ${settings.agent.testSkill}. Frozen TestRequest V1 (only pending cases included):\n${JSON.stringify({ ...task.testRequest, testCases: pending })}\nVerify only the listed pending cases, once, with independent evidence. Previously passed cases have already been checked by Studio; do not repeat them. Do not change business implementation, commit, push or deploy. You may add targeted test files and local evidence only. Missing browser/auth/environment means blocked/unexecuted, never passed. Checks MUST contain an entry for every listed case; name MUST equal exact case id. P0/P1 passed checks MUST include structured evidence.`,
              resultJsonSchema,
              signal,
            ),
          ),
        { reuse: false },
      );
      await this.assertScope(task, beforeTestState, "测试 Agent 返回");
      this.host.log(task, "test", report.summary);
      generated = report.checks;
    }
    let firstFailure: unknown;
    for (const c of approved) {
      try {
        const check = await this.host.checkpoint(
          task,
          `test:case:${c.id}`,
          `用例 · ${c.title}`,
          "test",
          signal,
          caseKey,
          async () => {
            const check =
              valid.get(c.id) ?? generated.find((r) => r.name === c.id);
            if (!check || !check.detail.trim())
              throw new ProviderFailure(
                "test",
                "CASE_MISSING",
                `测试用例覆盖不完整：${c.id}`,
              );
            if (check.state === "blocked" || check.state === "unexecuted")
              throw new ProviderFailure(
                "test",
                "TEST_INCOMPLETE",
                `验证未完成（不是业务断言失败）：${c.id}: ${check.detail}`,
              );
            if (check.state !== "passed")
              throw new ProviderFailure(
                "test",
                "CASE_FAILED",
                `${c.id}: ${check.detail}`,
              );
            this.host.validateBrowserCheck?.(task, check);
            const gates = validateEvidence(
              [check],
              project.directory,
              strictEvidence,
            );
            if (gates.some((g) => g.state !== "passed"))
              throw new ProviderFailure(
                "test",
                "EVIDENCE_INVALID",
                gates.map((g) => g.detail).join("; "),
              );
            check.evidence = check.evidence?.map((item) =>
              item.path && !item.sha256
                ? {
                    ...item,
                    sha256: createHash("sha256")
                      .update(
                        fs.readFileSync(
                          path.resolve(project.directory, item.path),
                        ),
                      )
                      .digest("hex"),
                  }
                : item,
            );
            return check;
          },
        );
        task.checks.push({ ...check, name: `Skill · ${check.name}` });
      } catch (error) {
        if (signal.aborted) throw error;
        // A confirmed mismatch takes precedence over a missing prerequisite.
        if (
          !firstFailure ||
          (firstFailure instanceof ProviderFailure &&
            firstFailure.code === "TEST_INCOMPLETE" &&
            (!(error instanceof ProviderFailure) ||
              error.code !== "TEST_INCOMPLETE"))
        )
          firstFailure = error;
        const check = generated.find((r) => r.name === c.id);
        task.checks.push({
          ...check,
          name: check ? `Skill · ${c.id}` : c.id,
          state:
            check?.state === "passed" ? "blocked" : (check?.state ?? "blocked"),
          detail: check?.detail ?? String(error),
        });
      }
      this.host.publish(task);
    }
    task.checks.push(...manualCases.map(userBrowserCheck));
    this.host.publish(task);
    const evidenceChecks = validateEvidence(
      task.checks
        .filter((c) => c.name.startsWith("Skill · "))
        .map((c) => ({ ...c, name: c.name.slice(8) })),
      project.directory,
      strictEvidence,
    );
    task.gateReviews = { ...task.gateReviews, evidence: evidenceChecks };
    this.host.publish(task);
    if (firstFailure) throw firstFailure;
    const finalSourceSnapshot = await this.host.sourceSnapshot(task);
    task.testExecution = {
      contractVersion: 1,
      provider: settings.agent.testSkill.toLowerCase().includes("test-engineer")
        ? "test-engineer"
        : "frontend-test",
      runId: randomUUID(),
      sourceSnapshot: finalSourceSnapshot,
      planHash,
      skillHash,
      contextHash: executionContext,
      completedAt: new Date().toISOString(),
      reused: false,
      checks: structuredClone(task.checks),
      evidenceChecks: structuredClone(evidenceChecks),
      conclusion: "VERIFIED",
    };
  }
}
