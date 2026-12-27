"use client";

import { useEffect, useRef, useState } from "react";

export type GraphNode = {
  id: string;
  label: string;
  reputation: number;
  hopLevel?: 0 | 1 | 2;
};

export type GraphEdge = {
  id: string;
  source: string;
  target: string;
  loopId: string;
  status: string;
  category: string;
};


function computeLayoutPositions(
  nodes: GraphNode[],
  edges: GraphEdge[],
  cx: number,
  cy: number
) {
  const positions = new Map<string, { x: number; y: number }>();

  
  const adj = new Map<string, Set<string>>();
  for (const n of nodes) adj.set(n.id, new Set());
  for (const e of edges) {
    adj.get(e.source)?.add(e.target);
    adj.get(e.target)?.add(e.source);
  }

  
  const visited = new Set<string>();
  const clusters: string[][] = [];
  const isolatedNodes: string[] = [];

  for (const node of nodes) {
    if (visited.has(node.id)) continue;
    const neighbors = adj.get(node.id);
    if (!neighbors || neighbors.size === 0) {
      isolatedNodes.push(node.id);
      visited.add(node.id);
      continue;
    }
    const cluster: string[] = [];
    const queue = [node.id];
    visited.add(node.id);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      cluster.push(curr);
      for (const neighbor of adj.get(curr) || []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
    clusters.push(cluster);
  }

  
  clusters.sort((a, b) => b.length - a.length);

  
  const clusterCount = clusters.length;
  const hasIsolated = isolatedNodes.length > 0;

  if (clusterCount === 0 && hasIsolated) {
    
    const R = Math.min(280, 40 * isolatedNodes.length);
    isolatedNodes.forEach((id, i) => {
      const angle = (i / isolatedNodes.length) * 2 * Math.PI - Math.PI / 2;
      positions.set(id, {
        x: cx + R * Math.cos(angle),
        y: cy + R * Math.sin(angle),
      });
    });
    return positions;
  }

  
  const clusterRadius = clusterCount <= 1 ? 0 : Math.min(220, 80 + clusterCount * 20);

  clusters.forEach((cluster, ci) => {
    
    const clusterAngle =
      clusterCount <= 1
        ? 0
        : (ci / clusterCount) * 2 * Math.PI - Math.PI / 2;
    const clusterCx = cx + clusterRadius * Math.cos(clusterAngle);
    const clusterCy = cy + clusterRadius * Math.sin(clusterAngle);

    
    const memberRadius = Math.min(100, 25 + cluster.length * 18);
    if (cluster.length === 1) {
      positions.set(cluster[0], { x: clusterCx, y: clusterCy });
    } else {
      cluster.forEach((id, i) => {
        const angle = (i / cluster.length) * 2 * Math.PI - Math.PI / 2;
        positions.set(id, {
          x: clusterCx + memberRadius * Math.cos(angle),
          y: clusterCy + memberRadius * Math.sin(angle),
        });
      });
    }
  });

  
  if (hasIsolated) {
    const outerR = 350;
    isolatedNodes.forEach((id, i) => {
      const angle = (i / isolatedNodes.length) * 2 * Math.PI - Math.PI / 2;
      positions.set(id, {
        x: cx + outerR * Math.cos(angle),
        y: cy + outerR * Math.sin(angle),
      });
    });
  }

  return positions;
}

export function NetworkRenderer({
  nodes,
  edges,
  centerNodeId,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  centerNodeId?: string;
}) {
  const cx = 400;
  const cy = 400;
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);

  
  useEffect(() => {
    const check = () => {
      if (containerRef.current) {
        setIsMobile(containerRef.current.clientWidth < 768);
      }
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  let nodePositions: Map<string, { x: number; y: number }>;

  if (centerNodeId) {
    
    nodePositions = new Map();
    nodePositions.set(centerNodeId, { x: cx, y: cy });

    const hop1Nodes = nodes.filter((n) => n.hopLevel === 1);
    const hop2Nodes = nodes.filter((n) => n.hopLevel === 2);

    const R1 = 150;
    hop1Nodes.forEach((node, i) => {
      const angle = (i / hop1Nodes.length) * 2 * Math.PI - Math.PI / 2;
      nodePositions.set(node.id, {
        x: cx + R1 * Math.cos(angle),
        y: cy + R1 * Math.sin(angle),
      });
    });

    const R2 = 320;
    hop2Nodes.forEach((node, i) => {
      const angle = (i / hop2Nodes.length) * 2 * Math.PI - Math.PI / 2;
      nodePositions.set(node.id, {
        x: cx + R2 * Math.cos(angle),
        y: cy + R2 * Math.sin(angle),
      });
    });
  } else {
    
    nodePositions = computeLayoutPositions(nodes, edges, cx, cy);
  }

  
  const edgeKeys = new Set<string>();
  const dedupedEdges = edges.filter((e) => {
    const key1 = `${e.source}-${e.target}`;
    const key2 = `${e.target}-${e.source}`;
    if (edgeKeys.has(key1) || edgeKeys.has(key2)) return false;
    edgeKeys.add(key1);
    return true;
  });

  
  const connectedNodeIds = new Set<string>();
  for (const e of edges) {
    connectedNodeIds.add(e.source);
    connectedNodeIds.add(e.target);
  }

  
  const isCampusNetwork = !centerNodeId;
  const useScrollFallback = isCampusNetwork && isMobile;

  
  const nodeLabelSize = centerNodeId ? 13 : 12;
  const centerLabelSize = 15;

  const svgContent = (
    <svg
      viewBox="0 0 800 800"
      preserveAspectRatio="xMidYMid meet"
      className={
        useScrollFallback
          ? "h-auto block" 
          : "w-full max-w-[800px] h-auto" 
      }
      style={useScrollFallback ? { minWidth: "700px", width: "700px" } : undefined}
    >
      <defs>
        <marker id="dot-teal" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
          <circle cx="3" cy="3" r="2.5" fill="var(--color-teal)" />
        </marker>
        <marker id="dot-amber" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
          <circle cx="3" cy="3" r="2" fill="var(--color-amber)" />
        </marker>
        <marker id="dot-muted" markerWidth="5" markerHeight="5" refX="2.5" refY="2.5" orient="auto">
          <circle cx="2.5" cy="2.5" r="1.5" fill="var(--color-navy-light)" />
        </marker>
      </defs>

      {dedupedEdges.map((edge) => {
        const sourcePos = nodePositions.get(edge.source);
        const targetPos = nodePositions.get(edge.target);
        if (!sourcePos || !targetPos) return null;

        const sourceNode = nodes.find((n) => n.id === edge.source);
        const targetNode = nodes.find((n) => n.id === edge.target);

        const isCompleted =
          edge.status === "completed" || edge.status === "confirmed";
        const isProposed = edge.status === "proposed";

        const strokeWidthDefault = isCompleted ? 2 : 1.5;
        let strokeWidth = strokeWidthDefault;
        let strokeColor = isCompleted
          ? "var(--color-teal)"
          : isProposed
            ? "var(--color-amber)"
            : "var(--color-navy-light)";
        const dashArray = isCompleted ? "none" : "6,4";
        let marker = isCompleted ? "url(#dot-teal)" : isProposed ? "url(#dot-amber)" : "url(#dot-muted)";
        const opacity = isCompleted ? 0.75 : 0.45;

        if (centerNodeId) {
          const maxHop = Math.max(
            sourceNode?.hopLevel || 0,
            targetNode?.hopLevel || 0
          );
          if (maxHop === 1) {
            strokeWidth = 3;
            strokeColor = "var(--color-teal)";
            marker = "";
          } else if (maxHop === 2) {
            strokeWidth = 1.5;
            strokeColor = "var(--color-navy-light)";
            marker = "";
          }
        }

        
        const dx = targetPos.x - sourcePos.x;
        const dy = targetPos.y - sourcePos.y;
        const midX = (sourcePos.x + targetPos.x) / 2;
        const midY = (sourcePos.y + targetPos.y) / 2;
        const len = Math.sqrt(dx * dx + dy * dy);
        const safeLen = len || 1;
        const curvature = len > 100 ? 18 : 8;
        const ctrlX = midX + (-dy / safeLen) * curvature;
        const ctrlY = midY + (dx / safeLen) * curvature;

        const pathD = `M ${sourcePos.x} ${sourcePos.y} Q ${ctrlX} ${ctrlY} ${targetPos.x} ${targetPos.y}`;

        return (
          <path
            key={edge.id}
            d={pathD}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={dashArray}
            strokeLinecap="round"
            markerEnd={marker}
            opacity={opacity}
          />
        );
      })}

      {nodes.map((node) => {
        const pos = nodePositions.get(node.id);
        if (!pos) return null;

        const isConnected = connectedNodeIds.has(node.id);
        const isIsolated = !isConnected;

        let r = 16;
        let fill = "var(--background)";
        let stroke = "var(--color-navy)";
        let sw = 2.5;

        if (centerNodeId) {
          if (node.id === centerNodeId) {
            r = 24;
            fill = "var(--color-amber)";
          } else if (node.hopLevel === 1) {
            r = 20;
            stroke = "var(--color-teal)";
          } else if (node.hopLevel === 2) {
            r = 14;
            stroke = "var(--color-navy-light)";
            sw = 2;
          }
        } else {
          
          if (isIsolated) {
            r = 10;
            fill = "var(--background-highlight)";
            stroke = "var(--border)";
            sw = 1.5;
          } else if (node.reputation >= 4.5) {
            stroke = "var(--color-teal)";
            r = 18;
          }
        }

        
        const isCenter = centerNodeId && node.id === centerNodeId;
        const fontSize = isCenter ? centerLabelSize : nodeLabelSize;

        
        const showLabel = centerNodeId
          ? true 
          : isMobile
            ? isConnected 
            : true; 

        
        const maxChars = isMobile ? 8 : 12;
        const displayLabel = node.label.length > maxChars
          ? node.label.slice(0, maxChars - 1) + "…"
          : node.label;

        return (
          <g key={node.id} transform={`translate(${pos.x}, ${pos.y})`}>
            <circle r={r} fill={fill} stroke={stroke} strokeWidth={sw} />
            {!centerNodeId && node.reputation >= 4.5 && (
              <circle
                r={r + 6}
                fill="none"
                stroke="var(--color-teal)"
                strokeWidth="1"
                strokeDasharray="3 3"
                className="animate-[spin_12s_linear_infinite]"
              />
            )}
            {centerNodeId && node.id === centerNodeId && (
              <circle
                r={32}
                fill="none"
                stroke="var(--color-amber)"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                className="animate-[spin_10s_linear_infinite]"
              />
            )}
            {showLabel && (
              <text
                y={r + 16}
                textAnchor="middle"
                className="font-mono font-bold fill-[var(--color-navy)] uppercase"
                style={{ 
                  fontSize: `${fontSize}px`, 
                  paintOrder: "stroke", 
                  stroke: "var(--background)", 
                  strokeWidth: "4px" 
                }}
              >
                {displayLabel}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );

  return (
    <div
      ref={containerRef}
      className={
        "bg-[var(--background-highlight)] border-2 border-[var(--foreground)] tech-shadow rounded-xl relative flex justify-center items-center p-4 " +
        (useScrollFallback
          ? "overflow-x-auto min-h-[400px]" 
          : "overflow-hidden min-h-[600px]"  
        )
      }
    >
      {nodes.length === 0 ? (
        <p className="font-mono text-sm text-[var(--color-navy-light)]">
          No users in the network yet.
        </p>
      ) : (
        svgContent
      )}
    </div>
  );
}
