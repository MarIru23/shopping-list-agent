"use client";

import { useState } from "react";
import type { DetectedItem } from "@/lib/types";

type Props = {
  initialItems: DetectedItem[];
  title: string;
  onSave: (items: DetectedItem[]) => Promise<void>;
  onCancel: () => void;
};

// El usuario revisa/edita lo que ha detectado la IA antes de guardarlo
export default function ItemReview({ initialItems, title, onSave, onCancel }: Props) {
  const [items, setItems] = useState<DetectedItem[]>(initialItems);
  const [saving, setSaving] = useState(false);

  function update(i: number, patch: Partial<DetectedItem>) {
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[85vh] flex flex-col">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-bold text-lg">{title}</h2>
          <p className="text-sm text-gray-500">
            Revisa y edita antes de guardar ({items.length} productos)
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.map((item, i) => (
            <div key={i} className="rounded-xl border border-gray-200 p-3 space-y-2">
              <div className="flex gap-2">
                <input
                  value={item.name}
                  onChange={(e) => update(i, { name: e.target.value })}
                  className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm"
                />
                <button
                  onClick={() => setItems((prev) => prev.filter((_, idx) => idx !== i))}
                  className="shrink-0 h-9 w-9 rounded-lg bg-red-50 text-red-600"
                  aria-label="Eliminar"
                >
                  ✕
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  value={item.quantity}
                  onChange={(e) => update(i, { quantity: Number(e.target.value) })}
                  className="w-20 rounded-lg border border-gray-200 px-2 py-2 text-sm"
                />
                <input
                  value={item.unit}
                  onChange={(e) => update(i, { unit: e.target.value })}
                  className="w-20 rounded-lg border border-gray-200 px-2 py-2 text-sm"
                />
                <input
                  type="date"
                  value={item.expiry_date ?? ""}
                  onChange={(e) => update(i, { expiry_date: e.target.value || null })}
                  className="flex-1 rounded-lg border border-gray-200 px-2 py-2 text-sm text-gray-600"
                />
              </div>
            </div>
          ))}
          {items.length === 0 && (
            <p className="text-center text-gray-400 py-6">Sin productos</p>
          )}
        </div>

        <div className="p-4 border-t border-gray-100 flex gap-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <button
            onClick={onCancel}
            className="flex-1 rounded-xl border border-gray-200 py-3 font-medium text-gray-600"
          >
            Cancelar
          </button>
          <button
            disabled={saving || items.length === 0}
            onClick={async () => {
              setSaving(true);
              try {
                await onSave(items);
              } finally {
                setSaving(false);
              }
            }}
            className="flex-1 rounded-xl bg-emerald-600 py-3 font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}
