import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const skillCategory = v.union(
  v.literal("academic"),
  v.literal("creative"),
  v.literal("technical"),
  v.literal("physical"),
  v.literal("misc")
);

const tier = v.union(
  v.literal("general"),
  v.literal("skilled"),
  v.literal("custom")
);

const itemStatus = v.union(
  v.literal("open"),
  v.literal("locked"),
  v.literal("fulfilled")
);

const loopStatus = v.union(
  v.literal("proposed"),
  v.literal("confirmed"),
  v.literal("completed"),
  v.literal("expired"),
  v.literal("dissolved")
);

const chainStatus = v.union(
  v.literal("open"),
  v.literal("fulfilled"),
  v.literal("expired")
);

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.string(),
    email: v.string(),
    nickname: v.optional(v.string()),
    avatarEmoji: v.optional(v.string()),
    bio: v.optional(v.string()),
    profileSkillIds: v.optional(v.array(v.id("skills"))),
    contact: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    reputation: v.number(),
    totalRatings: v.number(),
    completedTrades: v.number(),
    isSeeded: v.boolean(),
    universityDomain: v.optional(v.string()),
    collegeId: v.optional(v.string()),
    role: v.optional(
      v.union(v.literal("student"), v.literal("moderator"), v.literal("admin"))
    ),
    createdAt: v.number(),
  })
    .index("by_token", ["tokenIdentifier"])
    .index("by_email", ["email"]),

  skills: defineTable({
    name: v.string(),
    category: skillCategory,
    submittedBy: v.optional(v.id("users")),
  })
    .index("by_category", ["category"])
    .index("by_name", ["name"]),

  offers: defineTable({
    userId: v.id("users"),
    skillId: v.id("skills"),
    effortUnits: v.number(),
    tier: tier,
    description: v.string(),
    imageId: v.optional(v.id("_storage")),
    locked: v.boolean(),
    status: v.optional(itemStatus),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_skill", ["skillId"])
    .index("by_skill_locked", ["skillId", "locked"])
    .index("by_status", ["status"])
    .index("by_skill_status", ["skillId", "status"]),

  wants: defineTable({
    userId: v.id("users"),
    skillId: v.id("skills"),
    effortUnits: v.number(),
    tier: tier,
    description: v.string(),
    status: v.optional(itemStatus),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_skill", ["skillId"])
    .index("by_status", ["status"])
    .index("by_skill_status", ["skillId", "status"]),

  unsentWants: defineTable({
    userId: v.id("users"),
    skillCategory: skillCategory,
    text: v.string(),
    status: v.union(
      v.literal("visible"),
      v.literal("reported"),
      v.literal("escalated"),
      v.literal("removed")
    ),
    reportedBy: v.optional(v.array(v.id("users"))),
    createdAt: v.number(),
  }).index("by_status", ["status"]),

  trustScores: defineTable({
    userId: v.id("users"),
    baseTrust: v.number(),
    networkTrust: v.number(),
    lastComputed: v.number(),
  }).index("by_user", ["userId"]),

  tradeLoops: defineTable({
    status: loopStatus,
    confirmDeadline: v.number(),
    notes: v.optional(v.string()),
    tag: v.optional(
      v.union(
        v.literal("disputed"),
        v.literal("needs_follow_up"),
        v.literal("great_trade"),
        v.literal("resolved")
      )
    ),
    confirmedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
  }).index("by_status", ["status"]),

  tradeLoopMembers: defineTable({
    loopId: v.id("tradeLoops"),
    giverId: v.id("users"),
    receiverId: v.id("users"),
    skillId: v.id("skills"),
    offerId: v.id("offers"),
    wantId: v.id("wants"),
    effortValue: v.number(),
    confirmed: v.boolean(),
    completedConfirmed: v.optional(v.boolean()),
  })
    .index("by_loop", ["loopId"])
    .index("by_giver", ["giverId"])
    .index("by_receiver", ["receiverId"]),

  ratings: defineTable({
    userId: v.id("users"),
    ratedById: v.id("users"),
    loopId: v.id("tradeLoops"),
    score: v.number(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_loop_rater", ["loopId", "ratedById"]),

  credits: defineTable({
    userId: v.id("users"),
    balance: v.number(),
  }).index("by_user", ["userId"]),

  creditTransactions: defineTable({
    userId: v.id("users"),
    amount: v.number(),
    reason: v.string(),
    chainId: v.optional(v.id("chains")),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  chains: defineTable({
    status: chainStatus,
    createdAt: v.number(),
  }).index("by_status", ["status"]),

  chainLinks: defineTable({
    chainId: v.id("chains"),
    giverId: v.id("users"),
    receiverId: v.id("users"),
    skillId: v.id("skills"),
    offerId: v.id("offers"),
    effortValue: v.optional(v.number()),
  })
    .index("by_chain", ["chainId"])
    .index("by_giver", ["giverId"])
    .index("by_receiver", ["receiverId"]),

  comments: defineTable({
    loopId: v.id("tradeLoops"),
    userId: v.id("users"),
    text: v.string(),
    createdAt: v.number(),
  }).index("by_loop", ["loopId"]),
});
