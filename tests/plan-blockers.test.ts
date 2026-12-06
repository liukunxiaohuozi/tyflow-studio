import { partitionPlanBlockers } from "../src/shared/plan-blockers";

test("separates explicitly non-blocking notes from hard blockers", () => {
  expect(
    partitionPlanBlockers([
      "完整 eBPF 验收仍缺接口依据；此项不阻塞当前样式及 JVM 模板开发。",
      "缺少必要鉴权参数，无法开始实现。",
    ]),
  ).toEqual({
    hard: ["缺少必要鉴权参数，无法开始实现。"],
    advisory: [
      "完整 eBPF 验收仍缺接口依据；此项不阻塞当前样式及 JVM 模板开发。",
    ],
  });
});
