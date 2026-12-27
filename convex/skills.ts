import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";

export const CANONICAL_SKILLS = [
  // Academic
  { name: "Calculus Tutoring", category: "academic" as const },
  { name: "Physics Help", category: "academic" as const },
  { name: "Essay Proofreading", category: "academic" as const },
  { name: "Study Notes Sharing", category: "academic" as const },
  { name: "Lab Report Help", category: "academic" as const },
  // Creative
  { name: "Graphic Design", category: "creative" as const },
  { name: "Photography", category: "creative" as const },
  { name: "Video Editing", category: "creative" as const },
  { name: "Guitar Lessons", category: "creative" as const },
  // Technical
  { name: "Web Development", category: "technical" as const },
  { name: "Python Programming", category: "technical" as const },
  { name: "Data Analysis", category: "technical" as const },
  { name: "3D Printing", category: "technical" as const },
  // Physical
  { name: "Moving Help", category: "physical" as const },
  { name: "Bike Repair", category: "physical" as const },
  { name: "Personal Training", category: "physical" as const },
  // Misc
  { name: "Language Practice", category: "misc" as const },
  { name: "Resume Review", category: "misc" as const },
] as const;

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

    const skills = category
      ? await ctx.db
          .query("skills")
          .withIndex("by_category", (q) => q.eq("category", category))
          .take(200)
      : await ctx.db.query("skills").take(200);

    return skills.filter(
      (s) => !s.submittedBy || (user && s.submittedBy === user._id)
    );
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

    const trimmedName = name.trim();
    if (!trimmedName) throw new Error("Skill name cannot be empty");
    if (trimmedName.length > 80) throw new Error("Skill name must be 80 characters or less");

    const exact = await ctx.db
      .query("skills")
      .withIndex("by_name", (q) => q.eq("name", trimmedName))
      .first();
    if (exact) return exact._id;

    const normalizedName = trimmedName.toLowerCase();
    const categorySkills = await ctx.db
      .query("skills")
      .withIndex("by_category", (q) => q.eq("category", category))
      .take(200);
    const caseInsensitiveMatch = categorySkills.find(
      (s) => s.name.toLowerCase() === normalizedName
    );
    if (caseInsensitiveMatch) return caseInsensitiveMatch._id;

    return await ctx.db.insert("skills", {
      name: trimmedName,
      category,
      submittedBy: user._id,
    });
  },
});

export const seed = internalMutation({
  args: {},
  handler: async (ctx) => {
    let inserted = 0;
    for (const skill of CANONICAL_SKILLS) {
      const existing = await ctx.db
        .query("skills")
        .withIndex("by_name", (q) => q.eq("name", skill.name))
        .first();
      if (!existing) {
        await ctx.db.insert("skills", {
          name: skill.name,
          category: skill.category,
        });
        inserted++;
      }
    }
    return { inserted, total: CANONICAL_SKILLS.length };
  },
});
