export type DetectedItem = {
  name: string;
  quantity: number;
  unit: string;
  category: string;
  expiry_date?: string | null;
};

export type InventoryItem = DetectedItem & {
  id: string;
  user_id: string;
  expiry_date: string | null;
  created_at: string;
};

export type ShoppingItem = {
  id: string;
  user_id: string;
  name: string;
  quantity: number;
  unit: string;
  category: string;
  is_checked: boolean;
};

export type RecipeIngredient = {
  name: string;
  quantity: number;
  unit: string;
  from_inventory: boolean;
};

export type Recipe = {
  name: string;
  meal: string;
  ingredients: RecipeIngredient[];
  missing: string[];
  steps: string[];
};

export type Menu = {
  title: string;
  recipes: Recipe[];
};

export const CATEGORIES = [
  "frutas y verduras",
  "carne",
  "pescado",
  "lácteos",
  "despensa",
  "congelados",
  "bebidas",
  "otros",
] as const;

export function daysToExpiry(expiry: string | null | undefined): number | null {
  if (!expiry) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(expiry).getTime() - today.getTime()) / 86400000);
}
