import Link from "next/link";
import { Button } from "@/components/ui/Button";


export default function HomePage() {
  return (
    <div className="relative w-full min-h-[calc(100vh-80px)] flex flex-col overflow-hidden">
      {}
        <div className="hidden md:block absolute top-4 left-4 w-4 h-4">
          <div className="absolute top-1/2 left-[-8px] w-8 h-[1.5px] bg-[var(--border)]" />
          <div className="absolute left-1/2 top-[-8px] w-[1.5px] h-8 bg-[var(--border)]" />
          <div className="absolute top-1/2 left-1/2 w-4 h-4 -translate-x-1/2 -translate-y-1/2 border-[1.5px] border-[var(--border)] rounded-full" />
        </div>
        <div className="hidden md:block absolute top-4 right-4 w-4 h-4">
          <div className="absolute top-1/2 left-[-8px] w-8 h-[1.5px] bg-[var(--border)]" />
          <div className="absolute left-1/2 top-[-8px] w-[1.5px] h-8 bg-[var(--border)]" />
          <div className="absolute top-1/2 left-1/2 w-4 h-4 -translate-x-1/2 -translate-y-1/2 border-[1.5px] border-[var(--border)] rounded-full" />
        </div>
        <div className="hidden md:block absolute bottom-4 left-4 w-4 h-4">
          <div className="absolute top-1/2 left-[-8px] w-8 h-[1.5px] bg-[var(--border)]" />
          <div className="absolute left-1/2 top-[-8px] w-[1.5px] h-8 bg-[var(--border)]" />
          <div className="absolute top-1/2 left-1/2 w-4 h-4 -translate-x-1/2 -translate-y-1/2 border-[1.5px] border-[var(--border)] rounded-full" />
        </div>
        <div className="hidden md:block absolute bottom-4 right-4 w-4 h-4">
          <div className="absolute top-1/2 left-[-8px] w-8 h-[1.5px] bg-[var(--border)]" />
          <div className="absolute left-1/2 top-[-8px] w-[1.5px] h-8 bg-[var(--border)]" />
          <div className="absolute top-1/2 left-1/2 w-4 h-4 -translate-x-1/2 -translate-y-1/2 border-[1.5px] border-[var(--border)] rounded-full" />
        </div>

        {}
        <div className="w-full flex justify-between px-4 sm:px-8 md:px-12 pt-4 md:pt-8 md:absolute md:top-0 md:left-0 z-20 font-mono text-[10px] sm:text-xs font-bold tracking-widest text-[var(--foreground)]">
          <div>
            <p>PROTOCOL</p>
            <p>03-NODE EXCHANGE / REF.0X4C</p>
          </div>
          <div className="text-right">
            <p>FIG. 01</p>
            <p>CLOSED LOOP STATE</p>
          </div>
        </div>

        {}
        <div className="flex-1 flex flex-col justify-center items-center pt-8 pb-16 relative z-10">
          
          {}
          <div className="w-full max-w-2xl px-4 flex-1 flex items-center justify-center min-h-[30vh] max-h-[45vh]">
            <svg viewBox="0 0 600 500" className="w-full h-full max-h-full drop-shadow-md" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--foreground)" />
                </marker>
              </defs>
              <path d="M 230 180 L 360 180" fill="none" stroke="var(--foreground)" strokeWidth="4" markerEnd="url(#arrow)" />
              <text x="295" y="172" textAnchor="middle" className="fill-[var(--foreground)] font-mono text-xs tracking-widest">A→B</text>
              <path d="M 390 230 L 330 310" fill="none" stroke="var(--foreground)" strokeWidth="4" markerEnd="url(#arrow)" />
              <text x="375" y="280" textAnchor="middle" className="fill-[var(--foreground)] font-mono text-xs tracking-widest">B→C</text>
              <path d="M 270 310 L 210 230" fill="none" stroke="var(--foreground)" strokeWidth="4" markerEnd="url(#arrow)" />
              <text x="215" y="280" textAnchor="middle" className="fill-[var(--foreground)] font-mono text-xs tracking-widest">C→A</text>
              <circle cx="180" cy="180" r="50" className="fill-[var(--color-teal)] stroke-[var(--foreground)]" strokeWidth="4" />
              <text x="180" y="195" textAnchor="middle" className="fill-[var(--foreground)] font-sans font-bold text-4xl">A</text>
              <text x="180" y="250" textAnchor="middle" className="fill-[var(--foreground)] font-mono text-[10px] tracking-widest">NODE.TEAL</text>
              <circle cx="420" cy="180" r="50" className="fill-[var(--color-coral)] stroke-[var(--foreground)]" strokeWidth="4" />
              <text x="420" y="195" textAnchor="middle" className="fill-[var(--foreground)] font-sans font-bold text-4xl">B</text>
              <text x="420" y="250" textAnchor="middle" className="fill-[var(--foreground)] font-mono text-[10px] tracking-widest">NODE.CORAL</text>
              <circle cx="300" cy="350" r="50" className="fill-[var(--color-amber)] stroke-[var(--foreground)]" strokeWidth="4" />
              <text x="300" y="365" textAnchor="middle" className="fill-[var(--foreground)] font-sans font-bold text-4xl">C</text>
              <text x="300" y="420" textAnchor="middle" className="fill-[var(--foreground)] font-mono text-[10px] tracking-widest">NODE.AMBER</text>
            </svg>
          </div>

          {}
          <div className="mt-4 text-center px-4 w-full flex flex-col items-center">
            <h1 
              className="text-5xl sm:text-7xl md:text-8xl whitespace-nowrap leading-none font-sans font-bold text-[var(--foreground)] uppercase mb-6"
              style={{ textShadow: "8px 8px 0px var(--color-amber)" }}
            >
              THE CIRCLE
            </h1>
            
            {}
            <div className="flex flex-col sm:flex-row gap-4 mt-6 bg-[var(--background)] p-4 border-2 border-[var(--foreground)] tech-shadow w-full sm:w-auto">
              <Link href="/auth/sign-in" className="w-full sm:w-auto">
                <Button variant="secondary" className="w-full sm:w-auto px-8 py-3 bg-[var(--background)] border-2 border-[var(--foreground)]">
                  SIGN IN
                </Button>
              </Link>
              <Link href="/auth/sign-up" className="w-full sm:w-auto">
                <Button 
                  className="w-full sm:w-auto px-8 py-3 bg-[var(--color-teal)] text-[var(--background)] border-2 border-[var(--foreground)] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-none transition-all"
                  style={{ boxShadow: "4px 4px 0px var(--color-coral)" }}
                >
                  JOIN NETWORK
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {}
        <div className="w-full flex flex-col sm:flex-row justify-between items-center sm:items-end px-4 sm:px-8 md:px-12 pb-4 md:pb-8 mt-auto z-20 font-mono text-[10px] tracking-widest text-[var(--foreground)] uppercase gap-4 text-center sm:text-left">
          <div className="hidden sm:block">
            <p>PATTERN REPEATS INDEFINITELY</p>
          </div>
          <div className="text-center">
            <p>NO CURRENCY. ONLY CIRCUITS.</p>
            <p>YOUR SKILLS ARE THE CURRENCY.</p>
          </div>
          <div className="hidden sm:block text-right">
            <p>LOOP CLOSES WHEN VALUE RETURNS</p>
          </div>
        </div>
      </div>
  );
}
