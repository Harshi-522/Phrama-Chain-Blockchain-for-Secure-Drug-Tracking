import Link from "next/link";
import { PublicNav } from "@/components/PublicNav";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-slate-50 sm:py-10">
      <div className="mx-auto w-full max-w-6xl">
        <PublicNav />
        
        {/* Hero Section with Image */}
        <div className="mt-8 overflow-hidden rounded-2xl shadow-2xl">
          <div className="relative aspect-video w-full">
            <img
              src="/pharma.jpeg"
              alt="Pharmaceutical Supply Chain"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white sm:p-8">
              <h1 className="text-2xl font-bold sm:text-3xl md:text-4xl">Pharmaceutical Supply Chain Management</h1>
              <p className="mt-2 max-w-2xl text-slate-200 sm:text-lg">
                Secure, transparent, and efficient management of pharmaceutical products
              </p>
              <div className="mt-4 space-y-6 text-center">
                <span className="mx-auto inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 backdrop-blur">
                  Hybrid Web3 · Final Year Ready
                </span>
                <p className="mx-auto max-w-2xl text-sm text-slate-300 sm:text-base">
                  Blockchain-based traceability and anti-counterfeit system for
                  medicines, combining strict off-chain workflow with SHA-256 based
                  tamper-evident event logging.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-medium text-slate-950 shadow-md shadow-emerald-500/40 transition hover:-translate-y-0.5 hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    Login to Dashboard
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex items-center justify-center rounded-full border border-slate-600 bg-slate-950/40 px-5 py-2.5 text-sm font-medium text-slate-100 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:bg-slate-900/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    Create an Account
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* At a Glance Section */}
        <div className="mt-12">
          <h2 className="text-xl font-semibold text-white">At a glance</h2>
          <ul className="mt-3 space-y-3 text-xs text-slate-300 sm:text-sm">
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>
                <strong className="font-semibold">Strict workflow</strong> enforced
                in the backend, with role-aware dashboards on the frontend.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>
                <strong className="font-semibold">Immutable trail</strong> of
                supply chain events, each with a SHA-256 hash and mock
                transaction reference.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>
                <strong className="font-semibold">Responsive UI</strong> tuned for
                laptops, tablets, and phones—ideal for demos and viva.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </main>
  );
}
