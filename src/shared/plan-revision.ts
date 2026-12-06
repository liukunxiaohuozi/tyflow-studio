import type { Plan } from "./contracts";

function appendUnique<T>(
  current: T[],
  additions: T[],
  key: (item: T) => string,
) {
  const seen = new Set(current.map(key));
  return [
    ...current,
    ...additions.filter((item) => {
      const value = key(item);
      if (seen.has(value)) return false;
      seen.add(value);
      return true;
    }),
  ];
}

function appendText(current: string, addition: string) {
  const next = addition.trim();
  if (!next || current.includes(next)) return current;
  return `${current}\n补充：${next}`;
}

const levelRank = { L1: 1, L2: 2, L3: 3 } as const;

/**
 * Preserve the approved plan verbatim and append only genuinely new scope.
 * Duplicate IDs are deliberately ignored so a model cannot rewrite an
 * already-approved requirement, implementation step, or test case.
 */
export function mergePlanAdditions(previous: Plan, additions: Plan): Plan {
  const previousLevel = previous.deliveryLevel ?? "L2";
  const additionLevel = additions.deliveryLevel ?? previousLevel;
  const deliveryLevel =
    levelRank[additionLevel] > levelRank[previousLevel]
      ? additionLevel
      : previousLevel;
  const previousOrchestration = previous.orchestration;
  const additionOrchestration = additions.orchestration;

  return {
    ...previous,
    summary: appendText(previous.summary, additions.summary),
    deliveryLevel,
    orchestration:
      previousOrchestration && additionOrchestration
        ? {
            useTyflow:
              previousOrchestration.useTyflow ||
              additionOrchestration.useTyflow,
            useAutomatedTests:
              previousOrchestration.useAutomatedTests ||
              additionOrchestration.useAutomatedTests,
            verificationScope: appendText(
              previousOrchestration.verificationScope,
              additionOrchestration.verificationScope,
            ),
            reason: appendText(
              previousOrchestration.reason,
              additionOrchestration.reason,
            ),
          }
        : previousOrchestration ?? additionOrchestration,
    requirements: appendUnique(
      previous.requirements ?? [],
      additions.requirements ?? [],
      (item) => item.id,
    ),
    planSteps: appendUnique(
      previous.planSteps ?? [],
      additions.planSteps ?? [],
      (item) => item.id,
    ),
    steps: appendUnique(previous.steps, additions.steps, (item) => item),
    risks: appendUnique(previous.risks, additions.risks, (item) => item),
    testCases: appendUnique(
      previous.testCases,
      additions.testCases,
      (item) => item.id,
    ),
    blockers: appendUnique(
      previous.blockers,
      additions.blockers,
      (item) => item,
    ),
  };
}
