import { internalMutation } from "./_generated/server";

/**
 * Seed the database with demo data for reliable matching demonstrations.
 *
 * Creates:
 * - 18 skills across all 5 categories
 * - 6 synthetic users with complementary offers/wants designed to produce:
 *   - At least one guaranteed 3-cycle (Alice → Bob → Carol → Alice)
 *   - At least one guaranteed 2-cycle (Dave ↔ Eve)
 *   - Additional offers/wants for new real users to match against
 *
 * Idempotent: checks if seed data already exists before inserting.
 */
export const seedDatabase = internalMutation({
  args: {},
  handler: async (ctx) => {
    // Check if already seeded
    const existingSkills = await ctx.db.query("skills").first();
    if (existingSkills) {
      return { message: "Database already seeded", seeded: false };
    }

    // ─── Skills ──────────────────────────────────────────────────────────
    const skillData = [
      // Academic
      { name: "Calculus Tutoring", category: "academic" as const },
      { name: "Essay Proofreading", category: "academic" as const },
      { name: "Study Notes Sharing", category: "academic" as const },
      { name: "Lab Report Help", category: "academic" as const },
      { name: "Exam Prep Coaching", category: "academic" as const },
      // Creative
      { name: "Graphic Design", category: "creative" as const },
      { name: "Photography", category: "creative" as const },
      { name: "Video Editing", category: "creative" as const },
      { name: "Music Lessons", category: "creative" as const },
      // Technical
      { name: "Web Development", category: "technical" as const },
      { name: "Python Tutoring", category: "technical" as const },
      { name: "Data Analysis", category: "technical" as const },
      { name: "3D Printing", category: "technical" as const },
      // Physical
      { name: "Moving Help", category: "physical" as const },
      { name: "Bike Repair", category: "physical" as const },
      { name: "Campus Tour Guide", category: "physical" as const },
      // Misc
      { name: "Language Practice", category: "misc" as const },
      { name: "Resume Review", category: "misc" as const },
    ];

    const skillIds: Record<string, any> = {};
    for (const skill of skillData) {
      const id = await ctx.db.insert("skills", skill);
      skillIds[skill.name] = id;
    }

    // ─── Seeded Users ────────────────────────────────────────────────────
    const now = Date.now();
    const users = [
      { name: "Alice Chen", email: "alice@demo.circle", contact: "Discord: alice#1234" },
      { name: "Bob Martinez", email: "bob@demo.circle", contact: "Discord: bob#5678" },
      { name: "Carol Kim", email: "carol@demo.circle", contact: "Discord: carol#9012" },
      { name: "Dave Wilson", email: "dave@demo.circle", contact: "Discord: dave#3456" },
      { name: "Eve Thompson", email: "eve@demo.circle", contact: "Discord: eve#7890" },
      { name: "Frank Lee", email: "frank@demo.circle", contact: "Discord: frank#2345" },
    ];

    const userIds: Record<string, any> = {};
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
        createdAt: now,
      });
      userIds[u.name] = id;

      // Initialize credits
      await ctx.db.insert("credits", { userId: id, balance: 0 });
    }

    // ─── Offers & Wants ──────────────────────────────────────────────────
    // Designed to create guaranteed cycles:
    //
    // 3-CYCLE: Alice offers Calculus Tutoring → Bob wants it
    //          Bob offers Graphic Design → Carol wants it
    //          Carol offers Web Development → Alice wants it
    //
    // 2-CYCLE: Dave offers Essay Proofreading ↔ Eve offers Photography
    //          (Dave wants Photography, Eve wants Essay Proofreading)

    const offerWantPairs = [
      // Alice: offers Calculus Tutoring (skilled, 2 units), wants Web Development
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
      // Bob: offers Graphic Design, wants Calculus Tutoring
      {
        user: "Bob Martinez",
        offers: [
          { skill: "Graphic Design", effort: 2, tier: "skilled" as const, desc: "Logo design, posters, social media graphics. Proficient in Figma." },
          { skill: "Video Editing", effort: 3, tier: "skilled" as const, desc: "Can edit short videos, add effects, color grade." },
        ],
        wants: [
          { skill: "Calculus Tutoring", effort: 2, tier: "skilled" as const, desc: "Struggling with integration techniques, need a tutor." },
          { skill: "Python Tutoring", effort: 2, tier: "skilled" as const, desc: "Want to learn Python for data viz projects." },
        ],
      },
      // Carol: offers Web Development, wants Graphic Design
      {
        user: "Carol Kim",
        offers: [
          { skill: "Web Development", effort: 2, tier: "skilled" as const, desc: "Full-stack web dev — React, Node.js, databases." },
          { skill: "Python Tutoring", effort: 2, tier: "skilled" as const, desc: "TA for intro CS, happy to help with Python basics." },
        ],
        wants: [
          { skill: "Graphic Design", effort: 2, tier: "skilled" as const, desc: "Need a logo and brand identity for my student org." },
          { skill: "Photography", effort: 1, tier: "general" as const, desc: "Looking for someone to take headshots." },
        ],
      },
      // Dave: offers Essay Proofreading, wants Photography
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
      // Eve: offers Photography, wants Essay Proofreading
      {
        user: "Eve Thompson",
        offers: [
          { skill: "Photography", effort: 2, tier: "skilled" as const, desc: "Portrait photography, event photography. Bring my own gear." },
          { skill: "Music Lessons", effort: 2, tier: "skilled" as const, desc: "Guitar lessons for beginners — acoustic or electric." },
        ],
        wants: [
          { skill: "Essay Proofreading", effort: 2, tier: "skilled" as const, desc: "Writing a grad school personal statement, need sharp editing." },
          { skill: "Web Development", effort: 2, tier: "skilled" as const, desc: "Want to build a photography portfolio website." },
        ],
      },
      // Frank: extra user for density
      {
        user: "Frank Lee",
        offers: [
          { skill: "Data Analysis", effort: 2, tier: "skilled" as const, desc: "Stats major — R, Python, SPSS. Can help with any data analysis." },
          { skill: "Bike Repair", effort: 1, tier: "general" as const, desc: "Can fix flats, adjust brakes, tune derailleurs." },
        ],
        wants: [
          { skill: "Music Lessons", effort: 2, tier: "skilled" as const, desc: "Always wanted to learn guitar." },
          { skill: "Moving Help", effort: 1, tier: "general" as const, desc: "Moving apartments next month, need an extra pair of hands." },
        ],
      },
    ];

    for (const pair of offerWantPairs) {
      const userId = userIds[pair.user];

      for (const offer of pair.offers) {
        await ctx.db.insert("offers", {
          userId,
          skillId: skillIds[offer.skill],
          effortUnits: offer.effort,
          tier: offer.tier,
          description: offer.desc,
          locked: false,
          createdAt: now,
        });
      }

      for (const want of pair.wants) {
        await ctx.db.insert("wants", {
          userId,
          skillId: skillIds[want.skill],
          effortUnits: want.effort,
          tier: want.tier,
          description: want.desc,
          createdAt: now,
        });
      }
    }

    return {
      message: "Database seeded successfully",
      seeded: true,
      skills: skillData.length,
      users: users.length,
      offers: offerWantPairs.reduce((sum, p) => sum + p.offers.length, 0),
      wants: offerWantPairs.reduce((sum, p) => sum + p.wants.length, 0),
    };
  },
});

