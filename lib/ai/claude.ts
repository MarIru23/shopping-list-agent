import Anthropic from "@anthropic-ai/sdk";
import type { DetectedItem, Menu } from "@/lib/types";

// Generación de menús con Claude Haiku 4.5 + structured outputs (JSON garantizado)
const client = new Anthropic(); // lee ANTHROPIC_API_KEY del entorno

const MENU_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    recipes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          meal: {
            type: "string",
            description: "comida | cena | desayuno",
          },
          ingredients: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                quantity: { type: "number" },
                unit: { type: "string" },
                from_inventory: { type: "boolean" },
              },
              required: ["name", "quantity", "unit", "from_inventory"],
              additionalProperties: false,
            },
          },
          missing: {
            type: "array",
            items: { type: "string" },
            description: "Ingredientes necesarios que NO están en el inventario",
          },
          steps: { type: "array", items: { type: "string" } },
        },
        required: ["name", "meal", "ingredients", "missing", "steps"],
        additionalProperties: false,
      },
    },
  },
  required: ["title", "recipes"],
  additionalProperties: false,
};

const SYSTEM = `Eres un chef doméstico práctico. Recibes el inventario de la cocina de un usuario y generas un menú del día (2 o 3 recetas: comida y cena, opcionalmente desayuno) usando principal y mayoritariamente los ingredientes disponibles.

Reglas:
- PRIORIZA los ingredientes que caducan antes: úsalos en las primeras recetas.
- Usa cantidades realistas y nunca consumas más cantidad de la disponible en el inventario.
- Para cada ingrediente marca from_inventory=true solo si está en el inventario; si una receta necesita algo que no está, márcalo from_inventory=false Y añádelo a "missing".
- Minimiza los ingredientes que falten. Sal, aceite y especias básicas se asumen disponibles y no cuentan como faltantes.
- Recetas sencillas de casa, pasos cortos y claros, todo en español.`;

export async function generateMenu(inventory: DetectedItem[]): Promise<Menu> {
  const today = new Date().toISOString().slice(0, 10);
  const inventoryText = inventory
    .map(
      (i) =>
        `- ${i.name}: ${i.quantity} ${i.unit}${
          i.expiry_date ? ` (caduca ${i.expiry_date})` : ""
        }`
    )
    .join("\n");

  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 4096,
    system: SYSTEM,
    output_config: {
      format: { type: "json_schema", schema: MENU_SCHEMA },
    },
    messages: [
      {
        role: "user",
        content: `Hoy es ${today}. Este es mi inventario:\n${inventoryText}\n\nGenera un menú para hoy con lo que tengo.`,
      },
    ],
  });

  const block = response.content.find((b) => b.type === "text");
  if (!block || block.type !== "text")
    throw new Error("Claude no devolvió contenido");
  return JSON.parse(block.text) as Menu;
}
