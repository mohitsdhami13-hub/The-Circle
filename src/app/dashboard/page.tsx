"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAuth } from "@/hooks/useAuth";
import { Spinner } from "@/components/ui/Spinner";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { LoopVisualization } from "@/components/LoopVisualization";

const CONSUMER_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "outlook.com",
  "icloud.com",
  "hotmail.com",
  "live.com",
  "proton.me",
  "protonmail.com",
]);

export default function DashboardPage() {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const getOrCreate = useMutation(api.users.getOrCreateUser);
  const currentUser = useQuery(api.users.currentUser);
  const myOffers = useQuery(api.offers.listMine);
  const myWants = useQuery(api.wants.listMine);
  const myLoops = useQuery(api.tradeLoops.listMyLoops);
  const myBalance = useQuery(api.credits.getMyBalance);

  const router = useRouter();
  const updateProfile = useMutation(api.users.updateProfile);
  const hasAttemptedAutofill = useRef(false);

  useEffect(() => {
    if (isAuthenticated && currentUser === null) {
      getOrCreate();
    }
  }, [isAuthenticated, currentUser, getOrCreate]);

  useEffect(() => {
    if (authLoading || !currentUser || currentUser.universityDomain) return;

    const parts = currentUser.email.split("@");
    const domain = parts.length === 2 ? parts[1].trim().toLowerCase() : "";
    const isInstitutionalDomain =
      domain.includes(".") && !CONSUMER_EMAIL_DOMAINS.has(domain);

    if (isInstitutionalDomain) {
      if (!hasAttemptedAutofill.current) {
        hasAttemptedAutofill.current = true;
        updateProfile({
          collegeId: parts[0].trim(),
          universityDomain: domain,
        }).catch((err) => {
          console.error("Autofill failed", err);
          router.push("/auth/onboarding");
        });
      }
    } else {
      router.push("/auth/onboarding");
    }
  }, [authLoading, router, currentUser, updateProfile]);

  if (authLoading || (isAuthenticated && (!currentUser || !currentUser.universityDomain))) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const activeOfferCount =
    myOffers?.filter((o) => o.status !== "fulfilled").length ?? 0;
  const activeWantCount =
    myWants?.filter((w) => w.status !== "fulfilled").length ?? 0;
  const pendingLoops = myLoops?.filter((l) => l.status === "proposed") ?? [];
  const mostRecentLoop = myLoops?.[0];

  const balanceValue = myBalance?.balance ?? 0;
  const ceilingValue = myBalance?.debtCeiling ?? -1;
  const maxGauge = Math.max(4, balanceValue);
  const filledSegments = Math.max(
    0,
    Math.min(
      8,
      Math.round(((balanceValue - ceilingValue) / (maxGauge - ceilingValue)) * 8)
    )
  );

  const userName = (currentUser?.nickname || currentUser?.name || user?.name || "THERE").toUpperCase();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
      <div className="absolute top-4 left-0 w-4 h-px bg-[#D0C8B8]" />
      <div className="absolute top-0 left-4 w-px h-4 bg-[#D0C8B8]" />

      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1
            className="text-4xl font-bold font-mono text-[var(--color-navy)] uppercase tracking-tight"
            style={{ textShadow: "3px 3px 0px var(--color-teal)" }}
          >
            WELCOME, {userName}
          </h1>
          <p className="text-[var(--color-navy-light)] mt-1">
            Here&apos;s what&apos;s happening in your trade circle.
          </p>
        </div>
        <AnimatedAsciiArt name={userName} />
      </div>

      <AdvisoryBanner />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Link href="/dashboard/offers" className="glass-card flex overflow-hidden hover:-translate-y-0.5 transition-transform">
          <div className="flex-1 p-5 flex flex-col justify-between">
            <span className="text-sm font-medium text-[var(--color-navy-light)] mb-2">Active Offers</span>
            <span className="text-3xl font-mono text-[var(--color-navy)]">{activeOfferCount}</span>
          </div>
          <div className="w-px bg-[var(--border)] my-3" />
          <div className="w-16 flex items-center justify-center p-3">
            <div className="w-8 h-8 flex items-center justify-center bg-[var(--color-teal)] text-[var(--background)] border-2 border-[var(--border)]">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </div>
          </div>
        </Link>

        <Link href="/dashboard/wants" className="glass-card flex overflow-hidden hover:-translate-y-0.5 transition-transform">
          <div className="flex-1 p-5 flex flex-col justify-between">
            <span className="text-sm font-medium text-[var(--color-navy-light)] mb-2">Active Requests</span>
            <span className="text-3xl font-mono text-[var(--color-navy)]">{activeWantCount}</span>
          </div>
          <div className="w-px bg-[var(--border)] my-3" />
          <div className="w-16 flex items-center justify-center p-3">
            <div className="w-8 h-8 flex items-center justify-center bg-[var(--color-coral)] text-[var(--background)] border-2 border-[var(--border)]">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        </Link>

        <Link href="/dashboard/loops" className="glass-card flex overflow-hidden hover:-translate-y-0.5 transition-transform">
          <div className="flex-1 p-5 flex flex-col justify-between">
            <span className="text-sm font-medium text-[var(--color-navy-light)] mb-2">Pending Loops</span>
            <span className="text-3xl font-mono text-[var(--color-navy)]">{pendingLoops.length}</span>
          </div>
          <div className="w-px bg-[var(--border)] my-3" />
          <div className="w-16 flex items-center justify-center p-3">
            <div className="w-8 h-8 flex items-center justify-center bg-[var(--color-amber)] text-[var(--foreground)] border-2 border-[var(--border)]">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
          </div>
        </Link>

        <Link href="/dashboard/trust-web" className="glass-card flex overflow-hidden hover:-translate-y-0.5 transition-transform">
          <div className="flex-1 p-5 flex flex-col justify-between">
            <span className="text-sm font-medium text-[var(--color-navy-light)] mb-2">Reputation</span>
            <div>
              <span className="text-3xl font-mono text-[var(--color-navy)]">{currentUser?.reputation?.toFixed(1) ?? "5.0"}</span>
              <span className="text-xs text-[var(--color-navy-light)] block mt-0.5 opacity-80 font-mono tracking-tight">
                {currentUser?.totalRatings ?? 0} ratings · {currentUser?.completedTrades ?? 0} trades
              </span>
            </div>
          </div>
          <div className="w-px bg-[var(--border)] my-3" />
          <div className="w-16 flex items-center justify-center p-3">
            <div className="w-8 h-8 flex items-center justify-center bg-[var(--color-navy)] text-[var(--color-beige)] border-2 border-[var(--border)]">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </div>
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">
        <div className="absolute top-[160px] left-[-20px] right-[-20px] h-px bg-[var(--border)] -z-10" />

        <div className="lg:col-span-2">
          {mostRecentLoop ? (
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-mono text-[var(--color-navy)]">Latest Loop</h2>
                <span className={`px-2 py-1 text-xs font-mono uppercase border-[1.5px] border-[var(--foreground)] ${
                  mostRecentLoop.status === "confirmed" ? "bg-[var(--color-success)] text-[var(--background)]" : "bg-[var(--background-highlight)] text-[var(--foreground)]"
                }`}>
                  {mostRecentLoop.status}
                </span>
              </div>
              <LoopVisualization
                members={mostRecentLoop.members}
                status={mostRecentLoop.status}
              />
              <div className="mt-4 flex justify-end">
                <Link href={`/dashboard/loops/${mostRecentLoop._id}`}>
                  <button className="text-sm font-mono uppercase text-[var(--color-navy)] hover:opacity-80">
                    View Details →
                  </button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="glass-card p-8 text-center flex flex-col items-center justify-center relative min-h-[250px]">
              <div className="absolute top-1/2 left-0 w-3 h-px bg-[var(--border)] -translate-y-1/2" />
              <div className="absolute top-1/2 right-0 w-3 h-px bg-[var(--border)] -translate-y-1/2" />

              <div className="mb-8 relative flex items-center justify-center w-40 h-32">
                <svg width="120" height="120" viewBox="0 0 120 120" fill="none" className="absolute animate-[spin_12s_linear_infinite]">
                  <circle cx="60" cy="45" r="28" stroke="var(--color-teal)" strokeWidth="4" className="opacity-80" />
                  <circle cx="45" cy="71" r="28" stroke="var(--color-coral)" strokeWidth="4" className="opacity-80" />
                  <circle cx="75" cy="71" r="28" stroke="var(--color-amber)" strokeWidth="4" className="opacity-80" />
                </svg>
              </div>

              <h3 className="text-3xl font-mono text-[var(--color-navy)] mb-2">
                No loops yet
              </h3>
              <p className="text-[var(--color-navy-light)] mb-8 max-w-md">
                Create offers and requests to get matched into trade loops.
              </p>

              <div className="flex gap-4 justify-center">
                <Link href="/dashboard/offers">
                  <button className="h-10 px-6 tech-shadow bg-[var(--color-teal)] text-[var(--color-beige)] rounded font-sans text-sm hover:opacity-90 transition-opacity">
                    Add an Offer
                  </button>
                </Link>
                <Link href="/dashboard/wants">
                  <button className="h-10 px-6 border border-[var(--color-amber)] text-[var(--color-amber)] rounded font-sans text-sm hover:bg-[var(--color-amber)] hover:text-[var(--background)] transition-colors">
                    Add a Request
                  </button>
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Link href="/dashboard/credits" className="block glass-card p-6 hover:-translate-y-0.5 transition-transform">
            <h2 className="text-lg font-sans text-[var(--color-navy-light)] mb-4">Circle Karma</h2>
            <div className="flex items-baseline gap-2 mb-3">
              <span className={`text-4xl font-mono tracking-tight ${
                balanceValue < 0
                  ? "text-red-500"
                  : "text-[var(--color-navy)]"
              }`}>
                {balanceValue.toFixed(1)}
              </span>
              <span className="text-sm font-sans text-[var(--color-navy-light)]">karma</span>
            </div>

            <div className="flex gap-1.5 mt-2 mb-1">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className={`flex-1 h-2 rounded-full ${
                    i < filledSegments ? "bg-[var(--color-navy-light)]" : "bg-[#E3DCD1]"
                  }`}
                />
              ))}
            </div>

            <p className="text-xs font-mono text-[var(--color-navy-light)] opacity-70">
              Debt ceiling: {ceilingValue}
            </p>
          </Link>

          <div className="glass-card p-6">
            <h2 className="text-lg font-sans text-[var(--color-navy-light)] mb-4">Quick Actions</h2>
            <div className="space-y-3 font-mono text-sm">
              <Link href="/dashboard/offers" className="flex items-center text-[var(--color-navy)] hover:opacity-70 transition-opacity">
                <span className="text-[var(--color-blue-gray)] mr-3">[+]</span> New Offer
              </Link>
              <Link href="/dashboard/wants" className="flex items-center text-[var(--color-navy)] hover:opacity-70 transition-opacity">
                <span className="text-[var(--color-blue-gray)] mr-3">[+]</span> New Want
              </Link>
              <Link href="/dashboard/loops" className="flex items-center text-[var(--color-navy)] hover:opacity-70 transition-opacity">
                <span className="text-[var(--color-blue-gray)] mr-3 text-lg leading-none mt-[-2px]">↻</span> View Loops
              </Link>
              <Link href="/dashboard/credits" className="flex items-center text-[var(--color-navy)] hover:opacity-70 transition-opacity">
                <span className="text-[var(--color-blue-gray)] mr-3">[✦]</span> Open Karma Chains
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AnimatedAsciiArt({ name }: { name: string }) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setFrame((prev) => (prev + 1) % 8);
    }, 400);
    return () => clearInterval(interval);
  }, []);

  const spinner = ["|", "/", "-", "\\", "|", "/", "-", "\\"];
  const pulse = ["◯", "◎", "●", "◉", "●", "◎", "◯", "○"];
  const arrow = ["→", "⇒", "⟹", "⇛", "⟹", "⇒", "→", "⟶"];
  const wave = ["~", "≈", "~", "≋", "~", "≈", "~", "≋"];

  const tag = name.slice(0, 10).padStart(Math.floor((10 + name.slice(0, 10).length) / 2)).padEnd(10);

  const art = [
    `  ┌──────────────────────┐`,
    `  │  ${pulse[frame]}  A ${arrow[frame]} B ${arrow[(frame + 2) % 8]} C  ${pulse[(frame + 4) % 8]}  │`,
    `  │  ${spinner[(frame + 1) % 8]}  └───${wave[frame]}${wave[(frame + 1) % 8]}${wave[(frame + 2) % 8]}───┘  ${spinner[(frame + 3) % 8]}  │`,
    `  │   ${arrow[(frame + 6) % 8]}  ${tag}  ${arrow[(frame + 2) % 8]}   │`,
    `  │  ${pulse[(frame + 2) % 8]} trades: ∞  trust: ${spinner[frame]}  ${pulse[(frame + 6) % 8]}  │`,
    `  └──────────────────────┘`,
  ];

  return (
    <div className="hidden md:block font-mono text-[11px] leading-[16px] text-[var(--color-navy-light)] opacity-70 text-right whitespace-pre tracking-normal">
      {art.join("\n")}
    </div>
  );
}

