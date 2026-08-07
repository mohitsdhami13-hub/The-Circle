

import type { AdjacencyList, CandidateLoop, LoopMember } from "./types";

export function findThreeCycles(adjacency: AdjacencyList): CandidateLoop[] {
  const seen = new Set<string>();
  const candidates: CandidateLoop[] = [];

  for (const [, edgesFromU] of adjacency) {
    for (const edgeUV of edgesFromU) {
      const U = edgeUV.from;
      const V = edgeUV.to;

      
      const edgesFromV = adjacency.get(V as string);
      if (!edgesFromV) continue;

      for (const edgeVW of edgesFromV) {
        const W = edgeVW.to;

        
        if (W === U) continue;
        
        if (W === V) continue;

        
        const edgesFromW = adjacency.get(W as string);
        if (!edgesFromW) continue;

        const edgeWU = edgesFromW.find((e) => e.to === U);
        if (!edgeWU) continue;

        
        const cycleKey = [U, V, W].sort().join(":");
        if (seen.has(cycleKey)) continue;
        seen.add(cycleKey);

        const members: LoopMember[] = [
          {
            giverId: U,
            receiverId: V,
            skillId: edgeUV.skillId,
            offerId: edgeUV.offerId,
            wantId: edgeUV.wantId,
            givenEffort: edgeUV.effortValue,
          },
          {
            giverId: V,
            receiverId: W,
            skillId: edgeVW.skillId,
            offerId: edgeVW.offerId,
            wantId: edgeVW.wantId,
            givenEffort: edgeVW.effortValue,
          },
          {
            giverId: W,
            receiverId: U,
            skillId: edgeWU.skillId,
            offerId: edgeWU.offerId,
            wantId: edgeWU.wantId,
            givenEffort: edgeWU.effortValue,
          },
        ];

        candidates.push({
          members,
          type: "3-cycle",
          balanceScore: 0, 
        });
      }
    }
  }

  return candidates;
}
