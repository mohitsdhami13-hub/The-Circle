"use client";

import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Spinner } from "@/components/ui/Spinner";

const CONSUMER_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "outlook.com",
  "icloud.com",
  "hotmail.com",
  "live.com",
  "proton.me",
  "protonmail.com",
]);

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const currentUser = useQuery(api.users.currentUser, isAuthenticated ? {} : "skip");
  const getOrCreate = useMutation(api.users.getOrCreateUser);
  const updateProfile = useMutation(api.users.updateProfile);
  const router = useRouter();
  const hasProvisioned = useRef(false);
  const hasAttemptedAutofill = useRef(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth/sign-in");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated && currentUser === null && !hasProvisioned.current) {
      hasProvisioned.current = true;
      getOrCreate().catch(() => {
        hasProvisioned.current = false;
      });
    }
  }, [isAuthenticated, currentUser, getOrCreate]);

  useEffect(() => {
    if (isLoading || !isAuthenticated || !currentUser || currentUser.universityDomain) return;

    const parts = currentUser.email.split("@");
    const domain = parts.length === 2 ? parts[1].trim().toLowerCase() : "";
    const isInstitutionalDomain =
      domain.includes(".") && !CONSUMER_EMAIL_DOMAINS.has(domain);

    if (isInstitutionalDomain) {
      if (!hasAttemptedAutofill.current) {
        hasAttemptedAutofill.current = true;
        updateProfile({
          collegeId: parts[0].trim(),
          universityDomain: domain,
        }).catch(() => {
          router.push("/auth/onboarding");
        });
      }
    } else {
      router.push("/auth/onboarding");
    }
  }, [isLoading, isAuthenticated, currentUser, updateProfile, router]);

  if (isLoading || !isAuthenticated || !currentUser || !currentUser.universityDomain) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <Spinner size="lg" />
      </div>
    );
  }

  return <>{children}</>;
}
