

import { Id } from "../_generated/dataModel";

interface OpenChainCandidate {
  offerId: Id<"offers">;
  giverId: Id<"users">;
  receiverId: Id<"users">;
  skillId: Id<"skills">;
  effortValue: number;
}


export function getDebtCeiling(completedTrades: number): number {
  return completedTrades >= 1 ? -2 : -1;
}


export function canAcceptOpenChain(
  currentBalance: number,
  effortCost: number,
  completedTrades: number
): boolean {
  const ceiling = getDebtCeiling(completedTrades);
  const newBalance = currentBalance - effortCost;
  return newBalance >= ceiling;
}


export function findOpenChainCandidates(
  wantUserId: Id<"users">,
  wantSkillId: Id<"skills">,
  offers: Array<{
    _id: Id<"offers">;
    userId: Id<"users">;
    skillId: Id<"skills">;
    effortUnits: number;
    tier: string;
    locked: boolean;
  }>
): OpenChainCandidate[] {
  const TIER_MULTIPLIERS: Record<string, number> = {
    general: 1.0,
    skilled: 1.5,
    custom: 2.0,
  };

  return offers
    .filter(
      (o) =>
        !o.locked &&
        o.skillId === wantSkillId &&
        o.userId !== wantUserId 
    )
    .map((o) => ({
      offerId: o._id,
      giverId: o.userId,
      receiverId: wantUserId,
      skillId: o.skillId,
      effortValue: o.effortUnits * 0.5 * (TIER_MULTIPLIERS[o.tier] ?? 1.0),
    }));
}
