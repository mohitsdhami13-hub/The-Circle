import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { getDebtCeiling } from "./matching/openChain";

export const getMyBalance = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) return null;

    const credit = await ctx.db
      .query("credits")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();

    return {
      balance: credit?.balance ?? 0,
      debtCeiling: getDebtCeiling(user.completedTrades),
      completedTrades: user.completedTrades,
    };
  },
});

export const getMyTransactions = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) return [];

    return await ctx.db
      .query("creditTransactions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(100);
  },
});

export const adjustBalance = internalMutation({
  args: {
    userId: v.id("users"),
    amount: v.number(),
    reason: v.string(),
    chainId: v.optional(v.id("chains")),
  },
  handler: async (ctx, { userId, amount, reason, chainId }) => {
    const user = await ctx.db.get(userId);
    if (!user) throw new Error("User not found");

    const credit = await ctx.db
      .query("credits")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    const currentBalance = credit?.balance ?? 0;
    const newBalance = Math.round((currentBalance + amount) * 100) / 100;

    if (amount < 0) {
      const ceiling = getDebtCeiling(user.completedTrades);
      if (newBalance < ceiling - 1e-9) {
        throw new Error(
          `Credit limit reached. Balance would be ${newBalance}, but ceiling is ${ceiling}.`
        );
      }
    }

    if (credit) {
      await ctx.db.patch(credit._id, { balance: newBalance });
    } else {
      await ctx.db.insert("credits", { userId, balance: newBalance });
    }

    await ctx.db.insert("creditTransactions", {
      userId,
      amount,
      reason,
      chainId,
      createdAt: Date.now(),
    });

    return { newBalance };
  },
});
