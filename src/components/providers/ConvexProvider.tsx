"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { type ReactNode, useMemo } from "react";
import { createAuthClient } from "better-auth/react";
import { convexClient } from "@convex-dev/better-auth/client/plugins";




const localAuthClient = createAuthClient({
  plugins: [convexClient()],
});


export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const client = useMemo(
    () => new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!, { verbose: true }),
    []
  );

  return (
    <ConvexProvider client={client}>
      <ConvexBetterAuthProvider client={client} authClient={localAuthClient}>
        {children}
      </ConvexBetterAuthProvider>
    </ConvexProvider>
  );
}
