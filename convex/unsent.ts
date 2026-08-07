import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const skillCategory = v.union(
  v.literal("academic"),
  v.literal("creative"),
  v.literal("technical"),
  v.literal("physical"),
  v.literal("misc")
);

const BLOCKLIST = ["fuck", "shit", "bitch", "asshole", "kill", "murder", "die"];

export const create = mutation({
  args: {
    skillCategory: skillCategory,
    text: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User profile not found");

    if (args.text.length > 200) {
      throw new Error("Text must be 200 characters or less");
    }

    
    const lowerText = args.text.toLowerCase();
    const isBlocked = BLOCKLIST.some(word => lowerText.includes(word));
    
    const status = isBlocked ? "removed" : "visible";

    return await ctx.db.insert("unsentWants", {
      userId: user._id,
      skillCategory: args.skillCategory,
      text: args.text,
      status,
      createdAt: Date.now(),
    });
  },
});

export const listVisible = query({
  args: {},
  handler: async (ctx) => {
    const unsentWants = await ctx.db
      .query("unsentWants")
      .withIndex("by_status", (q) => q.eq("status", "visible"))
      .order("desc")
      .collect();

    
    return unsentWants.map((post) => ({
      _id: post._id,
      skillCategory: post.skillCategory,
      text: post.text,
      createdAt: post.createdAt,
    }));
  },
});

export const report = mutation({
  args: {
    postId: v.id("unsentWants"),
  },
  handler: async (ctx, { postId }) => {
    
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const post = await ctx.db.get(postId);
    if (!post) throw new Error("Post not found");

    if (post.status === "visible") {
      await ctx.db.patch(postId, { status: "reported" });
    }
    return { success: true };
  }
});
