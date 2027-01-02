import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { canAcceptOpenChain, getDebtCeiling } from "./matching/openChain";
import { computeOfferEffortValue } from "./matching/types";

export const createOpenChain = mutation({
  args: {
    offerId: v.id("offers"),
    receiverUserId: v.id("users"),
  },
  handler: async (ctx, { offerId, receiverUserId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const caller = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!caller) throw new Error("User not found");

    const offer = await ctx.db.get(offerId);
    if (!offer) throw new Error("Offer not found");

    const offerStatus = offer.status ?? (offer.locked ? "locked" : "open");
    if (offer.locked || offerStatus !== "open") {
      throw new Error("Offer is no longer available");
    }

    if (offer.userId === receiverUserId) {
      throw new Error("Cannot create an open chain with yourself");
    }

    if (caller._id !== receiverUserId) {
      throw new Error("Only the receiver can claim an open offer with Karma");
    }

    const receiver = await ctx.db.get(receiverUserId);
    if (!receiver) throw new Error("Receiver not found");

    const effortValue = computeOfferEffortValue(offer.effortUnits, offer.tier);

    const receiverCredit = await ctx.db
      .query("credits")
      .withIndex("by_user", (q) => q.eq("userId", receiver._id))
      .first();
    const receiverBalance = receiverCredit?.balance ?? 0;

    if (!canAcceptOpenChain(receiverBalance, effortValue, receiver.completedTrades)) {
      const ceiling = getDebtCeiling(receiver.completedTrades);
      throw new Error(
        `Karma debt ceiling reached (balance ${receiverBalance}, cost ${effortValue}, ceiling ${ceiling}). Complete a trade or give a skill first.`
      );
    }

    const chainId = await ctx.db.insert("chains", {
      status: "open",
      createdAt: Date.now(),
    });

    await ctx.db.insert("chainLinks", {
      chainId,
      giverId: offer.userId,
      receiverId: receiverUserId,
      skillId: offer.skillId,
      offerId: offer._id,
      effortValue,
    });

    await ctx.db.patch(offerId, { locked: true, status: "locked" });

    return chainId;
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

    const [asGiver, asReceiver] = await Promise.all([
      ctx.db
        .query("chainLinks")
        .withIndex("by_giver", (q) => q.eq("giverId", user._id))
        .take(100),
      ctx.db
        .query("chainLinks")
        .withIndex("by_receiver", (q) => q.eq("receiverId", user._id))
        .take(100),
    ]);

    const chainIds = new Set<Id<"chains">>();
    for (const link of [...asGiver, ...asReceiver]) {
      chainIds.add(link.chainId);
    }

    const myChains = [];
    for (const chainId of chainIds) {
      const chain = await ctx.db.get(chainId);
      if (!chain) continue;

      const links = await ctx.db
        .query("chainLinks")
        .withIndex("by_chain", (q) => q.eq("chainId", chain._id))
        .collect();

      const enrichedLinks = await Promise.all(
        links.map(async (l) => {
          const giver = await ctx.db.get(l.giverId);
          const receiver = await ctx.db.get(l.receiverId);
          const skill = await ctx.db.get(l.skillId);
          const offer = await ctx.db.get(l.offerId);
          const effortValue =
            l.effortValue ??
            (offer ? computeOfferEffortValue(offer.effortUnits, offer.tier) : 0);

          return {
            ...l,
            effortValue,
            giverName: giver?.name ?? "Unknown",
            receiverName: receiver?.name ?? "Unknown",
            skillName: skill?.name ?? "Unknown",
            description: offer?.description ?? "",
          };
        })
      );

      myChains.push({ ...chain, links: enrichedLinks });
    }

    myChains.sort((a, b) => b.createdAt - a.createdAt);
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

    if (links.length === 0) throw new Error("Chain has no links");

    const isReceiver = links.every((l) => l.receiverId === user._id);
    if (!isReceiver) {
      throw new Error("Only the receiver can confirm receipt and release Karma");
    }

    const now = Date.now();

    for (const link of links) {
      const offer = await ctx.db.get(link.offerId);
      const skill = await ctx.db.get(link.skillId);
      const giver = await ctx.db.get(link.giverId);
      const receiver = await ctx.db.get(link.receiverId);

      if (!giver || !receiver) throw new Error("Chain participant not found");

      const effortValue =
        link.effortValue ??
        (offer ? computeOfferEffortValue(offer.effortUnits, offer.tier) : 1.0);

      const receiverCredit = await ctx.db
        .query("credits")
        .withIndex("by_user", (q) => q.eq("userId", receiver._id))
        .first();
      const receiverBalance = receiverCredit?.balance ?? 0;

      if (!canAcceptOpenChain(receiverBalance, effortValue, receiver.completedTrades)) {
        const ceiling = getDebtCeiling(receiver.completedTrades);
        throw new Error(
          `Receiver exceeds debt ceiling (balance ${receiverBalance}, cost ${effortValue}, ceiling ${ceiling})`
        );
      }

      const giverCredit = await ctx.db
        .query("credits")
        .withIndex("by_user", (q) => q.eq("userId", giver._id))
        .first();
      const giverBalance = giverCredit?.balance ?? 0;

      const newGiverBalance = Math.round((giverBalance + effortValue) * 100) / 100;
      const newReceiverBalance = Math.round((receiverBalance - effortValue) * 100) / 100;

      if (giverCredit) {
        await ctx.db.patch(giverCredit._id, { balance: newGiverBalance });
      } else {
        await ctx.db.insert("credits", { userId: giver._id, balance: newGiverBalance });
      }

      if (receiverCredit) {
        await ctx.db.patch(receiverCredit._id, { balance: newReceiverBalance });
      } else {
        await ctx.db.insert("credits", { userId: receiver._id, balance: newReceiverBalance });
      }

      const skillLabel = skill?.name ?? "Skill Exchange";

      await ctx.db.insert("creditTransactions", {
        userId: giver._id,
        amount: effortValue,
        reason: `Gave ${skillLabel} to ${receiver.name}`,
        chainId,
        createdAt: now,
      });

      await ctx.db.insert("creditTransactions", {
        userId: receiver._id,
        amount: -effortValue,
        reason: `Received ${skillLabel} from ${giver.name}`,
        chainId,
        createdAt: now,
      });

      await ctx.db.patch(giver._id, { completedTrades: giver.completedTrades + 1 });
      await ctx.db.patch(receiver._id, { completedTrades: receiver.completedTrades + 1 });

      if (offer) {
        await ctx.db.patch(offer._id, { locked: true, status: "fulfilled" });
      }
    }

    await ctx.db.patch(chainId, { status: "fulfilled" });
    return { fulfilled: true };
  },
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

    const isInvolved = links.some(
      (l) => l.giverId === user._id || l.receiverId === user._id
    );
    if (!isInvolved) throw new Error("Only chain participants can cancel");

    await ctx.db.patch(chainId, { status: "expired" });
    for (const link of links) {
      await ctx.db.patch(link.offerId, { locked: false, status: "open" });
    }
  },
});
