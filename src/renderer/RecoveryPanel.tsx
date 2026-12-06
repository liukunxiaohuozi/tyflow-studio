import type { FailureCategory, Task } from "../shared/contracts";
import { I18nT } from "./i18n";
import { Notice } from "./components";
import { validationPending } from "../shared/browser-test";
import {
  developmentProducedNoChanges,
  developmentValidationPending,
} from "../shared/development-checks";
const categoryLabel = (category: FailureCategory) =>
  ({
    environment: I18nT("环境失败", "Environment failure"),
    agent: I18nT("Agent 失败", "Agent failure"),
    code: I18nT("代码失败", "Code failure"),
    test: I18nT("测试失败", "Test failure"),
    git: I18nT("Git 失败", "Git failure"),
    policy: I18nT("硬闸阻断", "Policy blocked"),
    interrupted: I18nT("执行中断", "Interrupted"),
  })[category];
export default function RecoveryPanel({ task }: { task: Task }) {
  const developmentPending = developmentValidationPending(task.failure?.code);
  const retiredBrowserPreparation =
    task.failure?.code === "TEST_BROWSER_PREPARATION";
  const noDevelopmentChanges = developmentProducedNoChanges(task);
  const incomplete =
    developmentPending || validationPending(task.failure?.code);
  const failedChecks = task.checks.filter(
    (check) =>
      (check.state === "failed" || check.state === "blocked") &&
      check.disposition !== "historical-advisory" &&
      check.disposition !== "deferred-to-test",
  );
  const diffReview = task.gateReviews?.diff;
  const unplanned = new Set(diffReview?.unplannedFiles ?? []);
  const uncovered = new Set(diffReview?.uncoveredFiles ?? []);
  const risky = new Set(diffReview?.riskyChanges ?? []);
  const diffIssues = (diffReview?.files ?? []).filter(
    (file) =>
      unplanned.has(file.path) ||
      uncovered.has(file.path) ||
      risky.has(file.path),
  );
  if (!task.failure) return null;
  return (
    <section
      className="recovery-panel"
      aria-label={I18nT("阶段恢复", "Stage recovery")}
    >
      {task.failure && (
        <Notice
          tone={
            incomplete || task.failure.category === "interrupted"
              ? "info"
              : "error"
          }
        >
          <strong>
            {noDevelopmentChanges
              ? I18nT(
                  "未产生代码修改，需重新修复",
                  "No code changes were produced; retry implementation",
                )
              : developmentPending
                ? I18nT(
                    "代码已修改，开发检查待处理",
                    "Code changed; development checks need attention",
                  )
                : incomplete
                  ? I18nT("验证未完成", "Validation incomplete")
                  : categoryLabel(task.failure.category)}{" "}
            · {task.failure.code}
          </strong>
          <p className="recovery-message">
            {noDevelopmentChanges
              ? I18nT(
                  "本轮实现未写入任何项目文件，本地没有可审查的代码改动。",
                  "This implementation wrote no project files, so there are no local code changes to review.",
                )
              : retiredBrowserPreparation
                ? I18nT(
                    "专用测试浏览器流程已取消。点击“直接重试”继续自动检查；完成后会进入用户自行验证，不需要重新登录或打开 Studio 专用浏览器。",
                    "Dedicated test browsers are no longer required. Retry the automated checks, then verify the page yourself in your regular browser.",
                  )
                : task.failure.message}
          </p>
          <p>
            {I18nT("影响范围", "Impact")}: {task.failure.impact.join("；")}
          </p>
          <p>
            {I18nT("推荐操作", "Recommended actions")}:{" "}
            {noDevelopmentChanges
              ? I18nT(
                  "点击“重新修复”重新执行实现；也可以补充文件线索后重试。",
                  "Retry implementation, or add file details before retrying.",
                )
              : retiredBrowserPreparation
                ? I18nT(
                    "点击“直接重试”；自动检查结束后，按页面用例在常用浏览器中验证",
                    "Retry now, then follow the page cases in your regular browser",
                  )
                : task.failure.recommendedActions.join("；")}
          </p>
          {failedChecks.length > 0 && (
            <div className="recovery-check-causes">
              <strong>{I18nT("具体原因", "Specific causes")}</strong>
              <ul>
                {failedChecks.map((check, index) => {
                  const failedEvidence = check.evidence?.find(
                    (evidence) =>
                      typeof evidence.exitCode === "number" &&
                      evidence.exitCode !== 0,
                  );
                  return (
                    <li key={`${check.name}-${index}`}>
                      <strong>{check.name}</strong>：
                      {failedEvidence?.summary ||
                        check.detail.split(/\r?\n/)[0]}
                      {typeof failedEvidence?.exitCode === "number" && (
                        <span>（exit {failedEvidence.exitCode}）</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {diffIssues.length > 0 && (
            <div className="recovery-check-causes">
              <strong>
                {I18nT(
                  `差异审查原因（${diffIssues.length} 个文件）`,
                  `Diff review causes (${diffIssues.length} files)`,
                )}
              </strong>
              <ul>
                {diffIssues.map((file) => {
                  const labels = [
                    unplanned.has(file.path)
                      ? I18nT("计划外", "unplanned")
                      : "",
                    uncovered.has(file.path)
                      ? I18nT("未覆盖测试", "not covered by tests")
                      : "",
                    risky.has(file.path) ? I18nT("高风险", "high risk") : "",
                  ].filter(Boolean);
                  return (
                    <li key={file.path}>
                      <strong>{file.path}</strong>：{labels.join("、")}；
                      {file.reason}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <small>
            {I18nT(
              "重试只执行失效或失败步骤；有效的已通过检查点会保留。",
              "Retry runs only failed or invalid steps; valid passed checkpoints are retained.",
            )}
          </small>
        </Notice>
      )}
    </section>
  );
}
