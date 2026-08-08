// @ts-nocheck
import { internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";

export const seedHackActivity = internalMutation({
  args: {
    users: v.array(v.object({
      id: v.string(),
      email: v.string(),
      name: v.string(),
    }))
  },
  handler: async (ctx, args) => {
    const allSkills = await ctx.db.query("skills").collect();
    if (allSkills.length === 0) return { message: "No skills" };
    const skillIds = allSkills.map(s => s._id);

    const now = Date.now();
    const newUsers = [];

    // Create users
    for (const u of args.users) {
      const existing = await ctx.db.query("users").withIndex("by_email", q => q.eq("email", u.email)).first();
      if (!existing) {
        const userId = await ctx.db.insert("users", {
          tokenIdentifier: `https://aware-vole-859.eu-west-1.convex.site|${u.id}`,
          name: u.name,
          email: u.email,
          reputation: 5.0,
          totalRatings: 0,
          completedTrades: 0,
          isSeeded: false,
          createdAt: now,
          contact: ""
        });
        await ctx.db.insert("credits", { userId, balance: 10 });
        newUsers.push(await ctx.db.get(userId));
      } else {
        newUsers.push(existing);
      }
    }


    const yash = newUsers.find(u => u.email === "yash.trivedi@example.com");
    if (!yash) return { message: "Yash not found" };
    await ctx.db.patch(yash._id, { role: "admin" });

    // Give each user 1-2 offers and wants
    const userOffers = new Map<string, Id<"offers">>();
    const userWants = new Map<string, Id<"wants">>();

    for (let i = 0; i < newUsers.length; i++) {
      const u = newUsers[i];
      const s1 = skillIds[i % skillIds.length];
      const s2 = skillIds[(i + 1) % skillIds.length];

      const offerId = await ctx.db.insert("offers", {
        userId: u._id,
        skillId: s1,
        effortUnits: 2,
        tier: "general",
        description: `Can help with ${allSkills.find(s=>s._id===s1)?.name}`,
        locked: false,
        createdAt: now,
      });
      userOffers.set(u._id, offerId);

      const wantId = await ctx.db.insert("wants", {
        userId: u._id,
        skillId: s2,
        effortUnits: 2,
        tier: "general",
        description: `Need help with ${allSkills.find(s=>s._id===s2)?.name}`,
        createdAt: now,
      });
      userWants.set(u._id, wantId);
    }

    // Create a 2-cycle loop between Yash and Ishita (completed)
    const ishita = newUsers.find(u => u.email === "ishita.bhatia@example.com")!;
    await ctx.db.patch(ishita._id, { role: "moderator" });
    const loop1Id = await ctx.db.insert("tradeLoops", {
      status: "completed",
      confirmDeadline: now + 86400000,
      createdAt: now - 100000,
    });
    await ctx.db.insert("tradeLoopMembers", {
      loopId: loop1Id, giverId: yash._id, receiverId: ishita._id,
      skillId: skillIds[0], offerId: userOffers.get(yash._id)!, wantId: userWants.get(ishita._id)!,
      effortValue: 2, confirmed: true,
    });
    await ctx.db.insert("tradeLoopMembers", {
      loopId: loop1Id, giverId: ishita._id, receiverId: yash._id,
      skillId: skillIds[1], offerId: userOffers.get(ishita._id)!, wantId: userWants.get(yash._id)!,
      effortValue: 2, confirmed: true,
    });
    // Add ratings
    await ctx.db.insert("ratings", { userId: yash._id, ratedById: ishita._id, loopId: loop1Id, score: 5, createdAt: now });
    await ctx.db.insert("ratings", { userId: ishita._id, ratedById: yash._id, loopId: loop1Id, score: 5, createdAt: now });

    // Create a 3-cycle loop involving Yash, Devansh, Simran (completed)
    const devansh = newUsers.find(u => u.email === "devansh.rathi@example.com");
    const simran = newUsers.find(u => u.email === "simran.kaur@example.com");
    
    if (yash && devansh && simran) {
      const loop2Id = await ctx.db.insert("tradeLoops", {
        status: "completed",
        confirmDeadline: now + 86400000,
        createdAt: now - 50000,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop2Id, giverId: yash._id, receiverId: devansh._id,
        skillId: skillIds[0], offerId: userOffers.get(yash._id)!, wantId: userWants.get(devansh._id)!,
        effortValue: 2, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop2Id, giverId: devansh._id, receiverId: simran._id,
      skillId: skillIds[1], offerId: userOffers.get(devansh._id)!, wantId: userWants.get(simran._id)!,
      effortValue: 2, confirmed: true,
    });
    await ctx.db.insert("tradeLoopMembers", {
      loopId: loop2Id, giverId: simran._id, receiverId: yash._id,
      skillId: skillIds[2], offerId: userOffers.get(simran._id)!, wantId: userWants.get(yash._id)!,
      effortValue: 2, confirmed: true,
    });

    // Create a pending loop involving Yash and Harsh
    const harsh = newUsers.find(u => u.email === "harsh.vyas@example.com")!;
    const loop3Id = await ctx.db.insert("tradeLoops", {
      status: "proposed",
      confirmDeadline: now + 86400000,
      createdAt: now - 10000,
    });
    await ctx.db.insert("tradeLoopMembers", {
      loopId: loop3Id, giverId: yash._id, receiverId: harsh._id,
      skillId: skillIds[0], offerId: userOffers.get(yash._id)!, wantId: userWants.get(harsh._id)!,
      effortValue: 2, confirmed: false,
    });
    await ctx.db.insert("tradeLoopMembers", {
      loopId: loop3Id, giverId: harsh._id, receiverId: yash._id,
      skillId: skillIds[1], offerId: userOffers.get(harsh._id)!, wantId: userWants.get(yash._id)!,
      effortValue: 2, confirmed: true,
    });

    // Create some random loops for other users
    const loop4Id = await ctx.db.insert("tradeLoops", {
      status: "completed",
      confirmDeadline: now + 86400000,
      createdAt: now - 200000,
    });
    const u1 = newUsers[5];
    const u2 = newUsers[6];
    await ctx.db.insert("tradeLoopMembers", {
      loopId: loop4Id, giverId: u1._id, receiverId: u2._id,
      skillId: skillIds[0], offerId: userOffers.get(u1._id)!, wantId: userWants.get(u2._id)!,
      effortValue: 2, confirmed: true,
    });
    await ctx.db.insert("tradeLoopMembers", {
      loopId: loop4Id, giverId: u2._id, receiverId: u1._id,
      skillId: skillIds[1], offerId: userOffers.get(u2._id)!, wantId: userWants.get(u1._id)!,
      effortValue: 2, confirmed: true,
    });

    // Make sure yash has some extra open offers
    await ctx.db.insert("offers", {
      userId: yash._id,
      skillId: skillIds[3],
      effortUnits: 3,
      tier: "skilled",
      description: `Another skill I can help with`,
      locked: false,
      createdAt: now,
    });

    // Update Yash's reputation to reflect activity
    await ctx.db.patch(yash._id, {
      completedTrades: 2,
      totalRatings: 2,
      reputation: 5.0
    });

    }

    return { message: "Activity seeded successfully" };
  }
});

export const purgeJudgeAccount = internalMutation({
  args: {},
  handler: async (ctx) => {
    const judgeEmail = "judge@thecircle.demo";
    const judge = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", judgeEmail))
      .first();

    if (!judge) {
      return { purged: false, message: "No judge account found — already clean." };
    }

    const asGiver = await ctx.db.query("tradeLoopMembers").withIndex("by_giver", q => q.eq("giverId", judge._id)).collect();
    const asReceiver = await ctx.db.query("tradeLoopMembers").withIndex("by_receiver", q => q.eq("receiverId", judge._id)).collect();
    
    const allInvolvedMembers = [...asGiver, ...asReceiver];
    const loopIds = Array.from(new Set(allInvolvedMembers.map(m => m.loopId)));
    
    let loopsDeleted = 0;
    
    for (const loopId of loopIds) {
      const members = await ctx.db.query("tradeLoopMembers").withIndex("by_loop", q => q.eq("loopId", loopId)).collect();
      for (const m of members) await ctx.db.delete(m._id);
      
      const ratings = await ctx.db.query("ratings").withIndex("by_loop_rater", q => q.eq("loopId", loopId)).collect();
      for (const r of ratings) await ctx.db.delete(r._id);
      
      const comments = await ctx.db.query("comments").withIndex("by_loop", q => q.eq("loopId", loopId)).collect();
      for (const c of comments) await ctx.db.delete(c._id);
      
      await ctx.db.delete(loopId);
      loopsDeleted++;
    }

    const offers = await ctx.db.query("offers").withIndex("by_user", q => q.eq("userId", judge._id)).collect();
    let offersDeleted = 0;
    for (const o of offers) {
      await ctx.db.delete(o._id);
      offersDeleted++;
    }

    const wants = await ctx.db.query("wants").withIndex("by_user", q => q.eq("userId", judge._id)).collect();
    let wantsDeleted = 0;
    for (const w of wants) {
      await ctx.db.delete(w._id);
      wantsDeleted++;
    }

    const credit = await ctx.db.query("credits").withIndex("by_user", q => q.eq("userId", judge._id)).first();
    if (credit) await ctx.db.delete(credit._id);
    
    const transactions = await ctx.db.query("creditTransactions").withIndex("by_user", q => q.eq("userId", judge._id)).collect();
    for (const t of transactions) await ctx.db.delete(t._id);
    
    const trustScore = await ctx.db.query("trustScores").withIndex("by_user", q => q.eq("userId", judge._id)).first();
    if (trustScore) await ctx.db.delete(trustScore._id);

    await ctx.db.delete(judge._id);

    await ctx.scheduler.runAfter(0, internal.trust.recomputeAll, {});

    return { purged: true, offersDeleted, wantsDeleted, loopsDeleted };
  }
});