function AdvisoryBanner() {
  const insights = useQuery(api.advisory.getInsights);
  if (!insights) return null;

  return (
    <div className="mb-8 glass-card border-2 border-[var(--color-amber)] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-0 relative overflow-hidden group hover:-translate-y-1 transition-transform">
      <div className="absolute inset-0 bg-[var(--color-amber)] opacity-5" />
      <div className="relative z-10 flex items-center gap-4 w-full sm:w-auto">
        <div className="w-10 h-10 flex items-center justify-center bg-[var(--background)] border-2 border-[var(--color-amber)] text-[var(--color-amber)] rotate-3 shrink-0">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <h4 className="font-mono text-sm font-bold text-[var(--color-navy)] uppercase">Advisory Engine Insight</h4>
          <p className="text-sm text-[var(--color-navy-light)]">
            Offering <strong className="text-[var(--color-navy)]">{insights.skillName}</strong> right now would help unlock demand from <strong className="text-[var(--color-amber)]">{insights.gap} {insights.gap === 1 ? "person" : "people"}</strong> currently waiting.
          </p>
        </div>
      </div>
      <Link href="/dashboard/offers" className="w-full sm:w-auto text-center relative z-10 px-4 py-2 border-2 border-[var(--color-amber)] bg-[var(--color-amber)] text-[var(--background)] font-mono text-xs font-bold uppercase hover:bg-[var(--background)] hover:text-[var(--color-amber)] transition-colors">
        Create Offer
      </Link>
    </div>
  );
}
