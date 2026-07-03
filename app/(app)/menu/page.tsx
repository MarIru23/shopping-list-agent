"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import type { InventoryItem, Menu, Recipe } from "@/lib/types";

function RecipeCard({
  recipe,
  onCooked,
  cooked,
}: {
  recipe: Recipe;
  onCooked: () => Promise<void>;
  cooked: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [cooking, setCooking] = useState(false);

  return (
    <div className="rounded-2xl bg-white border border-gray-100 shadow-sm overflow-hidden">
      <button onClick={() => setOpen((v) => !v)} className="w-full text-left p-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs uppercase tracking-wide text-emerald-600 font-semibold">
              {recipe.meal}
            </span>
            <h3 className="font-bold">{recipe.name}</h3>
          </div>
          <span className="text-gray-300">{open ? "▲" : "▼"}</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {recipe.ingredients.map((ing, i) => (
            <span
              key={i}
              className={`text-[11px] px-2 py-0.5 rounded-full ${
                ing.from_inventory
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-600"
              }`}
            >
              {ing.name}
              {!ing.from_inventory && " · falta"}
            </span>
          ))}
        </div>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3">
          <ul className="text-sm text-gray-600 space-y-1">
            {recipe.ingredients.map((ing, i) => (
              <li key={i}>
                • {ing.name}: {ing.quantity} {ing.unit}
              </li>
            ))}
          </ul>
          <ol className="text-sm space-y-1.5 list-decimal pl-5 text-gray-700">
            {recipe.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
          <button
            disabled={cooking || cooked}
            onClick={async () => {
              setCooking(true);
              try {
                await onCooked();
              } finally {
                setCooking(false);
              }
            }}
            className={`w-full rounded-xl py-3 font-semibold ${
              cooked
                ? "bg-gray-100 text-gray-400"
                : "bg-emerald-600 text-white disabled:opacity-60"
            }`}
          >
            {cooked
              ? "✓ Cocinado (inventario actualizado)"
              : cooking
              ? "Actualizando inventario…"
              : "🍳 Marcar como cocinado"}
          </button>
        </div>
      )}
    </div>
  );
}

function MenuInner() {
  const params = useSearchParams();
  const [menu, setMenu] = useState<Menu | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cookedRecipes, setCookedRecipes] = useState<Set<string>>(new Set());
  const [addedToList, setAddedToList] = useState(false);
  const autoRan = useRef(false);
  const supabase = getSupabase();

  const generate = useCallback(async () => {
    setLoading(true);
    setError(null);
    setMenu(null);
    setCookedRecipes(new Set());
    setAddedToList(false);
    try {
      const { data } = await supabase
        .from("inventory_items")
        .select("name, quantity, unit, expiry_date")
        .order("expiry_date", { ascending: true, nullsFirst: false });
      if (!data?.length) {
        setError("Tu inventario está vacío. Añade productos primero 🧊");
        return;
      }
      const res = await fetch("/api/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inventory: data }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Error generando el menú");
      setMenu(body.menu);
      const { data: userData } = await supabase.auth.getUser();
      await supabase.from("menus").insert({
        user_id: userData.user!.id,
        title: body.menu.title,
        content: body.menu,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error generando el menú");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    if (params.get("auto") === "1" && !autoRan.current) {
      autoRan.current = true;
      generate();
    }
  }, [params, generate]);

  const missingAll = menu
    ? [...new Set(menu.recipes.flatMap((r) => r.missing.map((m) => m.toLowerCase())))]
    : [];

  async function addMissingToList() {
    const { data: userData } = await supabase.auth.getUser();
    await supabase.from("shopping_items").insert(
      missingAll.map((name) => ({
        user_id: userData.user!.id,
        name,
        quantity: 1,
        unit: "ud",
        category: "otros",
      }))
    );
    setAddedToList(true);
  }

  // Descuenta del inventario los ingredientes usados; si algo llega a 0, sugiere comprarlo
  async function markCooked(recipe: Recipe) {
    const { data } = await supabase.from("inventory_items").select("*");
    const inventory = (data ?? []) as InventoryItem[];
    const { data: userData } = await supabase.auth.getUser();
    const depleted: InventoryItem[] = [];

    for (const ing of recipe.ingredients) {
      if (!ing.from_inventory) continue;
      const ingName = ing.name.toLowerCase();
      const match = inventory.find(
        (it) =>
          it.name.toLowerCase() === ingName ||
          it.name.toLowerCase().includes(ingName) ||
          ingName.includes(it.name.toLowerCase())
      );
      if (!match) continue;
      const sameUnit = match.unit.toLowerCase() === ing.unit.toLowerCase();
      const remaining = sameUnit ? match.quantity - ing.quantity : match.quantity - 1;
      if (remaining <= 0) {
        await supabase.from("inventory_items").delete().eq("id", match.id);
        depleted.push(match);
      } else {
        await supabase
          .from("inventory_items")
          .update({ quantity: Math.round(remaining * 100) / 100 })
          .eq("id", match.id);
      }
    }

    if (depleted.length > 0) {
      const names = depleted.map((d) => d.name).join(", ");
      if (confirm(`Se han agotado: ${names}. ¿Añadir a la lista de la compra?`)) {
        await supabase.from("shopping_items").insert(
          depleted.map((d) => ({
            user_id: userData.user!.id,
            name: d.name,
            quantity: 1,
            unit: d.unit,
            category: d.category,
          }))
        );
      }
    }

    setCookedRecipes((prev) => new Set(prev).add(recipe.name));
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">🍽️ Menú</h1>
        <p className="text-gray-500 text-sm">
          Recetas con lo que hay en tu cocina
        </p>
      </header>

      <button
        onClick={generate}
        disabled={loading}
        className="w-full rounded-2xl bg-emerald-600 text-white py-4 font-semibold text-lg shadow-md disabled:opacity-70 active:scale-[0.98] transition"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Pensando el menú… (puede tardar unos segundos)
          </span>
        ) : (
          "✨ Genera un menú con lo que tengo"
        )}
      </button>

      {error && (
        <p className="rounded-xl bg-red-50 text-red-600 text-sm p-3">{error}</p>
      )}

      {menu && (
        <div className="space-y-3">
          <h2 className="font-bold text-lg">{menu.title}</h2>
          {menu.recipes.map((recipe, i) => (
            <RecipeCard
              key={i}
              recipe={recipe}
              cooked={cookedRecipes.has(recipe.name)}
              onCooked={() => markCooked(recipe)}
            />
          ))}

          {missingAll.length > 0 && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
              <p className="text-sm font-medium text-amber-800 mb-2">
                Te falta: {missingAll.join(", ")}
              </p>
              <button
                onClick={addMissingToList}
                disabled={addedToList}
                className="w-full rounded-xl bg-amber-500 text-white py-2.5 font-semibold text-sm disabled:opacity-60"
              >
                {addedToList ? "✓ Añadido a la lista" : "🛒 Añadir faltantes a la lista"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense>
      <MenuInner />
    </Suspense>
  );
}
