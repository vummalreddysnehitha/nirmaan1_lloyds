"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import Brand from "../components/brand";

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
    <main className="mx-auto w-full max-w-md px-6 py-16">
      <Brand />
      <div className="panel panel-body mt-10">
      <span className="eyebrow">WELCOME BACK</span>
      <h1 className="page-title">Staff sign-in</h1>
      <p className="page-intro text-sm">Sign in to continue to your workspace.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block">
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            className="field mt-1"
          />
        </label>

        <label className="block">
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            className="field mt-1"
          />
        </label>

        {error && <p role="alert" className="text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="button button-primary w-full disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
      </div>
    </main>
  );
}