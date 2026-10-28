// Development-only, pinned source facts -> offline occurrence guidance. No runtime evaluation.
import { readFileSync, writeFileSync } from 'node:fs';
import { loadPharloomKnowledge, PHARLOOM_REVISION, PHARLOOM_LATEST_REVIEWED } from './lib/load-pharloom-knowledge.mjs';
import { mergedLocations, isCollectibleLocation } from './lib/collectible-inventory.mjs';
import { acquisitionWays, acquisitionNeeds, fact, plainName } from './lib/occurrence-guidance.mjs';
import { sourceToolCheck } from './lib/reviewed-collectible-links.mjs';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const tables = loadPharloomKnowledge(process.argv[2]);
const latest = loadPharloomKnowledge(process.argv[3], PHARLOOM_LATEST_REVIEWED);
if (!['crawbell', 'bellhome-key'].every(id => latest.data.ITEMS.some(item => item.id === id))) throw new Error('Reviewed inventory families absent');
const base = read('src/content/room-atlas.json'), expanded = read('src/content/atlas-locations.json');
const world = read('src/content/world-atlas.json'), catalog = read('src/content/catalog.json');
const locations = mergedLocations(base, expanded).filter(location => isCollectibleLocation(location, expanded.types));
const regions = new Map(world.rooms.map(room => [room.sceneId.toLowerCase(), world.regions[room.region]]));
const rooms = new Map(base.rooms.map(room => [room.id.toLowerCase(), room]));
const co = tables.collectibles, spots = tables.spots, how = tables.how;
const source = { id: 'source.pharloom', label: 'Pharloom Calculator', url: 'https://github.com/betorzdev/pharloom-calculator', revision: PHARLOOM_REVISION, license: 'MIT' };
const latestSource = { ...source, id: 'source.pharloom-latest', label: 'Pharloom Calculator (inventory review)', revision: PHARLOOM_LATEST_REVIEWED };
const families = new Map(), occurrences = [], audit = [];
const questFacts = read('scripts/data/quest-item-acquisition-facts.json');
const wishName = id => plainName(co.WISHES.find(row => row[2]?.[0] === 'quest' && row[2][1] === id)?.[4]);
const layerByType = Object.fromEntries(expanded.types.map(type => [type.id, type.id.replace(/^(map-type\.|category\.)/, '')]));
const resourceActions = {
  'rosary-cache': ['Rosary caches', 'Collect the Rosaries from this cache.', 'Rosaries are currency; spending them does not establish whether a particular cache was collected.'],
  'shard-cache': ['Shell Shard caches', 'Collect the Shell Shards at this deposit.', 'Shell Shards are a resource; the current held quantity is not a record of individual deposits.'],
  bead: ['Loose rosaries', 'Pick up the loose Rosaries at this map position.', 'This marker identifies a loose currency pickup, not a vendor or a required equipment upgrade.'],
  'silk-cocoon': ['Silk cocoons', 'Break the silk cocoon at this position to collect Silk.', 'Silk cocoons provide Silk rather than a permanent inventory item.'],
};
for (const [layer, [label, action, use]] of Object.entries(resourceActions)) families.set(`family.${layer}`, {
  familyId: `family.${layer}`, label, coverage: 'hint', reviewed: true,
  blocks: [fact('step', action, 'js/spots.js'), fact('use', use, 'js/collectibles.js'), fact('repeatability', 'Respawn or repeatability of this specific occurrence has not been verified.', 'js/spots.js')],
});
for (const purse of co.PURSE) {
  if (!purse[3]) continue;
  const label = plainName(tables.data.ITEMS.find(item => item.id === purse[0])?.name) || purse[0].split('-').join(' ');
  const currency = purse[2] === 'rosaries' ? 'Rosaries' : 'Shell Shards';
  families.set(`family.${purse[0]}`, { familyId: `family.${purse[0]}`, label, coverage: 'hint', reviewed: true, blocks: [
    fact('use', `Break down ${label} from the inventory to receive ${purse[3]} ${currency}.`, 'js/collectibles.js'),
    fact('caveat', 'Using or spending this resource reduces the held quantity; it does not erase the fact that it was obtained.', 'js/collectibles.js'),
  ] });
}
for (const [quest, facts] of Object.entries(questFacts)) {
  const chain = tables.quests.CHAIN[quest];
  if (!chain) throw new Error('Reviewed quest source changed');
  const familyId = `family.quest-${quest.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const blocks = [];
  if (facts.action) blocks.push(fact('step', facts.action, 'js/quests.js'));
  if (facts.turnIn) blocks.push(fact('use', facts.turnIn, 'js/quests.js'));
  const asks = (chain.asks ?? []).filter(ask => ask.kind === 'item');
  if (asks.length) blocks.push(fact('requirement', `The wish requests: ${asks.map(ask => `${ask.n} × ${plainName(ask.name)}`).join('; ')}.`, 'js/quests.js'));
  families.set(familyId, { familyId, label: plainName(chain.name), coverage: 'hint', reviewed: true, blocks });
}
const norm = value => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
const kinds = { bool: 'sceneDataBool', geo: 'sceneDataGeo', int: 'sceneDataInt', flag: 'flag', min: 'flagMin', quest: 'quest', relic: 'relic', memento: 'mementoDeposit', visited: 'sceneVisited', tool: 'tool', crest: 'crest' };
function checkCandidates(check) {
  if (!check || !kinds[check[0]]) return [];
  return catalog.entries.filter(entry => entry.rules.length === 1 && entry.rules[0].kind === kinds[check[0]] && JSON.stringify(entry.rules[0].args.map(norm)) === JSON.stringify(check.slice(1).map(norm))).map(entry => entry.id);
}
function sourceEntry(location) {
  const [kind, id] = (location.sourceKey ?? '').split(':');
  if (kind === 'piece') return { kind, id, check: co.PIECES[id]?.[2], path: 'js/collectibles.js', data: co.PIECES[id] };
  if (kind === 'extra') return { kind, id, check: spots.EXTRAS[id]?.[2], path: 'js/spots.js', data: spots.EXTRAS[id] };
  if (kind === 'task') return { kind, id, check: spots.TASKS[id]?.[2], path: 'js/spots.js', data: spots.TASKS[id] };
  if (kind === 'tools') return { kind, id, check: sourceToolCheck({ key: location.sourceKey, scene: location.sourceSceneId ?? location.sceneId }, co.TOOLS, spots.VARIANTS), path: 'js/collectibles.js' };
  if (kind === 'crests') return { kind, id, check: ['crest', co.CRESTS[id]], path: 'js/collectibles.js' };
  if (location.id === 'Room_CrowCourt_02|Crawbell') {
    const index = spots.EXTRAS.findIndex(row => row[0] === 'keyitem' && plainName(row[4]) === 'Crawbell');
    return { kind: 'extra', id: String(index), check: spots.EXTRAS[index]?.[2], data: spots.EXTRAS[index], path: 'js/spots.js' };
  }
  return { kind, id, check: null, path: 'js/spots.js' };
}
function locationBlock(location) {
  const region = regions.get(location.sceneId.toLowerCase());
  let text = `${region || 'The marked room'} · ${location.sceneId}.`;
  const room = rooms.get(location.sceneId.toLowerCase());
  if (location.precision === 'point' && room && location.localPosition && room.width && room.height) {
    const horizontal = location.x / room.width < 1 / 3 ? 'left' : location.x / room.width > 2 / 3 ? 'right' : 'central';
    const vertical = location.y / room.height < 1 / 3 ? 'lower' : location.y / room.height > 2 / 3 ? 'upper' : 'middle';
    text += ` The map pin is in the ${vertical} ${horizontal} part of this room's bounds; use the map position for orientation, not as a verified entrance route.`;
  } else text += ' The pin identifies the room; an exact object position and entrance route are not verified.';
  return fact('location', text, 'js/spots.js');
}
for (const location of locations) {
  const entry = sourceEntry(location), { kind, id, check, path, data } = entry;
  const type = layerByType[location.typeId] ?? 'keyitem';
  const extra = kind === 'extra' ? data?.[5] ?? {} : {};
  const label = kind === 'extra' ? plainName(data?.[4]) || location.label : kind === 'task' ? plainName(data?.[5]) || location.label : location.label;
  const blocks = [locationBlock(location)];
  const familyId = kind === 'task' && questFacts[data[1]] ? `family.quest-${data[1].toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : resourceActions[type] ? `family.${type}` : extra.item && families.has(`family.${extra.item}`) ? `family.${extra.item}` : undefined;
  const group = kind === 'piece' ? 'pieces' : kind;
  let ways = kind === 'everbloom' ? how.HOW.everbloom : how.HOW[group]?.[id];
  const suffix = location.sourceKey?.split(':').slice(2).join(':');
  const also = spots.ALSO[`${kind}:${id}`];
  const variant = spots.VARIANTS[`${kind}:${id}`];
  if (variant) {
    const repairs = how.TRAPS.find(trap => trap.thing?.[0] === group && trap.thing?.[1] === id)?.variants;
    const matches = repairs?.filter(repair => repair.save === check?.[1]);
    if (matches?.length !== 1 || !matches[0].way) throw new Error('Unreviewed tool repair method');
    ways = [matches[0].way];
  }
  // The alternate pin describes that alternate only, not a second required collectible.
  if (suffix && also?.[2]) blocks.push(...acquisitionWays([also[2]], tables, { label, path: 'js/spots.js' }));
  else if (suffix === 'found' && also) blocks.push(...acquisitionWays([{ kind: 'found' }], tables, { label, path: 'js/spots.js' }), fact('caveat', 'This is the later pickup alternative after its vendor is gone, not another required copy.', 'js/spots.js'));
  else if (ways) blocks.push(...acquisitionWays(ways, tables, { label }));
  blocks.push(...acquisitionNeeds(how.NEEDS[group]?.[id], tables));
  if (kind === 'extra') {
    if (extra.how) blocks.push(...acquisitionWays([extra.how], tables, { label, path }));
    else if (extra.shop || extra.vendor) blocks.push(...acquisitionWays([{ kind: 'shop', vendor: extra.shop || extra.vendor, price: extra.price }], tables, { label, path }));
    else if (extra.machine) blocks.push(fact('step', `Buy the ${label} map from the map machine in this room.`, path), fact('cost', 'Map machine price.', path, { amount: extra.price, currency: 'Rosaries' }));
    else if (extra.fight) {
      blocks.push(fact('step', `Complete the arena encounter in this room and collect ${label} from its reward.`, path));
    } else if (extra.reward) {
      blocks.push(fact('step', `Speak to Eva at this shrine to receive ${label}.`, path));
      if (extra.slots) blocks.push(fact('requirement', `Unlock ${extra.slots} crest tool slots before claiming this reward.`, path));
    } else if (!resourceActions[type] && !ways) {
      if (check?.[0] === 'flag' && check[1] === 'fixerStatueConvo') blocks.push(fact('step', 'Speak to the sculptor in Bone Bottom to receive the Hornet Statuette.', path));
      else if (check?.[0] === 'min' && check[1] === 'SprintMasterCurrentRace') blocks.push(fact('step', `Complete race ${check[2]} in the Sprintmaster cave and collect ${label}.`, path));
      else blocks.push(fact('step', `Collect ${label} at this marked location${type === 'mementos' ? ' as a memento' : ''}.`, path));
    }
    if (extra.mode) blocks.push(fact('caveat', `This occurrence is available in ${extra.mode === 'steel' ? 'Steel Soul' : 'Classic'} mode.`, path, { mode: extra.mode === 'steel' ? 'steel' : 'classic' }));
    if (extra.gone === 'act3') blocks.push(fact('caveat', 'This source records this occurrence as unavailable from Act 3. That does not prove all alternative sources are lost.', path));
    if (label === 'Crawbell') blocks.push(fact('use', 'Install the Crawbell outside Bellhome; visiting Craws leave Rosaries and Shell Shards in it.', 'js/data.js', { sourceId: latestSource.id }));
    if (label === 'Bellhome Key') blocks.push(fact('use', 'This key unlocks Bellhome in Bellhart.', 'js/data.js', { sourceId: latestSource.id }));
    if (label === 'Ruined Tool') blocks.push(fact('use', 'Take the Ruined Tool to a Silkshot repair location. The Forge Daughter, Twelfth Architect and Mount Fay repair routes are alternatives; only the chosen repair becomes available.', 'js/how.js'));
    if (extra.melody) blocks.push(fact('use', 'This cylinder is related to a melody rather than an ordinary repeatable currency reward.', path));
    if (extra.lost) blocks.push(fact('caveat', 'Availability also depends on the associated character or quest state; the map pin alone does not prove it is still available.', path));
  }
  if (kind === 'task') {
    const wish = wishName(data[1]);
    const move = data[9];
    const foe = plainName(move?.foe);
    if (data[1] === 'Flea Games') {
      const score = check[1]?.[0] === 'min' ? check[1][2] : null;
      if (score == null) throw new Error('Reviewed Flea Games target changed');
      blocks.push(fact('step', `Play ${label} and reach a score of at least ${score}.`, path), fact('caveat', 'This marker is a quest activity, not a physical collectible pickup.', path));
    } else blocks.push(fact('step', foe ? `Defeat ${foe} here and collect ${label}.` : `Obtain ${label} at this quest-item location${wish ? ` for “${wish}”` : ''}.`, path));
    if (wish) blocks.push(fact('use', `This item is used for the “${wish}” wish. The wish's completed state does not prove which alternate pickup was collected.`, path));
    if (move?.by === 'shortcut') blocks.push(fact('caveat', `This enemy's item appears here with the associated shortcut ${move.open ? 'open' : 'closed'}; the other marked position is an alternative.`, path));
  }
  if (kind === 'piece' && !ways) blocks.push(fact('step', type === 'lost-fleas' ? 'Rescue the Lost Flea at this location.' : `Collect ${label} at this marked location.`, path));
  if (!['piece', 'extra', 'task'].includes(kind) && !ways) blocks.push(fact('step', `Obtain ${label} at this marked location.`, path));
  if (variant) blocks.push(fact('caveat', 'The marked repair locations are alternatives for the same tool. Choosing a Silkshot repair locks out the other repairs in this playthrough.', 'js/how.js'));
  const trap = how.TRAPS.find(trap => trap.thing?.[0] === group && trap.thing?.[1] === id);
  if (trap?.id === 'curveclaw') blocks.push(fact('caveat', 'Curveclaw can be temporarily lost during Act 3; its upgraded Curvesickle form is the return path.', 'js/how.js'));
  if (trap?.id === 'broodfeast-runt') blocks.push(fact('caveat', 'The Act 3 Broodfeast outcome and the earlier Runt alternative are distinct quest outcomes; do not assume either means every reward was obtained.', 'js/how.js'));
  if (location.acts?.length) blocks.push(fact('caveat', `This map occurrence is listed from Act ${location.acts.join(' / ')}; conversations and quest state may impose further conditions.`, path, { acts: location.acts }));
  const unique = [...new Map(blocks.map(block => [JSON.stringify(block), block])).values()];
  occurrences.push({ markerId: location.id, ...(familyId ? { familyId } : {}), coverage: 'hint', reviewed: true, blocks: unique });
  const candidates = checkCandidates(check);
  audit.push({ markerId: location.id, sourceKey: location.sourceKey ?? null, itemId: location.itemId ?? null, check: check ?? null, candidates,
    disposition: location.itemId ? 'existing-link-preserved' : candidates.length === 1 ? 'exact-rule-candidate-not-runtime-validated' : candidates.length > 1 ? 'ambiguous-existing-goals' : check && kinds[check[0]] ? 'new-evidence-candidate-not-runtime-validated' : check ? 'composite-or-held-evidence-not-pickup-proof' : 'no-supported-source-check',
    methodSpecificity: ways || extra.how || extra.shop || extra.vendor || extra.machine || extra.fight || extra.reward ? 'structured-acquisition' : kind === 'task' && questFacts[data[1]]?.action ? 'reviewed-quest-action' : resourceActions[type] ? 'resource-interaction' : 'pickup-action-and-map-position',
    available: { method: unique.some(block => ['step','alternative'].includes(block.kind)) || !!familyId, location: true, cost: unique.some(block => block.amount != null), requirements: unique.some(block => block.kind === 'requirement'), alternatives: unique.some(block => block.kind === 'alternative'), routeVerified: false },
  });
}
writeFileSync('scripts/data/occurrence-guidance-overrides.json', `${JSON.stringify({ sources: [source, latestSource], families: [...families.values()], occurrences }, null, 2)}\n`);
writeFileSync('docs/collectible-occurrence-evidence.json', `${JSON.stringify({ sourceRevision: PHARLOOM_REVISION, definition: 'Collectible occurrences include resource sources and alternate positions, not unique item totals. Candidate checks are not runtime support.', count: audit.length, entries: audit }, null, 2)}\n`);
process.stdout.write(`${JSON.stringify({ occurrences: occurrences.length, families: families.size, dispositions: audit.reduce((acc,row) => ({...acc,[row.disposition]:(acc[row.disposition]??0)+1}),{}) })}\n`);
