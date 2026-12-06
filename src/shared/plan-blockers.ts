import type { Plan } from "./contracts";

export function partitionPlanBlockers(items: string[]) {
  const hard: string[] = [];
  const advisory: string[] = [];
  for (const item of items) {
    if (
      /(?:不阻塞|非阻塞)/.test(item) ||
      /不影响[^。；]*(?:继续|当前|本次)[^。；]*开发/.test(item) ||
      /\bnon[- ]?blocking\b/i.test(item)
    )
      advisory.push(item);
    else hard.push(item);
  }
  return { hard, advisory };
}

export function hardPlanBlockers(items: string[]) {
  return partitionPlanBlockers(items).hard;
}

export function reconcilePlanBlockers(plan: Plan): Plan {
  const { hard, advisory } = partitionPlanBlockers(plan.blockers);
  if (!advisory.length) return plan;
  return {
    ...plan,
    blockers: hard,
    risks: [
      ...new Set([
        ...plan.risks,
        ...advisory.map((item) => `待后续确认（不阻塞当前开发）：${item}`),
      ]),
    ],
  };
}
