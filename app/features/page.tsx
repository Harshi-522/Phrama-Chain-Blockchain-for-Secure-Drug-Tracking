import { PublicNav } from "@/components/PublicNav";

export default function FeaturesPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-slate-50 sm:py-10">
      <div className="mx-auto w-full max-w-6xl">
        <PublicNav />
        <section className="mt-10 grid gap-10 lg:grid-cols-[2fr,1.4fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300/80">
              Features
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl md:text-4xl">
              Secure & Transparent Pharmaceutical Supply Chain
            </h1>
            <p className="mt-4 max-w-2xl text-sm text-slate-300 sm:text-base">
              This platform provides an end-to-end, role-based workflow for moving
              medicines from manufacturer to patient. Each critical action is
              recorded as a hash-locked event, giving auditors and regulators a
              tamper-evident view of the supply chain.
            </p>

            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg shadow-emerald-500/10">
                <h2 className="text-sm font-semibold text-emerald-300">
                  Blockchain-style Traceability
                </h2>
                <p className="mt-2 text-xs text-slate-300 sm:text-sm">
                  Every batch movement (manufacture, shipment, receipt,
                  dispensing) is stored with a SHA-256 hash and reference ID.
                  This creates an immutable, time-ordered trail of events that
                  can be verified independently.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg shadow-emerald-500/10">
                <h2 className="text-sm font-semibold text-emerald-300">
                  Anti‑Counterfeit Protection
                </h2>
                <p className="mt-2 text-xs text-slate-300 sm:text-sm">
                  Product IDs and batch numbers are checked at each hop.
                  Mismatches and duplicate scans are flagged instantly so that
                  fake or diverted medicines can be isolated before reaching
                  pharmacies or patients.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg shadow-emerald-500/10">
                <h2 className="text-sm font-semibold text-emerald-300">
                  Real‑time Monitoring Dashboard
                </h2>
                <p className="mt-2 text-xs text-slate-300 sm:text-sm">
                  Role-based dashboards let admins, manufacturers, distributors,
                  and pharmacies see live status of consignments, pending
                  approvals, and anomalies across the network.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg shadow-emerald-500/10">
                <h2 className="text-sm font-semibold text-emerald-300">
                  Final‑Year Friendly Architecture
                </h2>
                <p className="mt-2 text-xs text-slate-300 sm:text-sm">
                  The system uses a hybrid Web3 design: strict off‑chain backend
                  logic plus on‑chain‑style hashing. This keeps the project easy
                  to deploy and present while still reflecting modern
                  blockchain-based supply chain concepts.
                </p>
              </div>
            </div>
          </div>

          <aside className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl shadow-emerald-500/15">
            <h2 className="text-sm font-semibold text-white">
              Typical Workflow
            </h2>
            <ol className="mt-3 space-y-3 text-xs text-slate-300 sm:text-sm">
              <li className="flex gap-2">
                <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] font-semibold text-emerald-200">
                  1
                </span>
                <span>
                  Manufacturer creates a batch, defines shelf life and attaches a
                  unique identifier for every unit.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] font-semibold text-emerald-200">
                  2
                </span>
                <span>
                  Wholesalers and distributors scan and confirm receipt; hashes
                  for each event are recorded with timestamps.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] font-semibold text-emerald-200">
                  3
                </span>
                <span>
                  Pharmacies verify product authenticity before dispensing,
                  closing the loop between factory and patient.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] font-semibold text-emerald-200">
                  4
                </span>
                <span>
                  Auditors can replay the event history and validate hashes to
                  detect tampering or missing links.
                </span>
              </li>
            </ol>
          </aside>
        </section>
      </div>
    </main>
  );
}
