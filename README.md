# The Circle

**No currency. Only circuits.**

Campus barter breaks for a boringly obvious reason: the person who can fix your Figma layout almost never wants your Calculus notes, and the person failing Calculus probably does not know Figma. Economists call this the double coincidence of wants. On a college campus, it mostly means you ask three group chats for help and end up doing it yourself at 2 AM.

The Circle turns offers ("what I can give") and requests ("what I need") into a directed graph and hunts for 2-way swaps and 3-way barter loops where everyone gives one thing and gets one thing without anyone opening a wallet.

```
          Calculus Tutoring (1.5h)
    [Alice] --------------------> [Bob]
       ^                            |
       |                            | Graphic Design (1.5h)
       | Web Dev (1.5h)             v
       +------------------------- [Carol]
```

Alice helps Bob. Bob helps Carol. Carol helps Alice. Nobody owes anyone cash, and the loop only closes when value returns to the start.

Live demo: https://the-circle-gold.vercel.app

---

## How the Engine Actually Works

### 1. Directed 2-Cycle and 3-Cycle Matching (`convex/matching/`)
- **Graph construction (`graph.ts`)**: Every open `(offer, want)` pair sharing a `skillId` between two distinct users produces a directed edge `giver -> receiver` weighted by effort (`effortUnits * 0.5 * tierMultiplier`, where `general = 1.0x`, `skilled = 1.5x`, `custom = 2.0x`). Locked and fulfilled offers/wants are skipped.
- **Parallel edges + effort fairness (`twoCycle.ts`, `threeCycle.ts`, `effortBalance.ts`)**: Two students often overlap on more than one skill. Every parallel edge combination is checked against the 20% effort-deviation cap (`(max - min) / max <= 0.20`) *before* deduplicating a user pair or triple, keeping the highest `balanceScore` (`1 - deviation`) per cycle.
- **Rotation-aware 3-cycle deduplication**: Directed 3-cycles are rotated so the lexicographically smallest user ID comes first while preserving edge direction. That means `A -> B -> C -> A` and `A -> C -> B -> A` stay distinct instead of colliding and dropping valid trades, while redundant rotations (`B -> C -> A -> B`, `C -> A -> B -> C`) collapse cleanly.
- **Disjoint packing**: Balanced 2-cycles and 3-cycles are sorted by `balanceScore` descending and selected greedily while tracking both claimed `offerId`s and claimed `wantId`s so neither side can be double-booked.

### 2. Loop Lifecycle & Expiry (`convex/tradeLoops.ts`, `convex/crons.ts`)
- Matching locks both the matched `offer` and `want` (`status: "locked"`) and starts a 48-hour confirmation window.
- Contact handles stay hidden until every participant confirms membership (`proposed -> confirmed`).
- Completing a loop also requires **mutual completion confirmation**: each participant confirms their part, and only once everyone confirms does the loop flip to `completed`, increment `completedTrades`, and mark its offers and wants `fulfilled` so they never re-enter active matching.
- A Convex cron runs every 15 minutes (`expireLoops`) to dissolve stale `proposed` loops, return their offers and wants back to `open`, and apply an explicit reliability penalty to non-confirmers without injecting fake rows into the peer `ratings` table.

### 3. Bounded 2-Hop Trust Propagation (`convex/trustMath.ts`, `convex/trust.ts`)
- Peer ratings live on a `1.0 - 5.0` scale, centered around neutral `3.0` before propagation.
- Completed-trade neighbors contribute centered deltas at `0.5` weight for 1-hop and `0.2` weight for 2-hop, normalized by neighbor count so high-degree hubs do not blow up. Total network adjustment is capped to `[-1.0, +1.0]`.
- Unrated users (`totalRatings === 0`) anchor at neutral `3.0` for network propagation: they neither crash to `1.5` after their first trade nor hand out free Sybil trust boosts to collaborators.
- Final `networkTrust` is strictly clamped to `[1.0, 5.0]` rounded to 2 decimal places.

