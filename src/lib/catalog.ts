import source from "../content/catalog.json";
import { validateContentPack } from "./content";
import type { SavedProgress } from "./ipc";

export const catalog = validateContentPack(source, new Set());
export type CatalogEntry = typeof catalog.entries[number];
export const catalogSections = [...new Set(catalog.categories.map(category => category.section))];
export function entryState(entry: CatalogEntry, progress: SavedProgress | null) {
  return progress?.items.find(item => item.id === entry.id) ?? { id: entry.id, acquired: "unknown" as const, quantity: null };
}
