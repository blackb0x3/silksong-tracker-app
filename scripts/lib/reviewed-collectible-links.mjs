// Explicit reward identities: Pharloom PIECES kind + quest matches the existing
// Completionist item rule. The same quest also has a task goal; do not link that goal.
// Source: ebcc2e9b/js/collectibles.js PIECES and js/how.js / js/shop.js rewards.
import { readFileSync } from 'node:fs';

export const reviewedAtlasLinks = JSON.parse(readFileSync(new URL('../data/reviewed-atlas-links.json', import.meta.url), 'utf8'));

// A repair location represents one mutually exclusive tool, not the first save
// identity in the family. Require both its source scene and optional suffix.
export function sourceToolCheck(marker, tools, variants) {
  const [, id, suffix] = marker.key.split(':');
  const names = tools[id];
  if (!names?.length) return null;
  const variant = variants[`tools:${id}`];
  if (!variant) return ['tool', ...names];
  const matches = variant.at.filter(([key, name, scene]) =>
    scene === marker.scene && (!suffix || key === suffix) && names.includes(name));
  if (matches.length !== 1) throw new Error('Ambiguous tool variant source identity');
  return ['tool', matches[0][1]];
}

export function equivalentSourceRules(check, translations) {
  if (!check) return null;
  if (check[0] === 'any') {
    const alternatives = check.slice(1).map(child => equivalentSourceRules(child, translations));
    return alternatives.length > 0 && alternatives.every(Boolean) ? alternatives.flat() : null;
  }
  const kind = translations[check[0]] ?? (check[0] === 'crest' ? 'crest' : null);
  return kind ? [{ kind, args: check.slice(1) }] : null;
}

// A link joins a location to an acquisition identity; it does not claim that
// every route to that item was used, or that an unlocked station is usable now.
export function reviewedAtlasItemId(marker, check, entries) {
  const link = reviewedAtlasLinks.find(link => link.markerId === marker.id);
  if (!link) return null;
  if (marker.sourceKey !== link.sourceKey || marker.sceneId !== link.sceneId || JSON.stringify(check) !== JSON.stringify(link.sourceCheck)) {
    throw new Error('Reviewed atlas source identity changed');
  }
  const item = entries.find(entry => entry.id === link.itemId);
  if (JSON.stringify(item?.rules) !== JSON.stringify(link.catalogRules)
    || (link.acts && JSON.stringify(item?.acts) !== JSON.stringify(link.acts))) {
    throw new Error('Reviewed atlas catalog rule changed');
  }
  return link.itemId;
}

export function reviewedAtlasActs(marker) {
  const link = reviewedAtlasLinks.find(link => link.markerId === marker.id);
  if (!link?.acts) return marker.acts;
  if (marker.acts && JSON.stringify(marker.acts) !== JSON.stringify(link.acts)) {
    throw new Error('Reviewed atlas act contradicts source metadata');
  }
  return [...link.acts];
}

export const reviewedCollectibleLinks = [
  ['6', 'Beastfly Hunt', 'item.mask-shards.mask-shard-7'],
  ['16', 'Sprintmaster Race', 'item.mask-shards.mask-shard-17'],
  ['17', 'Ant Trapper', 'item.mask-shards.mask-shard-18'],
  ['18', 'Destroy Thread Cores', 'item.mask-shards.mask-shard-19'],
  ['32', 'Save Sherma', 'item.spool-fragments.spool-fragment-13'],
  ['67', 'Great Gourmand', 'item.pale-oil.pale-oil-2'],
  ['68', 'Flea Games', 'item.pale-oil.pale-oil-3'],
  ['105', 'Journal', 'item.upgrades.tool-pouch-upgrade-3'],
  ['108', 'Crow Feathers', 'item.upgrades.crafting-kit-upgrade-2'],
];
export function reviewedCollectibleItemId(markerId, sourceKey, check, entries) {
  const match = reviewedCollectibleLinks.find(([piece]) => markerId === `pharloom:piece:${piece}` && sourceKey === `piece:${piece}`);
  if (!match) return null;
  const [, quest, itemId] = match;
  if (JSON.stringify(check) !== JSON.stringify(['quest', quest])) throw new Error('Reviewed reward source check changed');
  const item = entries.find(entry => entry.id === itemId);
  if (item?.rules.length !== 1 || item.rules[0].kind !== 'quest' || JSON.stringify(item.rules[0].args) !== JSON.stringify([quest])) throw new Error('Reviewed reward catalog rule changed');
  return itemId;
}
