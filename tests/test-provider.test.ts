import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import type { Task } from "../src/shared/contracts";
import {
  ENGINEERING_COMMAND_TIMEOUT,
  engineeringCommandFailureReport,
  selectEngineeringScripts,
  SkillTestProvider,
  type TestHost,
} from "../src/main/providers/test";
import { WorkflowEngine } from "../src/main/workflow/engine";
import { EvidenceStore } from "../src/main/evidence";
import { initialSettings } from "../src/main/store";
import { ProcessExecutionError } from "../src/main/process";

jest.setTimeout(30000);
let directory: string;
let task: Task;
let host: TestHost;
let logs: { message: string; level?: string }[];
let scripts: string[];
let controller: AbortController;
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");

test("engineering commands have no Studio total deadline", () => {
  expect(ENGINEERING_COMMAND_TIMEOUT).toBeNull();
});

test("L2 runs focused checks while L3 and configuration changes keep the full suite", () => {
  const available = ["typecheck", "lint:js", "test:change", "test", "build"];
  expect(
    selectEngineeringScripts({
      available,
      deliveryLevel: "L2",
      workflowMode: "standard",
      changedFiles: ["src/page.tsx"],
    }),
  ).toMatchObject({ full: false, scripts: ["test:change"] });
  expect(
    selectEngineeringScripts({
      available,
      deliveryLevel: "L3",
      workflowMode: "standard",
      changedFiles: ["src/page.tsx"],
    }).scripts,
  ).toEqual(["typecheck", "lint:js", "test", "build"]);
  expect(
    selectEngineeringScripts({
      available,
      deliveryLevel: "L2",
      workflowMode: "standard",
      changedFiles: ["package.json"],
    }).full,
  ).toBe(true);
});

test("a Studio timeout is reported as the cause instead of a trailing Browserslist warning", () => {
  const report = engineeringCommandFailureReport({
    script: "build",
    directory: "C:/project",
    changedFiles: [],
    lines: [
      "Browserslist: caniuse-lite is outdated. Please run:",
      "npx browserslist@latest --update-db",
      "Why you should do it regularly: https://github.com/browserslist/browserslist#browsers-data-updating",
    ],
    error: new ProcessExecutionError(
      "TOTAL_TIMEOUT",
      "命令执行超时",
      1,
      "2026-11-05T00:10:00Z",
      605_000,
    ),
  });

  expect(report.detail).toContain("被 Studio 的总时限终止");
  expect(report.detail).toContain("10分5秒");
  expect(report.summary).toContain("执行超时");
  expect(report.summary).not.toContain("browserslist");
});

