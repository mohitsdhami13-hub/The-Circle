import type { Id } from "../convex/_generated/dataModel";
import { buildGraph } from "../convex/matching/graph";
import { findTwoCycles } from "../convex/matching/twoCycle";
import { findThreeCycles } from "../convex/matching/threeCycle";
import {
  filterByEffortBalance,
  selectDisjointLoops,
} from "../convex/matching/effortBalance";
import type { OfferData, WantData } from "../convex/matching/types";

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function runMatchingBenchmark(config = {
  users: 500,
  offers: 2000,
  wants: 2000,
  skills: 30,
  seed: 42,
}) {
  const rand = mulberry32(config.seed);
  const tiers = ["general", "skilled", "custom"] as const;

  const userIds = Array.from(
    { length: config.users },
    (_, i) => `u${String(i).padStart(4, "0")}` as Id<"users">
  );
  const skillIds = Array.from(
    { length: config.skills },
    (_, i) => `s${String(i).padStart(2, "0")}` as Id<"skills">
  );

  const offers: OfferData[] = [];
  for (let i = 0; i < config.offers; i++) {
    offers.push({
      _id: `o${i}` as Id<"offers">,
      userId: userIds[Math.floor(rand() * userIds.length)],
      skillId: skillIds[Math.floor(rand() * skillIds.length)],
      effortUnits: 1 + Math.floor(rand() * 6),
      tier: tiers[Math.floor(rand() * tiers.length)],
      locked: false,
      status: "open",
    });
  }

  const wants: WantData[] = [];
  for (let i = 0; i < config.wants; i++) {
    wants.push({
      _id: `w${i}` as Id<"wants">,
      userId: userIds[Math.floor(rand() * userIds.length)],
      skillId: skillIds[Math.floor(rand() * skillIds.length)],
      effortUnits: 1 + Math.floor(rand() * 6),
      tier: tiers[Math.floor(rand() * tiers.length)],
      status: "open",
    });
  }

  const t0 = performance.now();
  const adjacency = buildGraph(offers, wants);
  const t1 = performance.now();
  const twoCycles = findTwoCycles(adjacency);
  const t2 = performance.now();
  const threeCycles = findThreeCycles(adjacency);
  const t3 = performance.now();
  const balanced = filterByEffortBalance([...twoCycles, ...threeCycles]);
  const t4 = performance.now();
  const disjoint = selectDisjointLoops(balanced);
  const t5 = performance.now();

  let edgeCount = 0;
  for (const [, edges] of adjacency) {
    edgeCount += edges.length;
  }

  return {
    config,
    edgeCount,
    twoCycleCount: twoCycles.length,
    threeCycleCount: threeCycles.length,
    balancedCount: balanced.length,
    disjointCount: disjoint.length,
    timingsMs: {
      buildGraph: Number((t1 - t0).toFixed(2)),
      findTwoCycles: Number((t2 - t1).toFixed(2)),
      findThreeCycles: Number((t3 - t2).toFixed(2)),
      filterByEffortBalance: Number((t4 - t3).toFixed(2)),
      selectDisjointLoops: Number((t5 - t4).toFixed(2)),
      total: Number((t5 - t0).toFixed(2)),
    },
  };
}

if (
  typeof process !== "undefined" &&
  process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/benchmark-matching.ts")
) {
  const result = runMatchingBenchmark();
  console.log(JSON.stringify(result, null, 2));
}
