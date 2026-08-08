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

    if (args.effortUnits < 1 || args.effortUnits > 8) {
      throw new Error("Effort units must be between 1 and 8");
    }

    const skill = await ctx.db.get(args.skillId);
    if (!skill) throw new Error("Skill not found");

    return await ctx.db.insert("wants", {
      userId: user._id,
      skillId: args.skillId,
      effortUnits: args.effortUnits,
      tier: args.tier,
      description: args.description,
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
      .collect();

    const enriched = await Promise.all(
      wants.map(async (want) => {
        const skill = await ctx.db.get(want.skillId);
        return { ...want, skill };
      })
    );

    return enriched;
  },
});


export const listAll = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("wants").collect();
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

    await ctx.db.delete(wantId);
  },
});


export const listLiveWall = query({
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

    let wants = await ctx.db.query("wants").collect();
    if (currentUserId) {
      wants = wants.filter((w) => w.userId !== currentUserId);
    }
    
    
    const allLoops = await ctx.db.query("tradeLoops").collect();
    const activeLoopIds = new Set(
      allLoops
        .filter((l) => ["proposed", "confirmed", "completed"].includes(l.status))
        .map((l) => l._id)
    );

    
    const boundWantIds = new Set<string>();
    if (activeLoopIds.size > 0) {
      const allMembers = await ctx.db.query("tradeLoopMembers").collect();
      for (const member of allMembers) {
        if (activeLoopIds.has(member.loopId)) {
          boundWantIds.add(member.wantId as string);
        }
      }
    }

    
    const liveWants = [];
    for (const want of wants) {
      if (boundWantIds.has(want._id as string)) continue;
      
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

    
    return liveWants.sort((a, b) => b.createdAt - a.createdAt);
  },
});
