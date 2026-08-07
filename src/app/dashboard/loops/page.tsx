"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { LoopVisualization } from "@/components/LoopVisualization";
import { formatRelativeTime } from "@/lib/utils";
import Link from "next/link";

const STATUS_VARIANT: Record<string, "warning" | "success" | "info" | "danger" | "default"> = {
  proposed: "warning",
  confirmed: "success",
  completed: "info",
  expired: "danger",
  dissolved: "default",
};


export default function LoopsPage() {
  const myLoops = useQuery(api.tradeLoops.listMyLoops);

  if (myLoops === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
      <div className="mb-8 border-b border-[var(--border)] pb-4">
        <div className="relative">
          {}
          <div className="absolute -left-4 top-1/2 w-2 h-px bg-[var(--color-navy)] -translate-y-1/2 hidden sm:block" />
          <h1 
            className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight"
            style={{ textShadow: "2px 2px 0px var(--color-amber)" }}
          >
            MY TRADE LOOPS
          </h1>
          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-1 tracking-widest uppercase">
            [ ALL TRADE LOOPS YOU'RE INVOLVED IN ]
          </p>
        </div>
      </div>

      {myLoops.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <div className="inline-flex h-16 w-16 mb-4 items-center justify-center bg-[var(--background-offset)] border-[1.5px] border-[var(--color-navy)] text-[var(--color-navy)] border-dashed">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
            <h3 className="text-xl font-mono font-bold text-[var(--color-navy)] tracking-tight mb-2 uppercase">
              NO ACTIVE LOOPS
            </h3>
            <p className="font-sans text-[var(--color-navy-light)] text-sm max-w-sm mx-auto">
              Loops are created automatically when your offers and wants match with other users in the network.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {myLoops.map((loop) => (
            <Link key={loop._id} href={`/dashboard/loops/${loop._id}`}>
              <Card className="hover:-translate-y-0.5 transition-transform cursor-pointer mb-4">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base tracking-tight uppercase">
                      {loop.members.length === 2 ? "DIRECT SWAP" : "3-WAY TRADE"}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant={STATUS_VARIANT[loop.status] ?? "default"}>
                        {loop.status.toUpperCase()}
                      </Badge>
                      {loop.status === "proposed" && (
                        <span className="font-mono text-xs font-bold text-[var(--color-navy-light)] uppercase">
                          {formatRelativeTime(loop.confirmDeadline)}
                        </span>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <LoopVisualization members={loop.members} status={loop.status} />
                  <div className="mt-4 flex flex-wrap gap-2">
                    {loop.members.map((m, i) => (
                      <span key={i} className="font-mono text-xs font-bold text-[var(--color-navy-light)] uppercase bg-[var(--background-offset)] border border-[var(--border)] px-2 py-1">
                        {m.giverName} → {m.receiverName} ({m.skillName})
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
