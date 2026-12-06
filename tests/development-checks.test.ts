import {
  evaluateDevelopmentChecks,
  inferVerifiedTestCompanionStepIds,
  reconcileAgentCheckOutcomes,
  unchangedQualityDiagnostics,
} from "../src/main/development-checks";
import type { CheckResult, Plan } from "../src/shared/contracts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  reconcileHistoricalLint,
  qualityEnvironmentIdentity,
} from "../src/main/development-checks";
import { EvidenceStore } from "../src/main/evidence";
import type { Task } from "../src/shared/contracts";
import { canVerifyHistoricalQuality } from "../src/shared/development-checks";
// Integration cases launch real Git/Node/ESLint children with 10s/30s bounds.
jest.setTimeout(45000);

const regression: CheckResult = {
  name: "metric retention regression",
  state: "passed",
  purpose: "regression",
  detail: "static to dynamic preserves metric",
  evidence: [
    {
      kind: "command",
      command: "node focused-regression.cjs",
      exitCode: 0,
      summary: "asserted expected metric",
    },
  ],
};
const lint: CheckResult = {
  name: "ESLint",
  state: "failed",
  purpose: "quality",
  detail: "one legacy diagnostic",
};
const diagnostic = {
  ruleId: "no-case-declarations",
  severity: 2,
  message: "Unexpected lexical declaration in case block",
  column: 3,
  source: "const value = 1;",
};

const approvedPlan: Plan = {
  summary: "Profiling update",
  requirements: [
    { id: "R01", text: "Create profiling", priority: "P0", source: "description" },
  ],
  planSteps: [
    {
      id: "P01",
      title: "Profiling service",
      covers: ["R01"],
      expectedFiles: ["src/services/profiling.ts"],
    },
    {
      id: "P02",
      title: "Profiling pages",
      covers: ["R01"],
      expectedFiles: ["src/pages/Profiling/Create/index.tsx"],
    },
  ],
  steps: ["Implement profiling"],
  risks: [],
  blockers: [],
  testCases: [
    {
      id: "T01",
      title: "Focused regression",
      covers: ["R01"],
      verifies: ["P01", "P02"],
      priority: "P0",
      steps: ["Run focused tests"],
      expected: "Pass",
    },
  ],
};

const approvedRegression: CheckResult = {
  name: "Profiling focused regression",
  state: "passed",
  purpose: "regression",
  detail: "28 assertions passed",
  covers: ["R01"],
  verifies: ["P01", "P02"],
  evidence: [
    {
      kind: "command",
      command:
        "npm run jest -- src/services/profiling.test.ts src/pages/Profiling/profiling.test.tsx",
      exitCode: 0,
      summary: "2 suites and 28 tests passed",
    },
  ],
};

test("new test companions are traced to nearby approved modules after focused regression passes", () => {
  expect(
    inferVerifiedTestCompanionStepIds({
      file: "src/services/profiling.test.ts",
      changeType: "untracked",
      plan: approvedPlan,
      checks: [approvedRegression],
    }),
  ).toEqual(["P01"]);
  expect(
    inferVerifiedTestCompanionStepIds({
      file: "src/pages/Profiling/profiling.test.tsx",
      changeType: "untracked",
      plan: approvedPlan,
      checks: [approvedRegression],
    }),
  ).toEqual(["P02"]);
});

test("test companion inference never widens unrelated, existing, or unverified changes", () => {
  const infer = (
    file: string,
    changeType: "untracked" | "modified" = "untracked",
    checks: CheckResult[] = [approvedRegression],
  ) =>
    inferVerifiedTestCompanionStepIds({
      file,
      changeType,
      plan: approvedPlan,
      checks,
    });
  expect(infer("src/other/unrelated.test.ts")).toEqual([]);
  expect(infer("src/services/profiling.test.ts", "modified")).toEqual([]);
  expect(infer("src/services/profiling.ts")).toEqual([]);
  expect(infer("src/services/profiling.test.ts", "untracked", [])).toEqual([]);
  expect(
    infer("src/services/profiling.test.ts", "untracked", [
      { ...approvedRegression, state: "failed" },
    ]),
  ).toEqual([]);
});

