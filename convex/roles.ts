import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

function isModeratorOrAdmin(role?: string): boolean {
  return role === "moderator" || role === "admin";
}

export const getReportedPosts = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();

    if (!user || !isModeratorOrAdmin(user.role)) {
      throw new Error("Unauthorized");
    }

    const posts = await ctx.db
      .query("unsentWants")
      .withIndex("by_status", (q) => q.eq("status", "reported"))
      .order("desc")
      .take(100);

    const enriched = await Promise.all(
      posts.map(async (p) => {
        const author = await ctx.db.get(p.userId);
        return {
          ...p,
          reportCount: p.reportedBy?.length ?? 0,
          authorName: author?.name ?? "Unknown",
          authorEmail: author?.email ?? "Unknown",
        };
      })
    );

    return enriched;
  },
});

export const dismissReport = mutation({
  args: { postId: v.id("unsentWants") },
  handler: async (ctx, { postId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();

    if (!user || !isModeratorOrAdmin(user.role)) {
      throw new Error("Unauthorized");
    }

    const post = await ctx.db.get(postId);
    if (!post) throw new Error("Post not found");

    if (post.status === "reported") {
      await ctx.db.patch(postId, {
        status: "visible",
        reportedBy: [],
      });
    }
  },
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

    const recentLoops = await ctx.db.query("tradeLoops").order("desc").take(100);
    const creditDocs = await ctx.db.query("credits").take(200);

    const balances = await Promise.all(
      creditDocs.map(async (c) => {
        const owner = await ctx.db.get(c.userId);
        return {
          ...c,
          userName: owner?.name ?? "Unknown",
          userEmail: owner?.email ?? "Unknown",
        };
      })
    );

    return { loops: recentLoops, balances };
  },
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

    if (!user || !isModeratorOrAdmin(user.role)) {
      throw new Error("Unauthorized");
    }

    const post = await ctx.db.get(postId);
    if (!post) throw new Error("Post not found");

    if (post.status === "reported") {
      await ctx.db.patch(postId, { status: "escalated" });
    }
  },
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
      .order("desc")
      .take(100);

    const enriched = await Promise.all(
      posts.map(async (p) => {
        const author = await ctx.db.get(p.userId);
        return {
          ...p,
          reportCount: p.reportedBy?.length ?? 0,
          authorName: author?.name ?? "Unknown",
          authorEmail: author?.email ?? "Unknown",
        };
      })
    );

    return enriched;
  },
});

export const resolveEscalatedPost = mutation({
  args: {
    postId: v.id("unsentWants"),
    action: v.union(v.literal("visible"), v.literal("removed")),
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
      await ctx.db.patch(postId, {
        status: action,
        ...(action === "visible" ? { reportedBy: [] } : {}),
      });
    }
  },
});
