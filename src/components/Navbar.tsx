"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState, useEffect } from "react";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/network", label: "Network" },
  { href: "/dashboard/wall", label: "The Wall" },
  { href: "/dashboard/offers", label: "Offers" },
  { href: "/dashboard/wants", label: "Requests" },
  { href: "/dashboard/loops", label: "Loops" },
  { href: "/dashboard/credits", label: "Karma" },
];


interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}


export function Navbar() {
  const { isAuthenticated, isLoading, user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const currentUser = useQuery(api.users.currentUser);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      
      e.preventDefault();
      
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    
    deferredPrompt.prompt();
    
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  
  const displayName = currentUser?.nickname || currentUser?.name || user?.name || "User";
  const avatarEmoji = currentUser?.avatarEmoji;
  const avatarInitial = (currentUser?.name ?? user?.name ?? "?")[0]?.toUpperCase();
  const userRole = currentUser?.role;

  const dynamicNavLinks = [...NAV_LINKS];
  if (userRole === "moderator" || userRole === "admin") {
    dynamicNavLinks.push({ href: "/dashboard/moderation", label: "Moderation" });
  }
  if (userRole === "admin") {
    dynamicNavLinks.push({ href: "/dashboard/admin", label: "Admin" });
  }

  return (
    <>
    <nav className="sticky top-0 z-50 bg-[var(--background)] border-b-2 border-[var(--border)] pt-[max(1rem,env(safe-area-inset-top))] pb-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-12 items-center justify-between">
            {}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="relative h-8 w-8 flex items-center justify-center -ml-1 md:pointer-events-none group"
                aria-label="Open mobile menu"
              >
                <div className="absolute top-1.5 left-1.5 w-3.5 h-3.5 rounded-full bg-[var(--color-teal)] border-[1.5px] border-[var(--foreground)] z-10 transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                <div className="absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-[var(--color-coral)] border-[1.5px] border-[var(--foreground)] z-20 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[var(--color-amber)] border-[1.5px] border-[var(--foreground)] z-30 transition-transform group-hover:translate-y-0.5" />
              </button>
              <Link href={isAuthenticated ? "/dashboard" : "/"} className="text-lg font-bold font-mono tracking-wider text-[var(--color-navy)] uppercase">
                The Circle
              </Link>
            </div>

            {}
            {isAuthenticated && (
              <div className="hidden md:flex items-center gap-6">
                {dynamicNavLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="text-sm font-medium text-[var(--color-navy-light)] hover:text-[var(--color-navy)] transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            )}

            {}
            <div className="flex items-center gap-3 sm:gap-6">
              {}
              <button
                onClick={toggleTheme}
                className="relative p-2 rounded-full text-[var(--color-navy)] hover:bg-[var(--background-highlight)] transition-colors overflow-hidden group shrink-0"
                aria-label="Toggle dark mode"
              >
                <div className="relative w-5 h-5 flex items-center justify-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transition-transform duration-500 ease-in-out ${theme === 'dark' ? 'rotate-[40deg]' : 'rotate-0'}`}
                    style={{ width: '1.25rem', height: '1.25rem' }}
                  >
                    <mask id="moon-mask">
                      <rect x="0" y="0" width="24" height="24" fill="white" />
                      <circle 
                        cx={theme === 'dark' ? '12' : '30'} 
                        cy={theme === 'dark' ? '4' : '-10'} 
                        r="9" 
                        fill="black" 
                        style={{ transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)' }} 
                      />
                    </mask>
                    <circle 
                      cx="12" 
                      cy="12" 
                      r={theme === 'dark' ? '9' : '5'} 
                      mask="url(#moon-mask)" 
                      fill={theme === 'dark' ? 'currentColor' : 'none'}
                      style={{ transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)' }} 
                    />
                    <g style={{ 
                      transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                      opacity: theme === 'dark' ? 0 : 1,
                      transformOrigin: 'center',
                      transform: theme === 'dark' ? 'scale(0.5)' : 'scale(1)'
                    }}>
                      <line x1="12" y1="1" x2="12" y2="3" />
                      <line x1="12" y1="21" x2="12" y2="23" />
                      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                      <line x1="1" y1="12" x2="3" y2="12" />
                      <line x1="21" y1="12" x2="23" y2="12" />
                      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                    </g>
                  </svg>
                </div>
              </button>

              {}
              {isLoading ? (
                <div className="h-8 w-10 sm:w-20 bg-[var(--background-highlight)] rounded-md animate-pulse shrink-0" />
              ) : isAuthenticated ? (
                <div className="flex items-center gap-4 shrink-0">
                  <Link
                    href="/dashboard/profile"
                    className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                  >
                    <div className="h-8 w-8 bg-[var(--color-navy)] rounded flex items-center justify-center text-[var(--color-beige)] text-lg font-bold font-mono uppercase">
                      {avatarEmoji || avatarInitial}
                    </div>
                    <span className="hidden sm:inline text-sm font-bold font-mono uppercase text-[var(--color-navy)] tracking-wider">
                      {displayName}
                    </span>
                  </Link>
                  <button
                    className="hidden sm:inline text-sm font-mono font-bold uppercase text-[var(--color-navy)] hover:text-[var(--color-navy-light)] tracking-wider"
                    onClick={() => signOut()}
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-4 shrink-0">
                  <Link href="/auth/sign-in">
                    <button className="text-sm font-mono font-bold uppercase text-[var(--color-navy)] hover:text-[var(--color-navy-light)] tracking-wider">Sign In</button>
                  </Link>
                  <Link href="/auth/sign-up">
                    <div className="h-8 px-4 bg-[var(--color-navy)] rounded flex items-center justify-center text-[var(--color-beige)] text-sm font-bold font-mono uppercase hover:opacity-90">
                      Get Started
                    </div>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[100] flex md:hidden">
          {}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          
          {}
          <div className="relative w-64 max-w-sm bg-[var(--background)] h-full border-r-2 border-[var(--border)] shadow-xl flex flex-col transform transition-transform duration-300 ease-in-out">
            <div className="p-4 border-b-2 border-[var(--border)] flex justify-between items-center bg-[var(--background-highlight)]">
              <span className="text-lg font-bold font-mono tracking-wider text-[var(--color-navy)] uppercase">Menu</span>
              <button 
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-2xl text-[var(--color-navy)] hover:text-[var(--color-coral)] leading-none"
              >
                &times;
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
              {isAuthenticated ? (
                <>
                  {dynamicNavLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="text-lg font-mono font-bold text-[var(--color-navy)] hover:text-[var(--color-teal)] transition-colors uppercase border-b border-[var(--border-glass)] pb-2"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {link.label}
                    </Link>
                  ))}
                  
                  <div className="mt-4 pt-4 border-t-2 border-[var(--border)]">
                    <button
                      className="w-full text-left text-lg font-mono font-bold text-[var(--color-coral)] hover:opacity-80 transition-colors uppercase"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        signOut();
                      }}
                    >
                      Sign Out
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-4 mt-4">
                  <Link href="/auth/sign-in" onClick={() => setIsMobileMenuOpen(false)}>
                    <div className="w-full py-3 border-2 border-[var(--color-navy)] text-[var(--color-navy)] text-center font-mono font-bold uppercase">
                      Sign In
                    </div>
                  </Link>
                  <Link href="/auth/sign-up" onClick={() => setIsMobileMenuOpen(false)}>
                    <div className="w-full py-3 bg-[var(--color-navy)] text-[var(--color-beige)] text-center font-mono font-bold uppercase">
                      Get Started
                    </div>
                  </Link>
                </div>
              )}

              {deferredPrompt && (
                <div className="mt-4 pt-4 border-t-2 border-[var(--border)]">
                  <button
                    className="w-full text-left text-lg font-mono font-bold text-[var(--color-teal)] hover:opacity-80 transition-colors uppercase flex items-center gap-2"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      handleInstallClick();
                    }}
                  >
                    <span>↓</span> Install App
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

