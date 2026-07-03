"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import type { ShoppingItem } from "@/lib/types";

export default function ShoppingPage() {
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [newName, setNewName] = useState("");
  const [storeMode, setStoreMode] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const supabase = getSupabase();

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("shopping_items")
      .select("*")
      .order("is_checked")
      .order("created_at", { ascending: false });
    setItems((data ?? []) as ShoppingItem[]);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  async function add() {
    if (!newName.trim()) return;
    const { data: userData } = await supabase.auth.getUser();
    await supabase.from("shopping_items").insert({
      user_id: userData.user!.id,
      name: newName.trim().toLowerCase(),
      quantity: 1,
      unit: "ud",
      category: "otros",
    });
    setNewName("");
    load();
  }

  async function toggle(item: ShoppingItem) {
    await supabase
      .from("shopping_items")
      .update({ is_checked: !item.is_checked })
      .eq("id", item.id);
    load();
  }

  async function remove(item: ShoppingItem) {
    await supabase.from("shopping_items").delete().eq("id", item.id);
    load();
  }

  // Los productos marcados como comprados pasan al inventario
  async function confirmPurchase() {
    const checked = items.filter((i) => i.is_checked);
    if (checked.length === 0) return;
    setConfirming(true);
    const { data: userData } = await supabase.auth.getUser();
    await supabase.from("inventory_items").insert(
      checked.map((i) => ({
        user_id: userData.user!.id,
        name: i.name,
        quantity: i.quantity,
        unit: i.unit,
        category: i.category,
      }))
    );
    await supabase
      .from("shopping_items")
      .delete()
      .in("id", checked.map((i) => i.id));
    setConfirming(false);
    setStoreMode(false);
    load();
  }

  const checkedCount = items.filter((i) => i.is_checked).length;

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">🛒 Lista</h1>
          <p className="text-gray-500 text-sm">{items.length} productos</p>
        </div>
        <button
          onClick={() => setStoreMode((v) => !v)}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${
            storeMode
              ? "bg-emerald-600 text-white"
              : "bg-white border border-gray-200 text-gray-600"
          }`}
        >
          {storeMode ? "🏪 Modo tienda ON" : "Modo tienda"}
        </button>
      </header>

      {!storeMode && (
        <div className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="Añadir a la lista…"
            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm"
          />
          <button onClick={add} className="rounded-xl bg-emerald-600 text-white px-5 font-semibold">
            +
          </button>
        </div>
      )}

      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id}>
            <button
              onClick={() => toggle(item)}
              className={`w-full flex items-center gap-3 rounded-xl border p-3 text-left shadow-sm transition ${
                storeMode ? "py-5" : ""
              } ${
                item.is_checked
                  ? "bg-emerald-50 border-emerald-200"
                  : "bg-white border-gray-100"
              }`}
            >
              <span
                className={`shrink-0 h-7 w-7 rounded-full border-2 flex items-center justify-center text-sm ${
                  item.is_checked
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : "border-gray-300 text-transparent"
                }`}
              >
                ✓
              </span>
              <span
                className={`flex-1 capitalize font-medium ${
                  item.is_checked ? "line-through text-gray-400" : ""
                } ${storeMode ? "text-lg" : ""}`}
              >
                {item.name}
              </span>
              <span className="text-xs text-gray-400">
                {item.quantity} {item.unit}
              </span>
              {!storeMode && (
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(item);
                  }}
                  className="text-red-400 px-2"
                >
                  ✕
                </span>
              )}
            </button>
          </li>
        ))}
        {items.length === 0 && (
          <li className="text-center text-gray-400 py-10 text-sm">
            Lista vacía. Añade productos o genera un menú 🍽️
          </li>
        )}
      </ul>

      {checkedCount > 0 && (
        <div className="fixed bottom-20 inset-x-0 px-4">
          <div className="max-w-md mx-auto">
            <button
              onClick={confirmPurchase}
              disabled={confirming}
              className="w-full rounded-2xl bg-emerald-600 text-white py-4 font-semibold text-lg shadow-lg disabled:opacity-60"
            >
              {confirming
                ? "Guardando…"
                : `✓ Confirmar compra (${checkedCount}) → inventario`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
