"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL } from "@/lib/config";
import { useAuthContext } from "@/components/AuthProvider";
import type { Medicine, Order } from "@/types/models";
import type { RawMaterial } from "@/types/models";
import { TopBar } from "@/components/TopBar";
import { StatusBadge } from "@/components/StatusBadge";

export default function ManufacturerDashboardPage() {
  const { user, token, loading } = useAuthContext();
  const router = useRouter();

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [medicineError, setMedicineError] = useState<string | null>(null);
  const [rawMaterialsError, setRawMaterialsError] = useState<string | null>(null);
  const [rawOrderError, setRawOrderError] = useState<string | null>(null);
  const [tabletOrderError, setTabletOrderError] = useState<string | null>(null);

  const [creating, setCreating] = useState(false);
  const [orderBusyId, setOrderBusyId] = useState<string | null>(null);

  const [medName, setMedName] = useState("");
  const [category, setCategory] = useState("");
  const [batchNumber, setBatchNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [manufacturingCost, setManufacturingCost] = useState("");
  const [isHarmful, setIsHarmful] = useState(false);

  const [selectedRawMaterialId, setSelectedRawMaterialId] = useState<string | "">("");
  const [rawQty, setRawQty] = useState(1);

  const [selectedTabletId, setSelectedTabletId] = useState<string | "">("");
  const [tabletQty, setTabletQty] = useState(1);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "MANUFACTURER") {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!token || !user || user.role !== "MANUFACTURER") return;

    const headers = { Authorization: `Bearer ${token}` };

    const load = async () => {
      const [medRes, rawRes, ordersRes] = await Promise.all([
        fetch(`${API_BASE_URL}/medicines`, { headers }),
        fetch(`${API_BASE_URL}/raw-materials`, { headers }),
        fetch(`${API_BASE_URL}/orders`, { headers }),
      ]);

      if (medRes.ok) {
        const data = (await medRes.json()) as { medicines: Medicine[] };
        setMedicines(data.medicines);
      }

      if (rawRes.ok) {
        const data = (await rawRes.json()) as { rawMaterials: RawMaterial[] };
        setRawMaterials(data.rawMaterials);
        setRawMaterialsError(null);
      } else {
        const data = (await rawRes.json().catch(() => ({}))) as { message?: string };
        setRawMaterials([]);
        setRawMaterialsError(data.message || "Failed to load raw materials");
      }

      if (ordersRes.ok) {
        const data = (await ordersRes.json()) as { orders: Order[] };
        setOrders(data.orders);
      }
    };

    void load();
  }, [token, user]);

  const createMedicine = async () => {
    if (!token) return;
    const parsedCost = Number(manufacturingCost);
    setCreating(true);
    setMedicineError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/medicines`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: medName,
          category,
          batchNumber,
          expiryDate,
          manufacturingCost:
            Number.isFinite(parsedCost) && parsedCost >= 0 ? parsedCost : 0,
          isHarmful,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMedicineError(data.message || "Failed to create medicine");
        return;
      }
      setMedicines((prev) => [...prev, data.medicine as Medicine]);
      setMedName("");
      setCategory("");
      setBatchNumber("");
      setExpiryDate("");
      setManufacturingCost("");
      setIsHarmful(false);
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const placeRawMaterialOrder = async () => {
    if (!token || !selectedRawMaterialId) return;
    setOrderBusyId("raw");
    setRawOrderError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderType: "RAW_MATERIAL",
          items: [{ rawMaterialId: selectedRawMaterialId, quantity: rawQty }],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRawOrderError(data.message || "Failed to place raw material order");
        return;
      }
      setOrders((prev) => [data.order as Order, ...prev]);
      setSelectedRawMaterialId("");
      setRawQty(1);
    } catch (err) {
      console.error(err);
    } finally {
      setOrderBusyId(null);
    }
  };

  const placeTabletShipment = async () => {
    if (!token || !selectedTabletId) return;
    setOrderBusyId("tab");
    setTabletOrderError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderType: "TABLET",
          items: [{ tabletId: selectedTabletId, quantity: tabletQty }],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTabletOrderError(data.message || "Failed to place tablet shipment");
        return;
      }
      setOrders((prev) => [data.order as Order, ...prev]);
      setSelectedTabletId("");
      setTabletQty(1);
    } catch (err) {
      console.error(err);
    } finally {
      setOrderBusyId(null);
    }
  };

  const manufacturerOrders = useMemo(
    () => orders.filter((o) => o.createdByRole === "MANUFACTURER"),
    [orders]
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <TopBar title="Manufacturer Dashboard" />
      <main className="mx-auto flex max-w-6xl flex-col gap-6 p-6 text-xs">
        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg bg-white p-4 shadow">
            <h2 className="mb-3 text-sm font-semibold">Create Medicine Batch</h2>
            {medicineError && (
              <div className="mb-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700">
                {medicineError}
              </div>
            )}
            <div className="space-y-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium">
                  Name
                </label>
                <input
                  className="w-full rounded border px-2 py-1 text-xs"
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium">
                  Category
                </label>
                <input
                  className="w-full rounded border px-2 py-1 text-xs"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium">
                  Batch Number
                </label>
                <input
                  className="w-full rounded border px-2 py-1 text-xs"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium">
                  Expiry Date
                </label>
                <input
                  type="date"
                  className="w-full rounded border px-2 py-1 text-xs"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium">
                  Manufacturing Cost (per unit)
                </label>
                <input
                  type="number"
                  min={0}
                  className="w-full rounded border px-2 py-1 text-xs"
                  value={manufacturingCost}
                  onChange={(e) => setManufacturingCost(e.target.value)}
                />
              </div>
              <label className="flex items-center gap-2 text-[11px] font-medium">
                <input
                  type="checkbox"
                  checked={isHarmful}
                  onChange={(e) => setIsHarmful(e.target.checked)}
                />
                Mark as harmful
              </label>
              <button
                onClick={createMedicine}
                disabled={creating}
                className="mt-2 rounded bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {creating ? "Creating..." : "Create Medicine"}
              </button>
            </div>
          </div>

          <div className="rounded-lg bg-white p-4 shadow">
            <h2 className="mb-3 text-sm font-semibold">Place Raw Material Order</h2>
            <p className="mb-2 text-[11px] text-zinc-600">
              Orders flow off-chain between roles but every status update will be
              hashed and anchored via a mock blockchain transaction.
            </p>
            {rawMaterialsError && (
              <div className="mb-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700">
                {rawMaterialsError}
              </div>
            )}
            {!rawMaterialsError && rawMaterials.length === 0 && (
              <div className="mb-2 rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] text-amber-800">
                No raw materials found. Ask a Supplier to create raw materials
                first.
              </div>
            )}
            <div className="space-y-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium">
                  Raw Material
                </label>
                <select
                  className="w-full rounded border px-2 py-1 text-xs"
                  value={selectedRawMaterialId}
                  onChange={(e) => setSelectedRawMaterialId(e.target.value)}
                >
                  <option value="">Select raw material</option>
                  {rawMaterials.map((rm) => (
                    <option key={rm._id} value={rm._id}>
                      {rm.name} ({rm.unit})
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
                  value={rawQty}
                  onChange={(e) => setRawQty(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
              <button
                onClick={placeRawMaterialOrder}
                disabled={!selectedRawMaterialId || orderBusyId === "raw"}
                className="mt-2 rounded bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {orderBusyId === "raw" ? "Placing..." : "Place Order"}
              </button>
              {rawOrderError && (
                <div className="mt-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700">
                  {rawOrderError}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 text-sm font-semibold">Send Tablets to Distributor</h2>
          {tabletOrderError && (
            <div className="mb-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700">
              {tabletOrderError}
            </div>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-[12rem]">
              <label className="mb-1 block text-[11px] font-medium">Tablet</label>
              <select
                className="w-full rounded border px-2 py-1 text-xs"
                value={selectedTabletId}
                onChange={(e) => setSelectedTabletId(e.target.value)}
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
                value={tabletQty}
                onChange={(e) =>
                  setTabletQty(Math.max(1, Number(e.target.value) || 1))
                }
              />
            </div>
            <button
              type="button"
              onClick={placeTabletShipment}
              disabled={!selectedTabletId || orderBusyId === "tab"}
              className="rounded bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {orderBusyId === "tab" ? "Sending..." : "Send"}
            </button>
          </div>
        </section>

        <section className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 text-sm font-semibold">Your Medicines</h2>
          <div className="text-xs overflow-x-auto md:overflow-visible">
            <table className="min-w-full table-fixed border text-left text-xs">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="border px-2 py-1">Name</th>
                  <th className="border px-2 py-1">Batch</th>
                  <th className="border px-2 py-1">Expiry</th>
                  <th className="border px-2 py-1">Mfg Cost</th>
                </tr>
              </thead>
              <tbody>
                {medicines.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="border px-2 py-3 text-center text-zinc-500"
                    >
                      No medicines created yet.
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
                    <td className="border px-2 py-1">
                      {new Date(m.expiryDate).toLocaleDateString()}
                    </td>
                    <td className="border px-2 py-1">
                      {typeof m.manufacturingCost === "number"
                        ? m.manufacturingCost.toFixed(2)
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-2 text-sm font-semibold">Orders you placed</h2>
          <div className="text-xs overflow-x-auto md:overflow-visible">
            <table className="min-w-full table-fixed border text-left text-xs">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="border px-2 py-1">ID</th>
                  <th className="border px-2 py-1">Type</th>
                  <th className="border px-2 py-1">Item</th>
                  <th className="border px-2 py-1">Stage</th>
                  <th className="border px-2 py-1">Qty</th>
                  <th className="border px-2 py-1">Status</th>
                  <th className="border px-2 py-1">Action</th>
                </tr>
              </thead>
              <tbody>
                {manufacturerOrders.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="border px-2 py-3 text-center text-zinc-500"
                    >
                      No orders yet.
                    </td>
                  </tr>
                )}
                {manufacturerOrders.map((o) => {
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
                      <td className="border px-2 py-1 text-[11px] text-zinc-500">
                        Status is managed by Supplier / Wholesaler / Distributor.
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
