

import type { AdjacencyList, CandidateLoop, Edge, LoopMember } from "./types";
import { buildReverseIndex } from "./graph";

export function findTwoCycles(adjacency: AdjacencyList): CandidateLoop[] {
  const reverseIndex = buildReverseIndex(adjacency);
  const seen = new Set<string>(); 
  const candidates: CandidateLoop[] = [];

  for (const [, edges] of adjacency) {
    for (const edge of edges) {
      
      const pairKey = [edge.from, edge.to].sort().join(":");
      if (seen.has(pairKey)) continue;

      
      const reverseKey = `${edge.from}:${edge.to}`;
      const reverseEdge = reverseIndex.get(reverseKey);

      if (reverseEdge) {
        seen.add(pairKey);

        
        
        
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

        candidates.push({
          members,
          type: "2-cycle",
          balanceScore: 0, 
        });
      }
    }
  }

  return candidates;
}
