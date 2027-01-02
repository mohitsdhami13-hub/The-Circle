"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Spinner } from "@/components/ui/Spinner";
import { NetworkRenderer } from "@/components/NetworkRenderer";
import { Id } from "../../../../convex/_generated/dataModel";
import Link from "next/link";

export default function TrustWebPage() {
  const data = useQuery(api.network.getPersonalGraph);
  const trustData = useQuery(
    api.trust.getUserTrust,
    data?.centerNodeId ? { userId: data.centerNodeId as Id<"users"> } : "skip"
  );
  
  if (data === undefined || (data.centerNodeId && trustData === undefined)) {
    return <div className="flex justify-center p-20"><Spinner size="lg" /></div>;
  }
  
  const { nodes, edges, centerNodeId } = data;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight" style={{ textShadow: "2px 2px 0px var(--color-amber)" }}>
            Your Trust Web
          </h1>
          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-1 tracking-widest uppercase">
            [ PERSONAL REPUTATION PROPAGATION ]
          </p>
        </div>
        <Link href="/dashboard" className="px-4 py-2 border-2 border-[var(--color-navy)] bg-[var(--background)] text-[var(--color-navy)] font-mono text-xs font-bold uppercase hover:bg-[var(--color-navy)] hover:text-[var(--background)] transition-colors">
          Back to Dashboard
        </Link>
      </div>

      <div className="mb-8 glass-card border-2 border-[var(--color-teal)] p-4 flex flex-col sm:flex-row gap-6 items-center">
        <div className="flex-shrink-0 text-center px-6 border-b-2 sm:border-b-0 sm:border-r-2 border-[var(--border)] pb-4 sm:pb-0 w-full sm:w-auto">
          <p className="text-xs font-mono font-bold text-[var(--color-navy-light)] uppercase">Network Trust</p>
          <p className="text-3xl font-mono font-bold text-[var(--color-navy)]">
            {trustData ? trustData.networkTrust.toFixed(2) : "3.00"}
          </p>
          <p className="text-[10px] font-mono text-[var(--color-coral)] mt-1">
            {!trustData
              ? "Neutral Cold-Start"
              : trustData.networkTrust > trustData.baseTrust
                ? "Includes Network Boost"
                : trustData.networkTrust < trustData.baseTrust
                  ? "Network Adjusted"
                  : "Base Rating"}
          </p>
        </div>
        <div className="text-sm text-[var(--color-navy-light)] leading-relaxed">
          Your trust score is influenced by the people you trade with.<br/>
          <strong className="text-[var(--color-teal)]">Inner Ring (1-hop):</strong> Direct trades contribute centered neighbor delta at 0.5× weight.<br/>
          <strong className="text-[var(--color-navy)]">Outer Ring (2-hop):</strong> Network connections contribute centered neighbor delta at 0.2× weight.
        </div>
      </div>
      
      <NetworkRenderer nodes={nodes} edges={edges} centerNodeId={centerNodeId} />
    </div>
  );
}
