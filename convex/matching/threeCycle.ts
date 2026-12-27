import type { AdjacencyList, CandidateLoop, Edge } from "./types";
import { MAX_DEVIATION } from "./effortBalance";

const FLOAT_EPSILON = 1e-9;

/**
 * Canonicalizes a directed 3-cycle U -> V -> W -> U by rotating so the
 * lexicographically smallest user ID comes first while preserving direction.
 * Thus A -> B -> C -> A ("A:B:C") and A -> C -> B -> A ("A:C:B") stay distinct.
 */
export function canonicalizeDirectedThreeCycle(
  u: string,
  v: string,
  w: string
): string {
  if (u <= v && u <= w) return `${u}:${v}:${w}`;
  if (v <= u && v <= w) return `${v}:${w}:${u}`;
  return `${w}:${u}:${v}`;
}

/**
 * Finds effort-balanced directed 3-cycles (U -> V -> W -> U).
 * Evaluates all parallel edge combinations across (U->V, V->W, W->U) and
 * filters by effort balance BEFORE deduplicating by canonical rotated cycle.
 *
 * Because every directed 3-cycle has a unique rotation starting at its
 * lexicographically smallest vertex U (U < V and U < W, V !== W), iterating
 * only U < V and U < W visits each directed 3-cycle exactly once (keeping
 * A->B->C->A and A->C->B->A distinct without colliding).
 */
export function findThreeCycles(adjacency: AdjacencyList): CandidateLoop[] {
  const byPair = new Map<string, Map<string, Edge[]>>();
  const incomingByTarget = new Map<string, Map<string, Edge[]>>();

  for (const [from, edges] of adjacency) {
    let targetMap = byPair.get(from);
    if (!targetMap) {
      targetMap = new Map<string, Edge[]>();
      byPair.set(from, targetMap);
    }
    for (const edge of edges) {
      const to = edge.to as string;
      const outBucket = targetMap.get(to);
      if (outBucket) {
        outBucket.push(edge);
      } else {
        targetMap.set(to, [edge]);
      }

      if (from > to) {
        let inMap = incomingByTarget.get(to);
        if (!inMap) {
          inMap = new Map<string, Edge[]>();
          incomingByTarget.set(to, inMap);
        }
        const inBucket = inMap.get(from);
        if (inBucket) {
          inBucket.push(edge);
        } else {
          inMap.set(from, [edge]);
        }
      }
    }
  }

  const results: CandidateLoop[] = [];
  const threshold = MAX_DEVIATION + FLOAT_EPSILON;

  for (const [uKey, uTargets] of byPair) {
    const incomingToU = incomingByTarget.get(uKey);
    if (!incomingToU) continue;

    for (const [vKey, edgesUV] of uTargets) {
      if (vKey <= uKey) continue;

      const vTargets = byPair.get(vKey);
      if (!vTargets) continue;

      for (const [wKey, edgesVW] of vTargets) {
        if (wKey <= uKey || wKey === vKey) continue;

        const edgesWU = incomingToU.get(wKey);
        if (!edgesWU) continue;

        let bestScore = -1;
        let bestUV: Edge | null = null;
        let bestVW: Edge | null = null;
        let bestWU: Edge | null = null;

        outer: for (let i = 0; i < edgesUV.length; i++) {
          const edgeUV = edgesUV[i];
          const e1 = edgeUV.effortValue;
          if (e1 <= 0) continue;

          for (let j = 0; j < edgesVW.length; j++) {
            const edgeVW = edgesVW[j];
            const e2 = edgeVW.effortValue;
            if (e2 <= 0) continue;

            // Pruning: adding a third edge can never decrease (max - min) / max
            const max12 = e1 >= e2 ? e1 : e2;
            const min12 = e1 <= e2 ? e1 : e2;
            if ((max12 - min12) / max12 > threshold) continue;

            for (let k = 0; k < edgesWU.length; k++) {
              const edgeWU = edgesWU[k];
              const e3 = edgeWU.effortValue;
              if (e3 <= 0) continue;

              const maxE = e3 > max12 ? e3 : max12;
              const minE = e3 < min12 ? e3 : min12;
              const deviation = (maxE - minE) / maxE;
              if (deviation > threshold) continue;

              const score = 1 - deviation;
              if (score > bestScore) {
                bestScore = score;
                bestUV = edgeUV;
                bestVW = edgeVW;
                bestWU = edgeWU;
                if (score >= 1 - FLOAT_EPSILON) break outer;
              }
            }
          }
        }

        if (bestUV && bestVW && bestWU) {
          results.push({
            type: "3-cycle",
            balanceScore: Math.max(0, bestScore),
            members: [
              {
                giverId: bestUV.from,
                receiverId: bestUV.to,
                skillId: bestUV.skillId,
                offerId: bestUV.offerId,
                wantId: bestUV.wantId,
                givenEffort: bestUV.effortValue,
              },
              {
                giverId: bestVW.from,
                receiverId: bestVW.to,
                skillId: bestVW.skillId,
                offerId: bestVW.offerId,
                wantId: bestVW.wantId,
                givenEffort: bestVW.effortValue,
              },
              {
                giverId: bestWU.from,
                receiverId: bestWU.to,
                skillId: bestWU.skillId,
                offerId: bestWU.offerId,
                wantId: bestWU.wantId,
                givenEffort: bestWU.effortValue,
              },
            ],
          });
        }
      }
    }
  }

  return results;
}
