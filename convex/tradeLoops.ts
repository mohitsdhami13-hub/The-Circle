import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import { buildGraph } from "./matching/graph";
import { findTwoCycles } from "./matching/twoCycle";
import { findThreeCycles } from "./matching/threeCycle";
import { filterByEffortBalance } from "./matching/effortBalance";
import type { CandidateLoop } from "./matching/types";


const DEADLINE_MS = 48 * 60 * 60 * 1000;


export const runMatching = mutation({
  args: {},
  handler: async (ctx) => {
    
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated to run matching");

    
    const allOffers = await ctx.db.query("offers").collect();
    const allWants = await ctx.db.query("wants").collect();

    
    const adjacency = buildGraph(allOffers, allWants);

    
    const twoCycles = findTwoCycles(adjacency);
    const threeCycles = findThreeCycles(adjacency);

    
    const allCandidates = [...twoCycles, ...threeCycles];
    const balanced = filterByEffortBalance(allCandidates);

    
    const claimedOffers = new Set<string>();
    const proposedLoops: string[] = [];

    for (const candidate of balanced) {
      
      const hasConflict = candidate.members.some((m) =>
        claimedOffers.has(m.offerId as string)
      );
      if (hasConflict) continue;

      
      const offerDocs = await Promise.all(
        candidate.members.map((m) => ctx.db.get(m.offerId))
      );
      if (offerDocs.some((doc) => doc?.locked)) continue;

      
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
        });

        
        await ctx.db.patch(member.offerId, { locked: true });
        claimedOffers.add(member.offerId as string);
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

    
    const members = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    const myMemberships = members.filter(
      (m) => m.giverId === user._id || m.receiverId === user._id
    );

    if (myMemberships.length === 0) throw new Error("You are not a member of this loop");

    
    
    for (const membership of myMemberships) {
      if (membership.giverId === user._id) {
        await ctx.db.patch(membership._id, { confirmed: true });
      }
    }

    
    const updatedMembers = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    const allConfirmed = updatedMembers.every((m) => m.confirmed);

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

    
    const members = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    const isMember = members.some(
      (m) => m.giverId === user._id || m.receiverId === user._id
    );
    if (!isMember) throw new Error("You are not a member of this loop");

    
    for (const member of members) {
      await ctx.db.patch(member.offerId, { locked: false });
    }

    await ctx.db.patch(loopId, { status: "dissolved" });

    
    await ctx.db.insert("ratings", {
      userId: user._id,
      ratedById: user._id, 
      loopId,
      score: 1, 
      createdAt: Date.now(),
    });

    
    const allRatings = await ctx.db
      .query("ratings")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const avgRep =
      allRatings.reduce((sum, r) => sum + r.score, 0) / allRatings.length;

    await ctx.db.patch(user._id, {
      reputation: Math.round(avgRep * 100) / 100,
      totalRatings: allRatings.length,
    });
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

    const isMember = members.some(
      (m) => m.giverId === user._id || m.receiverId === user._id
    );
    if (!isMember) throw new Error("You are not a member of this loop");

    await ctx.db.patch(loopId, { status: "completed", completedAt: Date.now() });

    const participantIds = new Set<string>();
    for (const m of members) {
      participantIds.add(m.giverId as string);
      participantIds.add(m.receiverId as string);
    }

    for (const pid of participantIds) {
      const user = await ctx.db.get(pid as Id<"users">);
      if (user) {
        await ctx.db.patch(user._id, {
          completedTrades: user.completedTrades + 1,
        });
      }
    }

    
    for (const member of members) {
      await ctx.db.patch(member.offerId, { locked: false });
    }

    
    await ctx.scheduler.runAfter(0, internal.trust.recomputeAll, {});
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
      .collect();

    const asReceiver = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_receiver", (q) => q.eq("receiverId", user._id))
      .collect();

    
    const loopIds = new Set<string>();
    for (const m of [...asGiver, ...asReceiver]) {
      loopIds.add(m.loopId as string);
    }

    
    const loops = [];
    for (const loopId of loopIds) {
      const loop = await ctx.db.get(loopId as Id<"tradeLoops">);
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

    
    const statusOrder: Record<string, number> = { proposed: 0, confirmed: 1, completed: 2, expired: 3, dissolved: 4 };
    loops.sort((a, b) => (statusOrder[a.status as string] ?? 5) - (statusOrder[b.status as string] ?? 5));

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

    const loop = await ctx.db.get(loopId);
    if (!loop) return null;

    const members = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    
    const isMember = user && members.some(
      (m) => m.giverId === user._id || m.receiverId === user._id
    );

    if (!isMember) {
      throw new Error("Not authorized to view this loop");
    }

    const enrichedMembers = await Promise.all(
      members.map(async (m) => {
        const giver = await ctx.db.get(m.giverId);
        const receiver = await ctx.db.get(m.receiverId);
        const skill = await ctx.db.get(m.skillId);
        const offer = await ctx.db.get(m.offerId);

        
        const showContact = loop.status === "confirmed" || loop.status === "completed";

        return {
          ...m,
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

    
    const myConfirmation = user
      ? members.find((m) => m.giverId === user._id)?.confirmed ?? false
      : false;

    return {
      ...loop,
      members: enrichedMembers,
      isMember,
      myConfirmation,
      showContacts: loop.status === "confirmed" || loop.status === "completed",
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
      .collect();

    let expiredCount = 0;

    for (const loop of proposedLoops) {
      if (loop.confirmDeadline < now) {
        
        await ctx.db.patch(loop._id, { status: "expired" });

        const members = await ctx.db
          .query("tradeLoopMembers")
          .withIndex("by_loop", (q) => q.eq("loopId", loop._id))
          .collect();

        
        for (const member of members) {
          await ctx.db.patch(member.offerId, { locked: false });
        }

        
        for (const member of members) {
          if (!member.confirmed) {
            await ctx.db.insert("ratings", {
              userId: member.giverId,
              ratedById: member.giverId, 
              loopId: loop._id,
              score: 1,
              createdAt: now,
            });

            
            const allRatings = await ctx.db
              .query("ratings")
              .withIndex("by_user", (q) => q.eq("userId", member.giverId))
              .collect();

            const avgRep =
              allRatings.reduce((sum, r) => sum + r.score, 0) / allRatings.length;

            const user = await ctx.db.get(member.giverId);
            if (user) {
              await ctx.db.patch(user._id, {
                reputation: Math.round(avgRep * 100) / 100,
                totalRatings: allRatings.length,
              });
            }
          }
        }

        expiredCount++;
      }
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

    const patch: { notes?: string; tag?: any } = {};
    if (notes !== undefined) patch.notes = notes;
    if (tag !== undefined) patch.tag = tag;

    await ctx.db.patch(loopId, patch);
  },
});
