"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL } from "@/lib/config";
import { useAuthContext } from "@/components/AuthProvider";
import type { Medicine, Order, OrderStatus } from "@/types/models";
import { TopBar } from "@/components/TopBar";
import { StatusBadge } from "@/components/StatusBadge";

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  CREATED: "VERIFIED",
  VERIFIED: "DISPATCHED",
  DISPATCHED: "DELIVERED",
  DELIVERED: "COMPLETED",
  COMPLETED: null,
};

export default function DistributorDashboardPage() {
  const { user, token, loading } = useAuthContext();
  const router = useRouter();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [selectedMedicineId, setSelectedMedicineId] = useState<string | "">("");
  const [orderQty, setOrderQty] = useState(1);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [transporter, setTransporter] = useState<Record<string, string>>({});
  const [pageError, setPageError] = useState<string | null>(null);
  const [placeOrderError, setPlaceOrderError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [distributionCostInput, setDistributionCostInput] = useState<
    Record<string, string>
  >({});
  const [savingCostId, setSavingCostId] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "DISTRIBUTOR") {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!token || !user || user.role !== "DISTRIBUTOR") return;

    const headers = { Authorization: `Bearer ${token}` };

    const load = async () => {
      setPageError(null);
      const [ordersRes, medsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/orders`, { headers }),
        fetch(`${API_BASE_URL}/medicines`, { headers }),
      ]);

      if (ordersRes.ok) {
        const data = (await ordersRes.json()) as { orders: Order[] };
        setOrders(data.orders);
      } else {
        const data = (await ordersRes.json().catch(() => ({}))) as {
          message?: string;
        };
        setOrders([]);
        setPageError(data.message || "Failed to load orders");
      }

      if (medsRes.ok) {
        const data = (await medsRes.json()) as { medicines: Medicine[] };
        setMedicines(data.medicines);
      } else {
        const data = (await medsRes.json().catch(() => ({}))) as {
          message?: string;
        };
        setMedicines([]);
        setPageError(data.message || "Failed to load tablets");
      }
    };

    void load();
  }, [token, user]);

  const placeWholesalerOrder = async () => {
    if (!token || !selectedMedicineId) return;
    setPlacingOrder(true);
    setPlaceOrderError(null);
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
        setPlaceOrderError(data.message || "Failed to place order");
        return;
      }
      setOrders((prev) => [data.order as Order, ...prev]);
      setSelectedMedicineId("");
      setOrderQty(1);
    } catch (err) {
      console.error(err);
    } finally {
      setPlacingOrder(false);
    }
  };

  const advanceStatus = async (order: Order) => {
    if (!token) return;
    if (order.stage !== "DISTRIBUTOR") {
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
    if (order.stage !== "DISTRIBUTOR") return;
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

  const incomingOrders = orders.filter((o) => o.stage === "DISTRIBUTOR");
  const outgoingOrders = orders.filter((o) => o.createdByRole === "DISTRIBUTOR");

  const saveDistributionCost = async (order: Order) => {
    if (!token) return;
    if (order.stage !== "DISTRIBUTOR") return;

    const raw = distributionCostInput[order._id];
    const numeric = Number(raw);
    if (!Number.isFinite(numeric) || numeric < 0) {
      return;
    }

    setSavingCostId(order._id);
    setActionError(null);
    try {
      const res = await fetch(
        `${API_BASE_URL}/orders/${order._id}/distribution-cost`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ distributionCost: numeric }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(data.message || "Failed to update distribution cost");
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o._id === order._id ? (data.order as Order) : o))
      );
    } catch (err) {
      console.error(err);
    } finally {
      setSavingCostId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <TopBar title="Distributor Dashboard" />
      <main className="mx-auto max-w-5xl p-6 text-xs">
        {pageError && (
          <div className="mb-6 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {pageError}
          </div>
        )}
        <section className="mb-6 rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 text-sm font-semibold">Send Tablets to Wholesaler</h2>
          {placeOrderError && (
            <div className="mb-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700">
              {placeOrderError}
            </div>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-[12rem]">
              <label className="mb-1 block text-[11px] font-medium">
                Tablet
              </label>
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
              onClick={placeWholesalerOrder}
              disabled={!selectedMedicineId || placingOrder}
              className="rounded bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {placingOrder ? "Placing..." : "Place Order"}
            </button>
          </div>
        </section>

        <section className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 text-sm font-semibold">Incoming Orders</h2>
          <p className="mb-2 text-[11px] text-zinc-600">
            Assign a transporter (dummy, not stored in the backend) and move
            orders through the dispatch/delivery pipeline.
          </p>
          {actionError && (
            <div className="mb-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700">
              {actionError}
            </div>
          )}
          <div className="overflow-x-auto rounded-md border border-zinc-200 text-xs">
            <table className="min-w-[1100px] w-full table-auto text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-700">
                <tr>
                  <th className="px-3 py-2 font-semibold">ID</th>
                  <th className="px-3 py-2 font-semibold">Item</th>
                  <th className="px-3 py-2 font-semibold">Created By</th>
                  <th className="px-3 py-2 font-semibold">Qty</th>
                  <th className="px-3 py-2 font-semibold">Mfg Cost</th>
                  <th className="px-3 py-2 font-semibold">Dist Cost</th>
                  <th className="px-3 py-2 font-semibold">Transporter</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {incomingOrders.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      className="border-t border-zinc-200 px-3 py-6 text-center text-zinc-500"
                    >
                      No orders yet.
                    </td>
                  </tr>
                )}
                {incomingOrders.map((o) => {
                  const nextStatus = NEXT_STATUS[o.status];
                  const firstItem = o.items?.[0];
                  const itemName =
                    firstItem?.tabletId?.name ||
                    firstItem?.rawMaterialId?.name ||
                    "-";
                  const qty = (o.items ?? []).reduce(
                    (sum, it) => sum + (it.quantity || 0),
                    0
                  );

                  return (
                    <tr
                      key={o._id}
                      className="odd:bg-white even:bg-zinc-50 border-t border-zinc-200"
                    >
                      <td
                        className="px-3 py-2 text-[10px] font-mono truncate max-w-[9rem]"
                        title={o._id}
                      >
                        {o._id}
                      </td>
                      <td className="px-3 py-2 break-words whitespace-normal">
                        {itemName}
                      </td>
                      <td className="px-3 py-2">{o.createdByRole}</td>
                      <td className="px-3 py-2">{qty}</td>
                      <td className="px-3 py-2">
                        {typeof firstItem?.tabletId?.manufacturingCost === "number"
                          ? firstItem.tabletId.manufacturingCost.toFixed(2)
                          : "-"}
                      </td>
                      <td className="px-3 py-2">
                        {o.stage === "DISTRIBUTOR" ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              className="w-20 rounded border px-1 py-0.5 text-[11px]"
                              value={
                                distributionCostInput[o._id] ??
                                (typeof o.distributionCost === "number"
                                  ? o.distributionCost.toString()
                                  : "")
                              }
                              onChange={(e) =>
                                setDistributionCostInput((prev) => ({
                                  ...prev,
                                  [o._id]: e.target.value,
                                }))
                              }
                            />
                            <button
                              type="button"
                              onClick={() => saveDistributionCost(o)}
                              disabled={savingCostId === o._id}
                              className="rounded bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              {savingCostId === o._id ? "Saving..." : "Set"}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-zinc-500">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <input
                          className="w-full rounded border px-2 py-1 text-[11px]"
                          placeholder="Assign transporter"
                          value={transporter[o._id] ?? ""}
                          onChange={(e) =>
                            setTransporter((prev) => ({
                              ...prev,
                              [o._id]: e.target.value,
                            }))
                          }
                        />
                      </td>
                      <td className="px-3 py-2">
                        <StatusBadge value={o.status} />
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-2">
                          {nextStatus && (
                            <button
                              onClick={() => advanceStatus(o)}
                              disabled={busyId === o._id}
                              className="rounded bg-blue-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                            >
                              {busyId === o._id ? "Updating..." : `Mark ${nextStatus}`}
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

        <section className="mt-6 rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 text-sm font-semibold">Orders you placed</h2>
          <div className="text-xs overflow-x-auto md:overflow-visible">
            <table className="min-w-full table-fixed border text-left text-xs">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="border px-2 py-1">ID</th>
                  <th className="border px-2 py-1">Item</th>
                  <th className="border px-2 py-1">Stage</th>
                  <th className="border px-2 py-1">Next</th>
                  <th className="border px-2 py-1">Qty</th>
                  <th className="border px-2 py-1">Status</th>
                </tr>
              </thead>
              <tbody>
                {outgoingOrders.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="border px-2 py-3 text-center text-zinc-500"
                    >
                      No orders yet.
                    </td>
                  </tr>
                )}
                {outgoingOrders.map((o) => (
                  <tr key={o._id} className="odd:bg-white even:bg-zinc-50">
                    <td
                      className="border px-2 py-1 text-[10px] font-mono truncate max-w-[9rem]"
                      title={o._id}
                    >
                      {o._id}
                    </td>
                    <td className="border px-2 py-1 break-words whitespace-normal">
                      {o.items?.[0]?.tabletId?.name || o.items?.[0]?.rawMaterialId?.name}
                    </td>
                    <td className="border px-2 py-1">{o.stage}</td>
                    <td className="border px-2 py-1">{o.toRole ?? "-"}</td>
                    <td className="border px-2 py-1">
                      {(o.items ?? []).reduce(
                        (sum, it) => sum + (it.quantity || 0),
                        0
                      )}
                    </td>
                    <td className="border px-2 py-1">
                      <StatusBadge value={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
