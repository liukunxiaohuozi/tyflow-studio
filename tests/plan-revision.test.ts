import { mergePlanAdditions } from "../src/shared/plan-revision";
import type { Plan } from "../src/shared/contracts";

function basePlan(): Plan {
  return {
    summary: "原开发计划",
    deliveryLevel: "L1",
    orchestration: {
      useTyflow: false,
      useAutomatedTests: false,
      verificationScope: "验证原功能",
      reason: "原范围较小",
    },
    requirements: [
      {
        id: "REQ-001",
        text: "原需求",
        priority: "P1",
        source: "description",
      },
    ],
    planSteps: [
      {
        id: "PLAN-001",
        title: "实现原需求",
        covers: ["REQ-001"],
        expectedFiles: ["src/original.ts"],
      },
    ],
    steps: ["实现原需求"],
    risks: ["原风险"],
    testCases: [
      {
        id: "CASE-001",
        title: "验证原需求",
        covers: ["REQ-001"],
        verifies: ["PLAN-001"],
        priority: "P1",
        steps: ["执行原流程"],
        expected: "原功能正常",
      },
    ],
    blockers: [],
  };
}

test("supplement plan appends only new requirements, steps and cases", () => {
  const original = basePlan();
  const additions: Plan = {
    summary: "新增批量操作",
    deliveryLevel: "L2",
    orchestration: {
      useTyflow: true,
      useAutomatedTests: true,
      verificationScope: "验证批量操作",
      reason: "新增跨组件状态",
    },
    requirements: [
      {
        id: "REQ-001",
        text: "不允许覆盖的重复需求",
        priority: "P0",
        source: "manual",
      },
      {
        id: "REQ-002",
        text: "新增批量操作",
        priority: "P1",
        source: "manual",
      },
    ],
    planSteps: [
      {
        id: "PLAN-001",
        title: "不允许覆盖的重复步骤",
        covers: ["REQ-001"],
        expectedFiles: ["src/wrong.ts"],
      },
      {
        id: "PLAN-002",
        title: "实现批量操作",
        covers: ["REQ-002"],
        expectedFiles: ["src/batch.ts"],
      },
    ],
    steps: ["实现原需求", "实现批量操作"],
    risks: ["新增批量操作风险"],
    testCases: [
      {
        id: "CASE-001",
        title: "不允许覆盖的重复用例",
        steps: ["错误流程"],
        expected: "错误结果",
      },
      {
        id: "CASE-002",
        title: "验证批量操作",
        covers: ["REQ-002"],
        verifies: ["PLAN-002"],
        priority: "P1",
        steps: ["执行批量操作"],
        expected: "批量操作成功",
      },
    ],
    blockers: [],
  };

  const merged = mergePlanAdditions(original, additions);

  expect(merged.requirements?.[0]).toEqual(original.requirements?.[0]);
  expect(merged.planSteps?.[0]).toEqual(original.planSteps?.[0]);
  expect(merged.testCases[0]).toEqual(original.testCases[0]);
  expect(merged.requirements?.map((item) => item.id)).toEqual([
    "REQ-001",
    "REQ-002",
  ]);
  expect(merged.planSteps?.map((item) => item.id)).toEqual([
    "PLAN-001",
    "PLAN-002",
  ]);
  expect(merged.testCases.map((item) => item.id)).toEqual([
    "CASE-001",
    "CASE-002",
  ]);
  expect(merged.deliveryLevel).toBe("L2");
  expect(merged.orchestration).toMatchObject({
    useTyflow: true,
    useAutomatedTests: true,
  });
});
