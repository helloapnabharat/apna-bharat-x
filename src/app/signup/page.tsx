
"use client";

import { useState, type SyntheticEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const supabase = createClient();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSignup(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const { error: signupError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: name.trim(),
          },
        },
      });

      if (signupError) {
        setError(signupError.message);
        return;
      }

      setMessage(
        "Account request successful! Please check your email for verification."
      );
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#080d18] flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-2xl border border-gray-800 bg-[#111827] p-8 shadow-2xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-white">
            APNA <span className="text-orange-500">BHARAT</span> X
          </h1>

          <p className="text-gray-400 mt-2">
            Join India&apos;s Own Social Network
          </p>
        </div>

        <h2 className="text-2xl font-bold text-white mb-2">
          Create Account
        </h2>

        <p className="text-gray-400 text-sm mb-6">
          Apni awaaz, apna Bharat.
        </p>

        <form onSubmit={handleSignup} className="space-y-4">
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={60}
            autoComplete="name"
            className="w-full rounded-xl bg-[#080d18] border border-gray-700 p-3 text-white outline-none focus:border-orange-500"
          />

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className="w-full rounded-xl bg-[#080d18] border border-gray-700 p-3 text-white outline-none focus:border-orange-500"
          />

          <input
            type="password"
            placeholder="Password (minimum 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            className="w-full rounded-xl bg-[#080d18] border border-gray-700 p-3 text-white outline-none focus:border-orange-500"
          />

          {error && (
            <p className="text-red-400 text-sm">{error}</p>
          )}

          {message && (
            <p className="text-green-400 text-sm">{message}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 p-3 font-bold text-white transition"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-gray-400 text-sm mt-6">
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-orange-500 font-bold hover:underline"
          >
            Login
          </Link>
        </p>

        <p className="text-center text-gray-500 text-xs mt-8">
          © 2026 APNA BHARAT X
        </p>
      </div>
    </main>
  );
}
