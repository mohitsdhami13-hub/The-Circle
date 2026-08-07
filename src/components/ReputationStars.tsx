import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import Link from "next/link";


export function ReputationStars({
  score,
  totalRatings,
  size = "md",
  userId,
}: {
  score: number;
  totalRatings?: number;
  size?: "sm" | "md" | "lg";
  userId?: string;
}) {
  const sizeClasses = {
    sm: "text-sm",
    md: "text-lg",
    lg: "text-2xl",
  };

  const trustScoreDoc = useQuery(
    api.trust.getUserTrust,
    userId ? { userId: userId as Id<"users"> } : "skip"
  );

  const displayScore = trustScoreDoc ? trustScoreDoc.networkTrust : score;
  const isPropagated = trustScoreDoc && trustScoreDoc.networkTrust !== trustScoreDoc.baseTrust;

  const stars = [];
  for (let i = 1; i <= 5; i++) {
    if (displayScore >= i) {
      stars.push(
        <span key={i} className="text-amber-500">★</span>
      );
    } else if (displayScore >= i - 0.5) {
      
      stars.push(
        <span key={i} className="text-amber-500 opacity-50">★</span>
      );
    } else {
      stars.push(
        <span key={i} className="text-stone-300 dark:text-stone-600">★</span>
      );
    }
  }

  const currentUser = useQuery(api.users.currentUser);
  const isCurrentUser = Boolean(userId && currentUser && userId === currentUser._id);

  const content = (
    <div 
      className={`inline-flex items-center gap-1 relative group ${isCurrentUser ? "cursor-pointer hover:opacity-80" : "cursor-help"}`}
      title={isPropagated ? "Includes trust propagated from your trade network, capped at ±1.0" : "Direct user rating"}
    >
      <span className={sizeClasses[size]}>{stars}</span>
      <span className="text-sm text-[var(--color-navy)] font-bold ml-1">
        {displayScore.toFixed(1)}
        {isPropagated && <span className="text-[var(--color-coral)] text-xs ml-0.5" title="Network Adjusted">✦</span>}
      </span>
      {totalRatings !== undefined && (
        <span className="text-xs text-stone-400 dark:text-stone-500 font-mono">
          ({totalRatings})
        </span>
      )}
    </div>
  );

  if (isCurrentUser) {
    return <Link href="/dashboard/trust-web">{content}</Link>;
  }

  return content;
}
