import { internalMutation } from "./_generated/server";

export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    
    // Try to find specific users or just take the first two
    let adminUser = users.find(u => u.email === "yash.trivedi@example.com");
    let modUser = users.find(u => u.email === "ishita.bhatia@example.com");

    if (!adminUser && users.length > 0) adminUser = users[0];
    if (!modUser && users.length > 1) modUser = users[1];

    if (adminUser) await ctx.db.patch(adminUser._id, { role: "admin" });
    if (modUser) await ctx.db.patch(modUser._id, { role: "moderator" });

    const posts = await ctx.db.query("unsentWants").collect();
    if (posts.length > 0) {
      await ctx.db.patch(posts[0]._id, { status: "reported" });
    }
  }
});
