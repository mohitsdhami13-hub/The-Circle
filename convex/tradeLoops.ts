import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import { buildGraph } from "./matching/graph";
import { findTwoCycles } from "./matching/twoCycle";
import { findThreeCycles } from "./matching/threeCycle";
import { filterByEffortBalance, selectDisjointLoops } from "./matching/effortBalance";

const DEADLINE_MS = 48 * 60 * 60 * 1000;
const DECLINE_RELIABILITY_PENALTY = 0.25;
const EXPIRE_RELIABILITY_PENALTY = 0.2;
const MATCHING_BATCH_LIMIT = 1000;

function applyReliabilityPenalty(currentReputation: number, penalty: number): number {
  const adjusted = Math.max(1.0, Math.min(5.0, currentReputation - penalty));
  return Math.round(adjusted * 100) / 100;
}

export const runMatching = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated to run matching");

    const openOffers = await ctx.db
      .query("offers")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .take(MATCHING_BATCH_LIMIT);

    const openWants = await ctx.db
      .query("wants")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .take(MATCHING_BATCH_LIMIT);

    const adjacency = buildGraph(openOffers, openWants);
    const twoCycles = findTwoCycles(adjacency);
    const threeCycles = findThreeCycles(adjacency);

    const balanced = filterByEffortBalance([...twoCycles, ...threeCycles]);
    const disjointCandidates = selectDisjointLoops(balanced);

    const proposedLoops: Id<"tradeLoops">[] = [];

    for (const candidate of disjointCandidates) {
      const [offerDocs, wantDocs] = await Promise.all([
        Promise.all(candidate.members.map((m) => ctx.db.get(m.offerId))),
        Promise.all(candidate.members.map((m) => ctx.db.get(m.wantId))),
      ]);

      const offersUnavailable = offerDocs.some(
        (doc) => !doc || doc.locked || (doc.status !== undefined && doc.status !== "open")
      );
      const wantsUnavailable = wantDocs.some(
        (doc) => !doc || (doc.status !== undefined && doc.status !== "open")
      );
      if (offersUnavailable || wantsUnavailable) continue;

      const now = Date.now();
      const loopId = await ctx.db.insert("tradeLoops", {
        status: "proposed",
        confirmDeadline: now + DEADLINE_MS,
        createdAt: now,
      });

      for (const member of candidate.members) {
        await ctx.db.insert("tradeLoopMembers", {
          loopId,
          giverId: member.giverId,
          receiverId: member.receiverId,
          skillId: member.skillId,
          offerId: member.offerId,
          wantId: member.wantId,
          effortValue: member.givenEffort,
          confirmed: false,
          completedConfirmed: false,
        });

        await ctx.db.patch(member.offerId, { locked: true, status: "locked" });
        await ctx.db.patch(member.wantId, { status: "locked" });
      }

      proposedLoops.push(loopId);
    }

    return { proposedCount: proposedLoops.length, loopIds: proposedLoops };
  },
});

