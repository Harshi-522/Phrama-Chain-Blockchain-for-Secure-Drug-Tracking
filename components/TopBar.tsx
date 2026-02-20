"use client";

import Link from "next/link";
import { useAuthContext } from "@/components/AuthProvider";

export function TopBar({ title }: { title: string }) {
  const { user, logout } = useAuthContext();

  return (
   // components/TopBar.tsx
<header className="flex items-center justify-between border-b border-slate-700 bg-slate-900 px-6 py-3">
  <div>
    <h1 className="text-lg font-semibold text-white">{title}</h1>
    <p className="text-xs text-slate-400">
      Hybrid Web3 Pharmaceutical Supply Chain (off-chain logic, on-chain-style hash verification)
    </p>
  </div>
  <div className="flex items-center gap-4 text-sm">
    {user && (
      <div className="text-right text-xs">
        <p className="font-medium text-white">{user.name}</p>
        <p className="text-slate-400">{user.role}</p>
      </div>
    )}
    <nav className="flex items-center gap-3 text-xs">
      <Link 
        href="/dashboard" 
        className="text-blue-400 hover:text-blue-300 hover:underline"
      >
        Dashboard
      </Link>
      <button
        onClick={logout}
        className="rounded border border-slate-600 bg-slate-800 px-3 py-1 text-white hover:bg-slate-700"
      >
        Logout
      </button>
    </nav>
  </div>
</header>
  );
}
