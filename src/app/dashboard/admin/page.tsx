"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { formatRelativeTime } from "@/lib/utils";

export default function AdminPage() {
  const currentUser = useQuery(api.users.currentUser);
  const adminData = useQuery(api.roles.getAdminData, currentUser?.role === "admin" ? {} : "skip");
  const escalatedPosts = useQuery(api.roles.getEscalatedPosts, currentUser?.role === "admin" ? {} : "skip");
  const resolvePost = useMutation(api.roles.resolveEscalatedPost);
  const [error, setError] = useState("");

  const handleResolve = async (postId: Id<"unsentWants">, action: "visible" | "removed") => {
    setError("");
    try {
      await resolvePost({ postId, action });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to resolve escalated post");
    }
  };

  if (currentUser === undefined) {
    return <div className="flex justify-center p-8"><Spinner size="lg" /></div>;
  }

  if (currentUser === null || currentUser.role !== "admin") {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 text-center text-red-500 font-mono font-bold">
        UNAUTHORIZED ACCESS
      </div>
    );
  }

  if (adminData === undefined || escalatedPosts === undefined) {
    return <div className="flex justify-center p-8"><Spinner size="lg" /></div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight mb-6">
        Admin Dashboard
      </h1>

      {error && (
        <div className="mb-6 bg-[var(--background-card)] border-2 border-[var(--color-danger)] px-4 py-3 text-sm font-mono text-[var(--color-danger)] tech-shadow">
          {error}
        </div>
      )}
      
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-mono text-sm font-bold tracking-widest text-[var(--color-navy)] uppercase">
              Platform Trade Loops ({adminData.loops.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-h-[50vh] sm:max-h-[600px] overflow-y-auto pr-2">
              {adminData.loops.map((loop) => (
                <div key={loop._id} className="p-4 border-[1.5px] border-[var(--border)] bg-[var(--background-offset)] flex justify-between items-center">
                  <div>
                    <span className="font-mono text-xs font-bold text-[var(--color-navy)] uppercase tracking-tight">ID: {loop._id}</span>
                    <p className="text-xs text-stone-500 uppercase tracking-widest font-mono mt-1 font-bold">
                      [ {formatRelativeTime(loop.createdAt)} ]
                    </p>
                  </div>
                  <Badge variant={loop.status === "completed" ? "info" : loop.status === "confirmed" ? "success" : "warning"}>
                    {loop.status.toUpperCase()}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-mono text-sm font-bold tracking-widest text-[var(--color-navy)] uppercase">
              User Credit Balances
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-h-[50vh] sm:max-h-[600px] overflow-y-auto pr-2">
              {adminData.balances.map((balance, i) => (
                <div key={i} className="p-4 border-[1.5px] border-[var(--border)] bg-[var(--background-offset)] flex justify-between items-center">
                  <div className="min-w-0 flex-1 mr-4">
                    <span className="font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight block truncate">{balance.userName}</span>
                    <p className="text-xs text-stone-500 font-mono mt-1 truncate">{balance.userEmail}</p>
                  </div>
                  <div className="font-mono font-bold text-lg text-[var(--color-navy)]">
                    {balance.balance}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-mono text-sm font-bold tracking-widest text-[var(--color-navy)] uppercase">
              Escalated Queries ({escalatedPosts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {escalatedPosts.length === 0 ? (
                <p className="text-stone-500 font-mono text-sm uppercase">No escalated queries.</p>
              ) : (
                escalatedPosts.map((post) => (
                  <div key={post._id} className="p-4 border-[1.5px] border-[var(--border)] bg-[var(--background-offset)]">
                    <div className="flex flex-wrap sm:flex-nowrap justify-between items-start mb-2 gap-2">
                      <div className="min-w-0 flex-1 mr-2">
                        <span className="font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight truncate block sm:inline">{post.authorName}</span>
                        <span className="text-xs text-stone-500 font-mono sm:ml-2 truncate block sm:inline">({post.authorEmail})</span>
                      </div>
                      <Badge variant="warning">ESCALATED</Badge>
                    </div>
                    <p className="text-sm text-[var(--color-navy)] mb-2 font-mono">&quot;{post.text}&quot;</p>
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mt-4 gap-3 sm:gap-0">
                      <p className="text-xs text-[var(--color-navy-light)] uppercase tracking-widest font-mono font-bold">
                        [ POSTED {formatRelativeTime(post.createdAt)} ]
                      </p>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleResolve(post._id, "visible")}
                          className="flex-1 sm:flex-none px-3 py-1.5 text-xs font-mono font-bold uppercase border-2 border-[var(--color-navy)] bg-[var(--color-teal)] text-[var(--background)] hover:bg-[var(--color-navy)] transition-colors tech-shadow-sm"
                        >
                          Keep Visible
                        </button>
                        <button 
                          onClick={() => handleResolve(post._id, "removed")}
                          className="flex-1 sm:flex-none px-3 py-1.5 text-xs font-mono font-bold uppercase border-2 border-[var(--color-navy)] bg-[var(--color-danger)] text-white hover:bg-[var(--color-navy)] transition-colors tech-shadow-sm"
                        >
                          Remove Post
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
    </div>
  );
}
