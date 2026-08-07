import { mutation, query, internalMutation } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { v } from "convex/values";


export const recomputeAll = internalMutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const loops = await ctx.db
      .query("tradeLoops")
      .withIndex("by_status", (q) => q.eq("status", "completed"))
      .collect();
    
    const completedLoopIds = new Set(loops.map(l => l._id));
    const allMembers = await ctx.db.query("tradeLoopMembers").collect();
    
    
    
    const loopToUsers = new Map<string, Set<string>>();
    for (const member of allMembers) {
      if (!completedLoopIds.has(member.loopId)) continue;
      
      let userSet = loopToUsers.get(member.loopId as string);
      if (!userSet) {
        userSet = new Set<string>();
        loopToUsers.set(member.loopId as string, userSet);
      }
      userSet.add(member.giverId as string);
      userSet.add(member.receiverId as string);
    }
    
    const neighbors = new Map<string, Set<string>>();
    for (const u of users) {
      neighbors.set(u._id as string, new Set<string>());
    }
    
    for (const userSet of loopToUsers.values()) {
      const arr = Array.from(userSet);
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          neighbors.get(arr[i])?.add(arr[j]);
          neighbors.get(arr[j])?.add(arr[i]);
        }
      }
    }

    
    const baseTrust = new Map<string, number>();
    for (const u of users) {
      baseTrust.set(u._id as string, u.reputation);
    }

    
    const now = Date.now();
    for (const u of users) {
      const uId = u._id as string;
      const n1 = neighbors.get(uId) || new Set<string>();
      
      let adj = 0;
      let maxNeighborTrust = 0;

      
      for (const n of n1) {
        const t = baseTrust.get(n) || 0;
        adj += 0.5 * t;
        if (t > maxNeighborTrust) maxNeighborTrust = t;
      }
      
      
      const n2 = new Set<string>();
      for (const n of n1) {
        const neighborsOfN = neighbors.get(n) || new Set<string>();
        for (const nOfN of neighborsOfN) {
          if (nOfN !== uId && !n1.has(nOfN)) {
            n2.add(nOfN);
          }
        }
      }
      
      for (const n of n2) {
        const t = baseTrust.get(n) || 0;
        adj += 0.2 * t;
      }
      
      
      let cappedAdj = Math.max(-1.0, Math.min(1.0, adj));
      
      let networkTrust = u.reputation + cappedAdj;
      
      
      if (u.totalRatings === 0 && n1.size > 0) {
        networkTrust = 0.3 * maxNeighborTrust;
      }
      
      
      const existing = await ctx.db
        .query("trustScores")
        .withIndex("by_user", q => q.eq("userId", u._id))
        .first();
        
      if (existing) {
        await ctx.db.patch(existing._id, {
          baseTrust: u.reputation,
          networkTrust: networkTrust,
          lastComputed: now
        });
      } else {
        await ctx.db.insert("trustScores", {
          userId: u._id,
          baseTrust: u.reputation,
          networkTrust: networkTrust,
          lastComputed: now
        });
      }
    }
  }
});


export const getUserTrust = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    return await ctx.db
      .query("trustScores")
      .withIndex("by_user", q => q.eq("userId", userId))
      .first();
  }
});