test("non-fatal build warnings are not invented as an abnormal-exit root cause", () => {
  const report = engineeringCommandFailureReport({
    script: "build",
    directory: "C:/project",
    changedFiles: [],
    lines: [
      "Browserslist: caniuse-lite is outdated. Please run:",
      "Why you should do it regularly: https://github.com/browserslist/update-db#readme",
      "[BABEL] Note: The code generator has deoptimised the styling of lodash.js",
    ],
    error: new ProcessExecutionError(
      "ABNORMAL_EXIT",
      "命令退出码 1",
      1,
    ),
  });

  expect(report.detail).toContain("日志中没有发现明确的错误诊断");
  expect(report.summary).not.toMatch(/Browserslist|BABEL/i);
});
const git = (...args: string[]) =>
  execFileSync("git", args, {
    cwd: directory,
    windowsHide: true,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
function configure(scriptNames: string[], body = "") {
  scripts = scriptNames;
  fs.writeFileSync(path.join(directory, "runner.cjs"), body);
  fs.writeFileSync(
    path.join(directory, "package.json"),
    JSON.stringify({
      name: "studio-test-fixture",
      version: "1.0.0",
      scripts: Object.fromEntries(
        scripts.map((name) => [name, `node runner.cjs ${name}`]),
      ),
    }),
  );
  git("add", ".");
  git(
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=fixture@example.invalid",
    "commit",
    "--allow-empty",
    "-m",
    "fixture scripts",
  );
  task.snapshot!.baseCommit = git("rev-parse", "HEAD");
}
function configureDependencyTypeScriptFailure() {
  configure(
    ["tsc"],
    `console.log(process.cwd().replace(/\\\\/g,'/')+'/node_modules/.pnpm/@types+d3-dispatch@3.0.7/node_modules/@types/d3-dispatch/index.d.ts(91,5): error TS1139: Type parameter declaration expected.');process.exitCode=2;`,
  );
  fs.mkdirSync(path.join(directory, "node_modules", "typescript"), {
    recursive: true,
  });
  fs.writeFileSync(
    path.join(directory, "node_modules", "typescript", "package.json"),
    JSON.stringify({ name: "typescript", version: "4.9.5" }),
  );
  const dependency = path.join(
    directory,
    "node_modules",
    ".pnpm",
    "@types+d3-dispatch@3.0.7",
    "node_modules",
    "@types",
    "d3-dispatch",
  );
  fs.mkdirSync(dependency, { recursive: true });
  fs.writeFileSync(
    path.join(dependency, "package.json"),
    JSON.stringify({ name: "@types/d3-dispatch", version: "3.0.7" }),
  );
}
function configureHistoricalLintFailure(summary = 1) {
  fs.mkdirSync(path.join(directory, "src"), { recursive: true });
  fs.writeFileSync(path.join(directory, "src", "legacy.ts"), "legacy();\n");
  configure(
    ["lint:js"],
    `console.log('src\\\\legacy.ts:4:2');console.log('  ✖   4:2   Legacy lint finding   no-unused-vars');console.log('');console.log('  ${summary} errors');process.exitCode=1;`,
  );
}
beforeEach(() => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), "studio-provider-test-"));
  git("init", "--initial-branch=main");
  fs.writeFileSync(path.join(directory, "business.js"), "original");
  fs.writeFileSync(
    path.join(directory, "SKILL.md"),
    "Disposable testing skill",
  );
  controller = new AbortController();
  task = {
    id: "fixture",
    projectId: "fixture",
    status: "waiting-review",
    checks: [],
    logs: [],
    autoTest: false,
    title: "Fixture",
    description: "Targeted change",
    kind: "text",
    size: "small",
    assetIds: [],
    assets: [],
    branch: { mode: "existing", base: "main", name: "main", version: "" },
    createdAt: "2026-10-19T00:00:00Z",
    updatedAt: "2026-10-19T00:00:00Z",
    planRevision: 1,
    snapshot: {
      baseCommit: "",
      project: {
        id: "fixture",
        name: "Fixture",
        directory,
        repository: "",
        auth: "system",
        username: "",
        startScript: "",
        targetUrl: "",
        defaultBranchMode: "existing",
      },
      branch: { mode: "existing", base: "main", name: "main", version: "" },
      description: "Targeted change",
      assetHashes: [],
      at: "2026-10-19T00:00:00Z",
      plan: {
        summary: "fixture",
        steps: [],
        risks: [],
        blockers: [],
        testCases: [
          {
            id: "T1",
            title: "源码断言",
            steps: ["检查局部源码"],
            expected: "符合需求",
            priority: "P1",
          },
        ],
      },
    },
  };
  configure(["test"]);
  logs = [];
  const settings = initialSettings();
  settings.agent.command = process.execPath;
  settings.agent.testSkill = path.join(directory, "SKILL.md");
  const workflow = new WorkflowEngine(
    { save: () => {}, log: () => {}, sanitize: (s) => s },
    new EvidenceStore(path.join(directory, "evidence"), (s) => s),
    () => 1,
  );
  host = {
    workflow,
    settings: () => settings,
    assertSnapshot: async () =>
      ({ scripts }) as Awaited<ReturnType<TestHost["assertSnapshot"]>>,
    workspaceFileState: async () => ({
      "business.js": hash(
        fs.readFileSync(path.join(directory, "business.js"), "utf8"),
      ),
    }),
    sourceSnapshot: async () =>
      hash(fs.readFileSync(path.join(directory, "business.js"), "utf8")),
    planHash: () => hash(JSON.stringify(task.snapshot!.plan)),
    contextHash: () => "fixture",
    context: () => "",
    checkpoint: (t, id, label, category, signal, key, work, options) =>
      workflow.step(
        t,
        { id, label, category, stage: "test", fingerprint: key, ...options },
        signal,
        work,
      ),
    agent: jest.fn(async () => ({
      summary: "targeted assertion",
      checks: [
        {
          name: "T1",
          state: "passed",
          detail: "independent assertion",
          evidence: [
            {
              kind: "command",
              command: "fixture-targeted-check",
              exitCode: 0,
              summary: "actual fixture assertion",
            },
          ],
        },
      ],
    })),
    log: (_t, _stage, message, level) => logs.push({ message, level }),
    publish: () => {},
    safe: (s) => s,
  };
});
afterEach(async () => {
  host.workflow.close();
  await fs.promises.rm(directory, {
    recursive: true,
    force: true,
    maxRetries: 8,
    retryDelay: 200,
  });
});

