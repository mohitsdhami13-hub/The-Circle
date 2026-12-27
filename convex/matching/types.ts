import { Id } from "../_generated/dataModel";

export type ItemStatus = "open" | "locked" | "fulfilled";

export const TIER_MULTIPLIERS: Record<string, number> = {
  general: 1.0,
  skilled: 1.5,
  custom: 2.0,
};

export function computeOfferEffortValue(effortUnits: number, tier: string): number {
  return effortUnits * 0.5 * (TIER_MULTIPLIERS[tier] ?? 1.0);
}

export interface OfferData {
  _id: Id<"offers">;
  userId: Id<"users">;
  skillId: Id<"skills">;
  effortUnits: number;
  tier: string;
  locked?: boolean;
  status?: ItemStatus;
}

export interface WantData {
  _id: Id<"wants">;
  userId: Id<"users">;
  skillId: Id<"skills">;
  effortUnits: number;
  tier: string;
  status?: ItemStatus;
}

export interface Edge {
  from: Id<"users">;
  to: Id<"users">;
  skillId: Id<"skills">;
  offerId: Id<"offers">;
  wantId: Id<"wants">;
  effortValue: number;
}

export interface LoopMember {
  giverId: Id<"users">;
  receiverId: Id<"users">;
  skillId: Id<"skills">;
  offerId: Id<"offers">;
  wantId: Id<"wants">;
  givenEffort: number;
}

export interface CandidateLoop {
  members: LoopMember[];
  type: "2-cycle" | "3-cycle";
  balanceScore: number;
}

export type AdjacencyList = Map<string, Edge[]>;
