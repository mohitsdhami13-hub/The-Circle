import { v } from "convex/values";
import { mutation, query } from "./_generated/server";


export const createOpenChain = mutation({
  args: {
    offerId: v.id("offers"),
    receiverUserId: v.id("users"),
  },
  handler: async (ctx, { offerId, receiverUserId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const giver = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!giver) throw new Error("User not found");

    const offer = await ctx.db.get(offerId);
    if (!offer) throw new Error("Offer not found");
    if (offer.userId !== giver._id) throw new Error("Not your offer");
    if (offer.locked) throw new Error("Offer is locked in another loop");

    const chain = await ctx.db.insert("chains", {
      status: "open",
      createdAt: Date.now(),
    });

    await ctx.db.insert("chainLinks", {
      chainId: chain,
      giverId: giver._id,
      receiverId: receiverUserId,
      skillId: offer.skillId,
      offerId: offer._id,
    });

    
    await ctx.db.patch(offerId, { locked: true });

    return chain;
  },
});


export const listMyChains = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) return [];

    const allChains = await ctx.db.query("chains").collect();
    const myChains = [];

    for (const chain of allChains) {
      const links = await ctx.db
        .query("chainLinks")
        .withIndex("by_chain", (q) => q.eq("chainId", chain._id))
        .collect();

      const isInvolved = links.some(
        (l) => l.giverId === user._id || l.receiverId === user._id
      );

      if (isInvolved) {
        const enrichedLinks = await Promise.all(
          links.map(async (l) => {
            const giver = await ctx.db.get(l.giverId);
            const receiver = await ctx.db.get(l.receiverId);
            const skill = await ctx.db.get(l.skillId);
            return {
              ...l,
              giverName: giver?.name ?? "Unknown",
              receiverName: receiver?.name ?? "Unknown",
              skillName: skill?.name ?? "Unknown",
            };
          })
        );

        myChains.push({ ...chain, links: enrichedLinks });
      }
    }

    return myChains;
  },
});


export const fulfillChain = mutation({
  args: { chainId: v.id("chains") },
  handler: async (ctx, { chainId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User not found");

    const chain = await ctx.db.get(chainId);
    if (!chain) throw new Error("Chain not found");
    if (chain.status !== "open") throw new Error("Chain is not open");

    const links = await ctx.db
      .query("chainLinks")
      .withIndex("by_chain", (q) => q.eq("chainId", chainId))
      .collect();

    const isInvolved = links.some((l) => l.giverId === user._id || l.receiverId === user._id);
    if (!isInvolved) throw new Error("Not involved in this chain");

    await ctx.db.patch(chainId, { status: "fulfilled" });
    for (const link of links) {
      if (link.offerId) {
        await ctx.db.patch(link.offerId, { locked: false });
      }
    }
  }
});


export const cancelChain = mutation({
  args: { chainId: v.id("chains") },
  handler: async (ctx, { chainId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User not found");

    const chain = await ctx.db.get(chainId);
    if (!chain) throw new Error("Chain not found");
    if (chain.status !== "open") throw new Error("Chain is not open");

    const links = await ctx.db
      .query("chainLinks")
      .withIndex("by_chain", (q) => q.eq("chainId", chainId))
      .collect();

    const isGiver = links.some((l) => l.giverId === user._id);
    if (!isGiver) throw new Error("Only the giver can cancel the chain");

    await ctx.db.patch(chainId, { status: "expired" });
    for (const link of links) {
      if (link.offerId) {
        await ctx.db.patch(link.offerId, { locked: false });
      }
    }
  }
});