test.each([0, 23])(
  "business mutation from a script exiting %i is caught before the Agent",
  async (exit) => {
    configure(
      ["test"],
      `require('node:fs').writeFileSync('business.js','unauthorized');process.exitCode=${exit};`,
    );
    await expect(
      new SkillTestProvider(host).verify(task, controller.signal),
    ).rejects.toMatchObject({ code: "TEST_CHANGED_BUSINESS" });
    expect(host.agent).not.toHaveBeenCalled();
    expect(task.failure?.code).toBe("TEST_CHANGED_BUSINESS");
    expect(task.testExecution).toBeUndefined();
    expect(fs.readFileSync(path.join(directory, "business.js"), "utf8")).toBe(
      "unauthorized",
    );
  },
);
test.each([false, true])(
  "scope guard survives Agent exception, including cancellation=%s",
  async (cancel) => {
    host.agent = jest.fn(async () => {
      fs.writeFileSync(path.join(directory, "business.js"), "unauthorized");
      if (cancel) controller.abort();
      throw new Error("fixture Agent exited");
    });
    await expect(
      new SkillTestProvider(host).verify(task, controller.signal),
    ).rejects.toMatchObject({ code: "TEST_CHANGED_BUSINESS" });
    expect(task.failure?.code).toBe("TEST_CHANGED_BUSINESS");
    expect(logs.some((l) => l.message.includes("fixture Agent exited"))).toBe(
      true,
    );
  },
);
test("a genuine command failure remains a failure when no business files changed", async () => {
  configure(
    ["test"],
    "console.error('independent assertion failed');process.exitCode=7;",
  );
  await expect(
    new SkillTestProvider(host).verify(task, controller.signal),
  ).rejects.toThrow("7");
  expect(host.agent).not.toHaveBeenCalled();
  expect(task.failure?.checkpointId).toBe("test:command:test");
});
test("a failing Jest run surfaces failed suites, causes, scope, and a concrete next action", async () => {
  configure(
    ["test"],
    [
      "console.error('Summary of all failing tests');",
      "console.error('FAIL src/layouts/time.test.ts');",
      "console.error('  ● restores yesterday as a complete range');",
      "console.error('    TypeError: mockedGetItem.mockReset is not a function');",
      "console.error('FAIL src/pages/ErrorAnalysis/endTime.test.tsx');",
      "console.error('  ● passes numeric seconds');",
      "console.error('    ReferenceError: React is not defined');",
      "console.error('FAIL src/components/event/overview/config.test.tsx');",
      "console.error('  ● Test suite failed to run');",
      "console.error('    SyntaxError: Cannot transform the imported binding ReactNode');",
      "console.error('Test Suites: 3 failed, 34 passed, 37 total');",
      "console.error('Tests:       10 failed, 191 passed, 201 total');",
      "process.exitCode=1;",
    ].join(""),
  );

  await expect(
    new SkillTestProvider(host).verify(task, controller.signal),
  ).rejects.toMatchObject({ code: "TEST_COMMAND_FAILED" });

  const check = task.checks.find((item) => item.name === "npm run test");
  expect(check?.detail).toContain("3 个测试套件、10 条用例未通过");
  expect(check?.detail).toContain("src/layouts/time.test.ts");
  expect(check?.detail).toContain(
    "TypeError: mockedGetItem.mockReset is not a function",
  );
  expect(check?.detail).toContain("以上失败文件均未被本次任务直接修改");
  expect(task.failure?.message).toContain(
    "ReferenceError: React is not defined",
  );
  expect(task.failure?.recommendedActions.join("；")).toContain("修复并重测");
  expect(task.failure?.recommendedActions.join("；")).not.toContain(
    "补充环境或证据",
  );
});
test("unrelated full-suite harness failures become advisory after focused regression passed", async () => {
  task.runs = [
    {
      id: "development-proof",
      stage: "development",
      startedAt: "2026-11-05T00:00:00Z",
      finishedAt: "2026-11-05T00:01:00Z",
      status: "passed",
      checks: [
        {
          name: "Profiling focused regression",
          purpose: "regression",
          state: "passed",
          detail: "32/32 passed",
          evidence: [
            {
              kind: "command",
              command: "jest profiling tests",
              exitCode: 0,
              summary: "32 tests passed",
            },
          ],
        },
      ],
    },
  ];
  configure(
    ["test"],
    [
      "console.error('Summary of all failing tests');",
      "console.error('FAIL src/layouts/time.test.ts');",
      "console.error('  ● restores yesterday as a complete range');",
      "console.error('    TypeError: mockedGetItem.mockReset is not a function');",
      "console.error('FAIL src/pages/ErrorAnalysis/endTime.test.tsx');",
      "console.error('  ● passes numeric seconds');",
      "console.error('    ReferenceError: React is not defined');",
      "console.error('Test Suites: 2 failed, 35 passed, 37 total');",
      "console.error('Tests:       10 failed, 191 passed, 201 total');",
      "process.exitCode=1;",
    ].join(""),
  );

  await new SkillTestProvider(host).verify(task, controller.signal);

  expect(host.agent).toHaveBeenCalledTimes(1);
  expect(task.checks).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: "npm run test",
        state: "failed",
        disposition: "historical-advisory",
        detail: expect.stringContaining("全仓范围外测试环境告警"),
      }),
    ]),
  );
  expect(task.failure).toBeUndefined();
  expect(task.testExecution?.conclusion).toBe("VERIFIED");
});
test("an unchanged dependency-only TypeScript parser failure is advisory", async () => {
  configureDependencyTypeScriptFailure();

  await new SkillTestProvider(host).verify(task, controller.signal);

  expect(host.agent).toHaveBeenCalledTimes(1);
  expect(task.checks).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: "npm run tsc",
        state: "failed",
        purpose: "quality",
        disposition: "historical-advisory",
        detail: expect.stringContaining(
          "TypeScript 4.9.5 无法解析依赖 @types/d3-dispatch@3.0.7",
        ),
      }),
    ]),
  );
  expect(task.testExecution?.conclusion).toBe("VERIFIED");
});
test("a dependency parser failure still blocks when task dependency files changed", async () => {
  configureDependencyTypeScriptFailure();
  const manifest = JSON.parse(
    fs.readFileSync(path.join(directory, "package.json"), "utf8"),
  );
  manifest.description = "changed during task";
  fs.writeFileSync(
    path.join(directory, "package.json"),
    JSON.stringify(manifest),
  );

  await expect(
    new SkillTestProvider(host).verify(task, controller.signal),
  ).rejects.toThrow("2");
  expect(host.agent).not.toHaveBeenCalled();
});
test("a TypeScript parser failure in business source remains blocking", async () => {
  configure(
    ["tsc"],
    `console.log(process.cwd().replace(/\\\\/g,'/')+'/business.ts(1,1): error TS1139: Type parameter declaration expected.');process.exitCode=2;`,
  );

  await expect(
    new SkillTestProvider(host).verify(task, controller.signal),
  ).rejects.toThrow("2");
  expect(host.agent).not.toHaveBeenCalled();
});
test("full-repository lint errors outside the task change scope are advisory", async () => {
  configureHistoricalLintFailure();

  await new SkillTestProvider(host).verify(task, controller.signal);

  expect(host.agent).toHaveBeenCalledTimes(1);
  expect(task.checks).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: "npm run lint:js",
        state: "failed",
        purpose: "quality",
        disposition: "historical-advisory",
        detail: expect.stringContaining(
          "1 条 ESLint 错误全部位于本次任务未修改的 1 个文件",
        ),
      }),
    ]),
  );
  expect(task.testExecution?.conclusion).toBe("VERIFIED");
});
test.each(["task source", "ESLint config"])(
  "full-repository lint still blocks when %s changed",
  async (changed) => {
    configureHistoricalLintFailure();
    const file =
      changed === "task source"
        ? path.join(directory, "src", "legacy.ts")
        : path.join(directory, ".eslintrc.js");
    fs.writeFileSync(file, "changed during task\n");

    await expect(
      new SkillTestProvider(host).verify(task, controller.signal),
    ).rejects.toThrow("1");
    expect(host.agent).not.toHaveBeenCalled();
  },
);
test("incompletely parsed lint output remains blocking", async () => {
  configureHistoricalLintFailure(2);

  await expect(
    new SkillTestProvider(host).verify(task, controller.signal),
  ).rejects.toThrow("1");
  expect(host.agent).not.toHaveBeenCalled();
});
test("stderr from a passing command is not an error log", async () => {
  configure(["test"], "console.error('Tests: 35 passed, 35 total');");
  await new SkillTestProvider(host).verify(task, controller.signal);
  expect(logs.find((l) => l.message.includes("35 passed"))?.level).toBe("info");
  expect(task.testExecution?.conclusion).toBe("VERIFIED");
});
test("quick testing selects targeted script without running the full test or build", async () => {
  task.workflowMode = "quick";
  configure(
    ["test", "build", "test:change"],
    "require('node:fs').appendFileSync('commands.log',process.argv[2]+'\\n');",
  );
  await new SkillTestProvider(host).verify(task, controller.signal);
  expect(fs.readFileSync(path.join(directory, "commands.log"), "utf8")).toBe(
    "test:change\n",
  );
  expect(task.testExecution?.conclusion).toBe("VERIFIED");
});
test("quick testing without targeted scripts still verifies approved cases once", async () => {
  task.workflowMode = "quick";
  configure(
    ["test", "build"],
    "throw Error('Full checks must not run in quick mode');",
  );
  await new SkillTestProvider(host).verify(task, controller.signal);
  expect(host.agent).toHaveBeenCalledTimes(1);
  expect(task.checks.some((c) => c.name.startsWith("npm run"))).toBe(false);
  expect(task.testExecution?.conclusion).toBe("VERIFIED");
});
test("standard testing retains full scripts, and static cases do not prepare browsers", async () => {
  configure(
    ["test", "build"],
    "require('node:fs').appendFileSync('commands.log',process.argv[2]+'\\n');",
  );
  host.prepareBrowser = jest.fn(async () => {
    throw Error("Static case must not prepare a browser");
  });
  await new SkillTestProvider(host).verify(task, controller.signal);
  expect(host.prepareBrowser).not.toHaveBeenCalled();
  expect(fs.readFileSync(path.join(directory, "commands.log"), "utf8")).toBe(
    "test\nbuild\n",
  );
});

