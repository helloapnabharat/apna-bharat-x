
"use client";

import { useState, type SyntheticEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

async function handleLogin(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[#080d19] flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-2xl border border-gray-800 bg-[#111827] p-8">
        <h1 className="text-center text-3xl font-extrabold text-white">
          APNA <span className="text-orange-500">BHARAT</span> X
        </h1>

        <p className="mt-2 text-center text-gray-400">
          India&apos;s Own Social Network
        </p>

        <h2 className="mt-10 text-2xl font-bold text-white">
          Welcome Back
        </h2>

        <p className="mt-2 text-gray-400">
          Login to your APNA BHARAT X account.
        </p>

        <form onSubmit={handleLogin} className="mt-7 space-y-5">
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full rounded-xl border border-gray-700 bg-[#080d19] p-4 text-white outline-none"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full rounded-xl border border-gray-700 bg-[#080d19] p-4 text-white outline-none"
          />

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-orange-500 p-4 font-bold text-white hover:bg-orange-600 disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-7 text-center text-gray-400">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-bold text-orange-500"
          >
            Sign Up
          </Link>
        </p>

        <p className="mt-8 text-center text-xs text-gray-500">
          © 2026 APNA BHARAT X
        </p>
      </div>
    </main>
  );
}
