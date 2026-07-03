import type { DetectedItem } from "@/lib/types";

// Visión con Gemini: extrae productos de fotos de nevera/despensa o tickets.
const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

const ITEMS_SCHEMA = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      name: {
        type: "STRING",
        description:
          "Nombre del producto en español, genérico, singular y en minúscula (ej. 'tomate', 'leche')",
      },
      quantity: { type: "NUMBER", description: "Cantidad estimada" },
      unit: {
        type: "STRING",
        description: "Unidad: ud, g, kg, ml, l, paquete, lata, bote...",
      },
      category: {
        type: "STRING",
        description:
          "Una de: frutas y verduras | carne | pescado | lácteos | despensa | congelados | bebidas | otros",
      },
      expiry_date: {
        type: "STRING",
        description:
          "Fecha de caducidad YYYY-MM-DD solo si es visible en la imagen; si no, cadena vacía",
      },
    },
    required: ["name", "quantity", "unit", "category"],
  },
};

const PROMPTS: Record<"inventory" | "ticket", string> = {
  inventory:
    "Analiza esta foto de una nevera o despensa. Devuelve la lista de productos de alimentación que detectes, con cantidad estimada, unidad y categoría. Si ves una fecha de caducidad legible, inclúyela. Ignora todo lo que no sea comida o bebida. No inventes productos que no se vean con claridad razonable.",
  ticket:
    'Analiza esta foto de un ticket de supermercado. Extrae cada producto de alimentación comprado con su cantidad y unidad. Normaliza los nombres abreviados a nombres genéricos en español y minúscula (ej. "TOMATE RAMA 1KG" -> "tomate", 1, "kg"). Ignora líneas que no sean productos: totales, IVA, descuentos, bolsas, etc.',
};

export async function extractItemsFromImage(
  base64: string,
  mimeType: string,
  mode: "inventory" | "ticket"
): Promise<DetectedItem[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Falta GEMINI_API_KEY en .env.local");

  const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { inline_data: { mime_type: mimeType, data: base64 } },
            { text: PROMPTS[mode] },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: ITEMS_SCHEMA,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Error de Gemini (${res.status}): ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  const text: string | undefined = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini no devolvió contenido para la imagen");

  const items = JSON.parse(text) as DetectedItem[];
  return items.map((i) => ({
    ...i,
    name: i.name.trim().toLowerCase(),
    quantity: Number(i.quantity) || 1,
    expiry_date: i.expiry_date ? i.expiry_date : null,
  }));
}