test("browser cases wait for user review without opening dedicated browsers", async () => {
  task.snapshot!.plan.testCases.push({
    id: "T2",
    title: "页面交互验收",
    steps: ["在常用浏览器打开页面", "点击筛选并检查结果"],
    expected: "筛选结果符合需求",
    priority: "P1",
    browsers: ["chrome", "firefox"],
  });
  host.prepareBrowser = jest.fn(async () => {
    throw Error("Dedicated browsers must not be opened");
  });

  await new SkillTestProvider(host).verify(task, controller.signal);

  expect(host.prepareBrowser).not.toHaveBeenCalled();
  expect(host.agent).toHaveBeenCalledTimes(1);
  expect(task.checks).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: "用户验证 · T2 · 页面交互验收",
        purpose: "manual",
        state: "unexecuted",
        detail: expect.stringContaining("在常用浏览器"),
      }),
    ]),
  );
  expect(task.testExecution?.conclusion).toBe("VERIFIED");
});

test("a failed fresh source attempt cannot retain an earlier VERIFIED envelope", async () => {
  await new SkillTestProvider(host).verify(task, controller.signal);
  expect(task.testExecution?.conclusion).toBe("VERIFIED");
  configure(["test"], "process.exitCode=8;");
  fs.writeFileSync(path.join(directory, "business.js"), "changed source");
  await expect(
    new SkillTestProvider(host).verify(task, controller.signal),
  ).rejects.toThrow("8");
  expect(task.testExecution).toBeUndefined();
});

test("plan-only context changes reuse source engineering commands", async () => {
  await new SkillTestProvider(host).verify(task, controller.signal);
  configure(["test"], "process.exitCode=8;");
  host.contextHash = () => "new-plan-wording-only";
  await expect(
    new SkillTestProvider(host).verify(task, controller.signal),
  ).resolves.toBeUndefined();
  expect(
    task.checkpoints?.find((item) => item.id === "test:command:test"),
  ).toMatchObject({ attempts: 1, reused: 1 });
});
