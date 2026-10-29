import { catalog } from "./catalog";
import { atlasExpansion, roomAtlas, type AtlasMarker } from "./roomAtlas";

export const markerGroups = ["Points of interest", "Collectibles", "Items", "Equipment", "Enemies", "Quests", "Other"] as const;
type MarkerGroup = typeof markerGroups[number];
export type MarkerType = { id: string; label: string; group: MarkerGroup; legacyUnknown: boolean; aliases?: string[] };
const entries = new Map(catalog.entries.map(entry => [entry.id, entry]));
const catalogGroups: Record<string, MarkerGroup> = {
  "category.bellways": "Points of interest", "category.ventrica-stations": "Points of interest", "category.bellhome": "Points of interest",
  "category.abilities": "Equipment", "category.tools": "Equipment", "category.crests": "Equipment", "category.upgrades": "Equipment",
  "category.bosses": "Enemies", "category.hunter-s-journal": "Enemies", "category.unique-spawns": "Enemies",
  "category.tasks": "Quests", "category.keys": "Items", "category.mapping-supplies": "Items", "category.pale-oil": "Items", "category.craftmetals": "Items",
};
// These are marker-source identities, not acquisition rules. Unlinked types keep
// unknown collection state even when the source identifies their physical type.
const unlinkedTypes = {
  maps: { label: "Area maps", group: "Items" },
  rosaries: { label: "Rosary bundles", group: "Items" },
  shards: { label: "Shard pouches", group: "Items" },
  sockets: { label: "Crest socket unlockers", group: "Equipment" },
  flowers: { label: "Shell flowers", group: "Items" },
  bells: { label: "Bell shrines", group: "Points of interest" },
  keys: { label: "Keys", group: "Items" },
  oil: { label: "Pale Oil", group: "Items" },
  materium: { label: "Materium", group: "Items" },
  other: { label: "Other unlinked locations", group: "Other" },
} satisfies Record<string, { label: string; group: MarkerGroup }>;
type UnlinkedType = keyof typeof unlinkedTypes;
function unlinkedType(marker: AtlasMarker): UnlinkedType {
  const name = marker.id.slice(marker.id.indexOf("|") + 1);
  if (name.startsWith("Rosary_Set_")) return "rosaries";
  if (name.endsWith(" Map")) return "maps";
  if (name.startsWith("Bell_bellShrine")) return "bells";
  switch (name) {
    case "Shard Pouch": return "shards";
    case "Crest Socket Unlocker": return "sockets";
    case "Shell Flower": return "flowers";
    case "Simple Key": case "Ward Key": return "keys";
    case "Pale_Oil": return "oil";
    case "Materium": return "materium";
    default: return "other";
  }
}
export function markerTypeId(marker: AtlasMarker): string {
  if (marker.typeId) return marker.typeId;
  const entry = marker.itemId ? entries.get(marker.itemId) : undefined;
  return entry?.categoryId ?? `map-type.${unlinkedType(marker)}`;
}
const presentIds = new Set(roomAtlas.locations.map(markerTypeId));
const expandedTypes: MarkerType[] = atlasExpansion.types.map(type => ({ ...type, group: markerGroups.find(group => group === type.group) ?? "Other", legacyUnknown: ["map-type.maps", "map-type.rosaries", "map-type.shards", "map-type.bells", "map-type.keys"].includes(type.id) }));
const expandedIds = new Set(expandedTypes.map(type => type.id));
export const atlasMarkerTypes: MarkerType[] = [
  ...expandedTypes,
  ...[
  ...catalog.categories.map(category => ({ id: category.id, label: category.label, group: catalogGroups[category.id] ?? "Collectibles", legacyUnknown: false })),
  ...Object.entries(unlinkedTypes).map(([id, type]) => ({ id: `map-type.${id}`, ...type, legacyUnknown: true })),
].filter(type => !expandedIds.has(type.id)),
].filter(type => presentIds.has(type.id));
const typesById = new Map(atlasMarkerTypes.map(type => [type.id, type]));
// A legacy category can also be a current type (notably category.crests).
// Mark edited selections as exact IDs so keeping Crests does not re-enable Eva.
const explicitSelection = "category.explicit-types";
export function markerTypeEnabled(id: string, selection: readonly string[]): boolean {
  if (selection.length === 0 || selection.includes(id)) return true;
  if (selection.includes(explicitSelection)) return false;
  return typesById.get(id)?.aliases?.some(alias => selection.includes(alias)) === true
    || (selection.includes("category.unknown") && typesById.get(id)?.legacyUnknown === true);
}
export function markerTypeVisible(marker: AtlasMarker, selection: readonly string[]): boolean {
  return markerTypeEnabled(markerTypeId(marker), selection);
}
export function toggleMarkerType(id: string, selection: readonly string[]): string[] {
  return setMarkerTypesEnabled([id], selection, !markerTypeEnabled(id, selection));
}
export function setMarkerTypesEnabled(ids: readonly string[], selection: readonly string[], enabled: boolean): string[] {
  const targets = new Set(ids);
  const next = atlasMarkerTypes
    .filter(type => targets.has(type.id) ? enabled : markerTypeEnabled(type.id, selection))
    .map(type => type.id);
  return next.length ? [explicitSelection, ...next] : ["category.none"];
}
export function markerTypeCounts(markers: readonly AtlasMarker[]): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const marker of markers) {
    const id = markerTypeId(marker);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

/** Original text symbols distinguish location families without importing game icons. */
export function markerGlyph(marker: AtlasMarker): string {
  const id = markerTypeId(marker);
  if (id === "map-type.bench") return "▰";
  if (id === "category.bellways" || id === "category.ventrica-stations") return "↔";
  const group = typesById.get(id)?.group;
  return group === "Enemies" ? "!" : group === "Points of interest" ? "●" : group === "Quests" ? "◆" : group === "Other" ? "+" : "◇";
}
