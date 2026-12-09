"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function CreateStaffForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const result = await authClient.admin.createUser({
        name: name.trim(),
        email: email.trim(),
        password,
        role: "user",
      });
      if (result.error) {
        setError(result.error.message || "Could not create the staff account.");
        return;
      }
      setName("");
      setEmail("");
      setPassword("");
      setMessage("Program staff account created. Share the sign-in details securely.");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel panel-body mt-6 max-w-md space-y-4">
      <label className="block">
        Name
        <input required value={name} onChange={(event) => setName(event.target.value)} className="field mt-1" />
      </label>
      <label className="block">
        Email
        <input required type="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} className="field mt-1" />
      </label>
      <label className="block">
        Password
        <input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="field mt-1" />
      </label>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {message && <p role="status" className="text-green-700">{message}</p>}
      <button disabled={loading} className="button button-primary disabled:opacity-50">
        {loading ? "Creating..." : "Create program staff account"}
      </button>
    </form>
  );
}
