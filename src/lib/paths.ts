import { CATEGORIES, type Entry, type Category } from "./schema";

export function entryPath(id: string): string {
  return `/eintrag/?id=${encodeURIComponent(id)}`;
}

export function categoriesFromParam(value: string | null): Category[] {
  return (value ?? "").split(",").filter((k): k is Category => (CATEGORIES as readonly string[]).includes(k));
}

export function filterByCategories(entries: Entry[], categories: Category[]): Entry[] {
  return categories.length ? entries.filter((e) => categories.includes(e.category)) : entries;
}

export function editorPath(slug: string): string {
  return `/bearbeiten/?kennung=${encodeURIComponent(slug)}`;
}

export function deviceCatalogEditorPath(key: string): string {
  return `/katalog/bearbeiten/?id=${encodeURIComponent(key)}`;
}