### 4. Karma & Open Chains (`convex/chains.ts`, `convex/credits.ts`)
- When no closed cycle exists yet, a student can claim an open campus offer as a one-way **Open Karma Chain**.
- New accounts have a debt ceiling of `-1.0` Karma; once you complete at least 1 trade, the ceiling expands to `-2.0`.
- Fulfilling a chain atomically credits the giver (`+effortValue`), debits the receiver (`-effortValue`), writes both `creditTransactions` rows, and marks the offer `fulfilled`.

### 5. Stack & Moderation
- **Frontend**: Next.js 16 (App Router), React 19, Tailwind CSS v4, installable PWA (`@ducanh2912/next-pwa`).
- **Backend**: Convex reactive queries, indexed hot paths, scheduled crons, and file storage for offer attachments.
- **Auth**: Better Auth via `@convex-dev/better-auth` (college ID + university domain sign-up, plus Google OAuth that routes consumer email domains like `gmail.com` through `/auth/onboarding` to pick an actual campus).
- **The Wall & RBAC**: Live requests, live offers, and an anonymous "Unsent" board. Hiding a post requires 3 unique user reports (or a staff flag); moderators and admins can dismiss false reports or escalate to the admin resolution queue.

---

## Numbers (Measured, Not Made Up)

Measured via `npm test` (`scripts/benchmark-matching.ts`, deterministic mulberry32 seed `42`, Node `v24.16.0`, Vitest `4.1.12`) on a synthetic dense campus graph of **500 users**, **2,000 open offers**, and **2,000 open wants** across **30 skills**:

| Stage | Output / Count | Measured Time |
| --- | --- | --- |
| `buildGraph` | 133,303 directed edges | 84.57 ms |
| `findTwoCycles` | 5,318 balanced 2-cycles | 277.59 ms |
| `findThreeCycles` | 178,336 balanced directed 3-cycles | 2,782.67 ms |
| `filterByEffortBalance` | 183,654 sorted candidates | 617.05 ms |
| `selectDisjointLoops` | 545 disjoint loops packed | 73.70 ms |
| **Total end-to-end** | **545 conflict-free trades** | **3,835.57 ms** |

Unit suite (`npm test`): 3 test files, 19 tests passing (multi-edge 2-cycles, directed 3-cycle rotation dedupe, 0.20 vs 0.21 deviation boundary, disjoint offer+want claiming, 2-hop trust bounds/cold-start, Karma debt ceilings, and the 500-user benchmark).

---

## Known Tradeoffs

- **Greedy disjoint selection vs. exact ILP cycle packing**: Picking highest-`balanceScore` disjoint loops greedily runs in milliseconds and stays well within Convex mutation limits, but it is not guaranteed to maximize total global trade volume compared to an integer linear program.
- **Cycle length capped at 3**: Longer cycles (4+ people) mathematically increase match rates, but in real campus life getting 4 strangers to coordinate schedules and all show up drops completion rates off a cliff. Open Karma Chains cover the leftover unmatched demand instead.
- **Bounded matching batches**: `runMatching` reads up to `1,000` open offers and `1,000` open wants per invocation via `by_status` indexes so queries never hit unbounded full-table scans. At multi-campus scale, matching should be partitioned by `universityDomain`.
- **University domain heuristic**: Consumer domains (`gmail.com`, `yahoo.com`, `outlook.com`, `icloud.com`, `hotmail.com`, `proton.me`, etc.) are blocked from auto-filling a campus domain and sent to onboarding, but full institutional SSO or `.edu` email ownership verification is not wired up yet.

---

## Local Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` and fill in your Convex deployment values:
```bash
cp .env.example .env.local
```

For Google OAuth or custom site origins, set `SITE_URL`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` in your Convex deployment environment (`npx convex env set ...`).

### 3. Run Convex and Next.js
In terminal 1:
```bash
npx convex dev
```

In terminal 2:
```bash
npm run dev
```

Open http://localhost:3000.

### 4. Seed demo data (optional)
To populate the canonical 18-skill catalog and initial demo accounts (idempotent):
```bash
npx convex run seed:seedDatabase
```

### 5. Run tests and checks
```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```
