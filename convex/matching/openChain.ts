import { Id } from "../_generated/dataModel";
import { computeOfferEffortValue, type OfferData } from "./types";

export interface OpenChainCandidate {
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
  if (effortCost <= 0) return false;
  const ceiling = getDebtCeiling(completedTrades);
  const newBalance = currentBalance - effortCost;
  return newBalance >= ceiling - 1e-9;
}

export function findOpenChainCandidates(
  wantUserId: Id<"users">,
  wantSkillId: Id<"skills">,
  offers: OfferData[]
): OpenChainCandidate[] {
  return offers
    .filter(
      (o) =>
        !o.locked &&
        (o.status === undefined || o.status === "open") &&
        o.skillId === wantSkillId &&
        o.userId !== wantUserId
    )
    .map((o) => ({
      offerId: o._id,
      giverId: o.userId,
      receiverId: wantUserId,
      skillId: o.skillId,
      effortValue: computeOfferEffortValue(o.effortUnits, o.tier),
    }));
}
