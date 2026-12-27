"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { formatRelativeTime } from "@/lib/utils";

export default function ModerationPage() {
  const currentUser = useQuery(api.users.currentUser);
  const canModerate = currentUser?.role === "moderator" || currentUser?.role === "admin";
  const reportedPosts = useQuery(api.roles.getReportedPosts, canModerate ? {} : "skip");
  const escalate = useMutation(api.roles.escalatePost);
  const dismissReport = useMutation(api.roles.dismissReport);
  const [error, setError] = useState("");

  const handleEscalate = async (postId: Id<"unsentWants">) => {
    setError("");
    try {
      await escalate({ postId });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to escalate post");
    }
  };

  const handleDismiss = async (postId: Id<"unsentWants">) => {
    setError("");
    try {
      await dismissReport({ postId });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to dismiss report");
    }
  };

  if (currentUser === undefined) {
    return <div className="flex justify-center p-8"><Spinner size="lg" /></div>;
  }

  if (currentUser === null || !canModerate) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 text-center text-red-500 font-mono font-bold">
        UNAUTHORIZED ACCESS
      </div>
    );
  }

  if (reportedPosts === undefined) {
    return <div className="flex justify-center p-8"><Spinner size="lg" /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight mb-6">
        Moderator Dashboard
      </h1>

      {error && (
        <div className="mb-6 bg-[var(--background-card)] border-2 border-[var(--color-danger)] px-4 py-3 text-sm font-mono text-[var(--color-danger)] tech-shadow">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="font-mono text-sm font-bold tracking-widest text-[var(--color-navy)] uppercase">
            Reported Posts ({reportedPosts.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {reportedPosts.length === 0 ? (
              <p className="text-stone-500 font-mono text-sm uppercase">No reported posts.</p>
            ) : (
              reportedPosts.map((post) => (
                <div key={post._id} className="p-4 border-[1.5px] border-[var(--border)] bg-[var(--background-offset)]">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight">{post.authorName}</span>
                      <span className="text-xs text-stone-500 font-mono ml-2">({post.authorEmail})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="default">{post.reportCount} REPORTS</Badge>
                      <Badge variant="danger">REPORTED</Badge>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--color-navy)] mb-2 font-mono">&quot;{post.text}&quot;</p>
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center mt-4 gap-3">
                    <p className="text-xs text-[var(--color-navy-light)] uppercase tracking-widest font-mono font-bold">
                      [ POSTED {formatRelativeTime(post.createdAt)} ]
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDismiss(post._id)}
                        className="px-3 py-1.5 text-xs font-mono font-bold uppercase border-2 border-[var(--color-navy)] bg-[var(--color-teal)] text-[var(--background)] hover:bg-[var(--color-navy)] transition-colors tech-shadow-sm"
                      >
                        Dismiss Report
                      </button>
                      <button
                        onClick={() => handleEscalate(post._id)}
                        className="px-3 py-1.5 text-xs font-mono font-bold uppercase border-2 border-[var(--color-navy)] bg-[var(--color-coral)] text-[var(--color-beige)] hover:bg-[var(--color-navy)] transition-colors tech-shadow-sm"
                      >
                        Escalate to Admin
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
