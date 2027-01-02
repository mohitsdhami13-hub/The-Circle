import { v } from "convex/values";
import { mutation, query } from "./_generated/server";


export const create = mutation({
  args: {
    loopId: v.id("tradeLoops"),
    text: v.string(),
  },
  handler: async (ctx, { loopId, text }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User not found");

    
    const loop = await ctx.db.get(loopId);
    if (!loop) throw new Error("Loop not found");
    if (loop.status !== "proposed" && loop.status !== "confirmed") {
      throw new Error("Can only comment on proposed or confirmed loops");
    }

    
    const members = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    const isMember = members.some(
      (m) => m.giverId === user._id || m.receiverId === user._id
    );
    if (!isMember) throw new Error("Only loop members can comment");

    
    const trimmed = text.trim();
    if (!trimmed) throw new Error("Comment cannot be empty");
    if (trimmed.length > 1000) {
      throw new Error("Comment must be 1000 characters or less");
    }

    return await ctx.db.insert("comments", {
      loopId,
      userId: user._id,
      text: trimmed,
      createdAt: Date.now(),
    });
  },
});


export const listByLoop = query({
  args: { loopId: v.id("tradeLoops") },
  handler: async (ctx, { loopId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User not found");

    const members = await ctx.db
      .query("tradeLoopMembers")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    const isMember = members.some(
      (m) => m.giverId === user._id || m.receiverId === user._id
    );
    if (!isMember) throw new Error("Not authorized to view comments");

    const comments = await ctx.db
      .query("comments")
      .withIndex("by_loop", (q) => q.eq("loopId", loopId))
      .collect();

    
    const enriched = await Promise.all(
      comments.map(async (comment) => {
        const user = await ctx.db.get(comment.userId);
        return {
          ...comment,
          userName: user?.name ?? "Unknown",
        };
      })
    );

    
    enriched.sort((a, b) => a.createdAt - b.createdAt);

    return enriched;
  },
});
