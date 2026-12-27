import { internalMutation } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { CANONICAL_SKILLS } from "./skills";

function requireSkillId(
  skillMap: Record<string, Id<"skills">>,
  name: string
): Id<"skills"> {
  const id = skillMap[name];
  if (!id) {
    throw new Error(`Missing canonical skill in seed data: "${name}"`);
  }
  return id;
}

/**
 * Seed the database with canonical skills and demo users for matching.
 * Idempotent: skips if skills already exist.
 */
export const seedDatabase = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existingSkills = await ctx.db.query("skills").first();
    if (existingSkills) {
      return { message: "Database already seeded", seeded: false };
    }

    const skillIds: Record<string, Id<"skills">> = {};
    for (const skill of CANONICAL_SKILLS) {
      const id = await ctx.db.insert("skills", {
        name: skill.name,
        category: skill.category,
      });
      skillIds[skill.name] = id;
    }

    const now = Date.now();
    const users = [
      { name: "Alice Chen", email: "alice@demo.circle", contact: "Discord: alice#1234" },
      { name: "Bob Martinez", email: "bob@demo.circle", contact: "Discord: bob#5678" },
      { name: "Carol Kim", email: "carol@demo.circle", contact: "Discord: carol#9012" },
      { name: "Dave Wilson", email: "dave@demo.circle", contact: "Discord: dave#3456" },
      { name: "Eve Thompson", email: "eve@demo.circle", contact: "Discord: eve#7890" },
      { name: "Frank Lee", email: "frank@demo.circle", contact: "Discord: frank#2345" },
    ];

    const userIds: Record<string, Id<"users">> = {};
    for (const u of users) {
      const id = await ctx.db.insert("users", {
        tokenIdentifier: `seeded:${u.email}`,
        name: u.name,
        email: u.email,
        contact: u.contact,
        reputation: 5.0,
        totalRatings: 0,
        completedTrades: 0,
        isSeeded: true,
        universityDomain: "demo.circle",
        collegeId: u.email.split("@")[0],
        role: "student",
        createdAt: now,
      });
      userIds[u.name] = id;
      await ctx.db.insert("credits", { userId: id, balance: 0 });
    }

    const offerWantPairs = [
      {
        user: "Alice Chen",
        offers: [
          { skill: "Calculus Tutoring", effort: 2, tier: "skilled" as const, desc: "Can tutor calculus up to multivariable. Patient and thorough." },
          { skill: "Study Notes Sharing", effort: 1, tier: "general" as const, desc: "Detailed notes from CS and Math courses." },
        ],
        wants: [
          { skill: "Web Development", effort: 2, tier: "skilled" as const, desc: "Need help building a personal portfolio site." },
          { skill: "Resume Review", effort: 1, tier: "general" as const, desc: "Looking for feedback on my resume for summer internships." },
        ],
      },
      {
        user: "Bob Martinez",
        offers: [
          { skill: "Graphic Design", effort: 2, tier: "skilled" as const, desc: "Logo design, posters, social media graphics. Proficient in Figma." },
          { skill: "Video Editing", effort: 3, tier: "skilled" as const, desc: "Can edit short videos, add effects, color grade." },
        ],
        wants: [
          { skill: "Calculus Tutoring", effort: 2, tier: "skilled" as const, desc: "Struggling with integration techniques, need a tutor." },
          { skill: "Python Programming", effort: 2, tier: "skilled" as const, desc: "Want to learn Python for data viz projects." },
        ],
      },
      {
        user: "Carol Kim",
        offers: [
          { skill: "Web Development", effort: 2, tier: "skilled" as const, desc: "Full-stack web dev — React, Node.js, databases." },
          { skill: "Python Programming", effort: 2, tier: "skilled" as const, desc: "TA for intro CS, happy to help with Python basics." },
        ],
        wants: [
          { skill: "Graphic Design", effort: 2, tier: "skilled" as const, desc: "Need a logo and brand identity for my student org." },
          { skill: "Photography", effort: 1, tier: "general" as const, desc: "Looking for someone to take headshots." },
        ],
      },
      {
        user: "Dave Wilson",
        offers: [
          { skill: "Essay Proofreading", effort: 2, tier: "skilled" as const, desc: "English major — can proofread and give feedback on any essay." },
          { skill: "Language Practice", effort: 2, tier: "general" as const, desc: "Native Spanish speaker, happy to practice conversation." },
        ],
        wants: [
          { skill: "Photography", effort: 2, tier: "skilled" as const, desc: "Need professional-looking photos for my LinkedIn." },
          { skill: "Data Analysis", effort: 2, tier: "skilled" as const, desc: "Need help analyzing survey data for my thesis." },
        ],
      },
      {
        user: "Eve Thompson",
        offers: [
          { skill: "Photography", effort: 2, tier: "skilled" as const, desc: "Portrait photography, event photography. Bring my own gear." },
          { skill: "Guitar Lessons", effort: 2, tier: "skilled" as const, desc: "Guitar lessons for beginners — acoustic or electric." },
        ],
        wants: [
          { skill: "Essay Proofreading", effort: 2, tier: "skilled" as const, desc: "Writing a grad school personal statement, need sharp editing." },
          { skill: "Web Development", effort: 2, tier: "skilled" as const, desc: "Want to build a photography portfolio website." },
        ],
      },
      {
        user: "Frank Lee",
        offers: [
          { skill: "Data Analysis", effort: 2, tier: "skilled" as const, desc: "Stats major — R, Python, SPSS. Can help with any data analysis." },
          { skill: "Bike Repair", effort: 1, tier: "general" as const, desc: "Can fix flats, adjust brakes, tune derailleurs." },
        ],
        wants: [
          { skill: "Guitar Lessons", effort: 2, tier: "skilled" as const, desc: "Always wanted to learn guitar." },
          { skill: "Moving Help", effort: 1, tier: "general" as const, desc: "Moving apartments next month, need an extra pair of hands." },
        ],
      },
    ];

    for (const pair of offerWantPairs) {
      const userId = userIds[pair.user];

      for (const offer of pair.offers) {
        await ctx.db.insert("offers", {
          userId,
          skillId: requireSkillId(skillIds, offer.skill),
          effortUnits: offer.effort,
          tier: offer.tier,
          description: offer.desc,
          locked: false,
          status: "open",
          createdAt: now,
        });
      }

      for (const want of pair.wants) {
        await ctx.db.insert("wants", {
          userId,
          skillId: requireSkillId(skillIds, want.skill),
          effortUnits: want.effort,
          tier: want.tier,
          description: want.desc,
          status: "open",
          createdAt: now,
        });
      }
    }

    return {
      message: "Database seeded successfully",
      seeded: true,
      skills: CANONICAL_SKILLS.length,
      users: users.length,
      offers: offerWantPairs.reduce((sum, p) => sum + p.offers.length, 0),
      wants: offerWantPairs.reduce((sum, p) => sum + p.wants.length, 0),
    };
  },
});