export const confirmMembership = mutation({
  args: { loopId: v.id("tradeLoops") },
  handler: async (ctx, { loopId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User not found");

    const loop = await ctx.db.get(loopId);
    if (!loop) throw new Error("Loop not found");
    if (loop.status !== "proposed") throw new Error("Loop is not in proposed state");
    if (Date.now() > loop.confirmDeadline) {
      throw new Error("Loop confirmation window has expired");
    }

    const members = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    const myGiverEdges = members.filter((m) => m.giverId === user._id);
    if (myGiverEdges.length === 0) {
      throw new Error("You are not a member of this loop");
    }

    for (const membership of myGiverEdges) {
      if (!membership.confirmed) {
        await ctx.db.patch(membership._id, { confirmed: true });
      }
    }

    const allConfirmed = members.every(
      (m) => m.confirmed || m.giverId === user._id
    );

    if (allConfirmed) {
      await ctx.db.patch(loopId, { status: "confirmed", confirmedAt: Date.now() });
    }

    return { allConfirmed };
  },
});

export const declineLoop = mutation({
  args: { loopId: v.id("tradeLoops") },
  handler: async (ctx, { loopId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User not found");

    const loop = await ctx.db.get(loopId);
    if (!loop) throw new Error("Loop not found");
    if (loop.status !== "proposed") throw new Error("Loop is not in proposed state");
    if (Date.now() > loop.confirmDeadline) {
      throw new Error("Loop confirmation window has expired");
    }

    const members = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    const isMember = members.some(
      (m) => m.giverId === user._id || m.receiverId === user._id
    );
    if (!isMember) throw new Error("You are not a member of this loop");

    for (const member of members) {
      await ctx.db.patch(member.offerId, { locked: false, status: "open" });
      await ctx.db.patch(member.wantId, { status: "open" });
    }

    await ctx.db.patch(loopId, { status: "dissolved" });

    // Apply explicit reliability penalty without polluting peer ratings
    await ctx.db.patch(user._id, {
      reputation: applyReliabilityPenalty(user.reputation, DECLINE_RELIABILITY_PENALTY),
    });

    await ctx.scheduler.runAfter(0, internal.trust.recomputeAll, {});
  },
});

export const completeLoop = mutation({
  args: { loopId: v.id("tradeLoops") },
  handler: async (ctx, { loopId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User not found");

    const loop = await ctx.db.get(loopId);
    if (!loop) throw new Error("Loop not found");
    if (loop.status !== "confirmed") throw new Error("Loop must be confirmed first");

    const members = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    const myGiverEdges = members.filter((m) => m.giverId === user._id);
    if (myGiverEdges.length === 0) {
      throw new Error("You are not a member of this loop");
    }

    for (const membership of myGiverEdges) {
      if (!membership.completedConfirmed) {
        await ctx.db.patch(membership._id, { completedConfirmed: true });
      }
    }

    const confirmedCount = members.filter(
      (m) => m.completedConfirmed === true || m.giverId === user._id
    ).length;
    const allCompleted = confirmedCount === members.length;

    if (!allCompleted) {
      return {
        allCompleted: false,
        confirmedCount,
        totalMembers: members.length,
      };
    }

    await ctx.db.patch(loopId, { status: "completed", completedAt: Date.now() });

    const participantIds = new Set<Id<"users">>();
    for (const m of members) {
      participantIds.add(m.giverId);
      participantIds.add(m.receiverId);
    }

    for (const pid of participantIds) {
      const participant = await ctx.db.get(pid);
      if (participant) {
        await ctx.db.patch(participant._id, {
          completedTrades: participant.completedTrades + 1,
        });
      }
    }

    for (const member of members) {
      await ctx.db.patch(member.offerId, { locked: true, status: "fulfilled" });
      await ctx.db.patch(member.wantId, { status: "fulfilled" });
    }

    await ctx.scheduler.runAfter(0, internal.trust.recomputeAll, {});

    return {
      allCompleted: true,
      confirmedCount: members.length,
      totalMembers: members.length,
    };
  },
});

export const listMyLoops = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) return [];

    const asGiver = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_giver", (q) => q.eq("giverId", user._id))
      .take(100);

    const asReceiver = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_receiver", (q) => q.eq("receiverId", user._id))
      .take(100);

    const loopIds = new Set<Id<"tradeLoops">>();
    for (const m of [...asGiver, ...asReceiver]) {
      loopIds.add(m.loopId);
    }

    const loops = [];
    for (const loopId of loopIds) {
      const loop = await ctx.db.get(loopId);
      if (!loop) continue;

      const members = await ctx.db
        .query("tradeLoopMembers")
        .withIndex("by_loop", (q) => q.eq("loopId", loop._id))
        .collect();

      const enrichedMembers = await Promise.all(
        members.map(async (m) => {
          const giver = await ctx.db.get(m.giverId);
          const receiver = await ctx.db.get(m.receiverId);
          const skill = await ctx.db.get(m.skillId);
          return {
            ...m,
            giverName: giver?.name ?? "Unknown",
            receiverName: receiver?.name ?? "Unknown",
            skillName: skill?.name ?? "Unknown",
            skillCategory: skill?.category ?? "misc",
          };
        })
      );

      loops.push({
        ...loop,
        members: enrichedMembers,
        showContacts: loop.status === "confirmed" || loop.status === "completed",
      });
    }

    const statusOrder: Record<string, number> = {
      proposed: 0,
      confirmed: 1,
      completed: 2,
      expired: 3,
      dissolved: 4,
    };
    loops.sort(
      (a, b) => (statusOrder[a.status] ?? 5) - (statusOrder[b.status] ?? 5)
    );

    return loops;
  },
});

