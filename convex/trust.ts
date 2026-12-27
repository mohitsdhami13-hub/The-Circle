import { query, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { computeTrustScores } from "./trustMath";

export const recomputeAll = internalMutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").take(1000);
    const completedLoops = await ctx.db
      .query("tradeLoops")
      .withIndex("by_status", (q) => q.eq("status", "completed"))
      .take(1000);

    const neighbors = new Map<string, Set<string>>();
    for (const u of users) {
      neighbors.set(u._id as string, new Set<string>());
    }

    for (const loop of completedLoops) {
      const members = await ctx.db
        .query("tradeLoopMembers")
        .withIndex("by_loop", (q) => q.eq("loopId", loop._id))
        .collect();

      const participantIds = new Set<string>();
      for (const m of members) {
        participantIds.add(m.giverId as string);
        participantIds.add(m.receiverId as string);
      }

      const arr = Array.from(participantIds);
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          neighbors.get(arr[i])?.add(arr[j]);
          neighbors.get(arr[j])?.add(arr[i]);
        }
      }
    }

    const computed = computeTrustScores(
      users.map((u) => ({
        id: u._id as string,
        reputation: u.reputation,
        totalRatings: u.totalRatings,
      })),
      neighbors
    );

    const now = Date.now();
    for (const u of users) {
      const score = computed.get(u._id as string);
      if (!score) continue;

      const existing = await ctx.db
        .query("trustScores")
        .withIndex("by_user", (q) => q.eq("userId", u._id))
        .first();

      if (existing) {
        await ctx.db.patch(existing._id, {
          baseTrust: score.baseTrust,
          networkTrust: score.networkTrust,
          lastComputed: now,
        });
      } else {
        await ctx.db.insert("trustScores", {
          userId: u._id,
          baseTrust: score.baseTrust,
          networkTrust: score.networkTrust,
          lastComputed: now,
        });
      }
    }
  },
});

export const getUserTrust = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    return await ctx.db
      .query("trustScores")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
  },
});
