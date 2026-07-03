import { NextResponse } from "next/server";
import { generateMenu } from "@/lib/ai/claude";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { inventory } = await req.json();
    if (!Array.isArray(inventory) || inventory.length === 0) {
      return NextResponse.json(
        { error: "El inventario está vacío. Añade productos primero." },
        { status: 400 }
      );
    }
    const menu = await generateMenu(inventory);
    return NextResponse.json({ menu });
  } catch (e) {
    console.error("[/api/menu]", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Error generando el menú" },
      { status: 500 }
    );
  }
}
