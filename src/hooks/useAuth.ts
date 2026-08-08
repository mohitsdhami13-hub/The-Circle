"use client";

import { useConvexAuth } from "convex/react";
import { authClient } from "@/lib/authClient";


export function useAuth() {
  const { isAuthenticated, isLoading: isConvexLoading } = useConvexAuth();
  const { data: session, isPending: isSessionLoading } = authClient?.useSession?.() || { data: null, isPending: false };

  return {
    isAuthenticated,
    isLoading: isConvexLoading || isSessionLoading,
    user: session?.user ?? null,
    session: session?.session ?? null,
    signOut: () => authClient?.signOut?.(),
  };
}
