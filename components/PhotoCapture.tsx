"use client";

import { useRef, useState } from "react";
import { fileToResizedBase64 } from "@/lib/image";
import type { DetectedItem } from "@/lib/types";

type Props = {
  mode: "inventory" | "ticket";
  label: string;
  icon: string;
  onItems: (items: DetectedItem[]) => void;
};

export default function PhotoCapture({ mode, label, icon, onItems }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setLoading(true);
    setError(null);
    try {
      const { base64, mimeType } = await fileToResizedBase64(file);
      const res = await fetch("/api/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64, mimeType, mode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error analizando la foto");
      if (!data.items?.length) {
        setError("No se ha detectado ningún producto en la foto");
        return;
      }
      onItems(data.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error analizando la foto");
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex-1">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
      />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={loading}
        className="w-full flex flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50 py-4 px-2 text-emerald-700 font-medium active:scale-95 transition disabled:opacity-60"
      >
        {loading ? (
          <>
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
            <span className="text-sm">Analizando con IA…</span>
          </>
        ) : (
          <>
            <span className="text-3xl leading-none">{icon}</span>
            <span className="text-sm text-center">{label}</span>
          </>
        )}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
