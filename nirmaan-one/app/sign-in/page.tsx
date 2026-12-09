"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import SiteHeader from "../components/site-header";
import SiteFooter from "../components/site-footer";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await authClient.signIn.email({ email, password });

      if (result.error) {
        setError("Sign-in failed. Check your email and password.");
        return;
      }

      router.push("/beneficiaries");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="landing"><SiteHeader current="sign-in" /></div>
      <main className="auth-main">
        <div className="auth-dots left" aria-hidden="true" />
        <div className="auth-dots right" aria-hidden="true" />
        <div className="auth-card">
          <h1>Sign In</h1>
          <p className="auth-sub">Staff sign-in. Sign in to continue to your workspace.</p>

          <form onSubmit={handleSubmit} className="mt-10 space-y-6">
            <label className="auth-label">
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="field"
              />
            </label>

            <label className="auth-label">
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                className="field"
              />
            </label>

            {error && <p role="alert" className="text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="button button-primary auth-submit mt-4 disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
