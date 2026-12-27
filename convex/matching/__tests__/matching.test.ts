import { describe, expect, it } from "vitest";
import type { Id } from "../../_generated/dataModel";
import { buildGraph, buildReverseIndex } from "../graph";
import { findTwoCycles } from "../twoCycle";
import {
  canonicalizeDirectedThreeCycle,
  findThreeCycles,
} from "../threeCycle";
import {
  computeBalanceScore,
  filterByEffortBalance,
  isEffortBalanced,
  selectDisjointLoops,
} from "../effortBalance";
import type { CandidateLoop, OfferData, WantData } from "../types";

const u = (id: string) => id as Id<"users">;
const s = (id: string) => id as Id<"skills">;
const o = (id: string) => id as Id<"offers">;
const w = (id: string) => id as Id<"wants">;

describe("buildGraph & buildReverseIndex", () => {
  it("excludes locked/fulfilled offers, non-open wants, and self-edges", () => {
    const offers: OfferData[] = [
      { _id: o("o1"), userId: u("uA"), skillId: s("math"), effortUnits: 2, tier: "general", locked: false, status: "open" },
      { _id: o("o2"), userId: u("uA"), skillId: s("math"), effortUnits: 2, tier: "general", locked: true, status: "locked" },
      { _id: o("o3"), userId: u("uA"), skillId: s("math"), effortUnits: 2, tier: "general", locked: false, status: "fulfilled" },
    ];
    const wants: WantData[] = [
      { _id: w("wSelf"), userId: u("uA"), skillId: s("math"), effortUnits: 2, tier: "general", status: "open" },
      { _id: w("wOpen"), userId: u("uB"), skillId: s("math"), effortUnits: 2, tier: "general", status: "open" },
      { _id: w("wLocked"), userId: u("uC"), skillId: s("math"), effortUnits: 2, tier: "general", status: "locked" },
      { _id: w("wDone"), userId: u("uD"), skillId: s("math"), effortUnits: 2, tier: "general", status: "fulfilled" },
    ];

    const adj = buildGraph(offers, wants);
    const edges = adj.get("uA") ?? [];
    expect(edges).toHaveLength(1);
    expect(edges[0].offerId).toBe("o1");
    expect(edges[0].wantId).toBe("wOpen");
    expect(edges[0].to).toBe("uB");
  });

  it("preserves all parallel edges in buildReverseIndex", () => {
    const offers: OfferData[] = [
      { _id: o("o1"), userId: u("uB"), skillId: s("s1"), effortUnits: 1, tier: "general", locked: false, status: "open" },
      { _id: o("o2"), userId: u("uB"), skillId: s("s2"), effortUnits: 4, tier: "skilled", locked: false, status: "open" },
    ];
    const wants: WantData[] = [
      { _id: w("w1"), userId: u("uA"), skillId: s("s1"), effortUnits: 1, tier: "general", status: "open" },
      { _id: w("w2"), userId: u("uA"), skillId: s("s2"), effortUnits: 4, tier: "skilled", status: "open" },
    ];

    const adj = buildGraph(offers, wants);
    const reverse = buildReverseIndex(adj);
    const edgesBtoA = reverse.get("uA:uB");
    expect(edgesBtoA).toHaveLength(2);
    expect(edgesBtoA?.map((e) => e.offerId)).toEqual(["o1", "o2"]);
  });
});

