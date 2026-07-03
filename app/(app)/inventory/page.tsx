"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import PhotoCapture from "@/components/PhotoCapture";
import ItemReview from "@/components/ItemReview";
import { daysToExpiry, type DetectedItem, type InventoryItem } from "@/lib/types";

function ExpiryBadge({ expiry }: { expiry: string | null }) {
  const d = daysToExpiry(expiry);
  if (d === null) return null;
  if (d > 7) return null;
  const cls =
    d <= 3 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700";
  const label = d < 0 ? "caducado" : d === 0 ? "caduca hoy" : d === 1 ? "mañana" : `${d} días`;
  return <span className={`text-[11px] px-2 py-0.5 rounded-full ${cls}`}>{label}</span>;
}

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [review, setReview] = useState<DetectedItem[] | null>(null);
  const [newName, setNewName] = useState("");
  const supabase = getSupabase();

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("inventory_items")
      .select("*")
      .order("expiry_date", { ascending: true, nullsFirst: false })
      .order("name");
    setItems((data ?? []) as InventoryItem[]);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveDetected(detected: DetectedItem[]) {
    const { data: userData } = await supabase.auth.getUser();
    const rows = detected.map((d) => ({ ...d, user_id: userData.user!.id }));
    const { error } = await supabase.from("inventory_items").insert(rows);
    if (error) alert(error.message);
    setReview(null);
    load();
  }

  async function addManual() {
    if (!newName.trim()) return;
    const { data: userData } = await supabase.auth.getUser();
    await supabase.from("inventory_items").insert({
      user_id: userData.user!.id,
      name: newName.trim().toLowerCase(),
      quantity: 1,
      unit: "ud",
      category: "otros",
    });
    setNewName("");
    load();
  }

  async function changeQty(item: InventoryItem, delta: number) {
    const qty = Math.round((item.quantity + delta) * 100) / 100;
    if (qty <= 0) {
      await supabase.from("inventory_items").delete().eq("id", item.id);
      if (confirm(`"${item.name}" se ha agotado. ¿Añadir a la lista de la compra?`)) {
        const { data: userData } = await supabase.auth.getUser();
        await supabase.from("shopping_items").insert({
          user_id: userData.user!.id,
          name: item.name,
          quantity: 1,
          unit: item.unit,
          category: item.category,
        });
      }
    } else {
      await supabase.from("inventory_items").update({ quantity: qty }).eq("id", item.id);
    }
    load();
  }

  async function remove(item: InventoryItem) {
    await supabase.from("inventory_items").delete().eq("id", item.id);
    load();
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">🧊 Inventario</h1>
        <p className="text-gray-500 text-sm">{items.length} productos en tu cocina</p>
      </header>

      <div className="flex gap-3">
        <PhotoCapture
          mode="inventory"
          icon="📸"
          label="Foto nevera / despensa"
          onItems={setReview}
        />
        <PhotoCapture
          mode="ticket"
          icon="🧾"
          label="Escanear ticket"
          onItems={setReview}
        />
      </div>

      <div className="flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addManual()}
          placeholder="Añadir producto a mano…"
          className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm"
        />
        <button
          onClick={addManual}
          className="rounded-xl bg-emerald-600 text-white px-5 font-semibold"
        >
          +
        </button>
      </div>

      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-3 rounded-xl bg-white border border-gray-100 p-3 shadow-sm"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium capitalize truncate">{item.name}</span>
                <ExpiryBadge expiry={item.expiry_date} />
              </div>
              <div className="text-xs text-gray-400">
                {item.quantity} {item.unit} · {item.category}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => changeQty(item, -1)}
                className="h-9 w-9 rounded-lg bg-gray-100 text-lg font-bold text-gray-600"
              >
                −
              </button>
              <button
                onClick={() => changeQty(item, 1)}
                className="h-9 w-9 rounded-lg bg-gray-100 text-lg font-bold text-gray-600"
              >
                +
              </button>
              <button
                onClick={() => remove(item)}
                className="h-9 w-9 rounded-lg bg-red-50 text-red-500 ml-1"
              >
                🗑
              </button>
            </div>
          </li>
        ))}
        {items.length === 0 && (
          <li className="text-center text-gray-400 py-10 text-sm">
            Tu inventario está vacío.
            <br />
            Haz una foto a tu nevera para empezar 📸
          </li>
        )}
      </ul>

      {review && (
        <ItemReview
          initialItems={review}
          title="Productos detectados"
          onSave={saveDetected}
          onCancel={() => setReview(null)}
        />
      )}
    </div>
  );
}
