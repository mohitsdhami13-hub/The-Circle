"use client";

import { useId } from "react";



interface Member {
  giverId: string;
  receiverId: string;
  giverName: string;
  receiverName: string;
  skillName: string;
  skillCategory?: string;
  effortValue?: number;
  confirmed?: boolean;
}

interface LoopVisualizationProps {
  members: Member[];
  status: string;
}

const NODE_COLORS = [
  "var(--color-teal)",
  "var(--color-coral)",
  "var(--color-amber)",
];

export function LoopVisualization({ members, status: _status }: LoopVisualizationProps) {
  void _status;
  const markerId = `loop-arrow-${useId().replace(/:/g, "")}`;
  const participants = new Map<string, string>();
  for (const m of members) {
    participants.set(m.giverId, m.giverName);
    participants.set(m.receiverId, m.receiverName);
  }
  const participantList = Array.from(participants.entries());
  const count = participantList.length;

  if (count === 2) return renderTwoCycle(members, participantList, markerId);
  if (count === 3) return renderThreeCycle(members, participantList, markerId);

  return (
    <div className="text-center font-mono text-[var(--color-navy-light)] py-8 uppercase tracking-widest">
      [ LOOP WITH {count} PARTICIPANTS ]
    </div>
  );
}

function renderTwoCycle(
  members: Member[],
  participants: [string, string][],
  markerId: string
) {
  const [userA, userB] = participants;
  const edgeAB = members.find((m) => m.giverId === userA[0]);
  const edgeBA = members.find((m) => m.giverId === userB[0]);

  const truncate = (s: string, max: number) => s.length > max ? s.slice(0, max - 1) + "…" : s;

  // Centers
  const cx1 = 200;
  const cy1 = 180;
  const cx2 = 500;
  const cy2 = 180;
  
  // Arrow properties
  const r = 55;
  const arrowGap = 15; // Extra gap for arrowhead
  const offset = 25; // Parallel offset for the two straight lines

  return (
    <div className="flex justify-center w-full aspect-[4/3] md:aspect-[21/9] max-h-[400px] transition-all duration-300">
      <svg viewBox="0 0 700 350" className="w-full h-full drop-shadow-md overflow-visible" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id={markerId} markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-navy)" />
          </marker>
        </defs>

        {/* Top Line: A -> B */}
        <path
          d={`M ${cx1 + r} ${cy1 - offset} L ${cx2 - r - arrowGap} ${cy2 - offset}`}
          fill="none"
          stroke="var(--color-navy)"
          strokeWidth="4"
          markerEnd={`url(#${markerId})`}
        />
        <text x="350" y={cy1 - offset - 10} textAnchor="middle" className="fill-[var(--color-navy)] font-mono text-[11px] font-bold tracking-widest uppercase" style={{ paintOrder: "stroke", stroke: "var(--background)", strokeWidth: "4px" }}>
          {truncate(edgeAB?.skillName ?? "", 20)}
        </text>

        {/* Bottom Line: B -> A */}
        <path
          d={`M ${cx2 - r} ${cy2 + offset} L ${cx1 + r + arrowGap} ${cy1 + offset}`}
          fill="none"
          stroke="var(--color-navy)"
          strokeWidth="4"
          markerEnd={`url(#${markerId})`}
        />
        <text x="350" y={cy1 + offset + 20} textAnchor="middle" className="fill-[var(--color-navy)] font-mono text-[11px] font-bold tracking-widest uppercase" style={{ paintOrder: "stroke", stroke: "var(--background)", strokeWidth: "4px" }}>
          {truncate(edgeBA?.skillName ?? "", 20)}
        </text>

        <circle cx={cx1} cy={cy1} r={r} fill={NODE_COLORS[0]} stroke="var(--color-navy)" strokeWidth="4" />
        <text x={cx1} y={cy1 + 5} textAnchor="middle" className={`fill-[var(--color-navy)] font-sans font-bold uppercase ${truncate(userA[1].split(" ")[0], 8).length > 6 ? "text-lg" : "text-2xl"}`}>
          {truncate(userA[1].split(" ")[0], 8)}
        </text>
        <text x={cx1} y={cy1 + 25} textAnchor="middle" className="fill-[var(--color-navy)] font-mono text-[10px] tracking-widest uppercase opacity-80">
          {edgeAB?.confirmed ? "✓ CONFIRMED" : "PENDING"}
        </text>

        <circle cx={cx2} cy={cy2} r={r} fill={NODE_COLORS[1]} stroke="var(--color-navy)" strokeWidth="4" />
        <text x={cx2} y={cy2 + 5} textAnchor="middle" className={`fill-[var(--color-navy)] font-sans font-bold uppercase ${truncate(userB[1].split(" ")[0], 8).length > 6 ? "text-lg" : "text-2xl"}`}>
          {truncate(userB[1].split(" ")[0], 8)}
        </text>
        <text x={cx2} y={cy2 + 25} textAnchor="middle" className="fill-[var(--color-navy)] font-mono text-[10px] tracking-widest uppercase opacity-80">
          {edgeBA?.confirmed ? "✓ CONFIRMED" : "PENDING"}
        </text>
      </svg>
    </div>
  );
}