describe("findTwoCycles (multi-edge & effort balance before dedupe)", () => {
  it("picks a balanced second parallel edge when the first fails the 20% deviation cap", () => {
    const offers: OfferData[] = [
      // Alice offers Bob two skills: s1 (effort 0.5h) and s2 (effort 3.0h)
      { _id: o("oA_small"), userId: u("uA"), skillId: s("s1"), effortUnits: 1, tier: "general", locked: false, status: "open" },
      { _id: o("oA_match"), userId: u("uA"), skillId: s("s2"), effortUnits: 4, tier: "skilled", locked: false, status: "open" },
      // Bob offers Alice s3 (effort 3.0h)
      { _id: o("oB_match"), userId: u("uB"), skillId: s("s3"), effortUnits: 4, tier: "skilled", locked: false, status: "open" },
    ];
    const wants: WantData[] = [
      { _id: w("wB_1"), userId: u("uB"), skillId: s("s1"), effortUnits: 1, tier: "general", status: "open" },
      { _id: w("wB_2"), userId: u("uB"), skillId: s("s2"), effortUnits: 4, tier: "skilled", status: "open" },
      { _id: w("wA_3"), userId: u("uA"), skillId: s("s3"), effortUnits: 4, tier: "skilled", status: "open" },
    ];

    const adj = buildGraph(offers, wants);
    const cycles = findTwoCycles(adj);

    expect(cycles).toHaveLength(1);
    expect(cycles[0].type).toBe("2-cycle");
    expect(cycles[0].balanceScore).toBe(1);
    expect(cycles[0].members.map((m) => m.offerId)).toContain("oA_match");
    expect(cycles[0].members.map((m) => m.offerId)).toContain("oB_match");
  });

  it("evaluates parallel reverse edges too and selects the highest balance score", () => {
    const offers: OfferData[] = [
      { _id: o("oA"), userId: u("uA"), skillId: s("s1"), effortUnits: 4, tier: "general", locked: false, status: "open" }, // 2.0h
      { _id: o("oB_bad"), userId: u("uB"), skillId: s("s2"), effortUnits: 1, tier: "general", locked: false, status: "open" }, // 0.5h (fails)
      { _id: o("oB_ok"), userId: u("uB"), skillId: s("s3"), effortUnits: 3, tier: "general", locked: false, status: "open" }, // 1.5h (25% dev -> fails)
      { _id: o("oB_good"), userId: u("uB"), skillId: s("s4"), effortUnits: 4, tier: "general", locked: false, status: "open" }, // 2.0h (0% dev -> passes)
    ];
    const wants: WantData[] = [
      { _id: w("wB1"), userId: u("uB"), skillId: s("s1"), effortUnits: 4, tier: "general", status: "open" },
      { _id: w("wA2"), userId: u("uA"), skillId: s("s2"), effortUnits: 1, tier: "general", status: "open" },
      { _id: w("wA3"), userId: u("uA"), skillId: s("s3"), effortUnits: 3, tier: "general", status: "open" },
      { _id: w("wA4"), userId: u("uA"), skillId: s("s4"), effortUnits: 4, tier: "general", status: "open" },
    ];

    const adj = buildGraph(offers, wants);
    const cycles = findTwoCycles(adj);
    expect(cycles).toHaveLength(1);
    expect(cycles[0].members.map((m) => m.offerId)).toEqual(["oA", "oB_good"]);
  });
});

describe("findThreeCycles (directed rotation dedupe & parallel edges)", () => {
  it("canonicalizes rotations identically while keeping opposite directions distinct", () => {
    expect(canonicalizeDirectedThreeCycle("A", "B", "C")).toBe("A:B:C");
    expect(canonicalizeDirectedThreeCycle("B", "C", "A")).toBe("A:B:C");
    expect(canonicalizeDirectedThreeCycle("C", "A", "B")).toBe("A:B:C");

    expect(canonicalizeDirectedThreeCycle("A", "C", "B")).toBe("A:C:B");
    expect(canonicalizeDirectedThreeCycle("C", "B", "A")).toBe("A:C:B");
    expect(canonicalizeDirectedThreeCycle("B", "A", "C")).toBe("A:C:B");

    expect(canonicalizeDirectedThreeCycle("A", "B", "C")).not.toBe(
      canonicalizeDirectedThreeCycle("A", "C", "B")
    );
  });

  it("keeps opposite directed 3-cycles A->B->C->A and A->C->B->A distinct while deduplicating rotations", () => {
    const offers: OfferData[] = [
      // Forward cycle A -> B -> C -> A
      { _id: o("oAB"), userId: u("A"), skillId: s("sAB"), effortUnits: 2, tier: "skilled", locked: false, status: "open" },
      { _id: o("oBC"), userId: u("B"), skillId: s("sBC"), effortUnits: 2, tier: "skilled", locked: false, status: "open" },
      { _id: o("oCA"), userId: u("C"), skillId: s("sCA"), effortUnits: 2, tier: "skilled", locked: false, status: "open" },
      // Reverse cycle A -> C -> B -> A
      { _id: o("oAC"), userId: u("A"), skillId: s("sAC"), effortUnits: 2, tier: "skilled", locked: false, status: "open" },
      { _id: o("oCB"), userId: u("C"), skillId: s("sCB"), effortUnits: 2, tier: "skilled", locked: false, status: "open" },
      { _id: o("oBA"), userId: u("B"), skillId: s("sBA"), effortUnits: 2, tier: "skilled", locked: false, status: "open" },
    ];
    const wants: WantData[] = [
      { _id: w("wAB"), userId: u("B"), skillId: s("sAB"), effortUnits: 2, tier: "skilled", status: "open" },
      { _id: w("wBC"), userId: u("C"), skillId: s("sBC"), effortUnits: 2, tier: "skilled", status: "open" },
      { _id: w("wCA"), userId: u("A"), skillId: s("sCA"), effortUnits: 2, tier: "skilled", status: "open" },
      { _id: w("wAC"), userId: u("C"), skillId: s("sAC"), effortUnits: 2, tier: "skilled", status: "open" },
      { _id: w("wCB"), userId: u("B"), skillId: s("sCB"), effortUnits: 2, tier: "skilled", status: "open" },
      { _id: w("wBA"), userId: u("A"), skillId: s("sBA"), effortUnits: 2, tier: "skilled", status: "open" },
    ];

    const adj = buildGraph(offers, wants);
    const cycles = findThreeCycles(adj);

    expect(cycles).toHaveLength(2);
    const directions = cycles
      .map((c) => c.members.map((m) => `${m.giverId}->${m.receiverId}`).join(","))
      .sort();
    expect(directions).toEqual([
      "A->B,B->C,C->A",
      "A->C,C->B,B->A",
    ]);
  });

  it("finds a balanced 3-cycle through a second parallel edge when the first edge fails deviation", () => {
    const offers: OfferData[] = [
      // A -> B has an unbalanced offer (0.5h) and a balanced offer (2.0h)
      { _id: o("oAB_unbalanced"), userId: u("A"), skillId: s("s1"), effortUnits: 1, tier: "general", locked: false, status: "open" },
      { _id: o("oAB_balanced"), userId: u("A"), skillId: s("s2"), effortUnits: 4, tier: "general", locked: false, status: "open" },
      { _id: o("oBC"), userId: u("B"), skillId: s("s3"), effortUnits: 4, tier: "general", locked: false, status: "open" },
      { _id: o("oCA"), userId: u("C"), skillId: s("s4"), effortUnits: 4, tier: "general", locked: false, status: "open" },
    ];
    const wants: WantData[] = [
      { _id: w("wB1"), userId: u("B"), skillId: s("s1"), effortUnits: 1, tier: "general", status: "open" },
      { _id: w("wB2"), userId: u("B"), skillId: s("s2"), effortUnits: 4, tier: "general", status: "open" },
      { _id: w("wC3"), userId: u("C"), skillId: s("s3"), effortUnits: 4, tier: "general", status: "open" },
      { _id: w("wA4"), userId: u("A"), skillId: s("s4"), effortUnits: 4, tier: "general", status: "open" },
    ];

    const adj = buildGraph(offers, wants);
    const cycles = findThreeCycles(adj);
    expect(cycles).toHaveLength(1);
    expect(cycles[0].members.map((m) => m.offerId)).toEqual([
      "oAB_balanced",
      "oBC",
      "oCA",
    ]);
  });
});

