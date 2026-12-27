import { describe, expect, it } from "vitest";
import type { Id } from "../../_generated/dataModel";
import { computeTrustScores, type TrustUserInput } from "../../trustMath";
import {
  canAcceptOpenChain,
  findOpenChainCandidates,
  getDebtCeiling,
} from "../openChain";
import type { OfferData } from "../types";

const u = (id: string) => id as Id<"users">;
const s = (id: string) => id as Id<"skills">;
const o = (id: string) => id as Id<"offers">;

describe("computeTrustScores (bounded neutral-centered 2-hop trust)", () => {
  it("centers ratings around 3.0 so neutral neighbors apply zero adjustment", () => {
    const users: TrustUserInput[] = [
      { id: "A", reputation: 3.7, totalRatings: 4 },
      { id: "B", reputation: 3.0, totalRatings: 5 },
      { id: "C", reputation: 3.0, totalRatings: 5 },
    ];
    const neighbors = new Map<string, Set<string>>([
      ["A", new Set(["B"])],
      ["B", new Set(["A", "C"])],
      ["C", new Set(["B"])],
    ]);

    const scores = computeTrustScores(users, neighbors);
    expect(scores.get("A")?.networkTrust).toBe(3.7);
  });

  it("applies 0.5 weight for 1-hop and 0.2 weight for 2-hop neighbors", () => {
    const users: TrustUserInput[] = [
      { id: "A", reputation: 3.0, totalRatings: 3 },
      { id: "B", reputation: 4.0, totalRatings: 5 }, // delta = +1.0 -> 1-hop contributes +0.5
      { id: "C", reputation: 5.0, totalRatings: 5 }, // delta = +2.0 -> 2-hop contributes +0.4
    ];
    const neighbors = new Map<string, Set<string>>([
      ["A", new Set(["B"])],
      ["B", new Set(["A", "C"])],
      ["C", new Set(["B"])],
    ]);

    const scores = computeTrustScores(users, neighbors);
    // 3.0 + 0.5*(1.0) + 0.2*(2.0) = 3.90
    expect(scores.get("A")?.networkTrust).toBe(3.9);
  });

  it("normalizes by neighbor count so high-degree hubs do not explode", () => {
    const users: TrustUserInput[] = [
      { id: "hub", reputation: 3.5, totalRatings: 10 },
    ];
    const hubNeighbors = new Set<string>();
    const neighbors = new Map<string, Set<string>>([["hub", hubNeighbors]]);

    for (let i = 0; i < 50; i++) {
      const id = `n${i}`;
      users.push({ id, reputation: 4.0, totalRatings: 5 });
      hubNeighbors.add(id);
      neighbors.set(id, new Set(["hub"]));
    }

    const scores = computeTrustScores(users, neighbors);
    // meanDelta1 = (4.0 - 3.0) = 1.0 regardless of having 50 neighbors -> +0.5
    expect(scores.get("hub")?.networkTrust).toBe(4.0);
  });

  it("handles cold-start users smoothly without crashing from 5.0 to 1.5", () => {
    const users: TrustUserInput[] = [
      { id: "newcomer", reputation: 5.0, totalRatings: 0 },
      { id: "veteran", reputation: 5.0, totalRatings: 10 },
    ];
    const neighbors = new Map<string, Set<string>>([
      ["newcomer", new Set(["veteran"])],
      ["veteran", new Set(["newcomer"])],
    ]);

    const scores = computeTrustScores(users, neighbors);
    // Newcomer anchors at neutral 3.0 + 0.5*(5.0 - 3.0) = 4.0 (not 1.5!)
    expect(scores.get("newcomer")?.networkTrust).toBe(4.0);
    // Veteran gets zero Sybil boost from unrated newcomer (stays at 5.0)
    expect(scores.get("veteran")?.networkTrust).toBe(5.0);
  });

  it("clamps final networkTrust strictly to [1.0, 5.0] rounded to 2 decimals", () => {
    const users: TrustUserInput[] = [
      { id: "top", reputation: 4.8, totalRatings: 5 },
      { id: "bottom", reputation: 1.2, totalRatings: 5 },
      { id: "angel", reputation: 5.0, totalRatings: 10 },
      { id: "villain", reputation: 1.0, totalRatings: 10 },
    ];
    const neighbors = new Map<string, Set<string>>([
      ["top", new Set(["angel"])],
      ["angel", new Set(["top"])],
      ["bottom", new Set(["villain"])],
      ["villain", new Set(["bottom"])],
    ]);

    const scores = computeTrustScores(users, neighbors);
    expect(scores.get("top")?.networkTrust).toBe(5.0);
    expect(scores.get("bottom")?.networkTrust).toBe(1.0);
    for (const [, score] of scores) {
      expect(score.networkTrust).toBeGreaterThanOrEqual(1.0);
      expect(score.networkTrust).toBeLessThanOrEqual(5.0);
    }
  });
});

describe("Open-Chain Karma debt ceiling rules", () => {
  it("sets debt ceiling to -1 for newcomers and -2 after 1+ completed trades", () => {
    expect(getDebtCeiling(0)).toBe(-1);
    expect(getDebtCeiling(1)).toBe(-2);
    expect(getDebtCeiling(12)).toBe(-2);
  });

  it("enforces debt ceiling boundaries accurately", () => {
    // Newcomer (ceiling -1)
    expect(canAcceptOpenChain(0, 1.0, 0)).toBe(true);
    expect(canAcceptOpenChain(0, 1.5, 0)).toBe(false);
    expect(canAcceptOpenChain(0.5, 1.5, 0)).toBe(true);

    // Established user (ceiling -2)
    expect(canAcceptOpenChain(0, 2.0, 1)).toBe(true);
    expect(canAcceptOpenChain(0, 2.5, 1)).toBe(false);
    expect(canAcceptOpenChain(-1.0, 1.0, 3)).toBe(true);
    expect(canAcceptOpenChain(-1.0, 1.5, 3)).toBe(false);

    // Invalid non-positive effort costs rejected
    expect(canAcceptOpenChain(5, 0, 2)).toBe(false);
    expect(canAcceptOpenChain(5, -1, 2)).toBe(false);
  });

  it("excludes locked, fulfilled, and self offers in findOpenChainCandidates", () => {
    const offers: OfferData[] = [
      { _id: o("o1"), userId: u("uGiver"), skillId: s("s1"), effortUnits: 2, tier: "skilled", locked: false, status: "open" },
      { _id: o("o2"), userId: u("uGiver"), skillId: s("s1"), effortUnits: 2, tier: "skilled", locked: true, status: "locked" },
      { _id: o("o3"), userId: u("uGiver"), skillId: s("s1"), effortUnits: 2, tier: "skilled", locked: false, status: "fulfilled" },
      { _id: o("o4"), userId: u("uReceiver"), skillId: s("s1"), effortUnits: 2, tier: "skilled", locked: false, status: "open" },
    ];

    const candidates = findOpenChainCandidates(u("uReceiver"), s("s1"), offers);
    expect(candidates).toHaveLength(1);
    expect(candidates[0].offerId).toBe("o1");
    expect(candidates[0].effortValue).toBe(1.5);
  });
});
