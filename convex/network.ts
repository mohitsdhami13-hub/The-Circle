import { query } from "./_generated/server";
import { Id } from "./_generated/dataModel";

export const getGraphData = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const users = await ctx.db.query("users").take(250);
    const [proposedLoops, confirmedLoops, completedLoops] = await Promise.all([
      ctx.db.query("tradeLoops").withIndex("by_status", (q) => q.eq("status", "proposed")).take(100),
      ctx.db.query("tradeLoops").withIndex("by_status", (q) => q.eq("status", "confirmed")).take(100),
      ctx.db.query("tradeLoops").withIndex("by_status", (q) => q.eq("status", "completed")).take(150),
    ]);

    const activeLoops = [...proposedLoops, ...confirmedLoops, ...completedLoops];
    const skills = await ctx.db.query("skills").take(200);

    const skillCategoryMap = new Map<string, string>();
    for (const s of skills) {
      skillCategoryMap.set(s._id as string, s.category);
    }

    const userIdSet = new Set(users.map((u) => u._id as string));

    const nodes = users.map((u) => ({
      id: u._id,
      label: u.nickname || u.name.split(" ")[0],
      reputation: u.reputation,
    }));

    const edges = [];
    for (const loop of activeLoops) {
      const members = await ctx.db
        .query("tradeLoopMembers")
        .withIndex("by_loop", (q) => q.eq("loopId", loop._id))
        .collect();

      for (const m of members) {
        if (!userIdSet.has(m.giverId as string) || !userIdSet.has(m.receiverId as string)) {
          continue;
        }
        edges.push({
          id: m._id,
          source: m.giverId,
          target: m.receiverId,
          loopId: m.loopId,
          status: loop.status,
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

    const completedLoops = await ctx.db
      .query("tradeLoops")
      .withIndex("by_status", (q) => q.eq("status", "completed"))
      .take(250);

    const neighbors = new Map<string, Set<string>>();
    const addNeighbor = (a: string, b: string) => {
      let set = neighbors.get(a);
      if (!set) {
        set = new Set<string>();
        neighbors.set(a, set);
      }
      set.add(b);
    };

    const allCompletedMembers = [];
    for (const loop of completedLoops) {
      const members = await ctx.db
        .query("tradeLoopMembers")
        .withIndex("by_loop", (q) => q.eq("loopId", loop._id))
        .collect();

      const participants = new Set<string>();
      for (const m of members) {
        participants.add(m.giverId as string);
        participants.add(m.receiverId as string);
        allCompletedMembers.push({ ...m, status: loop.status });
      }

      const arr = Array.from(participants);
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          addNeighbor(arr[i], arr[j]);
          addNeighbor(arr[j], arr[i]);
        }
      }
    }

    const myId = me._id as string;
    const hop1 = neighbors.get(myId) ?? new Set<string>();
    const hop2 = new Set<string>();

    for (const n of hop1) {
      const neighborsOfN = neighbors.get(n);
      if (!neighborsOfN) continue;
      for (const nOfN of neighborsOfN) {
        if (nOfN !== myId && !hop1.has(nOfN)) {
          hop2.add(nOfN);
        }
      }
    }

    const visibleUserIds = [myId, ...hop1, ...hop2];
    const visibleUserSet = new Set(visibleUserIds);

    const nodes = [];
    let anonIndex = 1;
    for (const uid of visibleUserIds) {
      const userDoc = await ctx.db.get(uid as Id<"users">);
      if (!userDoc) continue;

      let hopLevel: 0 | 1 | 2 = 0;
      if (hop1.has(uid)) hopLevel = 1;
      else if (hop2.has(uid)) hopLevel = 2;

      nodes.push({
        id: userDoc._id,
        label: uid === myId ? "You" : `Student #${anonIndex++}`,
        reputation: userDoc.reputation,
        hopLevel,
      });
    }

    const skills = await ctx.db.query("skills").take(200);
    const skillCategoryMap = new Map<string, string>();
    for (const s of skills) {
      skillCategoryMap.set(s._id as string, s.category);
    }

    const edges = [];
    for (const m of allCompletedMembers) {
      const s = m.giverId as string;
      const t = m.receiverId as string;
      if (visibleUserSet.has(s) && visibleUserSet.has(t)) {
        edges.push({
          id: m._id,
          source: s,
          target: t,
          loopId: m.loopId,
          status: m.status,
          category: skillCategoryMap.get(m.skillId as string) || "misc",
        });
      }
    }

    return { nodes, edges, centerNodeId: myId };
  },
});