/**
 * Seed 20 campus test users with varied reputations, profiles, offers, wants,
 * and completed/proposed loops using the unified canonical skill catalog.
 * Idempotent: skips if already seeded.
 */
export const seedTestUsers = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", "aarav.sharma@cuchd.in"))
      .first();
    if (existing) {
      return { message: "Test users already seeded", seeded: false };
    }

    const allSkills = await ctx.db.query("skills").take(200);
    if (allSkills.length === 0) {
      return { message: "Please run seedDatabase first to create skills", seeded: false };
    }
    const skillByName: Record<string, Id<"skills">> = {};
    for (const s of allSkills) {
      skillByName[s.name] = s._id;
    }

    // Ensure every canonical skill exists even if DB was partially seeded
    for (const skill of CANONICAL_SKILLS) {
      if (!skillByName[skill.name]) {
        skillByName[skill.name] = await ctx.db.insert("skills", {
          name: skill.name,
          category: skill.category,
        });
      }
    }

    const now = Date.now();

    const testUsers = [
      { name: "Aarav Sharma", email: "aarav.sharma@cuchd.in", nickname: "AaravDev", emoji: "🧑‍💻", bio: "CS junior, full-stack dev and open-source contributor.", contact: "Discord: aarav#1001", rep: 4.8, ratings: 12, trades: 8 },
      { name: "Diya Patel", email: "diya.patel@cuchd.in", nickname: "DiyaDesigns", emoji: "🎨", bio: "Visual communication student. I live in Figma.", contact: "Instagram: @diyadesigns", rep: 4.9, ratings: 15, trades: 10 },
      { name: "Vihaan Gupta", email: "vihaan.gupta@cuchd.in", nickname: "VihaanStats", emoji: "📊", bio: "Stats major, R and Python. Data is beautiful.", contact: "WhatsApp: +91-98765-43210", rep: 4.5, ratings: 8, trades: 5 },
      { name: "Ananya Singh", email: "ananya.singh@cuchd.in", nickname: "AnanyaWrites", emoji: "✍️", bio: "English Hons. Can proofread anything — essays, SOPs, resumes.", contact: "Discord: ananya#2020", rep: 4.7, ratings: 10, trades: 7 },
      { name: "Arjun Reddy", email: "arjun.reddy@cuchd.in", nickname: "ArjunML", emoji: "🧠", bio: "ML researcher. PyTorch, scikit-learn, huggingface.", contact: "Telegram: @arjunml", rep: 4.6, ratings: 9, trades: 6 },
      { name: "Ishita Joshi", email: "ishita.joshi@cuchd.in", nickname: "IshitaSnaps", emoji: "📸", bio: "Photography and videography. Love candid campus shots.", contact: "Instagram: @ishitasnaps", rep: 3.8, ratings: 5, trades: 3 },
      { name: "Rohan Mehta", email: "rohan.mehta@cuchd.in", nickname: "RohanFit", emoji: "🏋️", bio: "Fitness coach. Also fix bikes on the side.", contact: "WhatsApp: +91-87654-32109", rep: 4.0, ratings: 6, trades: 4 },
      { name: "Priya Nair", email: "priya.nair@cuchd.in", nickname: "PriyaCodes", emoji: "⚡", bio: "Frontend dev — React, Next.js, CSS wizardry.", contact: "Discord: priya#3030", rep: 3.9, ratings: 4, trades: 3 },
      { name: "Kabir Malhotra", email: "kabir.malhotra@cuchd.in", nickname: "KabirBeats", emoji: "🎵", bio: "Music production & guitar. Can teach any genre.", contact: "Instagram: @kabirbeats", rep: 4.2, ratings: 7, trades: 5 },
      { name: "Meera Iyer", email: "meera.iyer@cuchd.in", nickname: "MeeraLab", emoji: "🔬", bio: "Bio major. Lab reports, presentations, SPSS — ask me anything.", contact: "Discord: meera#4040", rep: 3.5, ratings: 3, trades: 2 },
      { name: "Sai Krishnan", email: "sai.krishnan@cuchd.in", nickname: "SaiK", emoji: "🌱", bio: "Freshman CS student. Eager to learn and trade!", contact: "Discord: saik#5050", rep: 5.0, ratings: 0, trades: 0 },
      { name: "Nisha Verma", email: "nisha.verma@cuchd.in", nickname: "NishaV", emoji: "📚", bio: "Commerce student. Good at math and economics.", contact: "WhatsApp: +91-76543-21098", rep: 5.0, ratings: 0, trades: 0 },
      { name: "Aditya Bose", email: "aditya.bose@cuchd.in", nickname: "AdiBose", emoji: "🎮", bio: "Game dev hobbyist. Unity, Godot, pixel art.", contact: "Discord: adibose#6060", rep: 5.0, ratings: 1, trades: 1 },
      { name: "Riya Kapoor", email: "riya.kapoor@cuchd.in", nickname: "RiyaK", emoji: "🎭", bio: "Theatre kid. Also do video editing for YouTube.", contact: "Instagram: @riyak_drama", rep: 4.0, ratings: 2, trades: 1 },
      { name: "Karan Sethi", email: "karan.sethi@cuchd.in", nickname: "KaranS", emoji: "🛠️", bio: "Mechanical engineering. Can 3D print anything you need.", contact: "Telegram: @karansethi", rep: 5.0, ratings: 0, trades: 0 },
      { name: "Tanvi Desai", email: "tanvi.desai@cuchd.in", nickname: "TanviD", emoji: "🦊", bio: "Math major. Tutor for calc, linear algebra, diff eq.", contact: "Discord: tanvi#7070", rep: 3.2, ratings: 8, trades: 6 },
      { name: "Harsh Pandey", email: "harsh.pandey@cuchd.in", nickname: "HarshP", emoji: "🐱", bio: "Event organizer and campus helper.", contact: "WhatsApp: +91-65432-10987", rep: 2.8, ratings: 10, trades: 4 },
      { name: "Sneha Rao", email: "sneha.rao@cuchd.in", nickname: "SnehaR", emoji: "🦄", bio: "Languages: Hindi, Tamil, French. Love language exchange!", contact: "Discord: sneha#8080", rep: 4.3, ratings: 6, trades: 4 },
      { name: "Vikram Chauhan", email: "vikram.chauhan@cuchd.in", nickname: "VikramC", emoji: "🐼", bio: "Moving help, errands, anything physical. Just pay in skills!", contact: "Instagram: @vikramc_", rep: 3.0, ratings: 4, trades: 3 },
      { name: "Pooja Banerjee", email: "pooja.banerjee@cuchd.in", nickname: "PoojaB", emoji: "🦉", bio: "Resume pro — helped 50+ people get internships.", contact: "Discord: pooja#9090", rep: 4.9, ratings: 20, trades: 15 },
    ];

    const profileSkillAssignments: Record<string, string[]> = {
      "Aarav Sharma": ["Web Development", "Python Programming"],
      "Diya Patel": ["Graphic Design", "Video Editing"],
      "Vihaan Gupta": ["Data Analysis", "Python Programming", "Calculus Tutoring"],
      "Ananya Singh": ["Essay Proofreading", "Language Practice"],
      "Arjun Reddy": ["Python Programming", "Data Analysis", "Web Development"],
      "Ishita Joshi": ["Photography", "Video Editing"],
      "Rohan Mehta": ["Personal Training", "Bike Repair"],
      "Priya Nair": ["Web Development", "Graphic Design"],
      "Kabir Malhotra": ["Guitar Lessons", "Video Editing"],
      "Meera Iyer": ["Lab Report Help", "Physics Help"],
      "Sai Krishnan": ["Web Development"],
      "Nisha Verma": ["Calculus Tutoring", "Study Notes Sharing"],
      "Aditya Bose": ["3D Printing", "Graphic Design"],
      "Riya Kapoor": ["Video Editing", "Guitar Lessons"],
      "Karan Sethi": ["3D Printing", "Bike Repair"],
      "Tanvi Desai": ["Calculus Tutoring", "Physics Help"],
      "Harsh Pandey": ["Moving Help"],
      "Sneha Rao": ["Language Practice", "Essay Proofreading"],
      "Vikram Chauhan": ["Moving Help", "Personal Training"],
      "Pooja Banerjee": ["Resume Review", "Essay Proofreading"],
    };

    const userIds: Record<string, Id<"users">> = {};

    for (const u of testUsers) {
      const profileSkillIds = (profileSkillAssignments[u.name] ?? []).map((sn) =>
        requireSkillId(skillByName, sn)
      );

      const id = await ctx.db.insert("users", {
        tokenIdentifier: `test:${u.email}`,
        name: u.name,
        email: u.email,
        nickname: u.nickname,
        avatarEmoji: u.emoji,
        bio: u.bio,
        profileSkillIds,
        contact: u.contact,
        reputation: u.rep,
        totalRatings: u.ratings,
        completedTrades: u.trades,
        isSeeded: true,
        universityDomain: "cuchd.in",
        collegeId: u.email.split("@")[0],
        role: "student",
        createdAt: now,
      });
      userIds[u.name] = id;

      const balance =
        u.name === "Harsh Pandey"
          ? -1
          : u.name === "Vikram Chauhan"
            ? -2
            : u.name === "Pooja Banerjee"
              ? 5
              : u.trades > 5
                ? 2
                : 0;
      await ctx.db.insert("credits", { userId: id, balance });
    }

    const offerWants = [
      {
        user: "Aarav Sharma",
        offers: [{ skill: "Web Development", effort: 2, tier: "skilled" as const, desc: "Full-stack web apps — React + Node.js + Convex." }],
        wants: [{ skill: "Graphic Design", effort: 2, tier: "skilled" as const, desc: "Need UI mockups for my startup project." }],
      },
      {
        user: "Diya Patel",
        offers: [{ skill: "Graphic Design", effort: 2, tier: "skilled" as const, desc: "Figma mockups, logos, brand kits. Fast turnaround." }],
        wants: [{ skill: "Data Analysis", effort: 2, tier: "skilled" as const, desc: "Need help analyzing survey results for my thesis." }],
      },
      {
        user: "Vihaan Gupta",
        offers: [{ skill: "Data Analysis", effort: 2, tier: "skilled" as const, desc: "R, Python, SPSS — any statistical analysis." }],
        wants: [{ skill: "Web Development", effort: 2, tier: "skilled" as const, desc: "Want a portfolio website to showcase my research." }],
      },
      {
        user: "Ananya Singh",
        offers: [{ skill: "Essay Proofreading", effort: 2, tier: "skilled" as const, desc: "English Hons — will polish any essay to perfection." }],
        wants: [{ skill: "Python Programming", effort: 2, tier: "skilled" as const, desc: "Learning Python for NLP research." }],
      },
      {
        user: "Arjun Reddy",
        offers: [{ skill: "Python Programming", effort: 2, tier: "skilled" as const, desc: "ML engineer — Python, numpy, pandas, ML pipelines." }],
        wants: [{ skill: "Essay Proofreading", effort: 2, tier: "skilled" as const, desc: "Need my research paper reviewed for grammar." }],
      },
      {
        user: "Ishita Joshi",
        offers: [{ skill: "Photography", effort: 2, tier: "skilled" as const, desc: "Portrait, event, product photography." }],
        wants: [{ skill: "Guitar Lessons", effort: 2, tier: "skilled" as const, desc: "Want to learn acoustic guitar basics." }],
      },
      {
        user: "Kabir Malhotra",
        offers: [{ skill: "Guitar Lessons", effort: 2, tier: "skilled" as const, desc: "Guitar — acoustic, electric, bass. All levels." }],
        wants: [{ skill: "Bike Repair", effort: 2, tier: "skilled" as const, desc: "My cycle chain keeps slipping, need a fix." }],
      },
      {
        user: "Rohan Mehta",
        offers: [{ skill: "Bike Repair", effort: 2, tier: "skilled" as const, desc: "Chain, brake, derailleur — I can fix it all." }],
        wants: [{ skill: "Photography", effort: 2, tier: "skilled" as const, desc: "Need photos for my fitness coaching profile." }],
      },
      {
        user: "Priya Nair",
        offers: [{ skill: "Web Development", effort: 3, tier: "skilled" as const, desc: "React/Next.js expert. Beautiful, accessible UIs." }],
        wants: [{ skill: "3D Printing", effort: 2, tier: "general" as const, desc: "Need custom phone stand and laptop riser printed." }],
      },
      {
        user: "Meera Iyer",
        offers: [{ skill: "Lab Report Help", effort: 2, tier: "skilled" as const, desc: "Bio/Chem lab reports. Proper format guaranteed." }],
        wants: [{ skill: "Video Editing", effort: 2, tier: "skilled" as const, desc: "Need a promo video edited for our bio club." }],
      },
      {
        user: "Karan Sethi",
        offers: [{ skill: "3D Printing", effort: 2, tier: "skilled" as const, desc: "FDM & resin printing. Bring your STL files." }],
        wants: [{ skill: "Lab Report Help", effort: 2, tier: "general" as const, desc: "Chem lab reports are killing me." }],
      },
      {
        user: "Sai Krishnan",
        offers: [],
        wants: [{ skill: "Web Development", effort: 2, tier: "general" as const, desc: "Want to learn React from scratch." }],
      },
      {
        user: "Nisha Verma",
        offers: [{ skill: "Calculus Tutoring", effort: 2, tier: "general" as const, desc: "Helped friends ace their semester exams." }],
        wants: [{ skill: "Graphic Design", effort: 1, tier: "general" as const, desc: "Need a poster for our college fest." }],
      },
      {
        user: "Aditya Bose",
        offers: [{ skill: "3D Printing", effort: 1, tier: "general" as const, desc: "Hobby 3D printer — keychains, figurines, gadgets." }],
        wants: [{ skill: "Guitar Lessons", effort: 2, tier: "general" as const, desc: "Want to learn acoustic guitar." }],
      },
      {
        user: "Riya Kapoor",
        offers: [{ skill: "Video Editing", effort: 2, tier: "skilled" as const, desc: "Premiere Pro, DaVinci Resolve. YouTube-quality edits." }],
        wants: [{ skill: "Calculus Tutoring", effort: 2, tier: "skilled" as const, desc: "Struggling with calc 2, need help." }],
      },
      {
        user: "Tanvi Desai",
        offers: [{ skill: "Calculus Tutoring", effort: 3, tier: "skilled" as const, desc: "Math major — calc, linear algebra, diff eq." }],
        wants: [{ skill: "Resume Review", effort: 1, tier: "general" as const, desc: "Applying for data science internships." }],
      },
      {
        user: "Sneha Rao",
        offers: [{ skill: "Language Practice", effort: 2, tier: "general" as const, desc: "Hindi, Tamil, French conversation practice." }],
        wants: [{ skill: "Photography", effort: 1, tier: "general" as const, desc: "Need photos for my study abroad application." }],
      },
      {
        user: "Vikram Chauhan",
        offers: [{ skill: "Moving Help", effort: 2, tier: "general" as const, desc: "Strong arms, own vehicle. Will help move on campus." }],
        wants: [{ skill: "Language Practice", effort: 2, tier: "general" as const, desc: "Want to practice spoken English." }],
      },
      {
        user: "Pooja Banerjee",
        offers: [{ skill: "Resume Review", effort: 1, tier: "skilled" as const, desc: "Placement cell volunteer — reviewed 50+ resumes." }],
        wants: [{ skill: "Web Development", effort: 2, tier: "skilled" as const, desc: "Need a personal website with blog." }],
      },
      {
        user: "Harsh Pandey",
        offers: [{ skill: "Moving Help", effort: 1, tier: "general" as const, desc: "Happy to help with hostel moves and errands." }],
        wants: [{ skill: "Physics Help", effort: 2, tier: "general" as const, desc: "Need help preparing for semester physics exams." }],
      },
    ];

    for (const pair of offerWants) {
      const userId = userIds[pair.user];
      for (const offer of pair.offers) {
        await ctx.db.insert("offers", {
          userId,
          skillId: requireSkillId(skillByName, offer.skill),
          effortUnits: offer.effort,
          tier: offer.tier,
          description: offer.desc,
          locked: false,
          status: "open",
          createdAt: now,
        });
      }
      for (const want of pair.wants) {
        await ctx.db.insert("wants", {
          userId,
          skillId: requireSkillId(skillByName, want.skill),
          effortUnits: want.effort,
          tier: want.tier,
          description: want.desc,
          status: "open",
          createdAt: now,
        });
      }
    }

    // Completed loop 1: Aarav -> Vihaan -> Diya -> Aarav
    const loop1Id = await ctx.db.insert("tradeLoops", {
      status: "completed",
      confirmDeadline: now + 86400000,
      confirmedAt: now - 86400000 * 6,
      completedAt: now - 86400000 * 5,
      createdAt: now - 86400000 * 7,
    });

    const aaravOffers = await ctx.db.query("offers").withIndex("by_user", (q) => q.eq("userId", userIds["Aarav Sharma"])).collect();
    const diyaOffers = await ctx.db.query("offers").withIndex("by_user", (q) => q.eq("userId", userIds["Diya Patel"])).collect();
    const vihaanOffers = await ctx.db.query("offers").withIndex("by_user", (q) => q.eq("userId", userIds["Vihaan Gupta"])).collect();
    const aaravWants = await ctx.db.query("wants").withIndex("by_user", (q) => q.eq("userId", userIds["Aarav Sharma"])).collect();
    const diyaWants = await ctx.db.query("wants").withIndex("by_user", (q) => q.eq("userId", userIds["Diya Patel"])).collect();
    const vihaanWants = await ctx.db.query("wants").withIndex("by_user", (q) => q.eq("userId", userIds["Vihaan Gupta"])).collect();

    if (aaravOffers[0] && diyaWants[0] && diyaOffers[0] && vihaanWants[0] && vihaanOffers[0] && aaravWants[0]) {
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop1Id, giverId: userIds["Aarav Sharma"], receiverId: userIds["Vihaan Gupta"],
        skillId: requireSkillId(skillByName, "Web Development"), offerId: aaravOffers[0]._id, wantId: vihaanWants[0]._id,
        effortValue: 1.5, confirmed: true, completedConfirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop1Id, giverId: userIds["Diya Patel"], receiverId: userIds["Aarav Sharma"],
        skillId: requireSkillId(skillByName, "Graphic Design"), offerId: diyaOffers[0]._id, wantId: aaravWants[0]._id,
        effortValue: 1.5, confirmed: true, completedConfirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop1Id, giverId: userIds["Vihaan Gupta"], receiverId: userIds["Diya Patel"],
        skillId: requireSkillId(skillByName, "Data Analysis"), offerId: vihaanOffers[0]._id, wantId: diyaWants[0]._id,
        effortValue: 1.5, confirmed: true, completedConfirmed: true,
      });
      for (const o of [aaravOffers[0], diyaOffers[0], vihaanOffers[0]]) {
        await ctx.db.patch(o._id, { locked: true, status: "fulfilled" });
      }
      for (const w of [aaravWants[0], diyaWants[0], vihaanWants[0]]) {
        await ctx.db.patch(w._id, { status: "fulfilled" });
      }
    }

    await ctx.db.insert("ratings", { userId: userIds["Aarav Sharma"], ratedById: userIds["Vihaan Gupta"], loopId: loop1Id, score: 5, createdAt: now - 86400000 * 5 });
    await ctx.db.insert("ratings", { userId: userIds["Diya Patel"], ratedById: userIds["Aarav Sharma"], loopId: loop1Id, score: 5, createdAt: now - 86400000 * 5 });
    await ctx.db.insert("ratings", { userId: userIds["Vihaan Gupta"], ratedById: userIds["Diya Patel"], loopId: loop1Id, score: 4, createdAt: now - 86400000 * 5 });

    // Completed loop 2: Ananya <-> Arjun
    const loop2Id = await ctx.db.insert("tradeLoops", {
      status: "completed",
      confirmDeadline: now + 86400000,
      confirmedAt: now - 86400000 * 2,
      completedAt: now - 86400000 * 2,
      createdAt: now - 86400000 * 3,
    });

    const ananyaOffers = await ctx.db.query("offers").withIndex("by_user", (q) => q.eq("userId", userIds["Ananya Singh"])).collect();
    const arjunOffers = await ctx.db.query("offers").withIndex("by_user", (q) => q.eq("userId", userIds["Arjun Reddy"])).collect();
    const ananyaWants = await ctx.db.query("wants").withIndex("by_user", (q) => q.eq("userId", userIds["Ananya Singh"])).collect();
    const arjunWants = await ctx.db.query("wants").withIndex("by_user", (q) => q.eq("userId", userIds["Arjun Reddy"])).collect();

    if (ananyaOffers[0] && arjunWants[0] && arjunOffers[0] && ananyaWants[0]) {
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop2Id, giverId: userIds["Ananya Singh"], receiverId: userIds["Arjun Reddy"],
        skillId: requireSkillId(skillByName, "Essay Proofreading"), offerId: ananyaOffers[0]._id, wantId: arjunWants[0]._id,
        effortValue: 1.5, confirmed: true, completedConfirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop2Id, giverId: userIds["Arjun Reddy"], receiverId: userIds["Ananya Singh"],
        skillId: requireSkillId(skillByName, "Python Programming"), offerId: arjunOffers[0]._id, wantId: ananyaWants[0]._id,
        effortValue: 1.5, confirmed: true, completedConfirmed: true,
      });
      await ctx.db.patch(ananyaOffers[0]._id, { locked: true, status: "fulfilled" });
      await ctx.db.patch(arjunOffers[0]._id, { locked: true, status: "fulfilled" });
      await ctx.db.patch(ananyaWants[0]._id, { status: "fulfilled" });
      await ctx.db.patch(arjunWants[0]._id, { status: "fulfilled" });
    }

    await ctx.db.insert("ratings", { userId: userIds["Ananya Singh"], ratedById: userIds["Arjun Reddy"], loopId: loop2Id, score: 5, createdAt: now - 86400000 * 2 });
    await ctx.db.insert("ratings", { userId: userIds["Arjun Reddy"], ratedById: userIds["Ananya Singh"], loopId: loop2Id, score: 4, createdAt: now - 86400000 * 2 });

    // Proposed loop 3: Ishita -> Rohan -> Kabir -> Ishita
    const loop3Id = await ctx.db.insert("tradeLoops", {
      status: "proposed",
      confirmDeadline: now + 86400000 * 2,
      createdAt: now,
    });

    const ishitaOffers = await ctx.db.query("offers").withIndex("by_user", (q) => q.eq("userId", userIds["Ishita Joshi"])).collect();
    const kabirOffers = await ctx.db.query("offers").withIndex("by_user", (q) => q.eq("userId", userIds["Kabir Malhotra"])).collect();
    const rohanOffers = await ctx.db.query("offers").withIndex("by_user", (q) => q.eq("userId", userIds["Rohan Mehta"])).collect();
    const ishitaWants = await ctx.db.query("wants").withIndex("by_user", (q) => q.eq("userId", userIds["Ishita Joshi"])).collect();
    const kabirWants = await ctx.db.query("wants").withIndex("by_user", (q) => q.eq("userId", userIds["Kabir Malhotra"])).collect();
    const rohanWants = await ctx.db.query("wants").withIndex("by_user", (q) => q.eq("userId", userIds["Rohan Mehta"])).collect();

    if (ishitaOffers[0] && rohanWants[0] && kabirOffers[0] && ishitaWants[0] && rohanOffers[0] && kabirWants[0]) {
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop3Id, giverId: userIds["Ishita Joshi"], receiverId: userIds["Rohan Mehta"],
        skillId: requireSkillId(skillByName, "Photography"), offerId: ishitaOffers[0]._id, wantId: rohanWants[0]._id,
        effortValue: 1.5, confirmed: false, completedConfirmed: false,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop3Id, giverId: userIds["Kabir Malhotra"], receiverId: userIds["Ishita Joshi"],
        skillId: requireSkillId(skillByName, "Guitar Lessons"), offerId: kabirOffers[0]._id, wantId: ishitaWants[0]._id,
        effortValue: 1.5, confirmed: true, completedConfirmed: false,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop3Id, giverId: userIds["Rohan Mehta"], receiverId: userIds["Kabir Malhotra"],
        skillId: requireSkillId(skillByName, "Bike Repair"), offerId: rohanOffers[0]._id, wantId: kabirWants[0]._id,
        effortValue: 1.5, confirmed: false, completedConfirmed: false,
      });
      for (const o of [ishitaOffers[0], kabirOffers[0], rohanOffers[0]]) {
        await ctx.db.patch(o._id, { locked: true, status: "locked" });
      }
      for (const w of [ishitaWants[0], kabirWants[0], rohanWants[0]]) {
        await ctx.db.patch(w._id, { status: "locked" });
      }
    }

    return {
      message: "20 test users seeded successfully",
      seeded: true,
      users: testUsers.length,
      completedLoops: 2,
      proposedLoops: 1,
      ratings: 5,
    };
  },
});

