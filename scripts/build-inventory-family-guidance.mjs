import { readFileSync, writeFileSync } from 'node:fs';
import { loadPharloomKnowledge, PHARLOOM_REVISION, PHARLOOM_LATEST_REVIEWED } from './lib/load-pharloom-knowledge.mjs';

const checkout = process.argv.find(value => value.startsWith('--source='))?.slice(9);
const oldCheckout = process.argv.find(value => value.startsWith('--pinned='))?.slice(9);
if (!checkout || !oldCheckout) throw new Error('Usage: --source=latest-reviewed-checkout --pinned=map-checkout [--write]');
const source = loadPharloomKnowledge(checkout, PHARLOOM_LATEST_REVIEWED);
const prior = loadPharloomKnowledge(oldCheckout);
const catalog = JSON.parse(readFileSync('src/content/catalog.json', 'utf8')).entries;
const sources = [
  { id: 'source.crawbell-act-review', label: 'Project factual review: Crawbell acquisition', url: 'https://hollowknight.wiki/w/Crawbell', revision: 'facts-reviewed-2026-10-28', license: 'Original factual annotations' },
  { id: 'source.pharloom-latest', label: 'Pharloom Calculator (inventory review)', url: 'https://github.com/betorzdev/pharloom-calculator', revision: PHARLOOM_LATEST_REVIEWED, license: 'MIT' },
  { id: 'source.inventory-review', label: 'Project factual review: inventory acquisition', url: 'https://hollowknight.wiki/w/Items_(Silksong)', revision: 'facts-reviewed-2026-10-25', license: 'Original factual annotations' },
];
const use = {
  'mask-shard': 'Combine four Mask Shards to increase maximum health by one mask.',
  'spool-fragment': 'Spool Fragments expand the amount of Silk Hornet can carry.',
  'memory-locket': 'Spend Memory Lockets to unlock additional Tool slots on Crests.',
  'tool-pouch': 'Tool Pouch upgrades increase the ammunition capacity of Tools.',
  'crafting-kit': 'Crafting Kit upgrades improve the power of applicable Tools.',
  'pale-oil': 'Bring Pale Oil to Plinney for later Needle upgrades; the upgrade may also require Rosaries.',
  craftmetal: 'Craftmetal is consumed when crafting certain Tools. Specific recipes and sellers can require different amounts.',
  everbloom: 'Everbloom protects Hornet against Void.',
  farsight: 'Construct Farsight in Bellhome to reveal Journal completion totals and required unencountered entries.',
  'hunters-journal': 'The Journal records enemies and related discoveries. Entry completion and possession of the book are different facts.',
  silkeater: 'A Silkeater retrieves Hornet’s lost Cocoon in Classic mode. Steel Soul provides a trade use instead.',
  rosaries: 'Rosaries pay for goods, services and other costs. The current balance is not a lifetime pickup count.',
  'shell-shards': 'Shell Shards are spent to repair or replenish Tools; current stock can decrease after use.',
  'beast-shard': 'A stored supply of Shell Shards.', 'shard-bundle': 'A stored supply of Shell Shards.',
  'pristine-core': 'A stored supply of Shell Shards.', 'hornet-statuette': 'A decorative reward that can be broken for Shell Shards.',
  growstone: 'A reusable source of Shell Shards awarded in Steel Soul mode.',
  'frayed-rosary-string': 'A carried bundle that releases Rosaries when opened.', 'rosary-string': 'A carried bundle that releases Rosaries when opened.',
  'rosary-necklace': 'A carried bundle that releases Rosaries when opened.', 'heavy-rosary-necklace': 'A carried bundle that releases Rosaries when opened.',
  'pale-rosary-necklace': 'A carried bundle that releases Rosaries when opened.',
  'bone-scroll': 'A relic that can be exchanged with Relic Seeker Scrounge for Rosaries.',
  'weaver-effigy': 'A relic that can be exchanged with Relic Seeker Scrounge for Rosaries.',
  'choral-commandment': 'A relic that can be exchanged with Relic Seeker Scrounge for Rosaries.',
  'rune-harp': 'A relic that can be exchanged with Relic Seeker Scrounge for Rosaries.',
  'psalm-cylinder': 'A relic that can be exchanged with Relic Seeker Scrounge for Rosaries.',
  'arcane-egg': 'A relic that can be exchanged with Relic Seeker Scrounge for Rosaries.',
  'grey-memento': 'A keepsake for the collection displayed at Bellhome.',
  'heros-memento': 'A keepsake for the collection displayed at Bellhome.',
  'surface-memento': 'A keepsake for the collection displayed at Bellhome.',
  'hunters-memento': 'A keepsake associated with completing the required Hunter’s Journal entries.',
  'craw-memento': 'A keepsake for the collection displayed at Bellhome.',
  'sprintmaster-memento': 'A keepsake awarded through Sprintmaster’s challenges.',
  'guardians-memento': 'A keepsake for the collection displayed at Bellhome.',
  'plasmium-gland': 'Removes the reserve requirement when crafting Plasmium Phials at benches.',
  materium: 'An installation for Bellhome that records gathered materials.',
  crawbell: 'Install the Crawbell outside Bellhome to receive occasional Rosary and Shell Shard deposits.',
  'simple-key': 'Each Simple Key opens one compatible lock and is consumed. Four distinct pickups are listed in the source.',
  'slab-keys': 'Three named keys open cells and passages in the Slab: the Keys of Indolent, Heretic and Apostate.',
  'white-key': 'Unlocks access to Whiteward.', 'surgeons-key': 'Opens the sluice below the Whiteward operating theatre.',
  'architects-key': 'Opens the Architects’ Chapel in the Underworks.', 'diving-bell-key': 'Opens the door to the Diving Bell in Deep Docks.',
  'bellhome-key': 'Unlocks Bellhome above Bellhart.', 'craw-summons': 'Opens access from the Craw Lake house in eastern Greymoor to the Court of Craws.',
};
const category = name => catalog.filter(item => item.categoryId === `category.${name}`).map(item => item.id);
const prefixes = (...values) => catalog.filter(item => values.some(value => item.id.startsWith(`item.${value}`))).map(item => item.id);
// Reviewed knowledge aliases only. These are not new save rules or marker-completion joins.
const aliases = {
  'mask-shard': category('mask-shards'), 'spool-fragment': category('spool-fragments'), 'memory-locket': category('memory-lockets'),
  'tool-pouch': prefixes('upgrades.tool-pouch-', 'upgrades.base-tool-pouch'), 'crafting-kit': prefixes('upgrades.crafting-kit-', 'upgrades.base-crafting-kit'),
  'pale-oil': category('pale-oil'), craftmetal: category('craftmetals'), everbloom: ['item.abilities.everbloom'], farsight: ['item.collectibles.farsight', 'item.bellhome.farsight'],
  'hunters-journal': ['item.collectibles.hunter-s-journal'], silkeater: category('silkeaters'), rosaries: [], 'shell-shards': [], 'beast-shard': [], 'shard-bundle': [], 'pristine-core': [],
  'hornet-statuette': ['item.collectibles.hornet-statuette'], growstone: ['item.collectibles.growstone'], 'frayed-rosary-string': [], 'rosary-string': [], 'rosary-necklace': [], 'heavy-rosary-necklace': [], 'pale-rosary-necklace': [],
  'bone-scroll': prefixes('relics.bone-scroll-'), 'weaver-effigy': prefixes('relics.weaver-effigy-'), 'choral-commandment': prefixes('relics.choral-commandment-'),
  'rune-harp': prefixes('relics.rune-harp-'), 'psalm-cylinder': prefixes('relics.psalm-cylinder-'), 'arcane-egg': ['item.relics.arcane-egg'],
  'grey-memento': ['item.mementos.grey-memento'], 'heros-memento': ['item.mementos.hero-s-memento'], 'surface-memento': ['item.mementos.surface-memento'],
  'hunters-memento': ['item.mementos.hunter-s-memento'], 'craw-memento': ['item.mementos.craw-memento'], 'sprintmaster-memento': ['item.mementos.sprintmaster-memento'], 'guardians-memento': ['item.mementos.guardian-s-memento'],
  'plasmium-gland': ['item.collectibles.plasmium-gland'], materium: ['item.collectibles.materium', 'item.bellhome.materium'], crawbell: ['item.collectibles.crawbell', 'item.bellhome.crawbell'], 'simple-key': prefixes('keys.simple-key-'),
  'slab-keys': ['item.keys.key-of-indolent', 'item.keys.key-of-heretic', 'item.keys.key-of-apostate'], 'white-key': ['item.keys.white-key'],
  'surgeons-key': ['item.keys.surgeon-s-key'], 'architects-key': ['item.keys.architect-s-key'], 'diving-bell-key': ['item.keys.diving-bell-key'], 'bellhome-key': ['item.keys.bellhome-key'], 'craw-summons': [],
};
const fact = (kind, text, path, extra = {}) => ({ kind, text, sourceId: 'source.pharloom-latest', sourcePath: path, review: 'reviewed', ...extra });
const researched = (kind, text, page, extra = {}) => fact(kind, text, `https://hollowknight.wiki/w/${page}`, { sourceId: 'source.inventory-review', ...extra });
const extra = {
  crawbell: [researched('requirement', 'Reach Act 3 and use Craw Summons to enter the Court of Craws.', 'Greymoor#Court_of_Craws', { acts: ['3'], sourceId: 'source.crawbell-act-review' }), researched('step', 'Defeat Crawfather, then collect the Crawbell in the room beyond the arena.', 'Crawbell#How_to_Acquire', { acts: ['3'], sourceId: 'source.crawbell-act-review' })],
  'hunters-journal': [researched('step', 'Speak with Nuu at Halfway Home in Greymoor to receive the Journal.', 'Hunter%27s_Journal_(Silksong)')],
  'plasmium-gland': [fact('step', 'Complete Advanced Alchemy for Alchemist Zylotol in the Wormways to receive the Plasmium Gland.', 'js/shop.js#REWARDS.Extractor Blue Worms', { acts: ['3'] }), researched('requirement', 'First finish Alchemist’s Assistant and reach Act 3. Deliver ten Plasmified Blood samples extracted with charged Needle Phial attacks.', 'Advanced_Alchemy')],
  growstone: [fact('step', 'Complete A Vassal Lost in Steel Soul mode for the Growstone reward.', 'js/shop.js#REWARDS.Steel Sentinel Pt2', { mode: 'steel', acts: ['2'] }), fact('repeatability', 'The Growstone can replenish after it is broken, unlike ordinary one-use shard containers.', 'js/data.js#ITEMS.growstone')],
  'bellhome-key': [fact('step', 'Help the Bellhart residents through their wishes, then speak with the town’s greeter about a home.', 'js/quests.js#GROUPS.Belltown House Key'), fact('caveat', 'The source models a weighted set of eligible wishes, so any two arbitrary completed wishes do not necessarily qualify.', 'js/quests.js#GROUPS.Belltown House Key')],
  'craw-summons': [researched('requirement', 'Reach Act 3, finish Awaiting the End, and operate the lever inside the Craw Lake house.', 'Craw_Summons', { acts: ['3'] }), researched('step', 'Rest at eligible benches in Bellhart, Bilewater, Far Fields, Shellwood, Sinner’s Road or Wisp Thicket. The summons is a chance event; if it does not appear, leave the room before trying again.', 'Craw_Summons'), researched('caveat', 'This is not a fixed pickup at every bench. Greymoor benches do not trigger its delivery.', 'Craw_Summons')],
};
const reviewedUsePages = { 'mask-shard': 'Mask_Shard_(Silksong)', farsight: 'Farsight', silkeater: 'Points_of_Interest_(Silksong)', 'bone-scroll': 'Points_of_Interest_(Silksong)', 'weaver-effigy': 'Points_of_Interest_(Silksong)', 'choral-commandment': 'Points_of_Interest_(Silksong)', 'rune-harp': 'Points_of_Interest_(Silksong)', 'psalm-cylinder': 'Points_of_Interest_(Silksong)', 'arcane-egg': 'Points_of_Interest_(Silksong)' };
const families = source.data.ITEMS.map(item => {
  if (!use[item.id] || !Object.hasOwn(aliases, item.id)) throw new Error(`Unreviewed inventory identity: ${item.id}`);
  const blocks = [reviewedUsePages[item.id] ? researched('use', use[item.id], reviewedUsePages[item.id]) : fact('use', use[item.id], `js/data.js#ITEMS.${item.id}`), ...(extra[item.id] ?? [])];
  const purse = source.collectibles.PURSE.find(row => row[0] === item.id);
  if (purse?.[3] > 0) blocks.push(fact('reward', `Opening this container releases ${purse[3]} ${purse[2] === 'shards' ? 'Shell Shards' : 'Rosaries'}.`, `js/collectibles.js#PURSE.${item.id}`));
  if (item.id === 'crawbell') {
    blocks.push(fact('caveat', 'The pickup and Bellhome installation are separate goals for the same Crawbell. Collecting it does not complete installation; installing it also establishes that it was obtained.', `js/data.js#ITEMS.${item.id}`));
  } else if (aliases[item.id].length > 1) {
    blocks.push(fact('caveat', 'This reference groups multiple pickups or upgrade tiers. Use the related tracker records for their individual locations and requirements.', `js/data.js#ITEMS.${item.id}`));
  }
  if (!aliases[item.id].length && !extra[item.id]?.some(block => block.kind === 'step')) blocks.push(fact('caveat', 'Use the named map occurrences for pickup locations. A complete route for every source is not established by this inventory reference.', `js/data.js#ITEMS.${item.id}`));
  return { familyId: `inventory.${item.id}`, label: item.name.en, inventory: true, itemIds: aliases[item.id], coverage: extra[item.id]?.some(block => block.kind === 'step') ? 'hint' : 'missing', reviewed: true, blocks };
});
function familyDisposition(family) {
  if (family.familyId === 'inventory.crawbell') return 'pickup-and-installation';
  if (family.itemIds.length > 1) return 'numbered-or-variant-family';
  return family.itemIds.length === 1 ? 'existing-canonical-identity' : 'knowledge-only-inventory-family';
}
const previousIds = new Set(prior.data.ITEMS.map(item => item.id));
const report = {
  version: 1, pinnedRevision: PHARLOOM_REVISION, inventoryRevision: PHARLOOM_LATEST_REVIEWED, gameBuild: '1.0.30000 (source extraction)',
  notes: ['Knowledge aliases do not alter completion rules or locations.', 'All 47 source inventory families have reviewed disposition; separate tools/crests/abilities remain in the canonical catalog.', 'Independent Wiki identity checks are factual references, not copied walkthrough text.'],
  counts: { before: previousIds.size, after: families.length, newFamilies: families.filter(family => !previousIds.has(family.familyId.slice(10))).length },
  equipmentInventories: ['TOOLS', 'CRESTS', 'SKILLS', 'ARTS'].map(key => ({ key, before: prior.data[key].length, after: source.data[key].length, identityIdsUnchanged: JSON.stringify(prior.data[key].map(item => item.id)) === JSON.stringify(source.data[key].map(item => item.id)) })),
  sourceDeltaDispositions: ['Acquisition HOW, shop, collectible tables and EXTRAS are unchanged between reviewed revisions.', 'TASKS changes concern Bellbeast appearance conditions; GOAL_ACT changes concern quest objective availability. Existing map geometry and reveal rules are preserved.', 'Five newer XY entries position boss/context encounters, not additional collectible occurrences. No guessed coordinates are introduced.'],
  unchangedOccurrenceInputs: ['EXTRAS', 'BOSSES', 'BELLS', 'TASKS'].map(key => ({ key, identical: JSON.stringify(prior.spots[key]) === JSON.stringify(source.spots[key]) })),
  families: families.map(family => ({ familyId: family.familyId, label: family.label, addedSincePin: !previousIds.has(family.familyId.slice(10)), disposition: familyDisposition(family), itemIds: family.itemIds, owner: 'CC01-CC02', sourcePath: `js/data.js#ITEMS.${family.familyId.slice(10)}` })),
};
if (process.argv.includes('--write')) {
  writeFileSync('scripts/data/inventory-family-guidance.json', JSON.stringify({ sources, families }) + '\n');
  writeFileSync('docs/collectible-source-reconciliation.json', JSON.stringify(report, null, 2) + '\n');
}
process.stdout.write(JSON.stringify({ families: families.length, newFamilies: report.counts.newFamilies, mode: process.argv.includes('--write') ? 'write' : 'dry-run' }) + '\n');
