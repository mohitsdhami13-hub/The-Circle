import { createAuthClient } from "better-auth/client";

const BASE_URL = process.env.SITE_URL;
if (!BASE_URL) throw new Error("Set SITE_URL env var to your deployed site's URL before running.");

const client = createAuthClient({ baseURL: BASE_URL });

const OLD_PASSWORD = "JudgeHackathon2026!";
const NEW_PASSWORD = process.env.NEW_JUDGE_PASSWORD;
if (!NEW_PASSWORD || NEW_PASSWORD.length < 20) {
  throw new Error("Set NEW_JUDGE_PASSWORD env var to a long random string (20+ chars) before running.");
}

const signInResult = await client.signIn.email({ email: "judge@thecircle.demo", password: OLD_PASSWORD });
if (signInResult.error) throw new Error("Sign-in failed: " + signInResult.error.message);

const changeResult = await client.changePassword({
  currentPassword: OLD_PASSWORD,
  newPassword: NEW_PASSWORD,
  revokeOtherSessions: true,
});
if (changeResult.error) throw new Error("Password change failed: " + changeResult.error.message);

console.log("Judge account locked out successfully. Old password no longer works.");
