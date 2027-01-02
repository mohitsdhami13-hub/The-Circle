"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { CATEGORY_CONFIG, formatRelativeTime } from "@/lib/utils";
import Link from "next/link";
import { Id } from "../../../../convex/_generated/dataModel";

type SkillCategory = "academic" | "creative" | "technical" | "physical" | "misc";

export default function TheWallPage() {
  const [activeTab, setActiveTab] = useState<"requests" | "unsent" | "offers">("requests");

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 border-b border-[var(--border)] pb-4">
        <div className="relative">
          <div className="absolute -left-4 top-1/2 w-2 h-px bg-[var(--color-navy)] -translate-y-1/2 hidden sm:block" />
          <h1
            className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase drop-shadow-[2px_2px_0px_var(--color-coral)]"
          >
            THE WALL
          </h1>
          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-1 tracking-widest uppercase">
            [ COMMUNITY ASKS & UNSENT THOUGHTS ]
          </p>
        </div>
        <div className="flex w-full sm:w-auto border-2 border-[var(--foreground)] tech-shadow bg-[var(--background-highlight)]">
          <button
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-1.5 font-mono text-xs sm:text-sm font-bold uppercase transition-colors ${activeTab === "requests" ? "bg-[var(--foreground)] text-[var(--background)]" : "text-[var(--foreground)] hover:bg-[var(--background-offset)]"}`}
            onClick={() => setActiveTab("requests")}
          >
            Requests
          </button>
          <div className="w-px bg-[var(--foreground)]" />
          <button
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-1.5 font-mono text-xs sm:text-sm font-bold uppercase transition-colors ${activeTab === "offers" ? "bg-[var(--foreground)] text-[var(--background)]" : "text-[var(--foreground)] hover:bg-[var(--background-offset)]"}`}
            onClick={() => setActiveTab("offers")}
          >
            Offers
          </button>
          <div className="w-px bg-[var(--foreground)]" />
          <button
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-1.5 font-mono text-xs sm:text-sm font-bold uppercase transition-colors ${activeTab === "unsent" ? "bg-[var(--foreground)] text-[var(--background)]" : "text-[var(--foreground)] hover:bg-[var(--background-offset)]"}`}
            onClick={() => setActiveTab("unsent")}
          >
            Unsent
          </button>
        </div>
      </div>

      {activeTab === "requests" ? <LiveTab /> : activeTab === "offers" ? <OffersTab /> : <UnsentTab />}
    </div>
  );
}

function LiveTab() {
  const liveWants = useQuery(api.wants.listLiveWall);

  if (liveWants === undefined) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  if (liveWants.length === 0) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <h3 className="text-xl font-mono font-bold text-[var(--color-navy)] tracking-tight mb-2 uppercase">
            THE WALL IS EMPTY
          </h3>
          <p className="font-sans text-[var(--color-navy-light)]">
            No active wants right now. Create a new request to see it here!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {liveWants.map((want) => {
        const catConfig = CATEGORY_CONFIG[want.skill.category] || CATEGORY_CONFIG.misc;
        return (
          <div
            key={want._id}
            className={`tech-shadow p-5 flex flex-col justify-between ${catConfig.color}`}
          >
            <div>
              <div className="font-mono font-bold text-xs mb-3 opacity-80 uppercase tracking-widest border-b border-current pb-2">
                {catConfig.label}
              </div>
              <p className="font-sans font-medium text-lg leading-snug mb-4">
                &quot;{want.description}&quot;
              </p>
            </div>
            <div className="text-xs font-mono opacity-80 mt-2 text-right">
              {formatRelativeTime(want.createdAt)}
            </div>

            <div className="mt-4 pt-4 border-t border-current/20">
              <Link
                href={`/dashboard/offers?prefillSkill=${want.skillId}&prefillDescription=${encodeURIComponent("I can help with: " + want.description)}`}
                className="w-full block text-center py-2 bg-current text-[var(--background)] font-mono text-xs font-bold uppercase hover:opacity-90 transition-opacity"
                style={{ color: "var(--background)", backgroundColor: "currentColor" }}
              >
                <span className="mix-blend-difference text-white">I CAN HELP (CREATE OFFER)</span>
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function UnsentTab() {
  const unsentPosts = useQuery(api.unsent.listVisible);
  const createUnsent = useMutation(api.unsent.create);
  const reportPost = useMutation(api.unsent.report);

  const [text, setText] = useState("");
  const [category, setCategory] = useState<SkillCategory>("misc");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [crisisAlert, setCrisisAlert] = useState(false);
  const [feedback, setFeedback] = useState("");

  const CRISIS_PATTERN = /\b(?:suicide|kill myself|hurt myself|end my life|want to die)\b/i;

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setFeedback("");

    const hasCrisis = CRISIS_PATTERN.test(text);
    if (hasCrisis) {
      setCrisisAlert(true);
    }

    setIsSubmitting(true);
    try {
      await createUnsent({ text: text.trim(), skillCategory: category });
      setText("");
      setCategory("misc");
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Failed to post");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReport = async (postId: Id<"unsentWants">) => {
    setFeedback("");
    try {
      const result = await reportPost({ postId });
      if (result.alreadyReported) {
        setFeedback("You have already reported this post.");
      } else if (result.flaggedForReview) {
        setFeedback("Post flagged for moderator review.");
      } else {
        setFeedback(`Report recorded (${result.reportCount}/3 unique reports required to hide).`);
      }
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Failed to report.");
    }
  };

  return (
    <div className="space-y-8">
      <Card className="bg-[var(--background-highlight)] border-2 border-[var(--foreground)]">
        <CardContent className="pt-6">
          <form onSubmit={handlePost} className="space-y-4">
            {crisisAlert && (
              <div className="bg-[#FFF3CD] border border-[#FFEEBA] text-[#856404] px-4 py-3 text-sm font-sans rounded shadow-sm">
                <strong>You are not alone.</strong> If you&apos;re going through a tough time, please consider reaching out to the campus counseling center or a local mental health professional. Your well-being matters.
              </div>
            )}

            {feedback && (
              <div className="bg-[var(--background)] border-2 border-[var(--color-navy)] px-4 py-2 text-xs font-mono font-bold text-[var(--color-navy)] uppercase">
                {feedback}
              </div>
            )}

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="What do you want to ask for, but are hesitating?"
              maxLength={200}
              className="w-full bg-[var(--background)] border border-[var(--border)] p-3 font-sans text-[var(--foreground)] rounded min-h-[100px] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--color-navy)]"
            />
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sm:gap-0 mt-2">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="flex-1 sm:flex-none font-mono text-xs uppercase p-2 border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] rounded"
                >
                  <option value="academic">Academic</option>
                  <option value="creative">Creative</option>
                  <option value="technical">Technical</option>
                  <option value="physical">Physical</option>
                  <option value="misc">Misc</option>
                </select>
                <span className="text-xs font-mono text-[var(--color-navy-light)] shrink-0">
                  {text.length}/200
                </span>
              </div>
              <Button type="submit" isLoading={isSubmitting} className="w-full sm:w-auto">
                POST ANONYMOUSLY
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {unsentPosts === undefined ? (
        <div className="flex justify-center py-10"><Spinner /></div>
      ) : unsentPosts.length === 0 ? (
        <div className="text-center py-10 text-[var(--color-navy-light)] font-mono text-sm">
          No unsent thoughts yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {unsentPosts.map((post) => {
            const catConfig = CATEGORY_CONFIG[post.skillCategory] || CATEGORY_CONFIG.misc;
            return (
              <div
                key={post._id}
                className={`tech-shadow p-5 flex flex-col justify-between ${catConfig.color} relative group`}
              >
                <div>
                  <div className="flex justify-between items-start mb-3 border-b border-current pb-2">
                    <span className="font-mono font-bold text-xs opacity-80 uppercase tracking-widest">
                      {catConfig.label}
                    </span>
                    <button
                      onClick={() => handleReport(post._id)}
                      className="text-xs font-mono opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity hover:underline"
                      title="Report this post"
                    >
                      [REPORT]
                    </button>
                  </div>
                  <p className="font-sans font-medium text-lg leading-snug mb-4">
                    &quot;{post.text}&quot;
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-current/20 flex flex-col gap-2">
                  <div className="text-xs font-mono opacity-80 text-right">
                    {formatRelativeTime(post.createdAt)}
                  </div>
                  <Link
                    href={`/dashboard/wants?prefillText=${encodeURIComponent(post.text)}&prefillCategory=${post.skillCategory}`}
                    className="w-full block text-center py-2 bg-current text-[var(--background)] font-mono text-xs font-bold uppercase hover:opacity-90 transition-opacity"
                    style={{ color: "var(--background)", backgroundColor: "currentColor" }}
                  >
                    <span className="mix-blend-difference text-white">TURN INTO REAL ASK</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function OffersTab() {
  const liveOffers = useQuery(api.offers.listAllUnlocked);

  if (liveOffers === undefined) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  if (liveOffers.length === 0) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <h3 className="text-xl font-mono font-bold text-[var(--color-navy)] tracking-tight mb-2 uppercase">
            NO ACTIVE OFFERS
          </h3>
          <p className="font-sans text-[var(--color-navy-light)]">
            No active offers right now.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {liveOffers.map((offer) => {
        const catConfig = CATEGORY_CONFIG[offer.skill.category] || CATEGORY_CONFIG.misc;
        return (
          <div
            key={offer._id}
            className={`tech-shadow p-5 flex flex-col justify-between ${catConfig.color}`}
          >
            <div>
              <div className="font-mono font-bold text-xs mb-3 opacity-80 uppercase tracking-widest border-b border-current pb-2">
                {catConfig.label}
              </div>
              <div className="font-mono font-bold text-lg mb-2 uppercase tracking-tight">
                {offer.skill.name}
              </div>
              <p className="font-sans font-medium text-lg leading-snug mb-4">
                &quot;{offer.description}&quot;
              </p>

              <div className="flex items-center gap-2 text-xs font-mono font-bold opacity-80 mb-4">
                <span>EFFORT: {offer.effortUnits}</span>
                <span>•</span>
                <span>TIER: {offer.tier.toUpperCase()}</span>
              </div>

              {offer.imageUrl && (
                <div className="mb-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={offer.imageUrl}
                    alt="Offer preview"
                    className="max-h-32 w-full object-cover rounded border border-current mix-blend-multiply opacity-90"
                  />
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-current/20 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full border border-current flex items-center justify-center bg-current text-[var(--background)] text-xs">
                    {offer.owner.avatarEmoji || "👤"}
                  </div>
                  <span className="font-mono text-sm font-bold truncate max-w-[100px]">
                    {offer.owner.nickname || offer.owner.name.split(" ")[0]}
                  </span>
                </div>
                <div className="text-xs font-mono opacity-80">
                  {formatRelativeTime(offer.createdAt)}
                </div>
              </div>
              <Link
                href={`/dashboard/wants?prefillSkill=${offer.skillId}&prefillDescription=${encodeURIComponent("I need help with: " + offer.description)}`}
                className="w-full block text-center py-2 bg-current text-[var(--background)] font-mono text-xs font-bold uppercase hover:opacity-90 transition-opacity mt-auto"
                style={{ color: "var(--background)", backgroundColor: "currentColor" }}
              >
                <span className="mix-blend-difference text-white">I NEED THIS (CREATE ASK)</span>
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}
