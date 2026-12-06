import type { Task } from "../src/shared/contracts";
import { canContinueDevelopment } from "../src/renderer/RunView";

const task = (
  kind: Task["kind"],
  status: Task["status"],
  blockers: string[] = [],
): Task =>
  ({ kind, status, plan: { blockers } } as Task);

test.each(["text", "design"] as const)(
  "a ready %s requirement exposes continue development",
  (kind) => {
    expect(canContinueDevelopment(task(kind, "ready"))).toBe(true);
  },
);

test("a ready bug keeps its dedicated repair action", () => {
  expect(canContinueDevelopment(task("bug", "ready"))).toBe(false);
});

test("a ready requirement with a hard blocker cannot continue development", () => {
  expect(
    canContinueDevelopment(
      task("text", "ready", ["缺少生产接口授权，无法安全实现。"]),
    ),
  ).toBe(false);
});

test("an explicitly non-blocking assessment note does not hide continue development", () => {
  expect(
    canContinueDevelopment(
      task("text", "ready", [
        "eBPF 真实验收待后续联调；此项不阻塞当前样式与 JVM 模板开发。",
      ]),
    ),
  ).toBe(true);
});