test("only identical narrow quality diagnostics are historical, not just equal counts", () => {
  expect(unchangedQualityDiagnostics([diagnostic], [diagnostic])).toBe(true);
  expect(
    unchangedQualityDiagnostics(
      [diagnostic],
      [{ ...diagnostic, source: "const other = 2;" }],
    ),
  ).toBe(false);
  expect(
    unchangedQualityDiagnostics([diagnostic], [diagnostic, diagnostic]),
  ).toBe(false);
  expect(unchangedQualityDiagnostics([], [diagnostic])).toBe(false);
  expect(
    unchangedQualityDiagnostics(
      [{ ...diagnostic, ruleId: "security/detect-eval-with-expression" }],
      [{ ...diagnostic, ruleId: "security/detect-eval-with-expression" }],
    ),
  ).toBe(false);
  expect(
    unchangedQualityDiagnostics(
      [{ ...diagnostic, fatal: true }],
      [{ ...diagnostic, fatal: true }],
    ),
  ).toBe(false);
});

test("a verified historical lint finding is a warning, never a passed check", () => {
  const historical = {
    ...lint,
    historical: { evidencePath: "proof.json", sha256: "abc", count: 1 },
  };
  expect(evaluateDevelopmentChecks([regression, historical])).toEqual({
    outcome: "completed",
    failures: [],
    pending: [],
  });
  expect(historical.state).toBe("failed");
});

test("syntax and whitespace alone cannot complete development", () => {
  expect(
    evaluateDevelopmentChecks([regression], ["uncovered-requirement"]).outcome,
  ).toBe("incomplete");
  expect(
    evaluateDevelopmentChecks([{ ...regression, purpose: "quality" }]).outcome,
  ).toBe("incomplete");
  expect(
    evaluateDevelopmentChecks([{ ...regression, evidence: [] }]).outcome,
  ).toBe("incomplete");
  expect(
    evaluateDevelopmentChecks([
      {
        ...regression,
        evidence: [
          {
            kind: "command",
            command: "git diff --check",
            exitCode: 0,
            summary: "whitespace",
          },
        ],
      },
    ]).outcome,
  ).toBe("incomplete");
});

test("real failures and unfinished regression checks block completion, manual acceptance does not", () => {
  expect(evaluateDevelopmentChecks([regression, lint]).outcome).toBe("failed");
  expect(
    evaluateDevelopmentChecks([regression, { ...lint, state: "blocked" }])
      .outcome,
  ).toBe("incomplete");
  expect(
    evaluateDevelopmentChecks([
      regression,
      { ...regression, state: "unexecuted" },
    ]).outcome,
  ).toBe("incomplete");
  expect(
    evaluateDevelopmentChecks([
      regression,
      {
        name: "browser",
        state: "unexecuted",
        purpose: "manual",
        detail: "user explicitly chose manual browser review",
      },
    ]).outcome,
  ).toBe("completed");
});

test("a recovered sandbox launch attempt no longer blocks a successful regression", () => {
  const checks = reconcileAgentCheckOutcomes(
    [
      regression,
      {
        name: "首次测试启动",
        state: "failed",
        purpose: "implementation",
        detail: "首次同一 Jest 命令因沙箱 EPERM 失败；获准在沙箱外重试后通过。",
        evidence: [
          {
            kind: "log",
            exitCode: 1,
            summary:
              "EPERM: operation not permitted, lstat 'C:\\Users\\tingyun'",
          },
        ],
      },
    ],
    { automatedTesting: true },
  );
  expect(checks[1]).toMatchObject({
    state: "passed",
    disposition: "recovered",
  });
  expect(evaluateDevelopmentChecks(checks).outcome).toBe("completed");
});

test("an unverified prior diagnostic stays visible but is not a current failure", () => {
  const checks = reconcileAgentCheckOutcomes(
    [
      regression,
      {
        name: "此前增量类型检查",
        state: "failed",
        purpose: "quality",
        detail: "此前记录的 12 条类型诊断未解决，本轮未重跑。",
        evidence: [],
      },
    ],
    { automatedTesting: true },
  );
  expect(checks[1]).toMatchObject({
    state: "failed",
    disposition: "historical-advisory",
  });
  expect(evaluateDevelopmentChecks(checks).outcome).toBe("completed");
});

