import type { AdjacencyList, CandidateLoop, LoopMember } from "./types";
import { buildReverseIndex } from "./graph";
import { computeBalanceScore, isEffortBalanced } from "./effortBalance";

/**
 * Finds effort-balanced 2-cycles (direct swaps U <-> V).
 * Evaluates all parallel edge combinations between each user pair and applies
 * effort-balance filtering BEFORE deduplicating each pair, retaining the most
 * balanced valid pairing for each unordered user pair.
 */
export function findTwoCycles(adjacency: AdjacencyList): CandidateLoop[] {
  const reverseIndex = buildReverseIndex(adjacency);
  const bestByPair = new Map<string, CandidateLoop>();

  for (const [, edges] of adjacency) {
    for (const edge of edges) {
      const fromKey = edge.from as string;
      const toKey = edge.to as string;

      // Visit each unordered pair {U, V} from the lexicographically smaller user
      if (fromKey >= toKey) continue;

      const reverseEdges = reverseIndex.get(`${fromKey}:${toKey}`);
      if (!reverseEdges || reverseEdges.length === 0) continue;

      const pairKey = `${fromKey}:${toKey}`;

      for (const reverseEdge of reverseEdges) {
        const efforts = [edge.effortValue, reverseEdge.effortValue];
        if (!isEffortBalanced(efforts)) continue;

        const balanceScore = computeBalanceScore(efforts);
        const existing = bestByPair.get(pairKey);
        if (existing && existing.balanceScore >= balanceScore) continue;

        const members: LoopMember[] = [
          {
            giverId: edge.from,
            receiverId: edge.to,
            skillId: edge.skillId,
            offerId: edge.offerId,
            wantId: edge.wantId,
            givenEffort: edge.effortValue,
          },
          {
            giverId: reverseEdge.from,
            receiverId: reverseEdge.to,
            skillId: reverseEdge.skillId,
            offerId: reverseEdge.offerId,
            wantId: reverseEdge.wantId,
            givenEffort: reverseEdge.effortValue,
          },
        ];

        bestByPair.set(pairKey, {
          members,
          type: "2-cycle",
          balanceScore,
        });
      }
    }
  }

  return Array.from(bestByPair.values());
}
