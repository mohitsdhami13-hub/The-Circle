"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Spinner } from "@/components/ui/Spinner";
import { NetworkRenderer } from "@/components/NetworkRenderer";

export default function NetworkPage() {
  const data = useQuery(api.network.getGraphData);

  if (data === undefined) {
    return (
      <div className="flex justify-center p-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1
          className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight"
          style={{ textShadow: "2px 2px 0px var(--color-coral)" }}
        >
          Live Network
        </h1>
        <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-1 tracking-widest uppercase">
          [ REALTIME TRADE GRAPH ]
        </p>
      </div>

      <NetworkRenderer nodes={data.nodes} edges={data.edges} />
    </div>
  );
}
