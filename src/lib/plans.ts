import { PLAN_LIMITS } from "@/lib/constants";
import type { PlanTier } from "@/types";

export function getPlanLimits(plan: PlanTier) {
  return PLAN_LIMITS[plan];
}

export function assertWithinLimit(
  plan: PlanTier,
  resource: "clients" | "campaigns" | "members",
  currentCount: number,
): void {
  const limits = getPlanLimits(plan);
  const max = limits[resource];
  if (currentCount >= max) {
    throw new Error(
      `Plan limit reached: ${resource} (${max} on ${plan}). Upgrade to add more.`,
    );
  }
}
