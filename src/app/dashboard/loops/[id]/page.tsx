"use client";

import { useParams } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { LoopVisualization } from "@/components/LoopVisualization";
import { CommentThread } from "@/components/CommentThread";
import { ReputationStars } from "@/components/ReputationStars";
import { formatRelativeTime, CATEGORY_CONFIG, computeEffortValue } from "@/lib/utils";
import { useState, useEffect } from "react";


export default function LoopDetailPage() {
  const params = useParams();
  const loopId = params.id as Id<"tradeLoops">;
  const loop = useQuery(api.tradeLoops.getLoop, { loopId });
  const currentUser = useQuery(api.users.currentUser);
  const confirmMembership = useMutation(api.tradeLoops.confirmMembership);
  const declineLoop = useMutation(api.tradeLoops.declineLoop);
  const completeLoop = useMutation(api.tradeLoops.completeLoop);
  const submitRating = useMutation(api.ratings.submitRating);

  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeclining, setIsDeclining] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [ratingSubmitted, setRatingSubmitted] = useState<Record<string, boolean>>({});
  const [countdown, setCountdown] = useState("");

  
  useEffect(() => {
    if (!loop || loop.status !== "proposed") return;

    const updateCountdown = () => {
      const remaining = loop.confirmDeadline - Date.now();
      if (remaining <= 0) {
        setCountdown("Expired");
        return;
      }
      const hours = Math.floor(remaining / 3_600_000);
      const mins = Math.floor((remaining % 3_600_000) / 60_000);
      const secs = Math.floor((remaining % 60_000) / 1_000);
      setCountdown(`${hours}h ${mins}m ${secs}s`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [loop]);

  if (loop === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (loop === null) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 text-center">
        <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">Loop not found</h2>
      </div>
    );
  }

  const handleConfirm = async () => {
    setIsConfirming(true);
    try {
      await confirmMembership({ loopId });
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsConfirming(false);
    }
  };

  const handleDecline = async () => {
    if (!confirm("Are you sure? This will dissolve the entire loop and affect your reputation.")) return;
    setIsDeclining(true);
    try {
      await declineLoop({ loopId });
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsDeclining(false);
    }
  };

  const handleComplete = async () => {
    setIsCompleting(true);
    try {
      await completeLoop({ loopId });
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsCompleting(false);
    }
  };

  const handleSubmitRating = async (userId: string) => {
    const score = ratings[userId];
    if (!score) return;
    try {
      await submitRating({
        userId: userId as Id<"users">,
        loopId,
        score,
      });
      setRatingSubmitted((prev) => ({ ...prev, [userId]: true }));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const statusVariant: Record<string, "warning" | "success" | "info" | "danger" | "default"> = {
    proposed: "warning",
    confirmed: "success",
    completed: "info",
    expired: "danger",
    dissolved: "default",
  };

  
  const otherParticipants = new Map<string, string>();
  for (const m of loop.members) {
    if (m.giverId !== currentUser?._id) {
      otherParticipants.set(m.giverId as string, m.giverName);
    }
    if (m.receiverId !== currentUser?._id) {
      otherParticipants.set(m.receiverId as string, m.receiverName);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 
            className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight"
            style={{ textShadow: "2px 2px 0px var(--color-amber)" }}
          >
            {loop.members.length === 2 ? "DIRECT SWAP" : "3-WAY TRADE"}
          </h1>
          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-1 tracking-widest uppercase">
            [ CREATED {formatRelativeTime(loop.createdAt)} ]
          </p>
        </div>
        <div className="flex items-center gap-3">
          {loop.status === "proposed" && (
            <div className="text-right">
              <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] uppercase tracking-widest">Time remaining</p>
              <p className="text-lg font-mono font-bold text-[var(--color-amber)]">{countdown}</p>
            </div>
          )}
          <Badge variant={statusVariant[loop.status] ?? "default"}>
            {loop.status.toUpperCase()}
          </Badge>
        </div>
      </div>

      {}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <LoopVisualization members={loop.members} status={loop.status} />
        </CardContent>
      </Card>

      {}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="font-mono text-sm font-bold tracking-widest text-[var(--color-navy)] uppercase">TRADE DETAILS</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {loop.members.map((m, i) => (
                <div
                key={i}
                className="flex items-center gap-4 p-4 border-[1.5px] border-[var(--border)] bg-[var(--background-offset)]"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono font-bold uppercase tracking-tight text-[var(--color-navy)]">{m.giverName}</span>
                    <svg className="h-4 w-4 text-[var(--color-navy-light)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                    <span className="font-mono font-bold uppercase tracking-tight text-[var(--color-navy)]">{m.receiverName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center font-mono font-bold uppercase tracking-tight px-2 py-0.5 text-[10px] border border-current text-[var(--color-navy)]`}>
                      {m.skillName}
                    </span>
                    <span className="font-mono text-xs font-bold text-[var(--color-navy-light)] uppercase tracking-widest">
                      {m.effortValue} HRS EFFORT
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  {m.confirmed ? (
                    <Badge variant="success">Confirmed</Badge>
                  ) : (
                    <Badge variant="warning">Pending</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>

          {}
          {loop.showContacts && (
            <div className="mt-6 p-4 border-[1.5px] border-[var(--color-navy)] border-dashed bg-[var(--color-blue-soft)]">
              <h4 className="font-mono text-sm font-bold text-[var(--color-navy)] mb-2 uppercase tracking-widest">
                [ CONTACT INFORMATION ]
              </h4>
              {loop.members.map((m, i) => (
                <div key={i} className="font-mono text-xs font-bold text-[var(--color-navy)] mb-1">
                  <span className="uppercase">{m.giverName}:</span> {m.giverContact || "NO CONTACT PROVIDED"}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {}
      {loop.isMember && (
        <Card className="mb-6">
          <CardContent className="pt-6">
            {loop.status === "proposed" && !loop.myConfirmation && (
              <div className="flex gap-3">
                <Button onClick={handleConfirm} isLoading={isConfirming} className="flex-1 bg-[var(--color-navy)] hover:bg-[var(--color-navy-light)] text-[var(--background)] font-bold tracking-widest text-sm uppercase rounded-none border-2 border-transparent hover:border-current transition-all">
                  [ CONFIRM ]
                </Button>
                <Button variant="danger" onClick={handleDecline} isLoading={isDeclining} className="font-bold tracking-widest text-sm uppercase rounded-none transition-all">
                  [ DECLINE ]
                </Button>
              </div>
            )}
            {loop.status === "proposed" && loop.myConfirmation && (
              <div className="text-center text-[var(--color-navy)] font-mono text-sm font-bold uppercase tracking-widest">
                [ CONFIRMED. WAITING FOR OTHERS... ]
              </div>
            )}
            {loop.status === "confirmed" && (
              <Button onClick={handleComplete} isLoading={isCompleting} className="w-full bg-[var(--color-navy)] hover:bg-[var(--color-navy-light)] text-[var(--background)] font-bold tracking-widest text-sm uppercase rounded-none border-2 border-transparent hover:border-current transition-all">
                [ MARK COMPLETED ]
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {}
      {loop.status === "completed" && loop.isMember && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="font-mono text-sm font-bold tracking-widest text-[var(--color-navy)] uppercase">RATE YOUR TRADE PARTNERS</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Array.from(otherParticipants).map(([userId, name]) => (
                <div
                  key={userId}
                  className="flex items-center justify-between p-4 border-[1.5px] border-[var(--border)] bg-[var(--background-offset)]"
                >
                  <div>
                    <span className="font-mono font-bold uppercase tracking-tight text-[var(--color-navy)]">{name}</span>
                  </div>
                  {ratingSubmitted[userId] ? (
                    <Badge variant="success">Rated ★{ratings[userId]}</Badge>
                  ) : (
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          key={score}
                          onClick={() => setRatings((prev) => ({ ...prev, [userId]: score }))}
                          className={`text-xl transition-transform hover:scale-110 ${
                            (ratings[userId] ?? 0) >= score
                              ? "text-amber-500"
                              : "text-stone-300 dark:text-stone-600"
                          }`}
                        >
                          ★
                        </button>
                      ))}
                      {ratings[userId] && (
                        <Button size="sm" onClick={() => handleSubmitRating(userId)} className="bg-[var(--color-navy)] hover:bg-[var(--color-navy-light)] text-[var(--background)] font-bold tracking-widest text-xs uppercase rounded-none border-2 border-transparent hover:border-current transition-all">
                          [ SUBMIT ]
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {}
      {(loop.status === "proposed" || loop.status === "confirmed") && loop.isMember && (
        <CommentThread loopId={loopId} />
      )}
    </div>
  );
}
