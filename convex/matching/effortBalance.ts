import type { CandidateLoop } from "./types";

export const MAX_DEVIATION = 0.2;
const FLOAT_EPSILON = 1e-9;

export function computeDeviation(efforts: number[]): number {
  if (efforts.length === 0) return Infinity;
  const maxEffort = Math.max(...efforts);
  const minEffort = Math.min(...efforts);
  if (maxEffort <= 0 || minEffort < 0) return Infinity;
  return (maxEffort - minEffort) / maxEffort;
}

export function isEffortBalanced(efforts: number[]): boolean {
  return computeDeviation(efforts) <= MAX_DEVIATION + FLOAT_EPSILON;
}

export function computeBalanceScore(efforts: number[]): number {
  const deviation = computeDeviation(efforts);
  if (!Number.isFinite(deviation)) return 0;
  return Math.max(0, 1 - deviation);
}

export function filterByEffortBalance(candidates: CandidateLoop[]): CandidateLoop[] {
  const balanced: CandidateLoop[] = [];

  for (const loop of candidates) {
    const efforts = loop.members.map((m) => m.givenEffort);
    const deviation = computeDeviation(efforts);

    if (deviation <= MAX_DEVIATION + FLOAT_EPSILON) {
      balanced.push({
        ...loop,
        balanceScore: Math.max(0, 1 - deviation),
      });
    }
  }

  balanced.sort((a, b) => b.balanceScore - a.balanceScore);
  return balanced;
}

/**
 * Greedy disjoint selection across balanced candidate loops.
 * Ensures neither an offerId nor a wantId is double-booked into multiple loops.
 */
export function selectDisjointLoops(balancedCandidates: CandidateLoop[]): CandidateLoop[] {
  const claimedOffers = new Set<string>();
  const claimedWants = new Set<string>();
  const selected: CandidateLoop[] = [];

  for (const candidate of balancedCandidates) {
    const hasConflict = candidate.members.some(
      (m) =>
        claimedOffers.has(m.offerId as string) ||
        claimedWants.has(m.wantId as string)
    );
    if (hasConflict) continue;

    for (const member of candidate.members) {
      claimedOffers.add(member.offerId as string);
      claimedWants.add(member.wantId as string);
    }

    selected.push(candidate);
  }

  return selected;
}
