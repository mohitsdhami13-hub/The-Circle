import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const tierValidator = v.union(
  v.literal("general"),
  v.literal("skilled"),
  v.literal("custom")
);

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    return await ctx.storage.generateUploadUrl();
  },
});

export const create = mutation({
  args: {
    skillId: v.id("skills"),
    effortUnits: v.number(),
    tier: tierValidator,
    description: v.string(),
    imageId: v.optional(v.id("_storage")),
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

    return await ctx.db.insert("offers", {
      userId: user._id,
      skillId: args.skillId,
      effortUnits: args.effortUnits,
      tier: args.tier,
      description,
      imageId: args.imageId,
      locked: false,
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

    const offers = await ctx.db
      .query("offers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(100);

    const enriched = await Promise.all(
      offers.map(async (offer) => {
        const skill = await ctx.db.get(offer.skillId);
        const imageUrl = offer.imageId ? await ctx.storage.getUrl(offer.imageId) : null;
        const status = offer.status ?? (offer.locked ? "locked" : "open");
        return { ...offer, status, skill, imageUrl };
      })
    );

    return enriched;
  },
});

export const listAllUnlocked = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    const currentUserId = currentUser?._id ?? null;

    const openOffers = await ctx.db
      .query("offers")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .order("desc")
      .take(100);

    const liveOffers = [];
    for (const offer of openOffers) {
      if (offer.locked) continue;
      if (currentUserId && offer.userId === currentUserId) continue;

      const skill = await ctx.db.get(offer.skillId);
      if (!skill) continue;

      const user = await ctx.db.get(offer.userId);
      if (!user) continue;

      const imageUrl = offer.imageId ? await ctx.storage.getUrl(offer.imageId) : null;

      liveOffers.push({
        _id: offer._id,
        userId: offer.userId,
        skillId: offer.skillId,
        effortUnits: offer.effortUnits,
        tier: offer.tier,
        description: offer.description,
        createdAt: offer.createdAt,
        skill,
        imageUrl,
        owner: {
          _id: user._id,
          name: user.name,
          nickname: user.nickname,
          avatarEmoji: user.avatarEmoji,
          avatarUrl: user.avatarUrl,
        },
      });
    }

    return liveOffers;
  },
});

export const remove = mutation({
  args: { offerId: v.id("offers") },
  handler: async (ctx, { offerId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User not found");

    const offer = await ctx.db.get(offerId);
    if (!offer) throw new Error("Offer not found");
    if (offer.userId !== user._id) throw new Error("Not your offer");

    const status = offer.status ?? (offer.locked ? "locked" : "open");
    if (status === "locked" || offer.locked) {
      throw new Error("Cannot delete — offer is part of an active trade");
    }
    if (status === "fulfilled") {
      throw new Error("Cannot delete a fulfilled offer");
    }

    await ctx.db.delete(offerId);
  },
});
