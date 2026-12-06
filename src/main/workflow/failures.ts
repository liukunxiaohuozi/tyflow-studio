import type {
  FailureCategory,
  Stage,
  TaskFailure,
} from "../../shared/contracts";

export class ProviderFailure extends Error {
  constructor(
    public category: FailureCategory,
    public code: string,
    message: string,
    public retryable = true,
  ) {
    super(message);
    this.name = "ProviderFailure";
  }
}
export function failureDetail(
  error: unknown,
  stage: Stage,
  checkpointId: string,
  category: FailureCategory,
  sanitize: (s: string) => string,
): TaskFailure {
  const typed = error instanceof ProviderFailure ? error : undefined;
  const kind = typed?.category ?? category;
  const operations: Record<FailureCategory, string[]> = {
    environment: ["检查执行环境与登录状态", "修复配置后重试此检查点"],
    agent: [
      "查看 Codex 最终错误、退出状态和执行日志",
      "Codex 明确失败后重试当前检查点；无需因运行时间较长而终止",
    ],
    code: ["检查失败命令或代码检查结果", "修复代码后重试；已有代码保留"],
    test: ["检查失败用例及测试证据", "补充环境或证据后重试失败项"],
    git: ["检查仓库、分支、认证及远程状态", "保留本地提交后重试，不强制推送"],
    policy: [
      "检查需求覆盖、差异范围与证据",
      "修订已授权范围内的问题后重试；范围变化需重新确认",
    ],
    interrupted: ["已有代码和检查点已保留", "确认当前工作区后继续未完成步骤"],
  };
  return {
    category: kind,
    code: typed?.code ?? "STAGE_FAILED",
    stage,
    checkpointId,
    message: sanitize(error instanceof Error ? error.message : String(error)),
    impact: [
      "当前检查点尚未完成，后续步骤不会继续",
      "已完成检查点会按基线与证据有效性决定是否复用",
    ],
    recommendedActions:
      typed?.code === "AGENT_NO_PROGRESS"
        ? [
            "查看最后一个失败命令；同一命令连续三次失败且结果相同，本轮执行已停止",
            "修复环境或调整实现后继续；不要原样反复重试，已有代码和检查点均已保留",
          ]
        : typed?.code === "USAGE_LIMIT"
        ? [
            "无需重新录入需求或重跑已通过步骤；代码、日志、计划和检查点均已保留",
            "等待提示中的额度恢复时间后继续当前检查点；恢复前反复点击不会成功",
          ]
        : typed?.code === "DEVELOPMENT_NO_CHANGES"
        ? [
            "本轮未产生代码修改，无需检查本地更改区或重复执行开发检查",
            "点击“重新修复”重新执行实现；也可先补充文件线索或约束后重试",
          ]
        : typed?.code === "DEVELOPMENT_VALIDATION_INCOMPLETE" ||
            typed?.code === "DEVELOPMENT_CHECK_FAILED"
          ? [
              "查看具体检查项：已保存代码不等于开发检查已通过；历史质量问题须有同环境基线证据，不能直接忽略",
              "点击“重新执行开发检查”只补齐验证，不重复实现；若确认实现错误，再选择“重新修复”",
            ]
          : typed?.code === "TEST_BROWSER_PREPARATION"
            ? [
                "专用测试浏览器流程已取消；点击“直接重试”继续尚未执行的自动检查，无需重新评估或开发",
                "自动检查完成后，在常用浏览器中按页面用例自行验证并确认结果",
              ]
            : typed?.code === "TEST_INCOMPLETE"
              ? [
                  "查看未完成用例的具体原因，补齐测试地址、启动项目、浏览器工具或测试账号等所需条件；无需重录需求",
                  "在原任务补充信息后重试测试；有效的已通过检查点会保留，未执行用例不会算作通过",
                ]
              : typed?.code === "TEST_COMMAND_FAILED"
                ? [
                    "展开失败的工程检查，查看 Studio 已整理的失败文件、用例数量和首要原因；无需补充需求描述",
                    "若任务开始前的同提交基线通过，点击“修复并重测”；若同一基线也失败，再将其作为历史测试问题单独治理",
                  ]
                : typed?.code === "AGENT_READ_BLOCKED"
                  ? [
                      "查看执行日志中的命令拒绝或沙箱初始化原因，联系 Studio 维护者处理；不要关闭安全限制",
                      "处理后在原任务重试源码评估；无需补充需求或重建任务",
                    ]
                  : typed?.code === "AGENT_PLAN_INVALID"
                    ? [
                        "检查提示中具体计划步骤的文件范围或字段",
                        "纯验证动作应放入测试用例；补充实际文件线索后重试此检查点，无需重建任务",
                      ]
                    : typed?.code === "NETWORK_LOST" && kind === "agent"
                      ? [
                          "检查系统代理、网络连接及 Codex 服务可达性",
                          "连接恢复后重试当前检查点；无需重录需求，已有代码保留",
                        ]
                      : operations[kind],
    retryable: typed?.retryable ?? true,
    at: new Date().toISOString(),
  };
}
