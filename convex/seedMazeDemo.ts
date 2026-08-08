import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

export const seedForMaze = internalMutation({
  args: {},
  handler: async (ctx) => {
    const maze = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", "https://aware-vole-859.eu-west-1.convex.site|k179gjkeh4ez9cy6mt916nrcrd8c1jn5"))
      .first();

    if (!maze) return "Maze not found";

    const allSkills = await ctx.db.query("skills").collect();
    if (allSkills.length < 3) return "Not enough skills";

    const now = Date.now();

    // 1. Give Maze an offer
    const offerId = await ctx.db.insert("offers", {
      userId: maze._id,
      skillId: allSkills[0]._id,
      effortUnits: 4,
      tier: "skilled",
      description: "I can help with web development and React",
      locked: true,
      createdAt: now,
    });

    // 2. Give Maze a want
    const wantId = await ctx.db.insert("wants", {
      userId: maze._id,
      skillId: allSkills[1]._id,
      effortUnits: 4,
      tier: "general",
      description: "Need help with UI design for my project",
      createdAt: now - 10000,
    });

    // 3. Create a trade loop with Maze and two other users
    const users = await ctx.db.query("users").collect();
    const otherUsers = users.filter(u => u._id !== maze._id);

    if (otherUsers.length >= 2) {
      const u1 = otherUsers[0];
      const u2 = otherUsers[1];

      const u1OfferId = await ctx.db.insert("offers", { userId: u1._id, skillId: allSkills[1]._id, effortUnits: 4, tier: "general", description: "Design help", locked: true, createdAt: now });
      const u2WantId = await ctx.db.insert("wants", { userId: u1._id, skillId: allSkills[2]._id, effortUnits: 4, tier: "general", description: "Need something", createdAt: now });
      const u2OfferId = await ctx.db.insert("offers", { userId: u2._id, skillId: allSkills[2]._id, effortUnits: 4, tier: "general", description: "I can do that", locked: true, createdAt: now });
      const u3WantId = await ctx.db.insert("wants", { userId: u2._id, skillId: allSkills[0]._id, effortUnits: 4, tier: "general", description: "Need web dev", createdAt: now });

      const loopId = await ctx.db.insert("tradeLoops", {
        status: "completed",
        confirmDeadline: now + 86400000,
        createdAt: now - 20000,
      });

      await ctx.db.insert("tradeLoopMembers", {
        loopId, giverId: maze._id, receiverId: u2._id,
        skillId: allSkills[0]._id, offerId: offerId, wantId: u3WantId,
        effortValue: 6, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId, giverId: u2._id, receiverId: u1._id,
        skillId: allSkills[2]._id, offerId: u2OfferId, wantId: u2WantId,
        effortValue: 6, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId, giverId: u1._id, receiverId: maze._id,
        skillId: allSkills[1]._id, offerId: u1OfferId, wantId: wantId,
        effortValue: 6, confirmed: true,
      });

      // Update Maze's reputation
      await ctx.db.patch(maze._id, { completedTrades: 1, totalRatings: 1 });
    }

    return "Seeded data for Maze successfully";
  }
});
