import { PublicNav } from "@/components/PublicNav";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-slate-50 sm:py-10">
      <div className="mx-auto w-full max-w-6xl">
        <PublicNav />
        <section className="mt-10 space-y-10">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300/80">
              About
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl md:text-4xl">
              Pharmaceutical Supply Chain Management Platform
            </h1>
            <p className="mt-4 text-sm text-slate-300 sm:text-base">
              This project is a hybrid Web3 solution designed for final‑year
              demonstrations and POCs around secure medicine distribution. It
              shows how blockchain principles such as immutability,
              traceability, and distributed trust can be applied without
              requiring a full public blockchain deployment.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-emerald-500/10">
              <h2 className="text-sm font-semibold text-emerald-300">
                Problem We Address
              </h2>
              <p className="mt-3 text-xs text-slate-300 sm:text-sm">
                Pharmaceutical supply chains are complex and global. Weak
                visibility and manual record keeping make it easier for
                counterfeit drugs to enter legitimate channels and harder for
                regulators to trace their origin.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-emerald-500/10">
              <h2 className="text-sm font-semibold text-emerald-300">
                Our Approach
              </h2>
              <p className="mt-3 text-xs text-slate-300 sm:text-sm">
                We enforce a strict, role-based workflow in the backend and
                record every operation as a hashed event. The result is a
                tamper-evident audit trail that can be validated independently
                while keeping infrastructure simple to deploy for college labs
                or small pilots.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-emerald-500/10">
              <h2 className="text-sm font-semibold text-emerald-300">
                Who Can Use It
              </h2>
              <p className="mt-3 text-xs text-slate-300 sm:text-sm">
                The system is tailored for students, mentors, and evaluators
                who want a realistic but manageable demonstration of
                blockchain-inspired pharma logistics. It can also serve as a
                starting point for startups and small distributors exploring
                digital track‑and‑trace.
              </p>
            </div>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-emerald-500/10">
              <h2 className="text-sm font-semibold text-white">
                Architecture Overview
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-slate-300 sm:text-sm">
                <li>
                  Modern frontend with responsive design for desktop, tablet,
                  and mobile presentations.
                </li>
                <li>
                  Backend API that enforces roles such as manufacturer,
                  distributor, wholesaler, and pharmacy.
                </li>
                <li>
                  Event log where each transaction stores a SHA‑256 hash and
                  reference ID, simulating on‑chain verification.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-emerald-500/10">
              <h2 className="text-sm font-semibold text-white">
                Learning Outcomes
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-slate-300 sm:text-sm">
                <li>
                  Understand how track‑and‑trace systems reduce counterfeit
                  risk.
                </li>
                <li>
                  See how hashing and append‑only logs bring
                  blockchain-style guarantees to traditional stacks.
                </li>
                <li>
                  Practice building a full‑stack, role-based application that is
                  ready to present in viva or demo sessions.
                </li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
