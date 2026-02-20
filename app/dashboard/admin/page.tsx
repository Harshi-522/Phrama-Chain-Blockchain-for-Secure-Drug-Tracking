"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL } from "@/lib/config";
import { useAuthContext } from "@/components/AuthProvider";
import type { AuthUser, UserRole } from "@/types/auth";
import type { Order, VerificationResult } from "@/types/models";
import { TopBar } from "@/components/TopBar";
import { StatusBadge } from "@/components/StatusBadge";

interface PendingUser extends AuthUser {
  _id: string;
}

export default function AdminDashboardPage() {
  const { user, token, loading } = useAuthContext();
  const router = useRouter();
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderVerification, setSelectedOrderVerification] =
    useState<VerificationResult | null>(null);
  const [roleFilter, setRoleFilter] = useState<UserRole | "ALL">("ALL");
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [loadingVerification, setLoadingVerification] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "ADMIN") {
      router.replace("/dashboard");
      return;
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!token || !user || user.role !== "ADMIN") return;

    const headers = { Authorization: `Bearer ${token}` };

    const fetchData = async () => {
      const [usersRes, ordersRes] = await Promise.all([
        fetch(`${API_BASE_URL}/admin/pending-users`, { headers }),
        fetch(`${API_BASE_URL}/admin/orders`, { headers }),
      ]);

      if (usersRes.ok) {
        const data = (await usersRes.json()) as { users: PendingUser[] };
        setPendingUsers(data.users);
      }
      if (ordersRes.ok) {
        const data = (await ordersRes.json()) as { orders: Order[] };
        setOrders(data.orders);
      }
    };

    void fetchData();
  }, [token, user]);

  const approveUser = async (id: string) => {
    if (!token) return;
    setBusyUserId(id);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/users/${id}/approve`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setPendingUsers((prev) => prev.filter((u) => u._id !== id));
      }
    } finally {
      setBusyUserId(null);
    }
  };

  const verifyOrder = async (orderId: string) => {
    if (!token) return;
    setLoadingVerification(orderId);
    try {
      const res = await fetch(
        `${API_BASE_URL}/supply-chain/verify/${orderId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        const data = (await res.json()) as VerificationResult;
        setSelectedOrderVerification(data);
      }
    } finally {
      setLoadingVerification(null);
    }
  };

  const filteredUsers =
    roleFilter === "ALL"
      ? pendingUsers
      : pendingUsers.filter((u) => u.role === roleFilter);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <TopBar title="Admin Dashboard" />
      <main className="mx-auto flex max-w-6xl flex-col gap-6 p-6">
        <section className="rounded-lg bg-white p-4 shadow">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Pending User Approvals</h2>
            <select
              className="rounded border px-2 py-1 text-xs"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as any)}
            >
              <option value="ALL">All roles</option>
              <option value="CUSTOMER">Customers</option>
              <option value="SUPPLIER">Suppliers</option>
              <option value="MANUFACTURER">Manufacturers</option>
              <option value="WHOLESALER">Wholesalers</option>
              <option value="DISTRIBUTOR">Distributors</option>
              <option value="ADMIN">Admins</option>
            </select>
          </div>
          <div className="text-xs overflow-x-auto md:overflow-visible">
            <table className="min-w-full table-fixed border text-left">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="border px-2 py-1">Name</th>
                  <th className="border px-2 py-1">Email</th>
                  <th className="border px-2 py-1">Role</th>
                  <th className="border px-2 py-1">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="border px-2 py-3 text-center text-zinc-500"
                    >
                      No pending users.
                    </td>
                  </tr>
                )}
                {filteredUsers.map((u) => (
                  <tr key={u._id} className="odd:bg-white even:bg-zinc-50">
                    <td className="border px-2 py-1 break-words whitespace-normal">
                      {u.name}
                    </td>
                    <td className="border px-2 py-1 break-words whitespace-normal">
                      {u.email}
                    </td>
                    <td className="border px-2 py-1">{u.role}</td>
                    <td className="border px-2 py-1">
                      <button
                        onClick={() => approveUser(u._id)}
                        disabled={busyUserId === u._id}
                        className="rounded bg-emerald-600 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {busyUserId === u._id ? "Approving..." : "Approve"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-3 text-sm font-semibold">All Orders</h2>
          <div className="text-xs overflow-x-auto md:overflow-visible">
            <table className="min-w-full table-fixed border text-left">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="border px-2 py-1">ID</th>
                  <th className="border px-2 py-1">Type</th>
                  <th className="border px-2 py-1">Item</th>
                  <th className="border px-2 py-1">Stage</th>
                  <th className="border px-2 py-1">Qty</th>
                  <th className="border px-2 py-1">Status</th>
                  <th className="border px-2 py-1">Verify</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="border px-2 py-3 text-center text-zinc-500"
                    >
                      No orders yet.
                    </td>
                  </tr>
                )}
                {orders.map((o) => {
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
                      <td className="border px-2 py-1">{o.orderType}</td>
                      <td className="border px-2 py-1 break-words whitespace-normal">
                        {itemName}
                      </td>
                      <td className="border px-2 py-1">{o.stage}</td>
                      <td className="border px-2 py-1">{qty}</td>
                      <td className="border px-2 py-1">
                        <StatusBadge value={o.status} />
                      </td>
                      <td className="border px-2 py-1">
                        <button
                          onClick={() => verifyOrder(o._id)}
                          disabled={loadingVerification === o._id}
                          className="rounded bg-blue-600 px-2 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                          {loadingVerification === o._id
                            ? "Verifying..."
                            : "Verify"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {selectedOrderVerification && (
            <div className="mt-4 rounded border bg-zinc-50 p-3 text-xs">
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <p className="font-semibold">
                    Verification Result for Order {selectedOrderVerification.order._id}
                  </p>
                  <p className="text-[11px] text-zinc-600">
                    Each event was re-hashed server-side with SHA-256 and compared
                    against the stored hash linked to its mock blockchain
                    transaction. Any mismatch is marked as tampered.
                  </p>
                </div>
                <StatusBadge
                  value={
                    selectedOrderVerification.hasTamperedEvents
                      ? "TAMPERED"
                      : "VALID"
                  }
                />
              </div>
              <div className="overflow-x-auto md:overflow-visible">
                <table className="min-w-full table-fixed border text-left text-xs">
                  <thead className="bg-zinc-100">
                    <tr>
                      <th className="border px-2 py-1">Action</th>
                      <th className="border px-2 py-1">Timestamp</th>
                      <th className="border px-2 py-1">Data Hash</th>
                      <th className="border px-2 py-1">Blockchain Tx</th>
                      <th className="border px-2 py-1">Contract</th>
                      <th className="border px-2 py-1">Integrity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrderVerification.events.map((ev) => (
                      <tr
                        key={ev._id}
                        className={ev.isTampered ? "bg-red-50" : ""}
                      >
                        <td className="border px-2 py-1 break-words whitespace-normal">
                          {ev.action}
                        </td>
                        <td className="border px-2 py-1 text-[11px]">
                          {new Date(ev.timestamp).toLocaleString()}
                        </td>
                        <td
                          className="border px-2 py-1 text-[10px] font-mono break-all leading-tight whitespace-normal"
                          title={ev.dataHash}
                        >
                          {ev.dataHash}
                        </td>
                        <td
                          className="border px-2 py-1 text-[10px] font-mono break-all leading-tight whitespace-normal"
                          title={ev.blockchainTransactionHash}
                        >
                          {ev.blockchainTransactionHash}
                        </td>
                        <td
                          className="border px-2 py-1 text-[10px] font-mono break-all leading-tight whitespace-normal"
                          title={ev.smartContractAddress}
                        >
                          {ev.smartContractAddress}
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
