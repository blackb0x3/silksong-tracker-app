import { catalog } from "./catalog";

const itemNames = new Map(catalog.entries.map(entry => [entry.id, entry.label.toLowerCase()]));

/** Atlas text search describes map items, never their scene/group metadata. */
export function matchesAtlasItemSearch(marker: { label: string; itemId: string | null }, query: string): boolean {
  const text = query.trim().toLowerCase();
  return !text || marker.label.toLowerCase().includes(text)
    || (marker.itemId !== null && itemNames.get(marker.itemId)?.includes(text) === true);
}
