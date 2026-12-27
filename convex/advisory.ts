import { query } from "./_generated/server";
import { Id } from "./_generated/dataModel";

export const getInsights = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const [openWants, openOffers] = await Promise.all([
      ctx.db
        .query("wants")
        .withIndex("by_status", (q) => q.eq("status", "open"))
        .take(500),
      ctx.db
        .query("offers")
        .withIndex("by_status", (q) => q.eq("status", "open"))
        .take(500),
    ]);

    const wantCounts = new Map<string, number>();

    for (const w of openWants) {
      const sId = w.skillId as string;
      wantCounts.set(sId, (wantCounts.get(sId) ?? 0) + 1);
    }

    for (const o of openOffers) {
      if (o.locked) continue;
      const sId = o.skillId as string;
      wantCounts.set(sId, (wantCounts.get(sId) ?? 0) - 1);
    }

    let maxGap = 0;
    let maxSkillId: string | null = null;

    for (const [sId, gap] of wantCounts.entries()) {
      if (gap > maxGap) {
        maxGap = gap;
        maxSkillId = sId;
      }
    }

    if (maxGap > 0 && maxSkillId) {
      const skill = await ctx.db.get(maxSkillId as Id<"skills">);
      if (skill) {
        return {
          skillName: skill.name,
          gap: maxGap,
        };
      }
    }

    return null;
  },
});
