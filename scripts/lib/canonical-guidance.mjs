import { acquisitionWays, acquisitionNeeds, fact, plainName } from './occurrence-guidance.mjs';

const translations = { bool: 'sceneDataBool', geo: 'sceneDataGeo', int: 'sceneDataInt', flag: 'flag', min: 'flagMin', quest: 'quest', relic: 'relic', memento: 'mementoDeposit', visited: 'sceneVisited', tool: 'tool' };
const artFlags = { hasDash: 'swift-step', hasWalljump: 'cling-grip', hasHarpoonDash: 'clawline', hasSuperJump: 'silk-soar', HasBoundCrestUpgrader: 'sylphsong', hasNeedolin: 'needolin', hasChargeSlash: 'needle-strike', hasBrolly: 'drifters-cloak', hasDoubleJump: 'faydown-cloak' };
const skillTools = { 'Silk Spear': 'silkspear', 'Thread Sphere': 'thread-storm', Parry: 'cross-stitch', 'Silk Charge': 'sharpdart', 'Silk Bomb': 'rune-rage', 'Silk Boss Needle': 'pale-nails' };
const contextCategories = new Set(['category.bellways', 'category.ventrica-stations', 'category.bosses', 'category.hunter-s-journal', 'category.unique-spawns', 'category.stats']);
// Original factual summaries of the corresponding quest-stage objectives; not game dialogue.
const stageInstructions = {
  'Citadel Ascent Melodies': 'Obtain the Threefold Melody to unlock the ascent towards the Citadel summit.',
  'Citadel Ascent Lift': 'Continue the ascent beyond the Citadel to reach its final confrontation.',
  'Diving Bell Pt1 Inspect': 'Investigate Deep Docks for the route down beneath Pharloom.',
  'Diving Bell Pt2 Ballow': 'Seek assistance in Deep Docks to gain access to the diving bell.',
  'Black Thread Pt2 Abyss': 'Follow the black threads into the Abyss and locate their source.',
  'Pinstress Battle Pre': 'Accept the challenge offered at Pinstress’s home on the outer edge of Blasted Steps.',
  'Flea Games Pre': 'Find Fleamaster Mooshka in Fleatopia and begin the conversation for this wish.',
  'Mossberry Collection Pre': 'Visit Moss Druid in Mosshome to begin Berry Picking.',
  'Crow Feathers Pre': 'Visit Creige at Halfway Home in Greymoor to begin this stage.',
  'Sprintmaster Pre': 'Find Sprintmaster Swift at the far border of Far Fields to start this stage.',
  'Steel Sentinel': 'Search the resting sites identified by Steel Seer Zi to locate the missing vassal.',
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function checkMatchesRule(check, rule) {
  return !!check && translations[check[0]] === rule.kind && same(check.slice(1), rule.args);
}
const uniqueBlocks = blocks => [...new Map(blocks.map(block => [JSON.stringify(block), block])).values()];

/** Exact saved identities and already-reviewed map joins only; no fuzzy name matching. */
export function canonicalSourceTargets(entry, tables, locations) {
  const result = new Map();
  const add = (group, key) => result.set(`${group}:${key}`, { group, key: String(key) });
  for (const rule of entry.rules) {
    if (rule.kind === 'tool') {
      for (const [key, names] of Object.entries(tables.collectibles.TOOLS)) if (names.some(name => rule.args.includes(name))) add('tools', key);
      for (const name of rule.args) if (skillTools[name]) add('skills', skillTools[name]);
    }
    if (rule.kind === 'crest') for (const [key, name] of Object.entries(tables.collectibles.CRESTS)) if (rule.args.includes(name)) add('crests', key);
    if (rule.kind === 'flag' && artFlags[rule.args[0]]) add('arts', artFlags[rule.args[0]]);
    if (rule.kind === 'collectable' && rule.args[0] === 'White Flower') add('everbloom', 'everbloom');
  }
  // Composite alternatives are not inferred from a constituent predicate.
  if (entry.rules.length === 1) tables.collectibles.PIECES.forEach((piece, index) => {
    if (checkMatchesRule(piece[2], entry.rules[0])) add('pieces', index);
  });
  for (const marker of locations.filter(marker => marker.itemId === entry.id)) {
    const [kind, key] = marker.sourceKey?.split(':') ?? [];
    if (kind === 'piece') add('pieces', key);
    if (['tools', 'crests', 'arts', 'skills'].includes(kind)) add(kind, key);
  }
  return [...result.values()];
}

export function buildCanonicalGuidance({ catalog, baseRecords, tables, locations, world, families = [] }) {
  const base = new Map(baseRecords.map(record => [record.itemId, record]));
  const regions = new Map(world.rooms.map(room => [room.sceneId.toLowerCase(), world.regions[room.region]]));
  const place = scene => regions.get(String(scene).toLowerCase());
  const locationText = scenes => [...new Set(scenes.map(scene => place(scene)).filter(Boolean))].sort().join(', ');
  const guides = [], audit = [];
  for (const entry of catalog.entries) {
    const previous = base.get(entry.id);
    const blocks = [...(previous?.blocks ?? [])];
    const familyIds = [];
    const linked = locations.filter(marker => marker.itemId === entry.id);
    const targets = canonicalSourceTargets(entry, tables, locations);
    const methods = new Set();
    const sourceKeys = [];
    for (const { group, key } of targets) {
      let ways = group === 'everbloom' ? tables.how.HOW.everbloom : tables.how.HOW[group]?.[key];
      if (group === 'tools' && key === 'silkshot' && entry.variantOf) {
        const identity = entry.rules.find(rule => rule.kind === 'tool')?.args;
        ways = tables.how.TRAPS.find(trap => trap.id === 'silkshot')?.variants?.filter(variant => identity?.includes(variant.save)).map(variant => variant.way);
      }
      if (ways?.length) {
        sourceKeys.push(`${group}:${key}`);
        ways.forEach(way => methods.add(way.kind));
        blocks.push(...acquisitionWays(ways, tables, { label: entry.label }));
      }
      blocks.push(...acquisitionNeeds(tables.how.NEEDS[group]?.[key], tables));
      const where = group === 'pieces' ? [tables.collectibles.PIECES[key]?.[1], tables.collectibles.PIECES[key]?.[3]] : tables.collectibles.WHERE[group]?.[key];
      if (where && plainName(tables.collectibles.AREAS[where[1]])) blocks.push(fact('location', plainName(tables.collectibles.AREAS[where[1]]), 'js/collectibles.js', { acts: [String(where[0])] }));
      if (group === 'tools') {
        const tool = tables.data.TOOLS.find(tool => tool.id === key);
        // Silkshot's attacks have different ammunition/refill facts for each construction.
        if (key !== 'silkshot' && tool?.ammo && tool.ammo.every(Number.isFinite)) blocks.push(fact('use', `Ammunition capacity by Tool Pouch tier: ${tool.ammo.join(' / ')}.`, 'js/data.js'));
        if (key !== 'silkshot' && Number.isFinite(tool?.refill?.shards)) blocks.push(fact('use', `Refill cost per use: ${tool.refill.shards} Shell Shards.`, 'js/data.js'));
      }
      if (group === 'skills') {
        const skill = tables.data.SKILLS.find(skill => skill.id === key);
        if (Number.isFinite(skill?.silk)) blocks.push(fact('use', `Using ${entry.label} consumes ${skill.silk} Silk.`, 'js/data.js'));
      }
      if (group === 'crests') {
        const crest = tables.data.CRESTS.find(crest => crest.id === key);
        if (crest?.slots) blocks.push(fact('use', `Initial tool slots: ${['red', 'blue', 'yellow'].filter(colour => crest.slots[colour]).map(colour => `${colour} ${crest.slots[colour][0]} open / ${crest.slots[colour][1]} locked`).join('; ')}. Locked slots are separate from owning the crest.`, 'js/data.js'));
      }
    }

    // Exact variant relationships already exist in the catalog; these do not create new save joins.
    if (entry.categoryId === 'category.mementos' && entry.variantOf === 'item.mementos.heart-memento') {
      const materium = catalog.entries.find(candidate => candidate.categoryId === 'category.materium' && candidate.rules.some(rule => rule.kind === 'materium' && entry.rules.some(own => same(own.args, rule.args))));
      if (materium?.guidance) blocks.push({ kind: 'step', text: materium.guidance, sourceId: 'source.completionist', sourcePath: 'src/dictionary/categories/materium.tsx', review: 'reviewed' });
      blocks.push({ kind: 'caveat', text: 'The heart not used for The Old Hearts can be displayed as the heart memento in Bellhome. This record tracks its deposit, not merely obtaining it.', sourceId: 'source.completionist', sourcePath: 'src/dictionary/categories/mementos.ts', review: 'reviewed' });
    }
    if (entry.categoryId === 'category.mapping-supplies' && entry.variantOf === 'item.mapping-supplies.quill') {
      blocks.push(fact('step', `Purchase the ${entry.label} from Shakra.`, 'js/shop.js'));
      blocks.push(fact('cost', 'The initial quill purchase costs 50 Rosaries; replacement or colour-change pricing is not established here.', 'js/shop.js', { amount: 50, currency: 'Rosaries' }));
    }
    if (entry.id === 'item.collectibles.hornet-statuette') {
      blocks.push({ kind: 'step', text: 'Complete the Bone Bottom Wishwall and collect the Hornet Statuette reward from Flick.', sourceId: 'source.project', sourcePath: 'src/content/catalog.json#item.collectibles.hornet-statuette', review: 'reviewed' });
      blocks.push(fact('use', 'Using the statuette grants 60 Shell Shards.', 'js/collectibles.js'));
    }
    const variantDirections = {
      'item.tools.curvesickle': 'In Act 3, reach the Far Fields room above the airstream outside the Bellway, then go right to upgrade Curveclaw.',
      'item.tools.druid-s-eyes': 'After Berry Picking, give four more Mossberries to Moss Druid in Mosshome to obtain the upgrade.',
      'item.tools.claw-mirror': 'Defeat Trobbio at The Stage in Whispering Vaults to obtain Claw Mirror.',
      'item.tools.claw-mirrors': 'Defeat Tormented Trobbio at The Stage in Whispering Vaults to obtain the upgraded Claw Mirrors.',
    };
    if (variantDirections[entry.id]) blocks.push({ kind: 'step', text: variantDirections[entry.id], sourceId: 'source.completionist', sourcePath: 'src/dictionary/categories/tools.ts', review: 'reviewed' });
    let disposition = contextCategories.has(entry.categoryId) ? 'context' : entry.categoryId === 'category.tasks' ? 'quest' : 'collectible';
    if (entry.id.startsWith('item.upgrades.base-')) {
      disposition = 'baseline-equipment';
      blocks.push({ kind: 'caveat', text: 'This is the starting equipment tier, not a separate pickup or an additional completion percentage. Later tiers have their own acquisition records.', sourceId: 'source.project', sourcePath: `src/content/catalog.json#${entry.id}`, review: 'reviewed' });
    }
    if (entry.categoryId === 'category.stats') {
      blocks.push({ kind: 'caveat', text: `${entry.label} is a saved statistic, not an item to acquire. It reflects the last successfully read save.`, sourceId: 'source.project', sourcePath: `src/content/catalog.json#${entry.id}`, review: 'reviewed' });
    }
    let limited = false;
    if (entry.categoryId === 'category.caches-secrets') {
      const wall = entry.section === 'Breakable Walls';
      disposition = wall ? 'world-interaction' : 'resource-pickup';
      const rule = entry.rules[0];
      const region = place(rule?.args[0]);
      // The catalog's explicit section identifies the object class; a save flag alone does not.
      const objectKind = wall ? 'breakable wall' : entry.section === 'Rosary Caches' ? 'Rosary cache' : 'Shell Shard cache';
      blocks.push({ kind: 'summary', text: wall ? 'This record is a breakable wall, not a collectible item.' : `This record identifies a ${objectKind}, rather than a permanent equipment upgrade.`, sourceId: 'source.completionist', sourcePath: 'src/dictionary/categories/cachesAndSecrets.ts', review: 'reviewed' });
      if (region) blocks.push({ kind: 'location', text: `${region} — scene ${rule.args[0]}, source object ${rule.args[1]}.`, sourceId: 'source.completionist', sourcePath: 'src/dictionary/categories/cachesAndSecrets.ts', review: 'reviewed' });
      blocks.push({ kind: 'caveat', text: 'The source identifies this object and its scene, but does not document a verified approach, barriers or exact reward quantity.', sourceId: 'source.project', sourcePath: 'scripts/lib/canonical-guidance.mjs', review: 'reviewed' });
      if (!wall) {
        const familyId = entry.section === 'Rosary Caches' ? 'family.rosary-cache' : 'family.shard-cache';
        if (families.some(family => family.familyId === familyId)) familyIds.push(familyId);
      }
      limited = familyIds.length === 0;
    }
    if (entry.categoryId === 'category.hunter-s-journal') {
      blocks.push({ kind: 'step', text: entry.killTarget == null ? `Encounter ${entry.label} to discover its journal record.` : `Defeat ${entry.label}; this journal record's research target is ${entry.killTarget} recorded kills.`, sourceId: 'source.completionist', sourcePath: 'src/dictionary/categories/huntersJournal.ts', review: 'reviewed' });
      const named = locationText(linked.map(marker => marker.sceneId));
      if (named) blocks.push(fact('location', `Recorded populations occur in ${named}. Individual positions are available on the linked map.`, 'js/spots.js'));
      blocks.push({ kind: 'caveat', text: 'This is an enemy research record, not a collectible pickup. Population markers do not guarantee that an enemy is present in the current act.', sourceId: 'source.project', sourcePath: 'scripts/lib/canonical-guidance.mjs', review: 'reviewed' });
    }
    for (const rule of entry.rules) {
      const shops = tables.shop.SHOP.filter(offer => rule.kind === 'flag' && offer.flag === rule.args[0]);
      if (shops.length) blocks.push(...acquisitionWays(shops.map(offer => ({ ...offer, kind: 'shop' })), tables, { label: entry.label, path: 'js/shop.js' }));
      if (rule.kind === 'flagMin' && rule.args[0] === 'nailUpgrades') {
        const needle = tables.data.NEEDLES.find(needle => needle.level === rule.args[1]);
        if (needle) blocks.push(fact('use', `Base Needle damage at this tier: ${needle.damage}, before modifiers.`, 'js/data.js'));
      }
      if (rule.kind === 'quest') {
        const stage = tables.quests?.CHAIN[rule.args[0]];
        if (stage && entry.categoryId === 'category.tasks') {
          if (stageInstructions[rule.args[0]]) blocks.push(fact('step', stageInstructions[rule.args[0]], 'js/quests.js'));
          const where = plainName(stage.loc);
          if (where && where !== 'Pharloom') blocks.push(fact('location', where, 'js/quests.js'));
          for (const ask of stage.asks ?? []) {
            if (ask.kind === 'item' && plainName(ask.name)) blocks.push(fact('requirement', `Required for the wish: ${ask.n} ${plainName(ask.name)}.`, 'js/quests.js'));
            if (ask.kind === 'rosaries' || ask.kind === 'shards') blocks.push(fact('cost', 'Required for the wish.', 'js/quests.js', { amount: ask.n, currency: ask.kind === 'rosaries' ? 'Rosaries' : 'Shell Shards' }));
            if (ask.kind === 'journal') blocks.push(fact('requirement', `The wish requires ${ask.n} journal entries.`, 'js/quests.js'));
          }
        }
        const reward = tables.shop.REWARDS[rule.args[0]];
        if (reward?.thing === 'Money Reward' && Number.isFinite(reward.count)) {
          blocks.push(fact('reward', `Wish reward: ${reward.count} Rosaries${reward.countAct3 ? `; ${reward.countAct3} Rosaries in Act 3` : ''}.`, 'js/shop.js'));
        }
        if (reward?.tool) {
          const name = plainName(tables.data.TOOLS.find(tool => tool.id === reward.tool)?.name);
          if (name) blocks.push(fact('reward', `Claim ${name} as the wish reward.`, 'js/shop.js'));
        }
        if (reward?.piece != null) {
          const check = tables.collectibles.PIECES[reward.piece]?.[2];
          const matching = catalog.entries.filter(candidate => candidate.categoryId !== 'category.tasks' && candidate.rules.length === 1 && checkMatchesRule(check, candidate.rules[0]));
          if (matching.length === 1) blocks.push(fact('reward', `Claim ${matching[0].label} as the wish reward.`, 'js/shop.js'));
        }
        if (reward?.thing && reward.thing !== 'Money Reward') {
          const purse = tables.collectibles.PURSE.find(purse => purse[1] === reward.thing);
          const item = purse && tables.data.ITEMS.find(item => item.id === purse[0]);
          const knownNames = { 'Plasmium Gland': 'Plasmium Gland', 'Growstone': 'Growstone' };
          const name = plainName(item?.name) || knownNames[reward.thing];
          if (name) blocks.push(fact('reward', `Claim ${name} as the wish reward.`, 'js/shop.js'));
        }
        const wish = tables.collectibles.WISHES.find(wish => checkMatchesRule(wish[2], rule));
        if (wish && entry.categoryId === 'category.tasks') blocks.push(fact('location', `Wish associated with ${plainName(tables.collectibles.AREAS[wish[3]]) || wish[3]}.`, 'js/collectibles.js'));
      }
    }
    if (!blocks.length) blocks.push({ kind: 'caveat', text: disposition === 'context' ? 'This is a world or progression record, not a collectible pickup. Detailed interaction instructions have not been verified.' : 'No acquisition instructions have been established for this record by the reviewed sources.', sourceId: 'source.project', sourcePath: 'scripts/lib/canonical-guidance.mjs', review: 'reviewed' });
    const deduped = uniqueBlocks(blocks);
    if (deduped.length > 40) throw new Error(`Guidance block limit exceeded for ${entry.id}`);
    const familyBlocks = families.filter(family => familyIds.includes(family.familyId)).flatMap(family => family.blocks);
    const hasAction = [...deduped, ...familyBlocks].some(block => ['step', 'alternative'].includes(block.kind));
    const hasUsefulHint = previous?.coverage === 'hint' || previous?.coverage === 'reviewed-route';
    const coverage = limited ? 'location-only' : hasAction || hasUsefulHint ? 'hint' : deduped.some(block => block.kind === 'location') ? 'location-only' : 'missing';
    guides.push({ itemId: entry.id, coverage, reviewed: previous?.reviewed ?? false, blocks: deduped, ...(familyIds.length ? { familyIds } : {}) });
    audit.push({ itemId: entry.id, categoryId: entry.categoryId, disposition, coverage, sourceTargets: sourceKeys, familyIds, hasStructuredAction: hasAction, hasLocation: deduped.some(block => block.kind === 'location') || linked.length > 0, hasRequirements: deduped.some(block => block.kind === 'requirement'), hasCosts: deduped.some(block => block.kind === 'cost'), linkedLocations: linked.map(marker => marker.id), acquisitionApplicable: !['context', 'world-interaction', 'baseline-equipment'].includes(disposition), unresolved: entry.categoryId === 'category.caches-secrets' ? ['approach', 'barriers', 'reward-quantity'] : ['context', 'baseline-equipment'].includes(disposition) ? [] : ['route-completeness-not-established'] });
  }
  return { records: guides, audit };
}
