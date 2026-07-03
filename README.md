# 🥕 Despensa

Lista de la compra inteligente, mobile-first: inventario de cocina por foto, escaneo de tickets, alertas de caducidad y menús generados con IA usando lo que tienes.

**Stack:** Next.js (App Router, TS) · Supabase (DB + Auth) · Tailwind · Gemini 2.5 Flash (visión) · Claude Haiku 4.5 (menús, con structured outputs).

## Setup (5 min)

1. **Supabase**
   - Crea un proyecto en [supabase.com](https://supabase.com).
   - SQL Editor → pega y ejecuta `supabase/schema.sql` (tablas + RLS).
   - **Authentication → Sign In / Providers → Email**: desactiva "Confirm email" (para la demo).

2. **Variables de entorno**

   ```bash
   cp .env.local.example .env.local
   ```

   Rellena:
   - `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` → Supabase Settings → API
   - `GEMINI_API_KEY` → [aistudio.google.com](https://aistudio.google.com/apikey)
   - `ANTHROPIC_API_KEY` → [console.anthropic.com](https://console.anthropic.com)

3. **Arrancar**

   ```bash
   npm install
   npm run dev
   ```

   Abre http://localhost:3000 (o desde el móvil en la misma red: `http://<tu-ip>:3000`). Crea una cuenta y listo.

## Flujo principal

📸 Foto de la nevera → Gemini detecta productos → revisas/editas → inventario → ✨ Claude Haiku genera el menú priorizando lo que caduca → añades faltantes a la lista → 🏪 modo tienda para marcar comprados → confirmar compra los mete al inventario → 🍳 marcar como cocinado descuenta ingredientes y sugiere reponer lo agotado.

## Estructura

```
app/
  (app)/              # zona autenticada con tabs inferiores
    page.tsx          # dashboard: resumen + caducidades + acceso rápido
    inventory/        # inventario: foto nevera, ticket, CRUD, alertas
    shopping/         # lista de la compra + modo tienda
    menu/             # generación de menú con IA + cocinado
  login/              # auth email/contraseña
  api/
    vision/route.ts   # Gemini: foto nevera/despensa y ticket → items JSON
    menu/route.ts     # Claude Haiku: inventario → menú JSON
components/           # TabBar, PhotoCapture, ItemReview
lib/
  ai/gemini.ts        # visión (prompts + schema de respuesta)
  ai/claude.ts        # menús (prompt + structured output)
  supabase.ts, types.ts, image.ts
supabase/schema.sql   # tablas + políticas RLS
```