function renderThreeCycle(
  members: Member[],
  participants: [string, string][],
  markerId: string
) {
  const positions = [
    { x: 200, y: 160 },  // Top Left (A)
    { x: 500, y: 160 },  // Top Right (B)
    { x: 350, y: 400 },  // Bottom Center (C)
  ];

  const truncate = (s: string, max: number) => s.length > max ? s.slice(0, max - 1) + "…" : s;
  const r = 55;
  const arrowGap = 15;

  return (
    <div className="flex justify-center w-full aspect-square md:aspect-video max-h-[450px] transition-all duration-300">
      <svg viewBox="0 0 700 520" className="w-full h-full drop-shadow-md overflow-visible" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id={markerId} markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-navy)" />
          </marker>
        </defs>

        {participants.map((user, i) => {
          const nextIndex = (i + 1) % 3;
          const pos1 = positions[i];
          const pos2 = positions[nextIndex];

          const edge = members.find(
            (m) => m.giverId === user[0] && m.receiverId === participants[nextIndex][0]
          );

          // Calculate angle for straight line
          const angle = Math.atan2(pos2.y - pos1.y, pos2.x - pos1.x);
          
          // Start exactly at the edge of the first circle
          const startX = pos1.x + r * Math.cos(angle);
          const startY = pos1.y + r * Math.sin(angle);
          
          // End slightly before the edge of the second circle for the arrowhead
          const endX = pos2.x - (r + arrowGap) * Math.cos(angle);
          const endY = pos2.y - (r + arrowGap) * Math.sin(angle);

          const pathD = `M ${startX} ${startY} L ${endX} ${endY}`;

          // Text placement (slightly above the center of the line)
          const midX = (startX + endX) / 2;
          const midY = (startY + endY) / 2;
          
          // Outward perpendicular normal so labels sit cleanly outside the triangle
          const dx = endX - startX;
          const dy = endY - startY;
          const len = Math.sqrt(dx * dx + dy * dy);
          const nx = dy / len;
          const ny = -dx / len;

          const textDist = 22;
          const tx = midX + nx * textDist;
          const ty = midY + ny * textDist + 4;

          return (
            <g key={`edge-${i}`}>
              <path
                d={pathD}
                fill="none"
                stroke="var(--color-navy)"
                strokeWidth="4"
                markerEnd={`url(#${markerId})`}
              />
              <text x={tx} y={ty} textAnchor="middle" className="fill-[var(--color-navy)] font-mono text-[11px] font-bold tracking-widest uppercase" style={{ paintOrder: "stroke", stroke: "var(--background)", strokeWidth: "4px" }}>
                {truncate(edge?.skillName ?? "Unknown", 18)}
              </text>
            </g>
          );
        })}

        {participants.map((user, i) => {
          const pos = positions[i];
          // Find the edge where this user is the giver to know if they confirmed
          const edge = members.find((m) => m.giverId === user[0]);
          const displayName = truncate(user[1].split(" ")[0], 8);
          const textSize = displayName.length > 6 ? "text-lg" : "text-2xl";
          return (
            <g key={`node-${i}`}>
              <circle cx={pos.x} cy={pos.y} r={r} fill={NODE_COLORS[i % 3]} stroke="var(--color-navy)" strokeWidth="4" />
              <text x={pos.x} y={pos.y + 6} textAnchor="middle" className={`fill-[var(--color-navy)] font-sans font-bold uppercase ${textSize}`}>
                {displayName}
              </text>
              <text x={pos.x} y={pos.y + 26} textAnchor="middle" className="fill-[var(--color-navy)] font-mono text-[10px] tracking-widest uppercase opacity-80">
                {edge?.confirmed ? "✓ CONFIRMED" : "PENDING"}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
