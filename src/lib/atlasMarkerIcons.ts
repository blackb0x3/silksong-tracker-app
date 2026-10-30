import { markerTypeId } from "./atlasMarkerTypes";
import type { AtlasMarker } from "./roomAtlas";

/** Original MIT artwork, bundled by Vite. Never download marker art at runtime. */
const labels = {
  location: "Location", mask: "Mask shard", spool: "Spool fragment", locket: "Memory locket",
  metal: "Craftmetal", oil: "Pale Oil", flea: "Lost flea", needle: "Needle", pouch: "Tool pouch",
  kit: "Crafting kit", heart: "Heart", melody: "Melody", weapon: "Offensive tool",
  shield: "Defensive tool", charm: "Utility tool", crest: "Crest", skill: "Silk skill",
  wings: "Ability", flower: "Flower", bell: "Bell", bench: "Bench", ventrica: "Ventrica",
  boss: "Boss", fight: "Arena", shop: "Vendor", map: "Map", wish: "Wishwall",
  quest: "Quest", person: "Person", gift: "Gift", scroll: "Scroll", effigy: "Effigy",
  harp: "Harp", cylinder: "Cylinder", egg: "Egg", berries: "Mossberries", silkeater: "Silkeater",
  home: "Bellhome", void: "Void mass", cache: "Cache", "shard-pouch": "Shard pouch",
  wall: "Breakable wall", arrow: "Shortcut", lever: "Lever", gate: "Gate", lock: "Lock",
  web: "Silk barrier", rosary: "Rosaries", key: "Key", cocoon: "Silk cocoon", lift: "Lift",
  eye: "Hidden corner", journal: "Journal enemy",
} as const;
export type AtlasIconId = keyof typeof labels;
export type AtlasMarkerIcon = { id: AtlasIconId; src: string; label: string };
const files = import.meta.glob<string>("../assets/atlas-icons/*.svg", {
  eager: true, query: "?url", import: "default",
});
function asset(name: string): string {
  const url = files[`../assets/atlas-icons/${name}.svg`];
  if (!url) throw new Error("Missing bundled atlas icon");
  return url;
}

const icons = new Map<AtlasIconId, AtlasMarkerIcon>(
  Object.entries(labels).map(([id, label]) => {
    // Object keys are checked against the closed registry before constructing its type.
    const key = iconId(id);
    return [key, { id: key, src: asset(key), label }];
  }),
);
function iconId(value: string): AtlasIconId {
  if (!Object.hasOwn(labels, value)) return "location";
  return value as AtlasIconId;
}

const typeIcons: Readonly<Record<string, AtlasIconId>> = {
  "category.mask-shards": "mask", "category.spool-fragments": "spool",
  "category.memory-lockets": "locket", "category.craftmetals": "metal",
  "category.pale-oil": "oil", "category.lost-fleas": "flea",
  "map-type.needle": "needle", "map-type.tool-pouch": "pouch", "map-type.crafting-kit": "kit",
  "map-type.silk-heart": "heart", "map-type.old-heart": "heart", "map-type.melody": "melody",
  "map-type.tools-red": "weapon", "map-type.tools-blue": "shield", "map-type.tools-yellow": "charm",
  "map-type.tools-other": "weapon", "category.crests": "crest", "map-type.skills": "skill",
  "map-type.arts-other": "wings", "map-type.arts": "wings", "map-type.everbloom": "flower",
  "category.bellways": "bell", "category.ventrica-stations": "ventrica", "map-type.bench": "bench",
  "map-type.gauntlet": "fight", "category.bosses": "boss", "map-type.bells": "bell",
  "map-type.shop": "shop", "map-type.shakra": "map", "map-type.wishwall": "wish",
  "map-type.qitem": "quest", "map-type.goal": "quest", "map-type.wspot": "quest",
  "map-type.person": "gift", "map-type.giver": "person", "map-type.npc": "person",
  "map-type.bone-scroll": "scroll", "map-type.weaver-effigy": "effigy",
  "map-type.choral-commandment": "scroll", "map-type.rune-harp": "harp",
  "map-type.psalm-cylinder": "cylinder", "map-type.arcane-egg": "egg",
  "category.mossberries": "berries", "category.silkeaters": "silkeater",
  "category.mementos": "gift", "category.bellhome": "home", "map-type.void-mass": "void",
  "map-type.rosary-cache": "cache", "map-type.shards": "shard-pouch", "map-type.shard-cache": "cache",
  "map-type.wall": "wall", "map-type.shortcut": "arrow", "map-type.lever": "lever",
  "map-type.gate": "gate", "map-type.lock": "lock", "map-type.silkwall": "web",
  "map-type.maps": "map", "map-type.rosaries": "rosary", "map-type.keys": "key",
  "map-type.keyitem": "key", "map-type.bead": "rosary", "map-type.silk-cocoon": "cocoon",
  "map-type.lift": "lift", "map-type.masked": "eye", "map-type.eva": "crest",
  "category.hunter-s-journal": "journal",
  "category.keys": "key", "category.mapping-supplies": "map", "category.tools": "weapon",
  "category.collectibles": "gift", "category.relics": "egg", "category.materium": "metal",
  "category.caches-secrets": "cache",
  "category.abilities": "wings", "category.upgrades": "needle", "category.tasks": "quest",
  "category.unique-spawns": "boss", "map-type.sockets": "crest", "map-type.flowers": "flower",
  "map-type.oil": "oil", "map-type.materium": "metal", "map-type.other": "location",
};
const fallback: AtlasMarkerIcon = { id: "location", src: asset("location"), label: labels.location };
export const completedMarkerBadgeUrl = asset("completed");

export function getMarkerTypeIcon(typeId: string): AtlasMarkerIcon {
  return icons.get(typeIcons[typeId] ?? "location") ?? fallback;
}
export function markerIcon(marker: AtlasMarker): AtlasMarkerIcon {
  return getMarkerTypeIcon(markerTypeId(marker));
}
