"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL } from "@/lib/config";
import { useAuthContext } from "@/components/AuthProvider";
import type { Order, OrderStatus } from "@/types/models";
import { TopBar } from "@/components/TopBar";
import { StatusBadge } from "@/components/StatusBadge";

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  CREATED: "VERIFIED",
  VERIFIED: "DISPATCHED",
  DISPATCHED: "DELIVERED",
  DELIVERED: "COMPLETED",
  COMPLETED: null,
};

export default function WholesalerDashboardPage() {
  const { user, token, loading } = useAuthContext();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "WHOLESALER") {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!token || !user || user.role !== "WHOLESALER") return;

    const headers = { Authorization: `Bearer ${token}` };

    const load = async () => {
      setPageError(null);
      const res = await fetch(`${API_BASE_URL}/orders`, { headers });
      if (res.ok) {
        const data = (await res.json()) as { orders: Order[] };
        setOrders(data.orders);
      } else {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        setOrders([]);
        setPageError(data.message || "Failed to load orders");
      }
    };

    void load();
  }, [token, user]);

  const advanceStatus = async (order: Order) => {
    if (!token) return;
    if (order.stage !== "WHOLESALER") return;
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
    if (order.stage !== "WHOLESALER") return;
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

  const wholesalerOrders = orders.filter((o) => o.stage === "WHOLESALER");

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <TopBar title="Wholesaler Dashboard" />
      <main className="mx-auto max-w-5xl p-6 text-xs">
        <section className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 text-sm font-semibold">Incoming Orders</h2>
          <p className="mb-2 text-[11px] text-zinc-600">
            Wholesaler verifies, dispatches and delivers batches received in the
            pipeline, with each step hashed and auditable.
          </p>
          {pageError && (
            <div className="mb-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700">
              {pageError}
            </div>
          )}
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
                  <th className="border px-2 py-1">Created By</th>
                  <th className="border px-2 py-1">Qty</th>
                  <th className="border px-2 py-1">Status</th>
                  <th className="border px-2 py-1">Action</th>
                </tr>
              </thead>
              <tbody>
                {wholesalerOrders.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="border px-2 py-3 text-center text-zinc-500"
                    >
                      No orders yet.
                    </td>
                  </tr>
                )}
                {wholesalerOrders.map((o) => {
                  const next = NEXT_STATUS[o.status];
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
                      <td className="border px-2 py-1">{o.createdByRole}</td>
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
