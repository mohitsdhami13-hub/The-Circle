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

export const seedJudgeAccount = internalMutation({
  args: {},
  handler: async (ctx) => {
    const judgeEmail = "judge@thecircle.demo";
    const judge = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", judgeEmail))
      .first();

    if (!judge) {
      throw new Error(`Judge user not found — sign up and log in as ${judgeEmail} first, then run this seed script.`);
    }

    const existingOffers = await ctx.db
      .query("offers")
      .withIndex("by_user", (q) => q.eq("userId", judge._id))
      .first();

    if (existingOffers) {
      return { message: "Judge account already seeded", seeded: false };
    }

    const allSkills = await ctx.db.query("skills").collect();
    if (allSkills.length < 3) {
      throw new Error("Not enough skills found. Run seedDatabase first.");
    }

    
    const categories = Array.from(new Set(allSkills.map((s) => s.category)));
    const selectedSkills = [];
    for (const cat of categories) {
      const skillInCat = allSkills.find(s => s.category === cat);
      if (skillInCat && selectedSkills.length < 3) {
        selectedSkills.push(skillInCat);
      }
    }
    
    while (selectedSkills.length < 3) {
      const remaining = allSkills.find(s => !selectedSkills.some(ss => ss._id === s._id));
      if (remaining) selectedSkills.push(remaining);
    }

    const now = Date.now();

    
    const offerIds = [];
    const offerTiers = ["general", "skilled", "general"] as const;
    const effortUnits = [3, 5, 2];

    for (let i = 0; i < 3; i++) {
      const skill = selectedSkills[i];
      const offerId = await ctx.db.insert("offers", {
        userId: judge._id,
        skillId: skill._id,
        effortUnits: effortUnits[i],
        tier: offerTiers[i],
        description: `Demo judge offer for ${skill.name}`,
        locked: false,
        createdAt: now,
      });
      offerIds.push(offerId);
    }

    
    const allOtherOffers = await ctx.db
      .query("offers")
      .collect();
    
    const seededOtherOffers = allOtherOffers.filter(o => o.userId !== judge._id);
    const otherSkillIds = Array.from(new Set(seededOtherOffers.map(o => o.skillId)));
    if (otherSkillIds.length < 2) {
      throw new Error("Not enough other offers found to create wants. Run seedDatabase/seedTestUsers first.");
    }

    const wantIds = [];
    for (let i = 0; i < 2; i++) {
      const wantId = await ctx.db.insert("wants", {
        userId: judge._id,
        skillId: otherSkillIds[i],
        effortUnits: 2 + i,
        tier: "general",
        description: `Demo judge want for this skill`,
        createdAt: now,
      });
      wantIds.push(wantId);
    }

    
    const otherUsersList = await ctx.db.query("users").collect();
    const otherUsers = otherUsersList.filter(u => u._id !== judge._id && u.isSeeded); 
    
    if (otherUsers.length < 2) {
      throw new Error("Not enough other seeded users found to create a trade loop.");
    }

    const userA = otherUsers[0];
    const userB = otherUsers[1];

    const userAOffers = await ctx.db.query("offers").withIndex("by_user", q => q.eq("userId", userA._id)).collect();
    const userAOffer = userAOffers[0];
    const userAWants = await ctx.db.query("wants").withIndex("by_user", q => q.eq("userId", userA._id)).collect();
    const userAWant = userAWants[0];

    const userBOffers = await ctx.db.query("offers").withIndex("by_user", q => q.eq("userId", userB._id)).collect();
    const userBOffer = userBOffers[0];
    const userBWants = await ctx.db.query("wants").withIndex("by_user", q => q.eq("userId", userB._id)).collect();
    const userBWant = userBWants[0];

    if (!userAOffer || !userAWant || !userBOffer || !userBWant) {
       throw new Error("Existing users lack offers/wants. Try running seedTestUsers first.");
    }

    const loopId = await ctx.db.insert("tradeLoops", {
      status: "completed",
      createdAt: now,
      confirmedAt: now - 1000,
      completedAt: now,
      confirmDeadline: now,
    });

    
    await ctx.db.insert("tradeLoopMembers", {
      loopId,
      giverId: judge._id,
      receiverId: userA._id,
      skillId: selectedSkills[0]._id,
      offerId: offerIds[0],
      wantId: userAWant._id,
      effortValue: 3,
      confirmed: true,
    });

    
    await ctx.db.insert("tradeLoopMembers", {
      loopId,
      giverId: userA._id,
      receiverId: userB._id,
      skillId: userAOffer.skillId,
      offerId: userAOffer._id,
      wantId: userBWant._id,
      effortValue: 2,
      confirmed: true,
    });

    
    await ctx.db.insert("tradeLoopMembers", {
      loopId,
      giverId: userB._id,
      receiverId: judge._id,
      skillId: userBOffer.skillId,
      offerId: userBOffer._id,
      wantId: wantIds[0],
      effortValue: 2,
      confirmed: true,
    });

    
    await ctx.db.insert("ratings", { userId: judge._id, ratedById: userB._id, loopId, score: 5, createdAt: now });
    await ctx.db.insert("ratings", { userId: userA._id, ratedById: judge._id, loopId, score: 4, createdAt: now });
    await ctx.db.insert("ratings", { userId: userB._id, ratedById: userA._id, loopId, score: 5, createdAt: now });

    
    await ctx.db.patch(judge._id, {
      completedTrades: (judge.completedTrades || 0) + 1,
      totalRatings: (judge.totalRatings || 0) + 1, 
      reputation: 5.0, 
    });

    await ctx.scheduler.runAfter(0, internal.trust.recomputeAll, {});

    
    const existingCredit = await ctx.db.query("credits").withIndex("by_user", q => q.eq("userId", judge._id)).first();
    if (existingCredit) {
      await ctx.db.patch(existingCredit._id, { balance: 5 });
    } else {
      await ctx.db.insert("credits", { userId: judge._id, balance: 5 });
    }

    return { seeded: true, offersCreated: 3, wantsCreated: 2, loopCreated: true };
  }
});
