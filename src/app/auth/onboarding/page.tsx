"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { UniversitySelect } from "@/components/ui/UniversitySelect";
import { Spinner } from "@/components/ui/Spinner";

export default function OnboardingPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const currentUser = useQuery(api.users.currentUser, isAuthenticated ? {} : "skip");
  const getOrCreate = useMutation(api.users.getOrCreateUser);
  const updateProfile = useMutation(api.users.updateProfile);
  const hasProvisioned = useRef(false);

  const [collegeId, setCollegeId] = useState("");
  const [universityDomain, setUniversityDomain] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/auth/sign-in");
    }
  }, [isAuthenticated, authLoading, router]);

  useEffect(() => {
    if (isAuthenticated && currentUser === null && !hasProvisioned.current) {
      hasProvisioned.current = true;
      getOrCreate().catch(() => {
        hasProvisioned.current = false;
      });
    }
  }, [isAuthenticated, currentUser, getOrCreate]);

  useEffect(() => {
    if (currentUser && currentUser.universityDomain) {
      router.push("/dashboard");
    }
  }, [currentUser, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!universityDomain) {
      setError("Please select a university.");
      return;
    }

    if (!collegeId) {
      setError("Please enter your College ID.");
      return;
    }

    setIsSubmitting(true);

    try {
      await updateProfile({
        universityDomain,
        collegeId: collegeId.trim(),
      });
      router.push("/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save profile. Please try again.");
      setIsSubmitting(false);
    }
  };

  if (authLoading || !currentUser || currentUser.universityDomain) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 relative">
      <div className="absolute top-1/2 left-0 w-8 h-px bg-[#D0C8B8] -translate-y-1/2" />
      <div className="absolute top-1/2 right-0 w-8 h-px bg-[#D0C8B8] -translate-y-1/2" />

      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="text-center mb-2">
            <div className="inline-flex h-12 w-12 rounded-full border-[1.5px] border-[var(--color-navy)] items-center justify-center mb-4 border-dashed bg-[var(--background-offset)]">
              <svg className="h-6 w-6 text-[var(--color-navy)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </div>
            <CardTitle className="text-2xl text-center">ALMOST THERE</CardTitle>
            <p className="text-sm font-mono text-[var(--color-navy-light)] mt-1 tracking-tight">
              Select your college to join the campus network
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <UniversitySelect
                label="University"
                value={universityDomain}
                onChange={setUniversityDomain}
              />
              <div className="text-right">
                <a href="mailto:support@thecircle.app?subject=Request%20to%20add%20university" className="text-[10px] font-mono text-[var(--color-navy-light)] hover:text-[var(--color-navy)] underline decoration-dotted transition-colors uppercase tracking-wider">
                  Don&apos;t see your university? Request it.
                </a>
              </div>
            </div>
            <Input
              id="onboarding-collegeId"
              label="College ID"
              type="text"
              placeholder="e.g. 21BCS1234"
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              required
            />

            {error && (
              <div className="bg-[var(--background-card)] border-2 border-[var(--color-danger)] px-4 py-3 text-sm font-mono text-[var(--color-danger)] tech-shadow">
                {error}
              </div>
            )}

            <div className="pt-2">
              <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
                Complete Setup
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
