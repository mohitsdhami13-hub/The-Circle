import { query } from "./_generated/server";
import { Id } from "./_generated/dataModel";


export const getInsights = query({
  args: {},
  handler: async (ctx) => {
    const allWants = await ctx.db.query("wants").collect();
      
    const offers = (await ctx.db.query("offers").collect()).filter((o) => !o.locked);

    
    
    
    const wants = allWants;

    const wantCounts = new Map<string, number>();
    
    for (const w of wants) {
      const sId = w.skillId as string;
      wantCounts.set(sId, (wantCounts.get(sId) || 0) + 1);
    }

    for (const o of offers) {
      const sId = o.skillId as string;
      wantCounts.set(sId, (wantCounts.get(sId) || 0) - 1);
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
