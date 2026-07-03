import { NextResponse } from "next/server";
import { extractItemsFromImage } from "@/lib/ai/gemini";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { image, mimeType, mode } = await req.json();
    if (!image || !mimeType || !["inventory", "ticket"].includes(mode)) {
      return NextResponse.json({ error: "Petición inválida" }, { status: 400 });
    }
    const items = await extractItemsFromImage(image, mimeType, mode);
    return NextResponse.json({ items });
  } catch (e) {
    console.error("[/api/vision]", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Error analizando la imagen" },
      { status: 500 }
    );
  }
}
