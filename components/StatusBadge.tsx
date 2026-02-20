"use client";

import type { OrderStatus } from "@/types/models";

interface Props {
  value: string;
}

const statusStyles: Record<string, string> = {
  CREATED: "bg-gray-100 text-gray-800 border-gray-300",
  VERIFIED: "bg-blue-100 text-blue-800 border-blue-300",
  DISPATCHED: "bg-amber-100 text-amber-800 border-amber-300",
  DELIVERED: "bg-emerald-100 text-emerald-800 border-emerald-300",
  COMPLETED: "bg-emerald-100 text-emerald-800 border-emerald-300",
  VERIFIED_OK: "bg-emerald-100 text-emerald-800 border-emerald-300",
  VALID: "bg-emerald-100 text-emerald-800 border-emerald-300",
  TAMPERED: "bg-red-100 text-red-800 border-red-300",
};

export function StatusBadge({ value }: Props) {
  const key = value.toUpperCase();
  const klass = statusStyles[key] ?? "bg-zinc-100 text-zinc-800 border-zinc-300";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${klass}`}
    >
      {value}
    </span>
  );
}

export type { OrderStatus };
