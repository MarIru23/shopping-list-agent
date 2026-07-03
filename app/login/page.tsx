"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(mode: "login" | "signup") {
    setLoading(true);
    setError(null);
    const supabase = getSupabase();
    const { error } =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (error) setError(error.message);
    else router.replace("/");
  }

  return (
    <div className="min-h-dvh bg-gray-50 flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-5xl mb-2">🥕</div>
          <h1 className="text-2xl font-bold">Despensa</h1>
          <p className="text-gray-500 text-sm">
            Tu cocina, tu lista y tu menú con IA
          </p>
        </div>
        <div className="space-y-3">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3"
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            disabled={loading || !email || !password}
            onClick={() => submit("login")}
            className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white disabled:opacity-60"
          >
            {loading ? "Un momento…" : "Entrar"}
          </button>
          <button
            disabled={loading || !email || !password}
            onClick={() => submit("signup")}
            className="w-full rounded-xl border border-emerald-600 py-3 font-semibold text-emerald-700 disabled:opacity-60"
          >
            Crear cuenta
          </button>
        </div>
      </div>
    </div>
  );
}