/**
 * Seed 20 Indian test users into the real database.
 *
 * Creates users with:
 * - Varied reputations (new users, established, high-trust, low-trust)
 * - Profile data (nicknames, bios, avatarEmojis, profileSkillIds)
 * - Offers & Wants designed to produce multiple trade loop scenarios
 * - Some completed trade loops with ratings (to test trust propagation)
 * - Credit balances (positive, zero, negative)
 *
 * Idempotent: skips if test users already exist.
 */
export const seedTestUsers = internalMutation({
  args: {},
  handler: async (ctx) => {
    // Idempotency check
    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", "aarav.sharma@cu.edu.in"))
      .first();
    if (existing) {
      return { message: "Test users already seeded", seeded: false };
    }

    // Grab existing skills
    const allSkills = await ctx.db.query("skills").collect();
    if (allSkills.length === 0) {
      return { message: "Please run seedDatabase first to create skills", seeded: false };
    }
    const skillByName: Record<string, any> = {};
    for (const s of allSkills) {
      skillByName[s.name] = s._id;
    }

    const now = Date.now();

    // ─── 20 Test Users ──────────────────────────────────────────────────
    const testUsers = [
      // 1–5: Established users with good reputations
      { name: "Aarav Sharma",    email: "aarav.sharma@cu.edu.in",    nickname: "AaravDev",     emoji: "🧑‍💻", bio: "CS junior, full-stack dev and open-source contributor.",             contact: "Discord: aarav#1001", rep: 4.8, ratings: 12, trades: 8 },
      { name: "Diya Patel",     email: "diya.patel@cu.edu.in",      nickname: "DiyaDesigns",  emoji: "🎨", bio: "Visual communication student. I live in Figma.",                     contact: "Instagram: @diyadesigns", rep: 4.9, ratings: 15, trades: 10 },
      { name: "Vihaan Gupta",   email: "vihaan.gupta@cu.edu.in",    nickname: "VihaanStats",  emoji: "📊", bio: "Stats major, R and Python. Data is beautiful.",                     contact: "WhatsApp: +91-98765-43210", rep: 4.5, ratings: 8, trades: 5 },
      { name: "Ananya Singh",   email: "ananya.singh@cu.edu.in",    nickname: "AnanyaWrites", emoji: "✍️", bio: "English Hons. Can proofread anything — essays, SOPs, resumes.",     contact: "Discord: ananya#2020", rep: 4.7, ratings: 10, trades: 7 },
      { name: "Arjun Reddy",    email: "arjun.reddy@cu.edu.in",     nickname: "ArjunML",      emoji: "🧠", bio: "ML researcher. PyTorch, scikit-learn, huggingface.",                contact: "Telegram: @arjunml", rep: 4.6, ratings: 9, trades: 6 },

      // 6–10: Mid-tier users
      { name: "Ishita Joshi",   email: "ishita.joshi@cu.edu.in",    nickname: "IshitaSnaps",  emoji: "📸", bio: "Photography and videography. Love candid campus shots.",            contact: "Instagram: @ishitasnaps", rep: 3.8, ratings: 5, trades: 3 },
      { name: "Rohan Mehta",    email: "rohan.mehta@cu.edu.in",     nickname: "RohanFit",     emoji: "🏋️", bio: "Gym bro & fitness coach. Also fix bikes on the side.",              contact: "WhatsApp: +91-87654-32109", rep: 4.0, ratings: 6, trades: 4 },
      { name: "Priya Nair",     email: "priya.nair@cu.edu.in",      nickname: "PriyaCodes",   emoji: "⚡", bio: "Frontend dev — React, Next.js, CSS wizardry.",                     contact: "Discord: priya#3030", rep: 3.9, ratings: 4, trades: 3 },
      { name: "Kabir Malhotra",  email: "kabir.malhotra@cu.edu.in", nickname: "KabirBeats",   emoji: "🎵", bio: "Music production & guitar. Can teach any genre.",                   contact: "Instagram: @kabirbeats", rep: 4.2, ratings: 7, trades: 5 },
      { name: "Meera Iyer",     email: "meera.iyer@cu.edu.in",      nickname: "MeeraLab",     emoji: "🔬", bio: "Bio major. Lab reports, presentations, SPSS — ask me anything.",    contact: "Discord: meera#4040", rep: 3.5, ratings: 3, trades: 2 },

      // 11–15: Newer users (low or zero ratings — good for trust propagation testing)
      { name: "Sai Krishnan",   email: "sai.krishnan@cu.edu.in",    nickname: "SaiK",         emoji: "🌱", bio: "Freshman CS student. Eager to learn and trade!",                    contact: "Discord: saik#5050", rep: 5.0, ratings: 0, trades: 0 },
      { name: "Nisha Verma",    email: "nisha.verma@cu.edu.in",     nickname: "NishaV",       emoji: "📚", bio: "Commerce student. Good at accounts and economics.",                 contact: "WhatsApp: +91-76543-21098", rep: 5.0, ratings: 0, trades: 0 },
      { name: "Aditya Bose",    email: "aditya.bose@cu.edu.in",     nickname: "AdiBose",      emoji: "🎮", bio: "Game dev hobbyist. Unity, Godot, pixel art.",                      contact: "Discord: adibose#6060", rep: 5.0, ratings: 1, trades: 1 },
      { name: "Riya Kapoor",    email: "riya.kapoor@cu.edu.in",     nickname: "RiyaK",        emoji: "🎭", bio: "Theatre kid. Also do video editing for YouTube.",                   contact: "Instagram: @riyak_drama", rep: 4.0, ratings: 2, trades: 1 },
      { name: "Karan Sethi",    email: "karan.sethi@cu.edu.in",     nickname: "KaranS",       emoji: "🛠️", bio: "Mechanical engineering. Can 3D print anything you need.",           contact: "Telegram: @karansethi", rep: 5.0, ratings: 0, trades: 0 },

      // 16–20: Edge-case users (low rep, high trades, negative credit, etc.)
      { name: "Tanvi Desai",    email: "tanvi.desai@cu.edu.in",     nickname: "TanviD",       emoji: "🦊", bio: "Math major. Tutor for calc, linear algebra, diff eq.",              contact: "Discord: tanvi#7070", rep: 3.2, ratings: 8, trades: 6 },
      { name: "Harsh Pandey",   email: "harsh.pandey@cu.edu.in",    nickname: "HarshP",       emoji: "🐱", bio: "Campus tour guide and event organizer.",                            contact: "WhatsApp: +91-65432-10987", rep: 2.8, ratings: 10, trades: 4 },
      { name: "Sneha Rao",      email: "sneha.rao@cu.edu.in",       nickname: "SnehaR",       emoji: "🦄", bio: "Languages: Hindi, Tamil, French. Love language exchange!",          contact: "Discord: sneha#8080", rep: 4.3, ratings: 6, trades: 4 },
      { name: "Vikram Chauhan", email: "vikram.chauhan@cu.edu.in",  nickname: "VikramC",      emoji: "🐼", bio: "Moving help, errands, anything physical. Just pay in skills!",      contact: "Instagram: @vikramc_", rep: 3.0, ratings: 4, trades: 3 },
      { name: "Pooja Banerjee", email: "pooja.banerjee@cu.edu.in",  nickname: "PoojaB",       emoji: "🦉", bio: "Resume pro — helped 50+ people get internships.",                   contact: "Discord: pooja#9090", rep: 4.9, ratings: 20, trades: 15 },
    ];

    const userIds: Record<string, any> = {};
    const profileSkillAssignments: Record<string, string[]> = {
      "Aarav Sharma":    ["Web Development", "Python Programming", "Python Programming"],
      "Diya Patel":      ["Graphic Design", "Video Editing", "Video Editing"],
      "Vihaan Gupta":    ["Python Programming", "Python Programming", "Math Tutoring"],
      "Ananya Singh":    ["Essay Writing", "Essay Writing", "Language Practice"],
      "Arjun Reddy":     ["Python Programming", "Python Programming", "Web Development"],
      "Ishita Joshi":    ["Video Editing", "Video Editing"],
      "Rohan Mehta":     ["Personal Training", "Moving Help"],
      "Priya Nair":      ["Web Development", "Graphic Design"],
      "Kabir Malhotra":  ["Guitar Lessons", "Video Editing"],
      "Meera Iyer":      ["Physics Help", "Python Programming"],
      "Sai Krishnan":    ["Web Development"],
      "Nisha Verma":     ["Math Tutoring", "Physics Help"],
      "Aditya Bose":     ["PC Building", "Graphic Design"],
      "Riya Kapoor":     ["Video Editing", "Guitar Lessons"],
      "Karan Sethi":     ["PC Building", "Personal Training"],
      "Tanvi Desai":     ["Math Tutoring", "Math Tutoring"],
      "Harsh Pandey":    ["Moving Help", "Moving Help"],
      "Sneha Rao":       ["Language Practice", "Essay Writing"],
      "Vikram Chauhan":  ["Moving Help", "Personal Training", "Moving Help"],
      "Pooja Banerjee":  ["Essay Writing", "Essay Writing", "Physics Help"],
    };

    for (const u of testUsers) {
      const profileSkillIds = (profileSkillAssignments[u.name] || [])
        .map((sn) => skillByName[sn])
        .filter(Boolean);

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
        createdAt: now,
      });
      userIds[u.name] = id;

      // Initialize credits (some negative for edge-case testing)
      const balance =
        u.name === "Harsh Pandey" ? -1 :
        u.name === "Vikram Chauhan" ? -2 :
        u.name === "Pooja Banerjee" ? 5 :
        u.trades > 5 ? 2 :
        0;
      await ctx.db.insert("credits", { userId: id, balance });
    }

    // ─── Offers & Wants (designed for multiple loop scenarios) ───────────
    const offerWants = [
      // 3-cycle: Aarav → Diya → Vihaan → Aarav
      { user: "Aarav Sharma",
        offers: [{ skill: "Web Development", effort: 2, tier: "skilled" as const, desc: "Full-stack web apps — React + Node.js + Convex." }],
        wants:  [{ skill: "Graphic Design", effort: 2, tier: "skilled" as const, desc: "Need UI mockups for my startup project." }] },
      { user: "Diya Patel",
        offers: [{ skill: "Graphic Design", effort: 2, tier: "skilled" as const, desc: "Figma mockups, logos, brand kits. Fast turnaround." }],
        wants:  [{ skill: "Python Programming", effort: 2, tier: "skilled" as const, desc: "Need help analyzing survey results for my thesis." }] },
      { user: "Vihaan Gupta",
        offers: [{ skill: "Python Programming", effort: 2, tier: "skilled" as const, desc: "R, Python, SPSS — any statistical analysis." }],
        wants:  [{ skill: "Web Development", effort: 2, tier: "skilled" as const, desc: "Want a portfolio website to showcase my research." }] },

      // 2-cycle: Ananya ↔ Arjun
      { user: "Ananya Singh",
        offers: [{ skill: "Essay Writing", effort: 2, tier: "skilled" as const, desc: "English Hons — will polish any essay to perfection." }],
        wants:  [{ skill: "Python Programming", effort: 2, tier: "skilled" as const, desc: "Learning Python for NLP research." }] },
      { user: "Arjun Reddy",
        offers: [{ skill: "Python Programming", effort: 2, tier: "skilled" as const, desc: "ML engineer — Python, numpy, pandas, ML pipelines." }],
        wants:  [{ skill: "Essay Writing", effort: 2, tier: "skilled" as const, desc: "Need my research paper reviewed for grammar." }] },

      // 3-cycle: Ishita → Kabir → Rohan → Ishita
      { user: "Ishita Joshi",
        offers: [{ skill: "Video Editing", effort: 2, tier: "skilled" as const, desc: "Portrait, event, product photography." }],
        wants:  [{ skill: "Guitar Lessons", effort: 2, tier: "general" as const, desc: "Want to learn acoustic guitar basics." }] },
      { user: "Kabir Malhotra",
        offers: [{ skill: "Guitar Lessons", effort: 2, tier: "skilled" as const, desc: "Guitar — acoustic, electric, bass. All levels." }],
        wants:  [{ skill: "Personal Training", effort: 1, tier: "general" as const, desc: "My cycle chain keeps slipping, need a fix." }] },
      { user: "Rohan Mehta",
        offers: [{ skill: "Personal Training", effort: 1, tier: "general" as const, desc: "Chain, brake, derailleur — I can fix it all." }],
        wants:  [{ skill: "Video Editing", effort: 2, tier: "skilled" as const, desc: "Need photos for my fitness coaching profile." }] },

      // Unmatched wants (to test advisory engine / wall)
      { user: "Priya Nair",
        offers: [{ skill: "Web Development", effort: 3, tier: "skilled" as const, desc: "React/Next.js expert. Beautiful, accessible UIs." }],
        wants:  [{ skill: "PC Building", effort: 2, tier: "general" as const, desc: "Need custom phone stand and laptop riser printed." }] },
      { user: "Meera Iyer",
        offers: [{ skill: "Physics Help", effort: 2, tier: "skilled" as const, desc: "Bio/Chem lab reports. Proper format guaranteed." }],
        wants:  [{ skill: "Video Editing", effort: 2, tier: "skilled" as const, desc: "Need a promo video edited for our bio club." }] },
      { user: "Karan Sethi",
        offers: [{ skill: "PC Building", effort: 2, tier: "skilled" as const, desc: "FDM & resin printing. Bring your STL files." }],
        wants:  [{ skill: "Physics Help", effort: 2, tier: "general" as const, desc: "Chem lab reports are killing me." }] },

      // New users with wants only (cold start / trust propagation test)
      { user: "Sai Krishnan",
        offers: [],
        wants:  [{ skill: "Web Development", effort: 2, tier: "general" as const, desc: "Want to learn React from scratch." }] },
      { user: "Nisha Verma",
        offers: [{ skill: "Math Tutoring", effort: 2, tier: "general" as const, desc: "Helped friends ace their CA exams." }],
        wants:  [{ skill: "Graphic Design", effort: 1, tier: "general" as const, desc: "Need a poster for our college fest." }] },

      // Mixed scenarios
      { user: "Aditya Bose",
        offers: [{ skill: "PC Building", effort: 1, tier: "general" as const, desc: "Hobby 3D printer — keychains, figurines, gadgets." }],
        wants:  [{ skill: "Guitar Lessons", effort: 2, tier: "general" as const, desc: "Want to learn keyboard/synth." }] },
      { user: "Riya Kapoor",
        offers: [{ skill: "Video Editing", effort: 2, tier: "skilled" as const, desc: "Premiere Pro, DaVinci Resolve. YouTube-quality edits." }],
        wants:  [{ skill: "Math Tutoring", effort: 2, tier: "skilled" as const, desc: "Failing calc 2, desperately need help." }] },
      { user: "Tanvi Desai",
        offers: [{ skill: "Math Tutoring", effort: 3, tier: "skilled" as const, desc: "Math major — calc, linear algebra, diffeq. Very patient." }],
        wants:  [{ skill: "Essay Writing", effort: 1, tier: "general" as const, desc: "Applying for data science internships." }] },
      { user: "Sneha Rao",
        offers: [{ skill: "Language Practice", effort: 2, tier: "general" as const, desc: "Hindi, Tamil, French conversation practice." }],
        wants:  [{ skill: "Video Editing", effort: 1, tier: "general" as const, desc: "Need photos for my study abroad application." }] },
      { user: "Vikram Chauhan",
        offers: [{ skill: "Moving Help", effort: 2, tier: "general" as const, desc: "Strong arms, own truck. Will move anything on campus." }],
        wants:  [{ skill: "Language Practice", effort: 2, tier: "general" as const, desc: "Want to practice spoken English." }] },
      { user: "Pooja Banerjee",
        offers: [{ skill: "Essay Writing", effort: 1, tier: "skilled" as const, desc: "Placement cell volunteer — reviewed 50+ resumes." }],
        wants:  [{ skill: "Web Development", effort: 2, tier: "skilled" as const, desc: "Need a personal website with blog." }] },
      { user: "Harsh Pandey",
        offers: [{ skill: "Moving Help", effort: 1, tier: "general" as const, desc: "Know every corner of campus. Fun tours!" }],
        wants:  [{ skill: "Math Tutoring", effort: 2, tier: "general" as const, desc: "Need help preparing for semester exams." }] },
    ];

    for (const pair of offerWants) {
      const userId = userIds[pair.user];
      for (const offer of pair.offers) {
        await ctx.db.insert("offers", {
          userId,
          skillId: skillByName[offer.skill],
          effortUnits: offer.effort,
          tier: offer.tier,
          description: offer.desc,
          locked: false,
          createdAt: now,
        });
      }
      for (const want of pair.wants) {
        await ctx.db.insert("wants", {
          userId,
          skillId: skillByName[want.skill],
          effortUnits: want.effort,
          tier: want.tier,
          description: want.desc,
          createdAt: now,
        });
      }
    }

    // ─── Create some completed trade loops + ratings ────────────────────
    // Loop 1 (completed): Aarav → Diya → Vihaan → Aarav
    const loop1Id = await ctx.db.insert("tradeLoops", {
      status: "completed",
      confirmDeadline: now + 86400000,
      createdAt: now - 86400000 * 7,
    });

    // Get offer/want IDs for the loop members
    const aaravOffers = await ctx.db.query("offers").withIndex("by_user", q => q.eq("userId", userIds["Aarav Sharma"])).collect();
    const diyaOffers = await ctx.db.query("offers").withIndex("by_user", q => q.eq("userId", userIds["Diya Patel"])).collect();
    const vihaanOffers = await ctx.db.query("offers").withIndex("by_user", q => q.eq("userId", userIds["Vihaan Gupta"])).collect();
    const aaravWants = await ctx.db.query("wants").withIndex("by_user", q => q.eq("userId", userIds["Aarav Sharma"])).collect();
    const diyaWants = await ctx.db.query("wants").withIndex("by_user", q => q.eq("userId", userIds["Diya Patel"])).collect();
    const vihaanWants = await ctx.db.query("wants").withIndex("by_user", q => q.eq("userId", userIds["Vihaan Gupta"])).collect();

    if (aaravOffers[0] && diyaWants[0] && diyaOffers[0] && vihaanWants[0] && vihaanOffers[0] && aaravWants[0]) {
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop1Id, giverId: userIds["Aarav Sharma"], receiverId: userIds["Vihaan Gupta"],
        skillId: skillByName["Web Development"], offerId: aaravOffers[0]._id, wantId: vihaanWants[0]._id,
        effortValue: 2, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop1Id, giverId: userIds["Diya Patel"], receiverId: userIds["Aarav Sharma"],
        skillId: skillByName["Graphic Design"], offerId: diyaOffers[0]._id, wantId: aaravWants[0]._id,
        effortValue: 2, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop1Id, giverId: userIds["Vihaan Gupta"], receiverId: userIds["Diya Patel"],
        skillId: skillByName["Python Programming"], offerId: vihaanOffers[0]._id, wantId: diyaWants[0]._id,
        effortValue: 2, confirmed: true,
      });
    }

    // Ratings for loop 1
    await ctx.db.insert("ratings", { userId: userIds["Aarav Sharma"], ratedById: userIds["Vihaan Gupta"], loopId: loop1Id, score: 5, createdAt: now - 86400000 * 5 });
    await ctx.db.insert("ratings", { userId: userIds["Diya Patel"], ratedById: userIds["Aarav Sharma"], loopId: loop1Id, score: 5, createdAt: now - 86400000 * 5 });
    await ctx.db.insert("ratings", { userId: userIds["Vihaan Gupta"], ratedById: userIds["Diya Patel"], loopId: loop1Id, score: 4, createdAt: now - 86400000 * 5 });

    // Loop 2 (completed): Ananya ↔ Arjun
    const loop2Id = await ctx.db.insert("tradeLoops", {
      status: "completed",
      confirmDeadline: now + 86400000,
      createdAt: now - 86400000 * 3,
    });

    const ananyaOffers = await ctx.db.query("offers").withIndex("by_user", q => q.eq("userId", userIds["Ananya Singh"])).collect();
    const arjunOffers = await ctx.db.query("offers").withIndex("by_user", q => q.eq("userId", userIds["Arjun Reddy"])).collect();
    const ananyaWants = await ctx.db.query("wants").withIndex("by_user", q => q.eq("userId", userIds["Ananya Singh"])).collect();
    const arjunWants = await ctx.db.query("wants").withIndex("by_user", q => q.eq("userId", userIds["Arjun Reddy"])).collect();

    if (ananyaOffers[0] && arjunWants[0] && arjunOffers[0] && ananyaWants[0]) {
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop2Id, giverId: userIds["Ananya Singh"], receiverId: userIds["Arjun Reddy"],
        skillId: skillByName["Essay Writing"], offerId: ananyaOffers[0]._id, wantId: arjunWants[0]._id,
        effortValue: 2, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop2Id, giverId: userIds["Arjun Reddy"], receiverId: userIds["Ananya Singh"],
        skillId: skillByName["Python Programming"], offerId: arjunOffers[0]._id, wantId: ananyaWants[0]._id,
        effortValue: 2, confirmed: true,
      });
    }

    await ctx.db.insert("ratings", { userId: userIds["Ananya Singh"], ratedById: userIds["Arjun Reddy"], loopId: loop2Id, score: 5, createdAt: now - 86400000 * 2 });
    await ctx.db.insert("ratings", { userId: userIds["Arjun Reddy"], ratedById: userIds["Ananya Singh"], loopId: loop2Id, score: 4, createdAt: now - 86400000 * 2 });

    // Loop 3 (proposed — pending confirmation): Ishita → Kabir → Rohan → Ishita
    const loop3Id = await ctx.db.insert("tradeLoops", {
      status: "proposed",
      confirmDeadline: now + 86400000 * 2,
      createdAt: now,
    });

    const ishitaOffers = await ctx.db.query("offers").withIndex("by_user", q => q.eq("userId", userIds["Ishita Joshi"])).collect();
    const kabirOffers = await ctx.db.query("offers").withIndex("by_user", q => q.eq("userId", userIds["Kabir Malhotra"])).collect();
    const rohanOffers = await ctx.db.query("offers").withIndex("by_user", q => q.eq("userId", userIds["Rohan Mehta"])).collect();
    const ishitaWants = await ctx.db.query("wants").withIndex("by_user", q => q.eq("userId", userIds["Ishita Joshi"])).collect();
    const kabirWants = await ctx.db.query("wants").withIndex("by_user", q => q.eq("userId", userIds["Kabir Malhotra"])).collect();
    const rohanWants = await ctx.db.query("wants").withIndex("by_user", q => q.eq("userId", userIds["Rohan Mehta"])).collect();

    if (ishitaOffers[0] && rohanWants[0] && kabirOffers[0] && ishitaWants[0] && rohanOffers[0] && kabirWants[0]) {
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop3Id, giverId: userIds["Ishita Joshi"], receiverId: userIds["Rohan Mehta"],
        skillId: skillByName["Video Editing"], offerId: ishitaOffers[0]._id, wantId: rohanWants[0]._id,
        effortValue: 2, confirmed: false,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop3Id, giverId: userIds["Kabir Malhotra"], receiverId: userIds["Ishita Joshi"],
        skillId: skillByName["Guitar Lessons"], offerId: kabirOffers[0]._id, wantId: ishitaWants[0]._id,
        effortValue: 2, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop3Id, giverId: userIds["Rohan Mehta"], receiverId: userIds["Kabir Malhotra"],
        skillId: skillByName["Personal Training"], offerId: rohanOffers[0]._id, wantId: kabirWants[0]._id,
        effortValue: 1, confirmed: false,
      });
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
 * Create additional active trade loops across test users.
 * These will appear on the live network graph as active connections.
 */
