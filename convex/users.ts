import { v } from "convex/values";
import { mutation, query } from "./_generated/server";


export const getOrCreateUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const tokenIdentifier = identity.tokenIdentifier;

    
    const existing = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", tokenIdentifier))
      .first();

    if (existing) return existing._id;

    
    const userId = await ctx.db.insert("users", {
      tokenIdentifier,
      name: identity.name ?? "Anonymous",
      email: identity.email ?? "",
      contact: "",
      reputation: 5.0, 
      totalRatings: 0,
      completedTrades: 0,
      isSeeded: false,
      createdAt: Date.now(),
    });

    
    await ctx.db.insert("credits", {
      userId,
      balance: 0,
    });

    return userId;
  },
});


export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
  },
});


export const getUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    if (!user) return null;
    return {
      _id: user._id,
      name: user.name,
      nickname: user.nickname,
      avatarEmoji: user.avatarEmoji,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      reputation: user.reputation,
      totalRatings: user.totalRatings,
      completedTrades: user.completedTrades,
      profileSkillIds: user.profileSkillIds,
    };
  },
});


export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    contact: v.optional(v.string()),
    nickname: v.optional(v.string()),
    avatarEmoji: v.optional(v.string()),
    bio: v.optional(v.string()),
    profileSkillIds: v.optional(v.array(v.id("skills"))),
    universityDomain: v.optional(v.string()),
    collegeId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();

    if (!user) throw new Error("User not found");

    const updates: Record<string, any> = {};
    if (args.name !== undefined) updates.name = args.name;
    if (args.contact !== undefined) updates.contact = args.contact;
    if (args.nickname !== undefined) updates.nickname = args.nickname;
    if (args.avatarEmoji !== undefined) updates.avatarEmoji = args.avatarEmoji;
    if (args.bio !== undefined) updates.bio = args.bio;
    if (args.profileSkillIds !== undefined) updates.profileSkillIds = args.profileSkillIds;
    if (args.universityDomain !== undefined) updates.universityDomain = args.universityDomain;
    if (args.collegeId !== undefined) updates.collegeId = args.collegeId;

    await ctx.db.patch(user._id, updates);
    return user._id;
  },
});
