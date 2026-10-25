// Explicit reward identities: Pharloom PIECES kind + quest matches the existing
// Completionist item rule. The same quest also has a task goal; do not link that goal.
// Source: ebcc2e9b/js/collectibles.js PIECES and js/how.js / js/shop.js rewards.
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