export const getLoop = query({
  args: { loopId: v.id("tradeLoops") },
  handler: async (ctx, { loopId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) return null;

    const loop = await ctx.db.get(loopId);
    if (!loop) return null;

    const members = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    const isMember = members.some(
      (m) => m.giverId === user._id || m.receiverId === user._id
    );
    const isStaff = user.role === "admin" || user.role === "moderator";

    if (!isMember && !isStaff) {
      throw new Error("Not authorized to view this loop");
    }

    const showContact = loop.status === "confirmed" || loop.status === "completed";

    const enrichedMembers = await Promise.all(
      members.map(async (m) => {
        const giver = await ctx.db.get(m.giverId);
        const receiver = await ctx.db.get(m.receiverId);
        const skill = await ctx.db.get(m.skillId);
        const offer = await ctx.db.get(m.offerId);

        return {
          ...m,
          completedConfirmed: m.completedConfirmed ?? false,
          giverName: giver?.name ?? "Unknown",
          receiverName: receiver?.name ?? "Unknown",
          giverContact: showContact ? giver?.contact : undefined,
          receiverContact: showContact ? receiver?.contact : undefined,
          giverReputation: giver?.reputation ?? 5.0,
          receiverReputation: receiver?.reputation ?? 5.0,
          skillName: skill?.name ?? "Unknown",
          skillCategory: skill?.category ?? "misc",
          tier: offer?.tier ?? "general",
        };
      })
    );

    const loopRatings = await ctx.db
      .query("ratings")
      .withIndex("by_loop_rater", (q) => q.eq("loopId", loopId))
      .collect();

    const myEdge = members.find((m) => m.giverId === user._id);
    const myConfirmation = myEdge?.confirmed ?? false;
    const myCompletionConfirmed = myEdge?.completedConfirmed ?? false;
    const completionConfirmedCount = members.filter(
      (m) => m.completedConfirmed === true
    ).length;

    return {
      ...loop,
      members: enrichedMembers,
      isMember,
      myConfirmation,
      myCompletionConfirmed,
      completionConfirmedCount,
      totalMembers: members.length,
      showContacts: showContact,
      ratings: loopRatings,
    };
  },
});

export const expireLoops = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const proposedLoops = await ctx.db
      .query("tradeLoops")
      .withIndex("by_status", (q) => q.eq("status", "proposed"))
      .take(200);

    let expiredCount = 0;

    for (const loop of proposedLoops) {
      if (loop.confirmDeadline < now) {
        await ctx.db.patch(loop._id, { status: "expired" });

        const members = await ctx.db
          .query("tradeLoopMembers")
          .withIndex("by_loop", (q) => q.eq("loopId", loop._id))
          .collect();

        for (const member of members) {
          await ctx.db.patch(member.offerId, { locked: false, status: "open" });
          await ctx.db.patch(member.wantId, { status: "open" });
        }

        // Apply reliability penalty to non-confirming members without polluting ratings
        for (const member of members) {
          if (!member.confirmed) {
            const memberUser = await ctx.db.get(member.giverId);
            if (memberUser) {
              await ctx.db.patch(memberUser._id, {
                reputation: applyReliabilityPenalty(
                  memberUser.reputation,
                  EXPIRE_RELIABILITY_PENALTY
                ),
              });
            }
          }
        }

        expiredCount++;
      }
    }

    if (expiredCount > 0) {
      await ctx.scheduler.runAfter(0, internal.trust.recomputeAll, {});
    }

    return { expiredCount };
  },
});

export const updateLoopNotesAndTag = mutation({
  args: {
    loopId: v.id("tradeLoops"),
    notes: v.optional(v.string()),
    tag: v.optional(
      v.union(
        v.literal("disputed"),
        v.literal("needs_follow_up"),
        v.literal("great_trade"),
        v.literal("resolved")
      )
    ),
  },
  handler: async (ctx, { loopId, notes, tag }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User not found");

    const loop = await ctx.db.get(loopId);
    if (!loop) throw new Error("Loop not found");

    const members = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    const isMember = members.some(
      (m) => m.giverId === user._id || m.receiverId === user._id
    );

    if (!isMember && user.role !== "admin" && user.role !== "moderator") {
      throw new Error("Not authorized to update this loop");
    }

    const patch: {
      notes?: string;
      tag?: "disputed" | "needs_follow_up" | "great_trade" | "resolved";
    } = {};
    if (notes !== undefined) {
      const trimmedNotes = notes.trim();
      if (trimmedNotes.length > 2000) {
        throw new Error("Notes must be 2000 characters or less");
      }
      patch.notes = trimmedNotes;
    }
    if (tag !== undefined) patch.tag = tag;

    await ctx.db.patch(loopId, patch);
  },
});
