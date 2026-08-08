import { v } from "convex/values";
import { mutation, query } from "./_generated/server";


export const list = query({
  args: {
    category: v.optional(
      v.union(
        v.literal("academic"),
        v.literal("creative"),
        v.literal("technical"),
        v.literal("physical"),
        v.literal("misc")
      )
    ),
  },
  handler: async (ctx, { category }) => {
    const identity = await ctx.auth.getUserIdentity();
    let user = null;
    if (identity) {
      user = await ctx.db
        .query("users")
        .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
        .first();
    }

    let skills;
    if (category) {
      skills = await ctx.db
        .query("skills")
        .withIndex("by_category", (q) => q.eq("category", category))
        .collect();
    } else {
      skills = await ctx.db.query("skills").collect();
    }

    return skills.filter((s) => {
      const lowerName = s.name.toLowerCase().trim();
      if (
        lowerName.includes("mola") || 
        lowerName.includes("mota") || 
        lowerName.includes("time pass") || 
        lowerName.includes("massage")
      ) {
        return false;
      }
      return !s.submittedBy || (user && s.submittedBy === user._id);
    });
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    category: v.union(
      v.literal("academic"),
      v.literal("creative"),
      v.literal("technical"),
      v.literal("physical"),
      v.literal("misc")
    ),
  },
  handler: async (ctx, { name, category }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!user) throw new Error("User not found");

    const normalizedName = name.trim().toLowerCase();
    
    // Check if skill already exists
    const allSkills = await ctx.db.query("skills").collect();
    const existing = allSkills.find((s) => s.name.toLowerCase() === normalizedName);

    if (existing) return existing._id;

    return await ctx.db.insert("skills", { name: name.trim(), category, submittedBy: user._id });
  },
});


export const seed = mutation({
  handler: async (ctx) => {
    const initialSkills = [
      { name: "Math Tutoring", category: "academic" as const },
      { name: "Physics Help", category: "academic" as const },
      { name: "Essay Writing", category: "academic" as const },
      { name: "Graphic Design", category: "creative" as const },
      { name: "Video Editing", category: "creative" as const },
      { name: "Guitar Lessons", category: "creative" as const },
      { name: "Web Development", category: "technical" as const },
      { name: "Python Programming", category: "technical" as const },
      { name: "PC Building", category: "technical" as const },
      { name: "Personal Training", category: "physical" as const },
      { name: "Moving Help", category: "physical" as const },
      { name: "Language Practice", category: "misc" as const },
      { name: "Cooking Classes", category: "misc" as const },
    ];
    
    for (const skill of initialSkills) {
      const existing = await ctx.db
        .query("skills")
        .withIndex("by_name", (q) => q.eq("name", skill.name))
        .first();
      if (!existing) {
        await ctx.db.insert("skills", skill);
      }
    }
  },
});
