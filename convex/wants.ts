import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const tierValidator = v.union(
  v.literal("general"),
  v.literal("skilled"),
  v.literal("custom")
);

export const create = mutation({
  args: {
    skillId: v.id("skills"),
    effortUnits: v.number(),
    tier: tierValidator,
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User profile not found");

    if (!Number.isInteger(args.effortUnits) || args.effortUnits < 1 || args.effortUnits > 8) {
      throw new Error("Effort units must be a whole number between 1 and 8");
    }

    const description = args.description.trim();
    if (!description) {
      throw new Error("Description cannot be empty");
    }
    if (description.length > 500) {
      throw new Error("Description must be 500 characters or less");
    }

    const skill = await ctx.db.get(args.skillId);
    if (!skill) throw new Error("Skill not found");

    return await ctx.db.insert("wants", {
      userId: user._id,
      skillId: args.skillId,
      effortUnits: args.effortUnits,
      tier: args.tier,
      description,
      status: "open",
      createdAt: Date.now(),
    });
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) return [];

    const wants = await ctx.db
      .query("wants")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(100);

    const enriched = await Promise.all(
      wants.map(async (want) => {
        const skill = await ctx.db.get(want.skillId);
        const status = want.status ?? "open";
        return { ...want, status, skill };
      })
    );

    return enriched;
  },
});

export const remove = mutation({
  args: { wantId: v.id("wants") },
  handler: async (ctx, { wantId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User not found");

    const want = await ctx.db.get(wantId);
    if (!want) throw new Error("Want not found");
    if (want.userId !== user._id) throw new Error("Not your want");

    const status = want.status ?? "open";
    if (status === "locked") {
      throw new Error("Cannot delete — request is part of an active trade loop");
    }
    if (status === "fulfilled") {
      throw new Error("Cannot delete a fulfilled request");
    }

    await ctx.db.delete(wantId);
  },
});

export const listLiveWall = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    const currentUserId = currentUser?._id ?? null;

    const openWants = await ctx.db
      .query("wants")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .order("desc")
      .take(100);

    const liveWants = [];
    for (const want of openWants) {
      if (currentUserId && want.userId === currentUserId) continue;

      const skill = await ctx.db.get(want.skillId);
      if (!skill) continue;

      liveWants.push({
        _id: want._id,
        skillId: want.skillId,
        effortUnits: want.effortUnits,
        tier: want.tier,
        description: want.description,
        createdAt: want.createdAt,
        skill,
      });
    }

    return liveWants;
  },
});
