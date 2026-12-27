export const MIN_TRUST = 1.0;
export const MAX_TRUST = 5.0;
export const NEUTRAL_TRUST = 3.0;
export const HOP1_WEIGHT = 0.5;
export const HOP2_WEIGHT = 0.2;
export const MAX_NETWORK_ADJUSTMENT = 1.0;

export interface TrustUserInput {
  id: string;
  reputation: number;
  totalRatings: number;
}

export interface ComputedTrustScore {
  baseTrust: number;
  networkTrust: number;
}

function clampTrust(value: number): number {
  const clamped = Math.max(MIN_TRUST, Math.min(MAX_TRUST, value));
  return Math.round(clamped * 100) / 100;
}

/**
 * Computes bounded 2-hop trust propagation across a trade neighbor graph.
 *
 * - Neighbor ratings are centered around neutral (3.0 on the 1-5 scale) so
 *   high-trust neighbors lift scores and low-trust neighbors pull them down.
 * - Unrated neighbors (totalRatings === 0) use neutral 3.0 as their effective
 *   base so newly created accounts cannot grant free Sybil trust boosts.
 * - 1-hop (weight 0.5) and 2-hop (weight 0.2) contributions are normalized by
 *   neighbor count so high-degree hubs never explode.
 * - Cold-start users (totalRatings === 0) anchor smoothly around neutral 3.0
 *   plus neighbor propagation rather than crashing to 1.5.
 * - Final networkTrust is strictly clamped to [1.0, 5.0] rounded to 2 decimals.
 */
export function computeTrustScores(
  users: TrustUserInput[],
  neighbors: Map<string, Set<string>>
): Map<string, ComputedTrustScore> {
  const effectiveBase = new Map<string, number>();
  for (const u of users) {
    const base =
      u.totalRatings === 0 ? NEUTRAL_TRUST : clampTrust(u.reputation);
    effectiveBase.set(u.id, base);
  }

  const results = new Map<string, ComputedTrustScore>();

  for (const u of users) {
    const hop1 = neighbors.get(u.id) ?? new Set<string>();

    let meanDelta1 = 0;
    if (hop1.size > 0) {
      let sumDelta1 = 0;
      for (const n of hop1) {
        const neighborBase = effectiveBase.get(n) ?? NEUTRAL_TRUST;
        sumDelta1 += neighborBase - NEUTRAL_TRUST;
      }
      meanDelta1 = sumDelta1 / hop1.size;
    }

    const hop2 = new Set<string>();
    for (const n of hop1) {
      const neighborsOfN = neighbors.get(n);
      if (!neighborsOfN) continue;
      for (const nOfN of neighborsOfN) {
        if (nOfN !== u.id && !hop1.has(nOfN)) {
          hop2.add(nOfN);
        }
      }
    }

    let meanDelta2 = 0;
    if (hop2.size > 0) {
      let sumDelta2 = 0;
      for (const n of hop2) {
        const neighborBase = effectiveBase.get(n) ?? NEUTRAL_TRUST;
        sumDelta2 += neighborBase - NEUTRAL_TRUST;
      }
      meanDelta2 = sumDelta2 / hop2.size;
    }

    const rawAdjustment = HOP1_WEIGHT * meanDelta1 + HOP2_WEIGHT * meanDelta2;
    const cappedAdjustment = Math.max(
      -MAX_NETWORK_ADJUSTMENT,
      Math.min(MAX_NETWORK_ADJUSTMENT, rawAdjustment)
    );

    const anchor =
      u.totalRatings === 0 ? NEUTRAL_TRUST : clampTrust(u.reputation);
    const networkTrust = clampTrust(anchor + cappedAdjustment);

    results.set(u.id, {
      baseTrust: clampTrust(u.reputation),
      networkTrust,
    });
  }

  return results;
}
