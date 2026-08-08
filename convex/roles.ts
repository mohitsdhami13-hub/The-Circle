import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const getReportedPosts = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    
    if (!user || (user.role !== "moderator" && user.role !== "admin")) {
      throw new Error("Unauthorized");
    }

    const posts = await ctx.db
      .query("unsentWants")
      .withIndex("by_status", (q) => q.eq("status", "reported"))
      .collect();

    const enriched = await Promise.all(posts.map(async (p) => {
      const u = await ctx.db.get(p.userId);
      return { ...p, authorName: u?.name ?? "Unknown", authorEmail: u?.email ?? "Unknown" };
    }));

    return enriched;
  }
});

export const getAdminData = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    
    if (!user || user.role !== "admin") {
      throw new Error("Unauthorized");
    }

    const allLoops = await ctx.db.query("tradeLoops").order("desc").collect();
    const allCredits = await ctx.db.query("credits").collect();
    
    const users = await ctx.db.query("users").collect();
    const userMap = new Map(users.map(u => [u._id, u]));

    const balances = allCredits.map(c => ({
      ...c,
      userName: userMap.get(c.userId)?.name ?? "Unknown",
      userEmail: userMap.get(c.userId)?.email ?? "Unknown",
    }));

    return { loops: allLoops, balances };
  }
});

export const escalatePost = mutation({
  args: { postId: v.id("unsentWants") },
  handler: async (ctx, { postId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    
    if (!user || (user.role !== "moderator" && user.role !== "admin")) {
      throw new Error("Unauthorized");
    }

    const post = await ctx.db.get(postId);
    if (!post) throw new Error("Post not found");

    if (post.status === "reported") {
      await ctx.db.patch(postId, { status: "escalated" });
    }
  }
});

export const getEscalatedPosts = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    
    if (!user || user.role !== "admin") {
      throw new Error("Unauthorized");
    }

    const posts = await ctx.db
      .query("unsentWants")
      .withIndex("by_status", (q) => q.eq("status", "escalated"))
      .collect();

    const enriched = await Promise.all(posts.map(async (p) => {
      const u = await ctx.db.get(p.userId);
      return { ...p, authorName: u?.name ?? "Unknown", authorEmail: u?.email ?? "Unknown" };
    }));

    return enriched;
  }
});

export const resolveEscalatedPost = mutation({
  args: { 
    postId: v.id("unsentWants"), 
    action: v.union(v.literal("visible"), v.literal("removed")) 
  },
  handler: async (ctx, { postId, action }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    
    if (!user || user.role !== "admin") {
      throw new Error("Unauthorized");
    }

    const post = await ctx.db.get(postId);
    if (!post) throw new Error("Post not found");

    if (post.status === "escalated") {
      await ctx.db.patch(postId, { status: action });
    }
  }
});
