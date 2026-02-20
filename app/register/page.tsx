"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL } from "@/lib/config";
import { useAuthContext } from "@/components/AuthProvider";
import type { AuthUser, UserRole } from "@/types/auth";

const ROLES: UserRole[] = [
  "SUPPLIER",
  "MANUFACTURER",
  "WHOLESALER",
  "DISTRIBUTOR",
  "CUSTOMER"
];

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuthContext();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("SUPPLIER");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.message || "Registration failed");
      }

      if (role === "CUSTOMER") {
        setInfo(
          data.message ||
            "Registration successful. Please wait for admin approval before logging in."
        );
        setTimeout(() => router.push("/login"), 2000);
      } else {
        const payload = data as { token: string; user: AuthUser };
        login({ token: payload.token, user: payload.user });
        router.push("/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "Registration failed");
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
                "linear-gradient(to bottom, rgba(15,23,42,0.7), rgba(15,23,42,0.5)), url('/pharmaceutical-technicians-work-sterile-working-conditions-pharmaceutical-factory-scientists-wearing-protective-clothing.jpg')",
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
          />
          <div className="relative flex h-full items-end p-6 text-xs text-slate-200">
            <p className="max-w-xs">
              Register new supply chain actors against a backdrop of real
              pharmaceutical practice.
            </p>
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 py-10 md:px-8">
          <div className="w-full max-w-md rounded-2xl border border-slate-700/70 bg-slate-900/80 p-8 shadow-2xl shadow-emerald-500/20 backdrop-blur">
            <h1 className="mb-2 text-center text-xl font-semibold">
              Secure Pharma Supply Chain Access
            </h1>
            <p className="mb-6 text-center text-xs text-slate-400">
              Create an account to participate in the verified pharma supply
              chain workflow.
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-100">
                  Name
                </label>
                <input
                  className="w-full rounded-lg border border-slate-600 bg-slate-950/40 px-3 py-2 text-sm text-slate-50 outline-none ring-emerald-500/40 placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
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
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-100">
                  Role
                </label>
                <select
                  className="w-full rounded-lg border border-slate-600 bg-slate-950/40 px-3 py-2 text-sm text-slate-50 outline-none ring-emerald-500/40 focus:border-emerald-400 focus:ring-2"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              {error && <p className="text-sm text-red-400">{error}</p>}
              {info && <p className="text-sm text-emerald-300">{info}</p>}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center rounded-full bg-emerald-500 px-4 py-2.5 text-sm font-medium text-slate-950 shadow-md shadow-emerald-500/40 transition hover:-translate-y-0.5 hover:bg-emerald-400 disabled:opacity-60"
              >
                {loading ? "Registering..." : "Register"}
              </button>
            </form>
            <p className="mt-4 text-center text-xs text-slate-400">
              Already have an account?{" "}
              <a href="/login" className="font-medium text-emerald-300 hover:text-emerald-200">
                Login
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
