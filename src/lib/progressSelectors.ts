import type { CatalogEntry } from "./catalog";
import type { SavedProgress } from "./ipc";
export type ItemState = Pick<SavedProgress["items"][number], "id" | "acquired" | "quantity">;
export type ProgressFilters = { acts: string[]; status: string; query: string; spoilers: boolean };
/** Only evidenced numeric values are labelled; future values stay unknown. */
export function gameMode(value: number | null | undefined): "classic" | "steel" | "unknown" {
  return value === 0 ? "classic" : value === 1 ? "steel" : "unknown";
}
export function concealed(entry: CatalogEntry, state: ItemState | undefined, spoilers: boolean) {
  return entry.spoiler && !spoilers && state?.acquired !== "yes";
}
export function matchesFilters(entry: CatalogEntry, state: ItemState | undefined, filters: ProgressFilters) {
  if (!entry.acts.some(act => filters.acts.includes(act))) return false;
  if (filters.status !== "all" && (state?.acquired ?? "unknown") !== filters.status) return false;
  if (!filters.query.trim()) return true;
  if (concealed(entry, state, filters.spoilers)) return false;
  return `${entry.label} ${entry.section}`.toLowerCase().includes(filters.query.trim().toLowerCase());
}
export function formatPlayTime(seconds: number | null) {
  if (seconds === null) return "Unknown";
  return `${Math.floor(seconds / 3600).toLocaleString()}h ${Math.floor(seconds % 3600 / 60)}m`;
}

/** Alternatives stay visible but cannot be reported as required missing goals. */
export function unavailableAlternative(entry: CatalogEntry, entries: readonly CatalogEntry[], states: ReadonlyMap<string, ItemState>) {
  return !!entry.exclusiveGroup && states.get(entry.id)?.acquired !== "yes" && entries.some(other => other.id !== entry.id && other.exclusiveGroup === entry.exclusiveGroup && states.get(other.id)?.acquired === "yes");
}
export function goalCounts(entries: readonly CatalogEntry[], states: ReadonlyMap<string, ItemState>) {
  const groups = new Map<string, CatalogEntry[]>();
  for (const entry of entries.filter(entry => !entry.variantOf)) {
    const key = entry.exclusiveGroup ?? entry.id;
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  const result = { total: groups.size, yes: 0, no: 0, unknown: 0 };
  for (const group of groups.values()) {
    const facts = group.map(entry => states.get(entry.id)?.acquired ?? "unknown");
    result[facts.includes("yes") ? "yes" : facts.every(value => value === "no") ? "no" : "unknown"]++;
  }
  return result;
}
