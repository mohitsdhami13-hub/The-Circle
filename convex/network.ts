import { query } from "./_generated/server";

export const getGraphData = query({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const loops = await ctx.db.query("tradeLoops").collect();
    const members = await ctx.db.query("tradeLoopMembers").collect();
    const skills = await ctx.db.query("skills").collect();

    const skillCategoryMap = new Map<string, string>();
    for (const s of skills) {
      skillCategoryMap.set(s._id as string, s.category);
    }

    const loopStatusMap = new Map<string, string>();
    for (const l of loops) {
      if (["proposed", "confirmed", "completed"].includes(l.status)) {
        loopStatusMap.set(l._id as string, l.status);
      }
    }

    
    const nodes = users.map((u) => ({
      id: u._id,
      label: u.nickname || u.name.split(" ")[0],
      reputation: u.reputation,
    }));

    const edges = [];
    for (const m of members) {
      const status = loopStatusMap.get(m.loopId as string);
      if (status) {
        edges.push({
          id: m._id,
          source: m.giverId,
          target: m.receiverId,
          loopId: m.loopId,
          status: status,
          category: skillCategoryMap.get(m.skillId as string) || "misc",
        });
      }
    }

    return { nodes, edges };
  },
});

export const getPersonalGraph = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .first();
    if (!me) throw new Error("User not found");

    const users = await ctx.db.query("users").collect();
    const loops = await ctx.db
      .query("tradeLoops")
      .withIndex("by_status", (q) => q.eq("status", "completed"))
      .collect();
    
    const completedLoopIds = new Set(loops.map((l) => l._id));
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

    const myId = me._id as string;
    const hop1 = neighbors.get(myId) || new Set<string>();
    const hop2 = new Set<string>();
    
    for (const n of hop1) {
      const neighborsOfN = neighbors.get(n) || new Set<string>();
      for (const nOfN of neighborsOfN) {
        if (nOfN !== myId && !hop1.has(nOfN)) {
          hop2.add(nOfN);
        }
      }
    }

    const visibleUsers = new Set<string>([myId, ...hop1, ...hop2]);

    
    const nodes = [];
    for (const u of users) {
      const uid = u._id as string;
      if (visibleUsers.has(uid)) {
        let hopLevel: 0 | 1 | 2 = 0;
        if (hop1.has(uid)) hopLevel = 1;
        else if (hop2.has(uid)) hopLevel = 2;

        nodes.push({
          id: u._id,
          label: uid === myId ? "You" : `Student #${users.indexOf(u) + 1}`,
          reputation: u.reputation,
          hopLevel,
        });
      }
    }

    
    const edges = [];
    const skills = await ctx.db.query("skills").collect();
    const skillCategoryMap = new Map<string, string>();
    for (const s of skills) {
      skillCategoryMap.set(s._id as string, s.category);
    }

    
    
    
    const activeLoops = await ctx.db.query("tradeLoops").collect();
    const loopStatusMap = new Map<string, string>();
    for (const l of activeLoops) {
      if (["proposed", "confirmed", "completed"].includes(l.status)) {
        loopStatusMap.set(l._id as string, l.status);
      }
    }

    for (const m of allMembers) {
      const s = m.giverId as string;
      const t = m.receiverId as string;
      if (visibleUsers.has(s) && visibleUsers.has(t)) {
        const status = loopStatusMap.get(m.loopId as string);
        if (status) {
          edges.push({
            id: m._id,
            source: s,
            target: t,
            loopId: m.loopId,
            status: status,
            category: skillCategoryMap.get(m.skillId as string) || "misc",
          });
        }
      }
    }

    return { nodes, edges, centerNodeId: myId };
  },
});