test("a current typecheck failure with command evidence still blocks", () => {
  const checks = reconcileAgentCheckOutcomes(
    [
      regression,
      {
        name: "类型检查",
        state: "failed",
        purpose: "quality",
        detail: "当前类型检查发现错误。",
        evidence: [
          {
            kind: "command",
            command: "npm run typecheck",
            exitCode: 2,
            summary: "src/page.tsx(10,4): TS2322",
          },
        ],
      },
    ],
    { automatedTesting: true },
  );
  expect(checks[1].disposition).toBeUndefined();
  expect(evaluateDevelopmentChecks(checks).outcome).toBe("failed");
});

test("professional runtime checks are deferred only when automated testing follows", () => {
  const runtime: CheckResult = {
    name: "完整运行与专业验证",
    state: "unexecuted",
    purpose: "implementation",
    detail: "浏览器自动化和真实接口运行链路留给专业验证。",
    evidence: [],
  };
  const automated = reconcileAgentCheckOutcomes([regression, runtime], {
    automatedTesting: true,
  });
  expect(automated[1].disposition).toBe("deferred-to-test");
  expect(evaluateDevelopmentChecks(automated).outcome).toBe("completed");
  const manual = reconcileAgentCheckOutcomes([regression, runtime], {
    automatedTesting: false,
  });
  expect(evaluateDevelopmentChecks(manual).outcome).toBe("incomplete");
});

test("only a recoverable quality-only failure offers historical verification", () => {
  const task = {
    status: "failed",
    stage: "development",
    snapshot: { baseCommit: "a".repeat(40) },
    failure: { code: "DEVELOPMENT_CHECK_FAILED" },
    checks: [lint, { ...regression, state: "unexecuted", purpose: "manual" }],
  } as Task;
  expect(canVerifyHistoricalQuality(task)).toBe(true);
  expect(
    canVerifyHistoricalQuality({
      ...task,
      checks: [...task.checks, { ...regression, state: "failed" }],
    }),
  ).toBe(false);
  expect(
    canVerifyHistoricalQuality({
      ...task,
      failure: { code: "DEVELOPMENT_NO_CHANGES" } as Task["failure"],
    }),
  ).toBe(false);
});

