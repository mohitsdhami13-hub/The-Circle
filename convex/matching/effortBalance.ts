

import type { CandidateLoop } from "./types";


const MAX_DEVIATION = 0.20;


export function filterByEffortBalance(candidates: CandidateLoop[]): CandidateLoop[] {
  const balanced: CandidateLoop[] = [];

  for (const loop of candidates) {
    const efforts = loop.members.map((m) => m.givenEffort);
    const maxEffort = Math.max(...efforts);
    const minEffort = Math.min(...efforts);

    
    if (maxEffort === 0) continue;

    const deviation = (maxEffort - minEffort) / maxEffort;

    if (deviation <= MAX_DEVIATION) {
      
      const balanceScore = 1 - deviation;

      balanced.push({
        ...loop,
        balanceScore,
      });
    }
  }

  
  balanced.sort((a, b) => b.balanceScore - a.balanceScore);

  return balanced;
}


export function computeBalanceScore(efforts: number[]): number {
  if (efforts.length === 0) return 0;
  const max = Math.max(...efforts);
  const min = Math.min(...efforts);
  if (max === 0) return 0;
  return 1 - (max - min) / max;
}