export const seedActiveLoops = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    // Helper: find user by email
    async function findUser(email: string) {
      return ctx.db.query("users").withIndex("by_email", (q) => q.eq("email", email)).first();
    }

    // Helper: find first offer for a user
    async function findOffer(userId: string) {
      return ctx.db.query("offers").withIndex("by_user", (q) => q.eq("userId", userId as any)).first();
    }

    // Helper: find first want for a user
    async function findWant(userId: string) {
      return ctx.db.query("wants").withIndex("by_user", (q) => q.eq("userId", userId as any)).first();
    }

    // Get all test users
    const aarav = await findUser("aarav.sharma@cu.edu.in");
    const diya = await findUser("diya.patel@cu.edu.in");
    const vihaan = await findUser("vihaan.gupta@cu.edu.in");
    const ananya = await findUser("ananya.singh@cu.edu.in");
    const arjun = await findUser("arjun.reddy@cu.edu.in");
    const priya = await findUser("priya.nair@cu.edu.in");
    const kabir = await findUser("kabir.malhotra@cu.edu.in");
    const meera = await findUser("meera.iyer@cu.edu.in");
    const karan = await findUser("karan.sethi@cu.edu.in");
    const riya = await findUser("riya.kapoor@cu.edu.in");
    const tanvi = await findUser("tanvi.desai@cu.edu.in");
    const sneha = await findUser("sneha.rao@cu.edu.in");
    const vikram = await findUser("vikram.chauhan@cu.edu.in");
    const pooja = await findUser("pooja.banerjee@cu.edu.in");
    const nisha = await findUser("nisha.verma@cu.edu.in");
    const harsh = await findUser("harsh.pandey@cu.edu.in");

    if (!aarav || !diya || !vihaan || !priya || !kabir || !meera || !karan || !riya || !tanvi || !sneha || !vikram || !pooja || !ananya || !arjun || !nisha || !harsh) {
      return { message: "Test users not found — run seedTestUsers first", seeded: false };
    }

    const allSkills = await ctx.db.query("skills").collect();
    const skillByName: Record<string, any> = {};
    for (const s of allSkills) skillByName[s.name] = s._id;

    // ─── Active Loop 1 (confirmed): Priya → Karan → Meera → Priya ─────
    const loop4Id = await ctx.db.insert("tradeLoops", {
      status: "confirmed",
      confirmDeadline: now + 86400000 * 3,
      createdAt: now - 3600000,
    });

    const priyaOffer = await findOffer(priya._id);
    const karanOffer = await findOffer(karan._id);
    const meeraOffer = await findOffer(meera._id);
    const priyaWant = await findWant(priya._id);
    const karanWant = await findWant(karan._id);
    const meeraWant = await findWant(meera._id);

    if (priyaOffer && karanWant && karanOffer && meeraWant && meeraOffer && priyaWant) {
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop4Id, giverId: priya._id, receiverId: karan._id,
        skillId: priyaOffer.skillId, offerId: priyaOffer._id, wantId: karanWant._id,
        effortValue: 2, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop4Id, giverId: karan._id, receiverId: meera._id,
        skillId: karanOffer.skillId, offerId: karanOffer._id, wantId: meeraWant._id,
        effortValue: 2, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop4Id, giverId: meera._id, receiverId: priya._id,
        skillId: meeraOffer.skillId, offerId: meeraOffer._id, wantId: priyaWant._id,
        effortValue: 2, confirmed: true,
      });
    }

    // ─── Active Loop 2 (proposed): Riya → Tanvi → Pooja → Riya ────────
    const loop5Id = await ctx.db.insert("tradeLoops", {
      status: "proposed",
      confirmDeadline: now + 86400000 * 2,
      createdAt: now - 1800000,
    });

    const riyaOffer = await findOffer(riya._id);
    const tanviOffer = await findOffer(tanvi._id);
    const poojaOffer = await findOffer(pooja._id);
    const riyaWant = await findWant(riya._id);
    const tanviWant = await findWant(tanvi._id);
    const poojaWant = await findWant(pooja._id);

    if (riyaOffer && tanviWant && tanviOffer && poojaWant && poojaOffer && riyaWant) {
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop5Id, giverId: riya._id, receiverId: tanvi._id,
        skillId: riyaOffer.skillId, offerId: riyaOffer._id, wantId: tanviWant._id,
        effortValue: 2, confirmed: false,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop5Id, giverId: tanvi._id, receiverId: pooja._id,
        skillId: tanviOffer.skillId, offerId: tanviOffer._id, wantId: poojaWant._id,
        effortValue: 1, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop5Id, giverId: pooja._id, receiverId: riya._id,
        skillId: poojaOffer.skillId, offerId: poojaOffer._id, wantId: riyaWant._id,
        effortValue: 2, confirmed: false,
      });
    }

    // ─── Active Loop 3 (confirmed): Sneha → Vikram (2-cycle) ──────────
    const loop6Id = await ctx.db.insert("tradeLoops", {
      status: "confirmed",
      confirmDeadline: now + 86400000 * 2,
      createdAt: now - 7200000,
    });

    const snehaOffer = await findOffer(sneha._id);
    const vikramOffer = await findOffer(vikram._id);
    const snehaWant = await findWant(sneha._id);
    const vikramWant = await findWant(vikram._id);

    if (snehaOffer && vikramWant && vikramOffer && snehaWant) {
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop6Id, giverId: sneha._id, receiverId: vikram._id,
        skillId: snehaOffer.skillId, offerId: snehaOffer._id, wantId: vikramWant._id,
        effortValue: 2, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop6Id, giverId: vikram._id, receiverId: sneha._id,
        skillId: vikramOffer.skillId, offerId: vikramOffer._id, wantId: snehaWant._id,
        effortValue: 2, confirmed: true,
      });
    }

    // ─── Active Loop 4 (proposed): Nisha → Harsh (2-cycle) ────────────
    const loop7Id = await ctx.db.insert("tradeLoops", {
      status: "proposed",
      confirmDeadline: now + 86400000,
      createdAt: now,
    });

    const nishaOffer = await findOffer(nisha._id);
    const harshOffer = await findOffer(harsh._id);
    const nishaWant = await findWant(nisha._id);
    const harshWant = await findWant(harsh._id);

    if (nishaOffer && harshWant && harshOffer && nishaWant) {
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop7Id, giverId: nisha._id, receiverId: harsh._id,
        skillId: nishaOffer.skillId, offerId: nishaOffer._id, wantId: harshWant._id,
        effortValue: 2, confirmed: false,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop7Id, giverId: harsh._id, receiverId: nisha._id,
        skillId: harshOffer.skillId, offerId: harshOffer._id, wantId: nishaWant._id,
        effortValue: 1, confirmed: false,
      });
    }

    // ─── Active Loop 5 (confirmed): Aarav → Arjun → Pooja → Aarav ────
    const loop8Id = await ctx.db.insert("tradeLoops", {
      status: "confirmed",
      confirmDeadline: now + 86400000 * 4,
      createdAt: now - 86400000,
    });

    const aaravOffer = await findOffer(aarav._id);
    const arjunOffer = await findOffer(arjun._id);
    const aaravWant = await findWant(aarav._id);
    const arjunWant = await findWant(arjun._id);

    if (aaravOffer && arjunWant && arjunOffer && poojaWant && poojaOffer && aaravWant) {
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop8Id, giverId: aarav._id, receiverId: arjun._id,
        skillId: aaravOffer.skillId, offerId: aaravOffer._id, wantId: arjunWant._id,
        effortValue: 2, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop8Id, giverId: arjun._id, receiverId: pooja._id,
        skillId: arjunOffer.skillId, offerId: arjunOffer._id, wantId: poojaWant._id,
        effortValue: 2, confirmed: true,
      });
      await ctx.db.insert("tradeLoopMembers", {
        loopId: loop8Id, giverId: pooja._id, receiverId: aarav._id,
        skillId: poojaOffer.skillId, offerId: poojaOffer._id, wantId: aaravWant._id,
        effortValue: 1, confirmed: true,
      });
    }

    return {
      message: "Active trade loops seeded successfully",
      seeded: true,
      loops: 5,
    };
  },
});

