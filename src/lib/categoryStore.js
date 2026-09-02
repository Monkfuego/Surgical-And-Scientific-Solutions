import { CATEGORIES, slugify } from "./categories";

export const CATEGORY_STORAGE_KEY = "sss_categories";

export function getCategories() {
  if (typeof window === "undefined") return CATEGORIES;
  try {
    const stored = localStorage.getItem(CATEGORY_STORAGE_KEY);
    if (!stored) {
      localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(CATEGORIES));
      return CATEGORIES;
    }
    const parsed = JSON.parse(stored);
    if (!localStorage.getItem("sss_categories_v2")) {
      localStorage.setItem("sss_categories_v2", "true");
      localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(CATEGORIES));
      return CATEGORIES;
    }
    return Array.isArray(parsed) && parsed.length ? parsed : CATEGORIES;
  } catch {
    return CATEGORIES;
  }
}

export function saveCategories(categories) {
  if (typeof window === "undefined") return;
  localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(categories));
  window.dispatchEvent(new Event("sss-categories-updated"));
}

export function normalizeCategory(category) {
  return {
    ...category,
    id: category.id || `cat-${Date.now()}`,
    name: String(category.name || "").trim(),
    slug: slugify(category.slug || category.name || ""),
    short: category.short || category.name,
    tagline: category.tagline || "Medical and healthcare supplies",
    description: category.description || "",
    subcategories: Array.isArray(category.subcategories) ? category.subcategories : [],
  };
}