describe("production child-process lint baseline comparison", () => {
  let root: string;
  let task: Task;
  let evidence: EvidenceStore;
  const relative = "src/logic.js";
  const original =
    "switch (mode) {\ncase 1:\n  const oldValue = 1;\n  break;\n}\n";
  const git = (...args: string[]) =>
    execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      windowsHide: true,
    }).trim();
  beforeEach(() => {
    root = fs.mkdtempSync(
      path.join(os.tmpdir(), "studio-development-baseline-"),
    );
    fs.mkdirSync(path.join(root, "src"));
    fs.mkdirSync(path.join(root, "node_modules/eslint"), { recursive: true });
    fs.writeFileSync(path.join(root, "package.json"), "{}");
    fs.writeFileSync(
      path.join(root, "node_modules/eslint/package.json"),
      JSON.stringify({
        main: "index.cjs",
        version: JSON.parse(
          fs.readFileSync(require.resolve("eslint/package.json"), "utf8"),
        ).version,
      }),
    );
    fs.writeFileSync(
      path.join(root, "node_modules/eslint/index.cjs"),
      `module.exports = require(${JSON.stringify(require.resolve("eslint"))});`,
    );
    fs.writeFileSync(
      path.join(root, "eslint.config.cjs"),
      'module.exports=[{rules:{"no-case-declarations":"error"}}];',
    );
    fs.writeFileSync(path.join(root, ".gitignore"), "node_modules/\n");
    fs.writeFileSync(path.join(root, relative), original);
    git("init", "--quiet");
    git("add", ".");
    git(
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "commit",
      "--quiet",
      "-m",
      "baseline",
    );
    task = {
      id: "00000000-0000-4000-8000-000000000015",
      snapshot: {
        project: { directory: root },
        baseCommit: git("rev-parse", "HEAD"),
      },
    } as Task;
    evidence = new EvidenceStore(path.join(root, "evidence"), (v) => v);
  });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));
  const check = (): CheckResult => ({
    ...lint,
    evidence: [
      {
        kind: "command",
        command: ".\\node_modules\\.bin\\eslint.cmd src/logic.js",
        exitCode: 1,
        summary: "lint failure",
      },
    ],
  });
  async function compare(
    identityBefore = qualityEnvironmentIdentity(root),
    checks = [check()],
    sourceBaseline: Record<string, string> = {},
    preExistingFiles: string[] = [],
  ) {
    return reconcileHistoricalLint({
      task,
      checks,
      changedFiles: [relative],
      sourceBaseline,
      preExistingFiles,
      identityBefore,
      evidence,
      signal: new AbortController().signal,
      preferredCommand: "",
    });
  }
  test("unchanged real ESLint diagnostics become evidence-linked historical warnings", async () => {
    fs.writeFileSync(
      path.join(root, relative),
      "// shifted lines\n" + original + "const fixedBehavior = true;\n",
    );
    const [result] = await compare();
    expect(result.state).toBe("failed");
    expect(result.historical?.count).toBe(1);
    expect(
      evidence.readResult(task, {
        path: result.historical!.evidencePath,
        sha256: result.historical!.sha256,
      }),
    ).toMatchObject({ tool: "eslint", files: [{ file: relative }] });
  });
  test("unchanged project TSLint diagnostics become evidence-linked historical warnings", async () => {
    fs.mkdirSync(path.join(root, "node_modules/tslint"), { recursive: true });
    fs.writeFileSync(
      path.join(root, "node_modules/tslint/package.json"),
      JSON.stringify({ main: "index.cjs", version: "5.20.1-fixture" }),
    );
    fs.writeFileSync(
      path.join(root, "node_modules/tslint/index.cjs"),
      `class Failure {
  constructor(file,line,source){this.file=file;this.line=line;this.source=source}
  getRuleName(){return 'curly'}
  getFailure(){return 'if statements must be braced'}
  getStartPosition(){return {getLineAndCharacter:()=>({line:this.line,character:0})}}
}
class Linter {
  lint(file,source){
    this.failures=source.split(/\\r?\\n/).flatMap((line,index)=>/^if \\(/.test(line.trim())?[new Failure(file,index,line.trim())]:[])
  }
  getResult(){return {failures:this.failures||[]}}
}
module.exports={Linter,Configuration:{findConfiguration:()=>({results:{}})}};`,
    );
    fs.writeFileSync(path.join(root, "tslint.json"), '{"rules":{"curly":true}}');
    const baseline = "if (mode)\n  render();\n";
    fs.writeFileSync(path.join(root, relative), baseline);
    git("add", ".");
    git(
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "commit",
      "--quiet",
      "-m",
      "tslint baseline",
    );
    task.snapshot!.baseCommit = git("rev-parse", "HEAD");
    fs.writeFileSync(
      path.join(root, relative),
      "// feature change\n" + baseline + "const repaired = true;\n",
    );
    const [result] = await compare(undefined, [
      {
        name: "既有渲染器 TSLint",
        state: "failed",
        purpose: "quality",
        detail: "same pre-existing curly violations",
        evidence: [
          {
            kind: "command",
            command: ".\\node_modules\\.bin\\tslint.cmd -c tslint.json src/logic.js",
            exitCode: 1,
            summary: "one historical curly violation",
          },
        ],
      },
    ]);
    expect(result.state).toBe("failed");
    expect(result.historical?.count).toBe(1);
    expect(
      evidence.readResult(task, {
        path: result.historical!.evidencePath,
        sha256: result.historical!.sha256,
      }),
    ).toMatchObject({ tool: "tslint", files: [{ file: relative }] });
  });
  test("a dirty task-start source is the lint baseline when the same file changes again", async () => {
    fs.mkdirSync(path.join(root, "node_modules/tslint"), { recursive: true });
    fs.writeFileSync(
      path.join(root, "node_modules/tslint/package.json"),
      JSON.stringify({ main: "index.cjs", version: "5.20.1-fixture" }),
    );
    fs.writeFileSync(
      path.join(root, "node_modules/tslint/index.cjs"),
      `class Failure {
  constructor(file,line,source){this.file=file;this.line=line;this.source=source}
  getRuleName(){return 'curly'}
  getFailure(){return 'if statements must be braced'}
  getStartPosition(){return {getLineAndCharacter:()=>({line:this.line,character:0})}}
}
class Linter {
  lint(file,source){
    this.failures=source.split(/\\r?\\n/).flatMap((line,index)=>/^if \\(/.test(line.trim())?[new Failure(file,index,line.trim())]:[])
  }
  getResult(){return {failures:this.failures||[]}}
}
module.exports={Linter,Configuration:{findConfiguration:()=>({results:{}})}};`,
    );
    fs.writeFileSync(path.join(root, "tslint.json"), '{"rules":{"curly":true}}');
    const dirtyAtTaskStart = "if (shapeName === 'hide-eye-shape') return;\n";
    fs.writeFileSync(
      path.join(root, relative),
      dirtyAtTaskStart + "item.toFront();\n",
    );
    const [result] = await compare(
      undefined,
      [
        {
          name: "聚焦 TSLint",
          state: "failed",
          purpose: "quality",
          detail: "existing curly diagnostic",
        },
      ],
      { [relative]: dirtyAtTaskStart },
      [relative],
    );
    expect(result.historical?.count).toBe(1);
    expect(evaluateDevelopmentChecks([regression, result]).outcome).toBe(
      "completed",
    );
  });
  test("an overlapping dirty source without its task-start snapshot stays incomplete", async () => {
    fs.writeFileSync(path.join(root, relative), "const repaired = true;\n");
    const [result] = await compare(undefined, [check()], {}, [relative]);
    expect(result.state).toBe("blocked");
    expect(result.historical).toBeUndefined();
    expect(result.detail).toContain("任务开始时源码基线缺失");
  });
  test("same error count on changed faulty code is not waived", async () => {
    fs.writeFileSync(
      path.join(root, relative),
      original.replace("oldValue", "newValue"),
    );
    expect((await compare())[0].historical).toBeUndefined();
  });
  test.each([0, 1])(
    "captured explore result %i triggers independent comparison without CLI wording",
    async (index) => {
      const reports = JSON.parse(
        fs.readFileSync(
          path.join(__dirname, "fixtures/development-lint-replay.json"),
          "utf8",
        ),
      ) as CheckResult[];
      fs.writeFileSync(
        path.join(root, relative),
        "// actual repair keeps old lint debt\n" + original,
      );
      const [result] = await compare(undefined, [reports[index]]);
      expect(result.historical?.count).toBe(1);
      expect(result.state).toBe("failed");
      expect(evaluateDevelopmentChecks([regression, result]).outcome).toBe(
        "completed",
      );
    },
  );
  test("configuration changes stay incomplete, never baseline-waived", async () => {
    const identity = qualityEnvironmentIdentity(root);
    fs.appendFileSync(
      path.join(root, "eslint.config.cjs"),
      "\n// configuration changed",
    );
    expect((await compare(identity))[0].historical).toBeUndefined();
    expect((await compare(identity))[0].state).toBe("blocked");
  });
  test("command injection text is never executed; only fixed ESLint adapter runs", async () => {
    const suspicious = check();
    suspicious.evidence![0].command +=
      "; node -e \"require('fs').writeFileSync('injected','bad')\"";
    expect((await compare(undefined, [suspicious]))[0].historical?.count).toBe(
      1,
    );
    expect(fs.existsSync(path.join(root, "injected"))).toBe(false);
  });
  test("a clean current file supersedes an old reported failure with real tool evidence", async () => {
    fs.writeFileSync(path.join(root, relative), "const repaired = true;\n");
    const [result] = await compare(undefined, [{ ...lint, evidence: [] }]);
    expect(result.state).toBe("passed");
    expect(result.historical).toBeUndefined();
    expect(result.evidence?.[0].sha256).toMatch(/^[a-f0-9]{64}$/);
  });
  test("a second changed file with new diagnostics cannot hide behind the reported first file", async () => {
    fs.writeFileSync(path.join(root, "src/second.js"), "const fine = true;\n");
    git("add", ".");
    git(
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "commit",
      "--quiet",
      "-m",
      "second baseline",
    );
    task.snapshot!.baseCommit = git("rev-parse", "HEAD");
    fs.writeFileSync(path.join(root, "src/second.js"), original);
    const [result] = await reconcileHistoricalLint({
      task,
      checks: [check()],
      changedFiles: [relative, "src/second.js"],
      identityBefore: qualityEnvironmentIdentity(root),
      evidence,
      signal: new AbortController().signal,
      preferredCommand: "",
    });
    expect(result.state).toBe("failed");
    expect(result.historical).toBeUndefined();
    expect(result.detail).toContain("src/second.js");
  });
  test("missing tools produce incomplete verification with a concrete reason", async () => {
    fs.renameSync(
      path.join(root, "node_modules/eslint"),
      path.join(root, "node_modules/eslint-disabled"),
    );
    const [result] = await compare(undefined, [{ ...lint, evidence: [] }]);
    expect(result.state).toBe("blocked");
    expect(result.historical).toBeUndefined();
    expect(result.detail).toContain("核对未完成");
    expect(evaluateDevelopmentChecks([regression, result]).outcome).toBe(
      "incomplete",
    );
  });
  test("forged history is removed even when the frozen baseline is missing", async () => {
    task.snapshot = undefined;
    const [result] = await compare(undefined, [
      {
        ...lint,
        historical: { evidencePath: "forged", sha256: "fake", count: 1 },
      },
    ]);
    expect(result.historical).toBeUndefined();
    expect(result.state).toBe("blocked");
  });
  test("regression failures named ESLint must not be converted into quality warnings", async () => {
    const [result] = await compare(undefined, [
      { ...lint, purpose: "regression" },
    ]);
    expect(result.state).toBe("failed");
    expect(result.historical).toBeUndefined();
  });
  test("aborted comparisons do not become warnings or incomplete successful returns", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      reconcileHistoricalLint({
        task,
        checks: [check()],
        changedFiles: [relative],
        identityBefore: qualityEnvironmentIdentity(root),
        evidence,
        signal: controller.signal,
        preferredCommand: "",
      }),
    ).rejects.toThrow();
  });
  test("a current syntax failure is not historical quality debt", async () => {
    fs.writeFileSync(path.join(root, relative), "const broken = ;\n");
    const [result] = await compare();
    expect(result.state).toBe("failed");
    expect(result.historical).toBeUndefined();
    expect(result.detail).toContain("Parsing error");
  });
  test.each([
    { files: ["../outside.js"] },
    { files: Array.from({ length: 21 }, (_, i) => `src/file${i}.js`) },
  ])("unverifiable changed scope %j remains incomplete", async ({ files }) => {
    const [result] = await reconcileHistoricalLint({
      task,
      checks: [check()],
      changedFiles: files,
      identityBefore: qualityEnvironmentIdentity(root),
      evidence,
      signal: new AbortController().signal,
      preferredCommand: "",
    });
    expect(result.state).toBe("blocked");
    expect(result.historical).toBeUndefined();
  });
  test.each([false, true])(
    "a new file uses an empty baseline, never inherits old errors (faulty=%s)",
    async (faulty) => {
      fs.writeFileSync(
        path.join(root, "src/new.js"),
        faulty ? original : "const clean = true;\n",
      );
      const [result] = await reconcileHistoricalLint({
        task,
        checks: [check()],
        changedFiles: ["src/new.js"],
        identityBefore: qualityEnvironmentIdentity(root),
        evidence,
        signal: new AbortController().signal,
        preferredCommand: "",
      });
      expect(result.state).toBe(faulty ? "failed" : "passed");
      expect(result.historical).toBeUndefined();
    },
  );
  test("installed ESLint identity changes invalidate the captured environment", async () => {
    const identity = qualityEnvironmentIdentity(root);
    fs.appendFileSync(path.join(root, "node_modules/eslint/package.json"), " ");
    const [result] = await compare(identity);
    expect(result.state).toBe("blocked");
    expect(result.historical).toBeUndefined();
  });
  test("combined-tool checks and genuine failures are not waived by successful ESLint comparison", async () => {
    const checks = [
      { ...lint, name: "ESLint + TypeScript" },
      { ...regression, state: "failed" as const },
      { ...lint, evidence: [] },
    ];
    const results = await compare(undefined, checks);
    expect(results[0].state).toBe("failed");
    expect(results[0].historical).toBeUndefined();
    expect(results[1].state).toBe("failed");
    expect(results[1].historical).toBeUndefined();
    expect(results[2].historical?.count).toBe(1);
    expect(evaluateDevelopmentChecks(results).outcome).toBe("failed");
  });
});
