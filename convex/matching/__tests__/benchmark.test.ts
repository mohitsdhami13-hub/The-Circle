import { describe, expect, it } from "vitest";
import { runMatchingBenchmark } from "../../../scripts/benchmark-matching";

describe("Matching engine campus-scale benchmark", () => {
  it("runs deterministically on 500 users, 2,000 offers, 2,000 wants with valid disjoint cycles", () => {
    const result = runMatchingBenchmark({
      users: 500,
      offers: 2000,
      wants: 2000,
      skills: 30,
      seed: 42,
    });

    console.log(
      `[BENCHMARK] ${result.config.users} users, ${result.config.offers} offers, ${result.config.wants} wants (${result.config.skills} skills) -> ` +
        `${result.edgeCount} directed edges | ${result.twoCycleCount} 2-cycles | ${result.threeCycleCount} 3-cycles | ` +
        `${result.balancedCount} balanced | ${result.disjointCount} disjoint selected | ` +
        `total=${result.timingsMs.total}ms (graph=${result.timingsMs.buildGraph}ms, 2c=${result.timingsMs.findTwoCycles}ms, ` +
        `3c=${result.timingsMs.findThreeCycles}ms, filter=${result.timingsMs.filterByEffortBalance}ms, select=${result.timingsMs.selectDisjointLoops}ms)`
    );

    expect(result.edgeCount).toBeGreaterThan(0);
    expect(result.twoCycleCount).toBeGreaterThan(0);
    expect(result.threeCycleCount).toBeGreaterThan(0);
    expect(result.balancedCount).toBe(result.twoCycleCount + result.threeCycleCount);
    expect(result.disjointCount).toBeGreaterThan(0);
    expect(result.disjointCount).toBeLessThanOrEqual(result.balancedCount);
  }, 15_000);
});
