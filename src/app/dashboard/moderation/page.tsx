"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { formatRelativeTime } from "@/lib/utils";

export default function ModerationPage() {
  const currentUser = useQuery(api.users.currentUser);
  const reportedPosts = useQuery(api.roles.getReportedPosts, 
    (currentUser?.role === "moderator" || currentUser?.role === "admin") ? {} : "skip"
  );

  if (currentUser === undefined) {
    return <div className="flex justify-center p-8"><Spinner size="lg" /></div>;
  }

  if (currentUser === null || (currentUser.role !== "moderator" && currentUser.role !== "admin")) {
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
                    <Badge variant="danger">REPORTED</Badge>
                  </div>
                  <p className="text-sm text-[var(--color-navy)] mb-2 font-mono">"{post.text}"</p>
                  <p className="text-xs text-[var(--color-navy-light)] uppercase tracking-widest font-mono font-bold">
                    [ POSTED {formatRelativeTime(post.createdAt)} ]
                  </p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
