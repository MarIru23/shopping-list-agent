"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { daysToExpiry, type InventoryItem } from "@/lib/types";

export default function Dashboard() {
  const [inventoryCount, setInventoryCount] = useState<number | null>(null);
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [expiring, setExpiring] = useState<InventoryItem[]>([]);

  useEffect(() => {
    const supabase = getSupabase();
    supabase
      .from("inventory_items")
      .select("*", { count: "exact", head: true })
      .then(({ count }) => setInventoryCount(count ?? 0));
    supabase
      .from("shopping_items")
      .select("*", { count: "exact", head: true })
      .eq("is_checked", false)
      .then(({ count }) => setPendingCount(count ?? 0));
    supabase
      .from("inventory_items")
      .select("*")
      .not("expiry_date", "is", null)
      .order("expiry_date")
      .limit(20)
      .then(({ data }) => {
        const soon = (data ?? []).filter((i) => {
          const d = daysToExpiry(i.expiry_date);
          return d !== null && d <= 3;
        });
        setExpiring(soon as InventoryItem[]);
      });
  }, []);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">🥕 Despensa</h1>
        <p className="text-gray-500 text-sm">Resumen de tu cocina</p>
      </header>

      <div className="grid grid-cols-3 gap-3">
        <Link href="/inventory" className="rounded-2xl bg-white border border-gray-100 p-4 text-center shadow-sm">
          <div className="text-2xl font-bold text-emerald-600">
            {inventoryCount ?? "…"}
          </div>
          <div className="text-xs text-gray-500 mt-1">En inventario</div>
        </Link>
        <Link href="/inventory" className="rounded-2xl bg-white border border-gray-100 p-4 text-center shadow-sm">
          <div className={`text-2xl font-bold ${expiring.length ? "text-red-500" : "text-gray-800"}`}>
            {expiring.length}
          </div>
          <div className="text-xs text-gray-500 mt-1">Por caducar</div>
        </Link>
        <Link href="/shopping" className="rounded-2xl bg-white border border-gray-100 p-4 text-center shadow-sm">
          <div className="text-2xl font-bold text-amber-500">
            {pendingCount ?? "…"}
          </div>
          <div className="text-xs text-gray-500 mt-1">En la lista</div>
        </Link>
      </div>

      <Link
        href="/menu?auto=1"
        className="block rounded-2xl bg-emerald-600 text-white text-center py-4 px-4 font-semibold text-lg shadow-md active:scale-[0.98] transition"
      >
        ✨ Genera un menú con lo que tengo
      </Link>

      {expiring.length > 0 && (
        <section className="rounded-2xl bg-white border border-gray-100 p-4 shadow-sm">
          <h2 className="font-semibold mb-2 text-red-600">⚠️ Caducan pronto</h2>
          <ul className="space-y-2">
            {expiring.map((item) => {
              const d = daysToExpiry(item.expiry_date)!;
              return (
                <li key={item.id} className="flex justify-between text-sm">
                  <span className="capitalize">{item.name}</span>
                  <span className={d <= 0 ? "text-red-600 font-semibold" : "text-amber-600"}>
                    {d < 0 ? "caducado" : d === 0 ? "hoy" : d === 1 ? "mañana" : `en ${d} días`}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="grid grid-cols-2 gap-3">
        <Link
          href="/inventory?capture=photo"
          className="rounded-2xl bg-white border border-gray-100 p-4 text-center shadow-sm"
        >
          <div className="text-3xl">📸</div>
          <div className="text-sm font-medium mt-1">Foto de la nevera</div>
        </Link>
        <Link
          href="/inventory?capture=ticket"
          className="rounded-2xl bg-white border border-gray-100 p-4 text-center shadow-sm"
        >
          <div className="text-3xl">🧾</div>
          <div className="text-sm font-medium mt-1">Escanear ticket</div>
        </Link>
      </section>

      <button
        onClick={() => getSupabase().auth.signOut()}
        className="w-full text-center text-xs text-gray-400 py-2"
      >
        Cerrar sesión
      </button>
    </div>
  );
}
