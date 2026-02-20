"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL } from "@/lib/config";
import { useAuthContext } from "@/components/AuthProvider";
import type { AuthUser } from "@/types/auth";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuthContext();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Login failed");
      }

      const data = (await res.json()) as { token: string; user: AuthUser };
      login({ token: data.token, user: data.user });
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col md:flex-row">
        <div className="relative hidden flex-1 md:block">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage:
                "linear-gradient(to bottom, rgba(15,23,42,0.5), rgba(15,23,42,0.7)), url('/man-working-as-pharmacist.jpg')",
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
          />
          <div className="relative flex h-full items-end p-6 text-xs text-slate-200">
            <p className="max-w-xs">
              Visualize a pharmacist validating medicines before they enter the
              blockchain-style audit trail of your supply chain.
            </p>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-10 md:px-8">
          <div className="w-full max-w-md rounded-2xl border border-slate-700/70 bg-slate-900/80 p-8 shadow-2xl shadow-emerald-500/20 backdrop-blur">
            <h1 className="mb-2 text-center text-xl font-semibold">
              Secure Pharma Supply Chain Access
            </h1>
            <p className="mb-6 text-center text-xs text-slate-400">
              Sign in to continue working with the role-based workflow and
              tamper-evident event log.
            </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-100">
                Email
              </label>
              <input
                type="email"
                className="w-full rounded-lg border border-slate-600 bg-slate-950/40 px-3 py-2 text-sm text-slate-50 outline-none ring-emerald-500/40 placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-100">
                Password
              </label>
              <input
                type="password"
                className="w-full rounded-lg border border-slate-600 bg-slate-950/40 px-3 py-2 text-sm text-slate-50 outline-none ring-emerald-500/40 placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-full bg-emerald-500 px-4 py-2.5 text-sm font-medium text-slate-950 shadow-md shadow-emerald-500/40 transition hover:-translate-y-0.5 hover:bg-emerald-400 disabled:opacity-60"
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>
            <p className="mt-4 text-center text-xs text-slate-400">
              Don&apos;t have an account?{" "}
              <a
                href="/register"
                className="font-medium text-emerald-300 hover:text-emerald-200"
              >
                Register
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
