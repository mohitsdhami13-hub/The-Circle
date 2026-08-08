# 🔵 THE CIRCLE
**"No Currency. Only Circuits."**

The Circle is a zero-currency skill-trading network that uses a realtime matching engine to construct 3-way asynchronous trade loops among users, guaranteeing equitable exchange without reliance on money or 1:1 coincidence of wants. 

Built with a stark "blueprint retro-technical" aesthetic, it prioritizes pure utility over engagement metrics.

**🔴 LIVE DEPLOYMENT:** [https://the-circle-gold.vercel.app](https://the-circle-gold.vercel.app)

---

## 🏗️ Architecture & Stack

- **Frontend Framework**: [Next.js 16](https://nextjs.org/) (App Router)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Realtime Backend & Database**: [Convex](https://convex.dev/) — Provides websocket-free realtime sync and reactive queries.
- **Authentication**: [Better-Auth](https://better-auth.com/) — Integrated directly with Convex for identity propagation.
- **Hosting**: [Vercel](https://vercel.com/)
- **PWA Support**: `@ducanh2912/next-pwa` — Installable on mobile devices with native-like UI clamping constraints.

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone <repository-url>
cd the-circle
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Variables
Create a `.env.local` file in the root directory. You will need:
```env
# Convex configuration
CONVEX_DEPLOYMENT=your_convex_deployment
NEXT_PUBLIC_CONVEX_URL=your_convex_url

# Better Auth Configuration (if running locally, use localhost. If on Vercel, use your production URL)
# IMPORTANT: In your Convex dashboard, you must set SITE_URL to match this to prevent "Invalid Origin" errors.
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Optional: Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

### 4. Start the Application
You need to run both the Next.js frontend and the Convex backend sync process simultaneously:

**Terminal 1 (Convex Backend):**
```bash
npx convex dev
```
*(This will deploy the schema to your dev environment and watch for changes in the `/convex` directory).*

**Terminal 2 (Next.js Frontend):**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the result.

---

## 🧬 Seeding the Database
To populate a fresh database with test users, skills, offers, and simulated trade loops (ideal for testing the 3-cycle matching engine), use the canonical seed script:
```bash
npx convex run seed:seedDatabase
```
*(Note: `convex/seed.ts` is the canonical script for generating the full demo environment).*

---

## 🛡️ Recent Features Added
- **Hackathon Judge Demo Flow**: A one-click "Continue as Judge" login that automatically creates a session and can be instantly populated with realistic offers, wants, and a completed 3-way trade loop (run `npx convex run seedDemoScenario:seedJudgeAccount`).
- **Backend Security Hardening**: Comprehensive audit resulting in strictly authenticated mutations, removal of legacy debug endpoints, and robust idempotency checks on credit/rating systems.
- **Role-Aware Filters & Navigation**: Strict backend RBAC separating `student`, `moderator`, and `admin` roles, complete with conditional UI injection.
- **Admin & Moderator Dashboards**: Specialized views for platform management, reporting, and loop metrics.
- **Mod-to-Admin Escalation Workflow**: A secure pipeline allowing Moderators to review flagged content on the Wall and instantly escalate it to the Admin queue for final resolution.
- **Internal Loop Management**: Add specific tags and private notes to your active trade loops.
- **Trade Receipts**: One-click generation of timestamped CSV receipts for all completed trade loops.

*Note: To assign demo roles to seeded accounts, run `npx convex run assignRoles:run --push` (Assigns Admin to Yash Trivedi and Mod to Ishita Bhatia).*