/**
 * Create additional active trade loops across test users for network visualization.
 */
export const seedActiveLoops = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    async function findUser(email: string) {
      return ctx.db.query("users").withIndex("by_email", (q) => q.eq("email", email)).first();
    }

    async function findOpenOffer(userId: Id<"users">) {
      const offers = await ctx.db.query("offers").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
      return offers.find((o) => !o.locked && (o.status ?? "open") === "open") ?? null;
    }

    async function findOpenWant(userId: Id<"users">) {
      const wants = await ctx.db.query("wants").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
      return wants.find((w) => (w.status ?? "open") === "open") ?? null;
    }

    const priya = await findUser("priya.nair@cuchd.in");
    const meera = await findUser("meera.iyer@cuchd.in");
    const karan = await findUser("karan.sethi@cuchd.in");
    const sneha = await findUser("sneha.rao@cuchd.in");
    const vikram = await findUser("vikram.chauhan@cuchd.in");

    if (!priya || !meera || !karan || !sneha || !vikram) {
      return { message: "Test users not found — run seedTestUsers first", seeded: false };
    }

    let created = 0;

    // Confirmed 3-cycle: Priya -> Karan -> Meera -> Priya
    const priyaOffer = await findOpenOffer(priya._id);
    const karanOffer = await findOpenOffer(karan._id);
    const meeraOffer = await findOpenOffer(meera._id);
    const priyaWant = await findOpenWant(priya._id);
    const karanWant = await findOpenWant(karan._id);
    const meeraWant = await findOpenWant(meera._id);

    if (priyaOffer && karanWant && karanOffer && meeraWant && meeraOffer && priyaWant) {
      const loopId = await ctx.db.insert("tradeLoops", {
        status: "confirmed",
        confirmDeadline: now + 86400000 * 3,
        confirmedAt: now - 1800000,
        createdAt: now - 3600000,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId, giverId: priya._id, receiverId: karan._id,
        skillId: priyaOffer.skillId, offerId: priyaOffer._id, wantId: karanWant._id,
        effortValue: 1.5, confirmed: true, completedConfirmed: false,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId, giverId: karan._id, receiverId: meera._id,
        skillId: karanOffer.skillId, offerId: karanOffer._id, wantId: meeraWant._id,
        effortValue: 1.5, confirmed: true, completedConfirmed: false,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId, giverId: meera._id, receiverId: priya._id,
        skillId: meeraOffer.skillId, offerId: meeraOffer._id, wantId: priyaWant._id,
        effortValue: 1.5, confirmed: true, completedConfirmed: false,
      });
      for (const o of [priyaOffer, karanOffer, meeraOffer]) {
        await ctx.db.patch(o._id, { locked: true, status: "locked" });
      }
      for (const w of [priyaWant, karanWant, meeraWant]) {
        await ctx.db.patch(w._id, { status: "locked" });
      }
      created++;
    }

    // Confirmed 2-cycle: Sneha <-> Vikram
    const snehaOffer = await findOpenOffer(sneha._id);
    const vikramOffer = await findOpenOffer(vikram._id);
    const snehaWant = await findOpenWant(sneha._id);
    const vikramWant = await findOpenWant(vikram._id);

    if (snehaOffer && vikramWant && vikramOffer && snehaWant) {
      const loopId = await ctx.db.insert("tradeLoops", {
        status: "confirmed",
        confirmDeadline: now + 86400000 * 2,
        confirmedAt: now - 3600000,
        createdAt: now - 7200000,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId, giverId: sneha._id, receiverId: vikram._id,
        skillId: snehaOffer.skillId, offerId: snehaOffer._id, wantId: vikramWant._id,
        effortValue: 1.0, confirmed: true, completedConfirmed: false,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId, giverId: vikram._id, receiverId: sneha._id,
        skillId: vikramOffer.skillId, offerId: vikramOffer._id, wantId: snehaWant._id,
        effortValue: 1.0, confirmed: true, completedConfirmed: false,
      });
      await ctx.db.patch(snehaOffer._id, { locked: true, status: "locked" });
      await ctx.db.patch(vikramOffer._id, { locked: true, status: "locked" });
      await ctx.db.patch(snehaWant._id, { status: "locked" });
      await ctx.db.patch(vikramWant._id, { status: "locked" });
      created++;
    }

    return {
      message: "Active trade loops seeded successfully",
      seeded: created > 0,
      loops: created,
    };
  },
});
