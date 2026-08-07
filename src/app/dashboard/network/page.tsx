"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Spinner } from "@/components/ui/Spinner";
import { CATEGORY_CONFIG } from "@/lib/utils";
import { NetworkRenderer } from "@/components/NetworkRenderer";

export default function NetworkPage() {
  const data = useQuery(api.network.getGraphData);
  
  if (data === undefined) {
    return <div className="flex justify-center p-20"><Spinner size="lg" /></div>;
  }
  
  const { nodes, edges } = data;
  
  
  const R = 320;
  const cx = 400;
  const cy = 400;
  
  const nodePositions = new Map();
  nodes.forEach((node, i) => {
    const angle = (i / nodes.length) * 2 * Math.PI - Math.PI / 2;
    const x = cx + R * Math.cos(angle);
    const y = cy + R * Math.sin(angle);
    nodePositions.set(node.id, { x, y });
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight" style={{ textShadow: "2px 2px 0px var(--color-coral)" }}>
          Live Network
        </h1>
        <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-1 tracking-widest uppercase">
          [ REALTIME TRADE GRAPH ]
        </p>
      </div>
      
      <NetworkRenderer nodes={nodes as any} edges={edges as any} />
    </div>
  );
}
