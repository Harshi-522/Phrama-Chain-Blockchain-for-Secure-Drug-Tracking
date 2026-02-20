"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuthContext } from "@/components/AuthProvider";

export function PublicNav() {
  const { user } = useAuthContext();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => pathname === href;

  const baseLinkClasses =
    "relative text-xs font-medium transition-colors hover:text-emerald-300 sm:text-sm";

  return (
    <header className="mx-auto flex w-full max-w-6xl flex-col gap-3 py-4 px-4 md:flex-row md:items-center md:justify-between md:px-0">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/10 ring-1 ring-emerald-400/40">
            <span className="text-xs font-semibold text-emerald-300">PS</span>
          </div>
          <Link
            href="/"
            className="text-sm font-semibold tracking-tight text-emerald-300 sm:text-base"
          >
            Pharmaceutical Supply Chain
          </Link>
        </div>
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200 shadow-sm transition hover:border-emerald-400 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          <span className="mr-1 text-[10px] font-medium">
            {mobileOpen ? "Close" : "Menu"}
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="h-0.5 w-3 rounded bg-current" />
            <span className="h-0.5 w-3 rounded bg-current" />
          </span>
        </button>
      </div>

      <div className="flex items-center justify-between gap-4">
        <nav className="hidden items-center gap-6 text-slate-200 sm:flex">
          <Link
            href="/"
            className={`${baseLinkClasses} ${
              isActive("/") ? "text-emerald-300" : "text-slate-200"
            }`}
          >
            <span>Home</span>
            {isActive("/") && (
              <span className="absolute -bottom-1 left-0 right-0 h-0.5 rounded-full bg-emerald-400" />
            )}
          </Link>
          <Link
            href="/features"
            className={`${baseLinkClasses} ${
              isActive("/features") ? "text-emerald-300" : "text-slate-200"
            }`}
          >
            <span>Features</span>
            {isActive("/features") && (
              <span className="absolute -bottom-1 left-0 right-0 h-0.5 rounded-full bg-emerald-400" />
            )}
          </Link>
          <Link
            href="/about"
            className={`${baseLinkClasses} ${
              isActive("/about") ? "text-emerald-300" : "text-slate-200"
            }`}
          >
            <span>About</span>
            {isActive("/about") && (
              <span className="absolute -bottom-1 left-0 right-0 h-0.5 rounded-full bg-emerald-400" />
            )}
          </Link>
        </nav>

        <div className="flex flex-1 justify-end">
          {!user && (
            <nav className="hidden items-center gap-3 text-xs sm:flex sm:text-sm">
              <Link
                href="/login"
                className="rounded-full border border-slate-600/80 bg-slate-900/70 px-4 py-1.5 font-medium text-slate-100 shadow-sm transition hover:border-emerald-400 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-emerald-500 px-4 py-1.5 font-medium text-slate-950 shadow-md shadow-emerald-500/40 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                Register
              </Link>
            </nav>
          )}
        </div>
      </div>

      {mobileOpen && (
        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/95 p-3 text-xs shadow-lg shadow-slate-950/60 sm:hidden">
          <div className="flex flex-col gap-2">
            <Link
              href="/"
              className={`rounded-md px-3 py-2 font-medium ${
                isActive("/")
                  ? "bg-emerald-500/10 text-emerald-200"
                  : "text-slate-200 hover:bg-slate-800"
              }`}
            >
              Home
            </Link>
            <Link
              href="/features"
              className={`rounded-md px-3 py-2 font-medium ${
                isActive("/features")
                  ? "bg-emerald-500/10 text-emerald-200"
                  : "text-slate-200 hover:bg-slate-800"
              }`}
            >
              Features
            </Link>
            <Link
              href="/about"
              className={`rounded-md px-3 py-2 font-medium ${
                isActive("/about")
                  ? "bg-emerald-500/10 text-emerald-200"
                  : "text-slate-200 hover:bg-slate-800"
              }`}
            >
              About
            </Link>
          </div>

          {!user && (
            <div className="flex flex-col gap-2 border-t border-slate-800 pt-3">
              <Link
                href="/login"
                className="w-full rounded-full border border-slate-600/80 bg-slate-900/70 px-3 py-2 text-center text-xs font-medium text-slate-100 shadow-sm transition hover:border-emerald-400 hover:bg-slate-900"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="w-full rounded-full bg-emerald-500 px-3 py-2 text-center text-xs font-medium text-slate-950 shadow-md shadow-emerald-500/40 transition hover:bg-emerald-400"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
