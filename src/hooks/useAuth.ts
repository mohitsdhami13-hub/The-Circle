"use client";

import { useConvexAuth } from "convex/react";
import { authClient } from "@/lib/authClient";


export function useAuth() {
  const { isAuthenticated, isLoading: isConvexLoading } = useConvexAuth();
  const { data: session, isPending: isSessionLoading } = authClient?.useSession?.() || { data: null, isPending: false };
  const isLoading = isConvexLoading || isSessionLoading;

  console.log(`[useAuth] ${new Date().toISOString()} | isAuthenticated: ${isAuthenticated} | isLoading: ${isLoading} (convex: ${isConvexLoading}, session: ${isSessionLoading})`);

  return {
    isAuthenticated,
    isLoading,
    user: session?.user ?? null,
    session: session?.session ?? null,
    signOut: () => authClient?.signOut?.(),
  };
}