describe("effortBalance & selectDisjointLoops", () => {
  const makeLoop = (
    efforts: number[],
    offerIds: string[],
    wantIds: string[]
  ): CandidateLoop => ({
    type: efforts.length === 2 ? "2-cycle" : "3-cycle",
    balanceScore: 0,
    members: efforts.map((eff, idx) => ({
      giverId: u(`u${idx}`),
      receiverId: u(`u${(idx + 1) % efforts.length}`),
      skillId: s(`s${idx}`),
      offerId: o(offerIds[idx]),
      wantId: w(wantIds[idx]),
      givenEffort: eff,
    })),
  });

  it("enforces exact 0.20 deviation boundary (0.20 passes, 0.21 rejected)", () => {
    expect(isEffortBalanced([2.5, 2.0])).toBe(true); // (2.5 - 2.0) / 2.5 = 0.20
    expect(isEffortBalanced([10.0, 8.0])).toBe(true); // 0.20 exactly
    expect(isEffortBalanced([10.0, 7.9])).toBe(false); // 0.21 rejected
    expect(isEffortBalanced([0, 0])).toBe(false);
    expect(computeBalanceScore([2.5, 2.0])).toBeCloseTo(0.8, 6);
  });

  it("filters and sorts balanced loops by highest balanceScore descending", () => {
    const candidates: CandidateLoop[] = [
      makeLoop([2.5, 2.0], ["o1", "o2"], ["w1", "w2"]), // deviation 0.20 -> score 0.80
      makeLoop([10.0, 7.9], ["o3", "o4"], ["w3", "w4"]), // deviation 0.21 -> rejected
      makeLoop([2.0, 2.0], ["o5", "o6"], ["w5", "w6"]), // deviation 0.00 -> score 1.00
      makeLoop([2.0, 1.8], ["o7", "o8"], ["w7", "w8"]), // deviation 0.10 -> score 0.90
    ];

    const balanced = filterByEffortBalance(candidates);
    expect(balanced).toHaveLength(3);
    expect(balanced.map((b) => Number(b.balanceScore.toFixed(2)))).toEqual([
      1.0, 0.9, 0.8,
    ]);
  });

  it("prevents double-booking of either offerId OR wantId across overlapping cycles", () => {
    const loopBest = {
      ...makeLoop([2.0, 2.0], ["o1", "o2"], ["w1", "w2"]),
      balanceScore: 1.0,
    };
    const loopSharesOffer = {
      ...makeLoop([2.0, 1.9], ["o1", "o3"], ["w3", "w4"]),
      balanceScore: 0.95,
    };
    const loopSharesWant = {
      ...makeLoop([2.0, 1.9], ["o4", "o5"], ["w2", "w5"]),
      balanceScore: 0.95,
    };
    const loopDisjoint = {
      ...makeLoop([2.0, 1.8], ["o6", "o7"], ["w6", "w7"]),
      balanceScore: 0.9,
    };

    const selected = selectDisjointLoops([
      loopBest,
      loopSharesOffer,
      loopSharesWant,
      loopDisjoint,
    ]);

    expect(selected).toHaveLength(2);
    expect(selected).toEqual([loopBest, loopDisjoint]);
  });
});
