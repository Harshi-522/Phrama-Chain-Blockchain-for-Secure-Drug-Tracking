"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL } from "@/lib/config";
import { useAuthContext } from "@/components/AuthProvider";
import type { Medicine, Order } from "@/types/models";
import type { VerificationResult } from "@/types/models";
import { TopBar } from "@/components/TopBar";
import { StatusBadge } from "@/components/StatusBadge";

export default function CustomerDashboardPage() {
  const { user, token, loading } = useAuthContext();
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [searching, setSearching] = useState(false);

  const [selectedMedicineId, setSelectedMedicineId] = useState("");
  const [orderQty, setOrderQty] = useState(1);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verification, setVerification] = useState<VerificationResult | null>(
    null
  );

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "CUSTOMER") {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!token || !user || user.role !== "CUSTOMER") return;

    const headers = { Authorization: `Bearer ${token}` };

    const loadOrders = async () => {
      const res = await fetch(`${API_BASE_URL}/orders`, { headers });
      if (res.ok) {
        const data = (await res.json()) as { orders: Order[] };
        setOrders(data.orders);
      }
    };
    void loadOrders();
  }, [token, user]);

  useEffect(() => {
    if (!token || !user || user.role !== "CUSTOMER") return;

    const loadMedicines = async () => {
      setSearching(true);
      try {
        const res = await fetch(`${API_BASE_URL}/medicines`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { medicines: Medicine[] };
          setMedicines(data.medicines);
        }
      } finally {
        setSearching(false);
      }
    };

    void loadMedicines();
  }, [token, user]);

  const searchMedicines = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSearching(true);
    try {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (category) params.set("category", category);
      const res = await fetch(`${API_BASE_URL}/medicines?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { medicines: Medicine[] };
        setMedicines(data.medicines);
      }
    } finally {
      setSearching(false);
    }
  };

  const verifyOrder = async (orderId: string) => {
    if (!token) return;
    setVerifyingId(orderId);
    try {
      const res = await fetch(
        `${API_BASE_URL}/supply-chain/verify/${orderId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        const data = (await res.json()) as VerificationResult;
        setVerification(data);
      }
    } finally {
      setVerifyingId(null);
    }
  };

  const placeOrder = async () => {
    if (!token || !selectedMedicineId) return;
    setPlacingOrder(true);
    setOrderError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderType: "TABLET",
          items: [{ tabletId: selectedMedicineId, quantity: orderQty }],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setOrderError(data.message || "Failed to place order");
        return;
      }
      setOrders((prev) => [data.order as Order, ...prev]);
      setSelectedMedicineId("");
      setOrderQty(1);
    } finally {
      setPlacingOrder(false);
    }
  };

  const customerOrders = orders.filter(
    (o) => o.stagePath?.includes("CUSTOMER")
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <TopBar title="Customer Dashboard" />
      <main className="mx-auto flex max-w-6xl flex-col gap-6 p-6 text-xs">
        <section className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 text-sm font-semibold">Search Medicines</h2>
          <p className="mb-2 text-[11px] text-zinc-600">
            Search safe medicines by name or category. The full movement of each
            order is hashed and can be verified for authenticity and tamper
            detection.
          </p>
          <form
            onSubmit={searchMedicines}
            className="mb-3 flex flex-wrap gap-2 text-xs"
          >
            <input
              className="min-w-0 flex-1 rounded border px-2 py-1"
              placeholder="Paracetamol, Amoxicillin..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <input
              className="min-w-0 flex-1 rounded border px-2 py-1"
              placeholder="Category (e.g. Antibiotic)"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
            <button
              type="submit"
              disabled={searching}
              className="rounded bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {searching ? "Searching..." : "Search"}
            </button>
          </form>
          <div className="text-xs overflow-x-auto md:overflow-visible">
            <table className="min-w-full table-fixed border text-left text-xs">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="border px-2 py-1">Name</th>
                  <th className="border px-2 py-1">Batch</th>
                  <th className="border px-2 py-1">Category</th>
                  <th className="border px-2 py-1">Expiry</th>
                </tr>
              </thead>
              <tbody>
                {medicines.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="border px-2 py-3 text-center text-zinc-500"
                    >
                      No medicines found. Try a different search.
                    </td>
                  </tr>
                )}
                {medicines.map((m) => (
                  <tr key={m._id} className="odd:bg-white even:bg-zinc-50">
                    <td className="border px-2 py-1 break-words whitespace-normal">
                      {m.name}
                    </td>
                    <td className="border px-2 py-1 break-words whitespace-normal">
                      {m.batchNumber}
                    </td>
                    <td className="border px-2 py-1 break-words whitespace-normal">
                      {m.category}
                    </td>
                    <td className="border px-2 py-1">
                      {new Date(m.expiryDate).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 text-sm font-semibold">Place an Order</h2>
          <p className="mb-2 text-[11px] text-zinc-600">
            Select a safe tablet and place an order. The order will be processed
            by Wholesaler and then forwarded back to Customer.
          </p>
          {orderError && (
            <div className="mb-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700">
              {orderError}
            </div>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-[12rem]">
              <label className="mb-1 block text-[11px] font-medium">Tablet</label>
              <select
                className="w-full rounded border px-2 py-1 text-xs"
                value={selectedMedicineId}
                onChange={(e) => setSelectedMedicineId(e.target.value)}
              >
                <option value="">Select tablet</option>
                {medicines.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.batchNumber})
                  </option>
                ))}
              </select>
            </div>
            <div className="w-24">
              <label className="mb-1 block text-[11px] font-medium">Qty</label>
              <input
                type="number"
                min={1}
                className="w-full rounded border px-2 py-1 text-xs"
                value={orderQty}
                onChange={(e) =>
                  setOrderQty(Math.max(1, Number(e.target.value) || 1))
                }
              />
            </div>
            <button
              type="button"
              onClick={placeOrder}
              disabled={!selectedMedicineId || placingOrder}
              className="rounded bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {placingOrder ? "Placing..." : "Place Order"}
            </button>
          </div>
        </section>

        <section className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 text-sm font-semibold">Your Orders</h2>
          <div className="text-xs overflow-x-auto md:overflow-visible">
            <table className="min-w-full table-fixed border text-left text-xs">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="border px-2 py-1">ID</th>
                  <th className="border px-2 py-1">Item</th>
                  <th className="border px-2 py-1">Stage</th>
                  <th className="border px-2 py-1">Status</th>
                  <th className="border px-2 py-1">Verify</th>
                </tr>
              </thead>
              <tbody>
                {customerOrders.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="border px-2 py-3 text-center text-zinc-500"
                    >
                      No orders yet.
                    </td>
                  </tr>
                )}
                {customerOrders.map((o) => {
                  const firstItem = o.items?.[0];
                  const itemName =
                    firstItem?.tabletId?.name || firstItem?.rawMaterialId?.name || "-";

                  return (
                    <tr key={o._id} className="odd:bg-white even:bg-zinc-50">
                      <td
                        className="border px-2 py-1 text-[10px] font-mono truncate max-w-[9rem]"
                        title={o._id}
                      >
                        {o._id}
                      </td>
                      <td className="border px-2 py-1 break-words whitespace-normal">
                        {itemName}
                      </td>
                      <td className="border px-2 py-1">{o.stage}</td>
                      <td className="border px-2 py-1">
                        <StatusBadge value={o.status} />
                      </td>
                      <td className="border px-2 py-1">
                        <button
                          onClick={() => verifyOrder(o._id)}
                          disabled={verifyingId === o._id}
                          className="rounded bg-blue-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                          {verifyingId === o._id
                            ? "Verifying..."
                            : "Verify Origin"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {verification && (
            <div className="mt-4 rounded border bg-zinc-50 p-3 text-xs">
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <p className="font-semibold">
                    Authenticity Check for Order {verification.order._id}
                  </p>
                  <p className="text-[11px] text-zinc-600">
                    Behind the scenes, the server recomputes a SHA-256 hash of
                    each off-chain event (status updates, role transitions) and
                    compares it to the hash that was previously anchored to a
                    mock blockchain transaction.
                  </p>
                </div>
                <StatusBadge
                  value={verification.hasTamperedEvents ? "TAMPERED" : "VALID"}
                />
              </div>
              <div className="overflow-x-auto md:overflow-visible">
                <table className="min-w-full table-fixed border text-left text-xs">
                  <thead className="bg-zinc-100">
                    <tr>
                      <th className="border px-2 py-1">Action</th>
                      <th className="border px-2 py-1">Timestamp</th>
                      <th className="border px-2 py-1">Integrity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {verification.events.map((ev) => (
                      <tr
                        key={ev._id}
                        className={ev.isTampered ? "bg-red-50" : ""}
                      >
                        <td className="border px-2 py-1">{ev.action}</td>
                        <td className="border px-2 py-1 text-[11px]">
                          {new Date(ev.timestamp).toLocaleString()}
                        </td>
                        <td className="border px-2 py-1">
                          <StatusBadge
                            value={ev.isTampered ? "TAMPERED" : "VALID"}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
