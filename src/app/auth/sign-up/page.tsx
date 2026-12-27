"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/authClient";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { UniversitySelect } from "@/components/ui/UniversitySelect";


export default function SignUpPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, router]);
  const [name, setName] = useState("");
  const [collegeId, setCollegeId] = useState("");
  const [universityDomain, setUniversityDomain] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!universityDomain) {
      setError("Please select a university.");
      return;
    }

    setIsLoading(true);

    const syntheticEmail = `${collegeId.trim()}@${universityDomain}`;

    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: syntheticEmail,
        password,
      });

      if (result.error) {
        setError(result.error.message ?? "Sign up failed. Please try again.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard"
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col px-4 py-8 md:py-12 relative overflow-x-hidden">
      <div className="absolute top-1/2 left-0 w-8 h-px bg-[#D0C8B8] -translate-y-1/2 hidden md:block" />
      <div className="absolute top-1/2 right-0 w-8 h-px bg-[#D0C8B8] -translate-y-1/2 hidden md:block" />

      <div className="m-auto w-full max-w-md z-10 relative">
        <Card className="w-full">
        <CardHeader>
          <div className="text-center mb-2">
            <div className="inline-flex h-12 w-12 rounded-full border-[1.5px] border-[var(--color-navy)] items-center justify-center mb-4 border-dashed bg-[var(--background-offset)]">
              <svg className="h-6 w-6 text-[var(--color-navy)]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </div>
            <CardTitle className="text-2xl text-center">JOIN THE CIRCLE</CardTitle>
            <p className="text-sm font-mono text-[var(--color-navy-light)] mt-1 tracking-tight">
              Start trading skills with your campus community
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="signup-name"
              label="Full Name"
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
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
              id="signup-collegeId"
              label="College ID"
              type="text"
              placeholder="e.g. 21BCS1234"
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              required
            />
            <Input
              id="signup-password"
              label="Password"
              type="password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />

            {error && (
              <div className="bg-[var(--background-card)] border-2 border-[var(--color-danger)] px-4 py-3 text-sm font-mono text-[var(--color-danger)] tech-shadow">
                {error}
              </div>
            )}

            <div className="pt-2 space-y-3">
              <Button type="submit" className="w-full" size="lg" isLoading={isLoading} disabled={isGoogleLoading}>
                Create Account
              </Button>
              
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[var(--border)] border-dashed"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase font-mono tracking-widest">
                  <span className="bg-[var(--background-card)] px-2 text-[var(--color-navy-light)]">Or</span>
                </div>
              </div>

              <Button
                type="button"
                variant="secondary"
                className="w-full bg-[var(--background)] border-2 border-[var(--color-navy)]"
                size="lg"
                isLoading={isGoogleLoading}
                disabled={isLoading}
                onClick={handleGoogleSignIn}
              >
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                Continue with Google
              </Button>
            </div>
          </form>

          <p className="mt-6 text-center text-sm font-mono text-[var(--color-navy-light)]">
            Already have an account?{" "}
            <Link href="/auth/sign-in" className="font-bold text-[var(--color-navy)] hover:opacity-80">
              SIGN IN
            </Link>
          </p>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
