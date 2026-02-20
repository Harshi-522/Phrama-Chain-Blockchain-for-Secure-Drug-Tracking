"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL } from "@/lib/config";
import { useAuthContext } from "@/components/AuthProvider";
import type { Order, OrderStatus } from "@/types/models";
import type { RawMaterial } from "@/types/models";
import { TopBar } from "@/components/TopBar";
import { StatusBadge } from "@/components/StatusBadge";

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  CREATED: "VERIFIED",
  VERIFIED: "DISPATCHED",
  DISPATCHED: "DELIVERED",
  DELIVERED: "COMPLETED",
  COMPLETED: null,
};

export default function SupplierDashboardPage() {
  const { user, token, loading } = useAuthContext();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [rmName, setRmName] = useState("");
  const [rmUnit, setRmUnit] = useState("");
  const [rmBusy, setRmBusy] = useState(false);
  const [rmError, setRmError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "SUPPLIER") {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!token || !user || user.role !== "SUPPLIER") return;

    const headers = { Authorization: `Bearer ${token}` };

    const load = async () => {
      const [ordersRes, rawRes] = await Promise.all([
        fetch(`${API_BASE_URL}/orders`, { headers }),
        fetch(`${API_BASE_URL}/raw-materials`, { headers }),
      ]);

      if (ordersRes.ok) {
        const data = (await ordersRes.json()) as { orders: Order[] };
        setOrders(data.orders);
      }

      if (rawRes.ok) {
        const data = (await rawRes.json()) as { rawMaterials: RawMaterial[] };
        setRawMaterials(data.rawMaterials);
      }
    };

    void load();
  }, [token, user]);

  const createRawMaterial = async () => {
    if (!token) return;
    setRmBusy(true);
    setRmError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/raw-materials`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: rmName, unit: rmUnit }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRmError(data.message || "Failed to create raw material");
        return;
      }
      const created = data.rawMaterial as RawMaterial;
      setRawMaterials((prev) => {
        const next = [...prev, created];
        next.sort((a, b) => a.name.localeCompare(b.name));
        return next;
      });
      setRmName("");
      setRmUnit("");
    } catch (err) {
      console.error(err);
    } finally {
      setRmBusy(false);
    }
  };

  const advanceStatus = async (order: Order) => {
    if (!token) return;
    if (order.stage !== "SUPPLIER") {
      return;
    }
    const next = NEXT_STATUS[order.status];
    if (!next) return;

    setBusyId(order._id);
    setActionError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/orders/${order._id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(data.message || "Failed to update status");
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o._id === order._id ? (data.order as Order) : o))
      );
    } catch (err) {
      console.error(err);
    } finally {
      setBusyId(null);
    }
  };

  const advanceStage = async (order: Order) => {
    if (!token) return;
    if (order.stage !== "SUPPLIER") return;
    if (order.status !== "COMPLETED") return;

    setBusyId(order._id);
    setActionError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/orders/${order._id}/stage`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(data.message || "Failed to advance stage");
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o._id === order._id ? (data.order as Order) : o))
      );
    } catch (err) {
      console.error(err);
    } finally {
      setBusyId(null);
    }
  };

  const relevantOrders = orders.filter((o) => o.stage === "SUPPLIER");

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <TopBar title="Supplier Dashboard" />
      <main className="mx-auto max-w-5xl p-6 text-xs">
        <section className="mb-6 rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 text-sm font-semibold">Raw Materials</h2>
          <p className="mb-3 text-[11px] text-zinc-600">
            Create raw materials here so manufacturers can place raw material
            orders.
          </p>
          {rmError && (
            <div className="mb-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700">
              {rmError}
            </div>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-[12rem]">
              <label className="mb-1 block text-[11px] font-medium">Name</label>
              <input
                className="w-full rounded border px-2 py-1 text-xs"
                value={rmName}
                onChange={(e) => setRmName(e.target.value)}
                placeholder="Lactose, Starch..."
              />
            </div>
            <div className="w-32">
              <label className="mb-1 block text-[11px] font-medium">Unit</label>
              <input
                className="w-full rounded border px-2 py-1 text-xs"
                value={rmUnit}
                onChange={(e) => setRmUnit(e.target.value)}
                placeholder="kg, liters..."
              />
            </div>
            <button
              type="button"
              onClick={createRawMaterial}
              disabled={rmBusy || !rmName.trim() || !rmUnit.trim()}
              className="rounded bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {rmBusy ? "Creating..." : "Create"}
            </button>
          </div>

          <div className="mt-3 text-xs overflow-x-auto md:overflow-visible">
            <table className="min-w-full table-fixed border text-left text-xs">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="border px-2 py-1">Name</th>
                  <th className="border px-2 py-1">Unit</th>
                </tr>
              </thead>
              <tbody>
                {rawMaterials.length === 0 && (
                  <tr>
                    <td
                      colSpan={2}
                      className="border px-2 py-3 text-center text-zinc-500"
                    >
                      No raw materials created yet.
                    </td>
                  </tr>
                )}
                {rawMaterials.map((rm) => (
                  <tr key={rm._id} className="odd:bg-white even:bg-zinc-50">
                    <td className="border px-2 py-1 break-words whitespace-normal">
                      {rm.name}
                    </td>
                    <td className="border px-2 py-1">{rm.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 text-sm font-semibold">Manufacturer Orders</h2>
          <p className="mb-2 text-[11px] text-zinc-600">
            Supplier can see manufacturer orders and update status as goods are
            verified, dispatched and delivered.
          </p>
          {actionError && (
            <div className="mb-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700">
              {actionError}
            </div>
          )}
          <div className="text-xs overflow-x-auto md:overflow-visible">
            <table className="min-w-full table-fixed border text-left text-xs">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="border px-2 py-1">ID</th>
                  <th className="border px-2 py-1">Item</th>
                  <th className="border px-2 py-1">Qty</th>
                  <th className="border px-2 py-1">Status</th>
                  <th className="border px-2 py-1">Action</th>
                </tr>
              </thead>
              <tbody>
                {relevantOrders.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="border px-2 py-3 text-center text-zinc-500"
                    >
                      No orders yet.
                    </td>
                  </tr>
                )}
                {relevantOrders.map((o) => {
                  const next = NEXT_STATUS[o.status];
                  const firstItem = o.items?.[0];
                  const itemName =
                    firstItem?.rawMaterialId?.name || firstItem?.tabletId?.name || "-";
                  const qty = (o.items ?? []).reduce(
                    (sum, it) => sum + (it.quantity || 0),
                    0
                  );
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
                      <td className="border px-2 py-1">{qty}</td>
                      <td className="border px-2 py-1">
                        <StatusBadge value={o.status} />
                      </td>
                      <td className="border px-2 py-1">
                        <div className="flex flex-wrap gap-2">
                          {next && (
                            <button
                              onClick={() => advanceStatus(o)}
                              disabled={busyId === o._id}
                              className="rounded bg-blue-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                            >
                              {busyId === o._id ? "Updating..." : `Mark ${next}`}
                            </button>
                          )}
                          {o.status === "COMPLETED" && (
                            <button
                              onClick={() => advanceStage(o)}
                              disabled={busyId === o._id}
                              className="rounded bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              {busyId === o._id ? "Forwarding..." : "Forward"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
