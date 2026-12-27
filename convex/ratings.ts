import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";

export const submitRating = mutation({
  args: {
    userId: v.id("users"),
    loopId: v.id("tradeLoops"),
    score: v.number(),
  },
  handler: async (ctx, { userId, loopId, score }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const rater = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!rater) throw new Error("User not found");

    if (userId === rater._id) throw new Error("Cannot rate yourself");
    if (!Number.isInteger(score) || score < 1 || score > 5) {
      throw new Error("Score must be a whole number between 1 and 5");
    }

    const loop = await ctx.db.get(loopId);
    if (!loop || loop.status !== "completed") {
      throw new Error("Can only rate after loop is completed");
    }

    const members = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    const raterIsMember = members.some(
      (m) => m.giverId === rater._id || m.receiverId === rater._id
    );
    const targetIsMember = members.some(
      (m) => m.giverId === userId || m.receiverId === userId
    );

    if (!raterIsMember || !targetIsMember) {
      throw new Error("Both users must be members of the loop to submit a rating");
    }

    const existing = await ctx.db
      .query("ratings")
      .withIndex("by_loop_rater", (q) => q.eq("loopId", loopId).eq("ratedById", rater._id))
      .collect();

    const alreadyRated = existing.find((r) => r.userId === userId);
    if (alreadyRated) throw new Error("You have already rated this user for this loop");

    await ctx.db.insert("ratings", {
      userId,
      ratedById: rater._id,
      loopId,
      score,
      createdAt: Date.now(),
    });

    const allRatings = await ctx.db
      .query("ratings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const peerRatings = allRatings.filter((r) => r.ratedById !== r.userId);
    if (peerRatings.length > 0) {
      const avgRep =
        peerRatings.reduce((sum, r) => sum + r.score, 0) / peerRatings.length;

      await ctx.db.patch(userId, {
        reputation: Math.round(avgRep * 100) / 100,
        totalRatings: peerRatings.length,
      });
    }

    await ctx.scheduler.runAfter(0, internal.trust.recomputeAll, {});
  },
});

export const getUserRatings = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    return await ctx.db
      .query("ratings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(100);
  },
});
