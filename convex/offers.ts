import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const tierValidator = v.union(
  v.literal("general"),
  v.literal("skilled"),
  v.literal("custom")
);


export const generateUploadUrl = mutation(async (ctx) => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Not authenticated");
  return await ctx.storage.generateUploadUrl();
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

    
    if (args.effortUnits < 1 || args.effortUnits > 8) {
      throw new Error("Effort units must be between 1 and 8");
    }

    
    const skill = await ctx.db.get(args.skillId);
    if (!skill) throw new Error("Skill not found");

    return await ctx.db.insert("offers", {
      userId: user._id,
      skillId: args.skillId,
      effortUnits: args.effortUnits,
      tier: args.tier,
      description: args.description,
      imageId: args.imageId,
      locked: false,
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
      .collect();

    
    const enriched = await Promise.all(
      offers.map(async (offer) => {
        const skill = await ctx.db.get(offer.skillId);
        const imageUrl = offer.imageId ? await ctx.storage.getUrl(offer.imageId) : null;
        return { ...offer, skill, imageUrl };
      })
    );

    return enriched;
  },
});


export const listAllUnlocked = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    let currentUserId = null;
    if (identity) {
      const user = await ctx.db
        .query("users")
        .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
        .first();
      if (user) currentUserId = user._id;
    }

    const offers = await ctx.db.query("offers").collect();
    let unlockedOffers = offers.filter((o) => !o.locked);
    if (currentUserId) {
      unlockedOffers = unlockedOffers.filter((o) => o.userId !== currentUserId);
    }
    
    // Find bound offers
    const allLoops = await ctx.db.query("tradeLoops").collect();
    const activeLoopIds = new Set(
      allLoops
        .filter((l) => ["proposed", "confirmed", "completed"].includes(l.status))
        .map((l) => l._id)
    );

    const boundOfferIds = new Set<string>();
    if (activeLoopIds.size > 0) {
      const allMembers = await ctx.db.query("tradeLoopMembers").collect();
      for (const member of allMembers) {
        if (activeLoopIds.has(member.loopId)) {
          boundOfferIds.add(member.offerId as string);
        }
      }
    }

    const liveOffers = [];
    for (const offer of unlockedOffers) {
      if (boundOfferIds.has(offer._id as string)) continue;
      
      const skill = await ctx.db.get(offer.skillId);
      if (!skill) continue;

      const user = await ctx.db.get(offer.userId);
      if (!user) continue;

      const imageUrl = offer.imageId ? await ctx.storage.getUrl(offer.imageId) : null;

      liveOffers.push({
        _id: offer._id,
        skillId: offer.skillId,
        effortUnits: offer.effortUnits,
        tier: offer.tier,
        description: offer.description,
        createdAt: offer.createdAt,
        skill,
        imageUrl,
        owner: {
          name: user.name,
          nickname: user.nickname,
          avatarEmoji: user.avatarEmoji,
          avatarUrl: user.avatarUrl,
        }
      });
    }

    return liveOffers.sort((a, b) => b.createdAt - a.createdAt);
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
    if (offer.locked) throw new Error("Cannot delete — offer is part of an active loop");

    await ctx.db.delete(offerId);
  },
});
