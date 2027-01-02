import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";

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
      role: "student",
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
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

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

    const updates: {
      name?: string;
      contact?: string;
      nickname?: string;
      avatarEmoji?: string;
      bio?: string;
      profileSkillIds?: Id<"skills">[];
      universityDomain?: string;
      collegeId?: string;
    } = {};

    if (args.name !== undefined) {
      const trimmedName = args.name.trim();
      if (!trimmedName) throw new Error("Name cannot be empty");
      if (trimmedName.length > 100) throw new Error("Name must be 100 characters or less");
      updates.name = trimmedName;
    }
    if (args.contact !== undefined) {
      const trimmedContact = args.contact.trim();
      if (trimmedContact.length > 120) throw new Error("Contact must be 120 characters or less");
      updates.contact = trimmedContact;
    }
    if (args.nickname !== undefined) {
      const trimmedNickname = args.nickname.trim();
      if (trimmedNickname.length > 60) throw new Error("Nickname must be 60 characters or less");
      updates.nickname = trimmedNickname;
    }
    if (args.avatarEmoji !== undefined) updates.avatarEmoji = args.avatarEmoji;
    if (args.bio !== undefined) {
      const trimmedBio = args.bio.trim();
      if (trimmedBio.length > 200) throw new Error("Bio must be 200 characters or less");
      updates.bio = trimmedBio;
    }
    if (args.profileSkillIds !== undefined) updates.profileSkillIds = args.profileSkillIds;
    if (args.universityDomain !== undefined) updates.universityDomain = args.universityDomain.trim().toLowerCase();
    if (args.collegeId !== undefined) updates.collegeId = args.collegeId.trim();

    await ctx.db.patch(user._id, updates);
    return user._id;
  },
});
