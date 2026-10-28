// Development-only import of factual locations from the pinned, attributed MIT source.
// No game artwork, descriptions, upstream application code, or runtime fetch is bundled.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { reviewedCollectibleItemId, reviewedAtlasItemId, equivalentSourceRules, sourceToolCheck, reviewedAtlasActs } from './lib/reviewed-collectible-links.mjs';
import { extractLiteralTables } from './lib/load-pharloom-knowledge.mjs';

const revision = 'ebcc2e9bda3c84ba3529d982d429a724b94597eb';
const source = resolve(process.argv[2] ?? '');
if (execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() !== revision) throw new Error('Source revision mismatch');
execFileSync('git', ['-C', source, 'diff', '--quiet', 'HEAD', '--', 'js']);
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const base = read('src/content/room-atlas.json');
const world = read('src/content/world-atlas.json');
const catalog = read('src/content/catalog.json');
const context = vm.createContext({ Intl, document: { documentElement: { style: { setProperty() {} } }, addEventListener() {} }, window: { addEventListener() {} } });
for (const name of ['i18n', 'map', 'graph', 'rooms', 'collectibles', 'spots', 'data', 'people', 'quests', 'journal', 'journal-rooms', 'gauntlets', 'enemies', 'completion', 'how', 'map-fixes', 'hero', 'crest-slots', 'savefile', 'engine']) {
  vm.runInContext(readFileSync(join(source, 'js', `${name}.js`), 'utf8'), context, { timeout: 10000 });
}
vm.runInContext(`SS.app = { t: SS.i18n.t, pick: SS.i18n.pick, esc: v => v, NT: () => '', brackets: v => v, screenHead: () => '', prefs: {lang:'en'}, savePrefs(){}, render(){}, actions:{}, screens:{}, game:()=>null, gameMeta:()=>null, NF:[new Intl.NumberFormat('en')], gauntletName:id=>id };`, context);
vm.runInContext(readFileSync(join(source, 'js/app-map.js'), 'utf8'), context, { timeout: 10000 });
const S = context.SS;
const marks = S.app.mapApi.list();
const rooms = new Map(base.rooms.map(r => [r.id.toLowerCase(), r]));
const placed = new Map(world.rooms.map(r => [r.sceneId.toLowerCase(), r]));
const owners = new Map(read('src/content/map-reveal-rules.json').pieces.filter(p => p.ownerSceneId).map(p => [p.s.toLowerCase(), p.ownerSceneId]));
const entries = catalog.entries;
const { ART_PD } = extractLiteralTables(readFileSync(join(source, 'js/savefile.js'), 'utf8'), ['ART_PD']);
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const translations = { bool: 'sceneDataBool', flag: 'flag', min: 'flagMin', quest: 'quest', relic: 'relic', memento: 'mementoDeposit', visited: 'sceneVisited', tool: 'tool', geo: 'sceneDataGeo', int: 'sceneDataInt' };
function sourceCheck(m) {
  const key = m.key.split(':');
  if (key[0] === 'piece') return S.collectibles.PIECES[Number(key[1])]?.[2];
  if (key[0] === 'extra') return S.spots.EXTRAS[Number(key[1])]?.[2];
  if (key[0] === 'boss') return S.spots.BOSSES.find(x => x[0] === key[1])?.[2];
  if (key[0] === 'task') return S.spots.TASKS[Number(key[1])]?.[2];
  if (key[0] === 'bell') return ['flag', key[1]];
  if (key[0] === 'tools') return sourceToolCheck(m, S.collectibles.TOOLS, S.spots.VARIANTS ?? {});
  if (key[0] === 'crests') return ['crest', S.collectibles.CRESTS[key[1]]];
  if (key[0] === 'arts' && ART_PD[key[1]]) return ['flag', ART_PD[key[1]]];
  if (key[0] === 'pin') return S.map.PINS[Number(key[1])]?.[4] ?? null;
  return null;
}
function linked(m) {
  const check = sourceCheck(m);
  // Exact compound alternatives and exact object identities take precedence
  // over display-name matching. Save identifiers retain significant whitespace.
  const rules = equivalentSourceRules(check, translations);
  const exact = rules ? entries.filter(entry => JSON.stringify(entry.rules) === JSON.stringify(rules)) : [];
  if (exact.length === 1) return exact[0];
  if (check && (translations[check[0]] || check[0] === 'crest')) {
    const kind = translations[check[0]] ?? check[0];
    const args = check.slice(1);
    const matches = entries.filter(e => e.rules.length === 1 && e.rules[0].kind === kind && JSON.stringify(e.rules[0].args) === JSON.stringify(args));
    if (matches.length === 1) return matches[0];
    const sameName = matches.filter(e => norm(e.label) === norm(m.name));
    if (sameName.length === 1) return sameName[0];
  }
  // Exact unique names are only used for named equipment/people/encounters, not repeated pickups or quest rewards.
  if (['tools-red', 'tools-blue', 'tools-yellow', 'tools-other', 'crests', 'arts', 'arts-other', 'skills', 'boss', 'beast'].includes(m.layer)) {
    const matches = entries.filter(e => norm(e.label) === norm(m.name));
    if (matches.length === 1) return matches[0];
    const category = m.layer === 'boss' ? 'category.bosses' : m.layer === 'beast' ? 'category.hunter-s-journal' : '';
    const specific = matches.filter(e => e.categoryId === category);
    if (specific.length === 1) return specific[0];
  }
  return null;
}
const categories = {
  'mask-shard':'category.mask-shards', 'spool-fragment':'category.spool-fragments', 'memory-locket':'category.memory-lockets', craftmetal:'category.craftmetals', 'pale-oil':'category.pale-oil', flea:'category.lost-fleas', crests:'category.crests', mossberry:'category.mossberries', silkeater:'category.silkeaters', memento:'category.mementos', bellway:'category.bellways', ventrica:'category.ventrica-stations', boss:'category.bosses', beast:'category.hunter-s-journal', map:'map-type.maps', rosaries:'map-type.rosaries', shards:'map-type.shards', bellshrine:'map-type.bells', key:'map-type.keys', bellhome:'category.bellhome',
};
const groupOf = layer => ['bench','bellway','ventrica','bellshrine','shop','shakra','person','giver','npc','bellhome'].includes(layer) ? 'Points of interest'
  : ['boss','beast','gauntlet','void-mass'].includes(layer) ? 'Enemies'
  : ['qitem','goal','wspot','wishwall'].includes(layer) ? 'Quests'
  : ['wall','shortcut','lever','gate','lock','silkwall','lift','masked'].includes(layer) ? 'Other'
  : ['rosary-cache','shard-cache','bead','silk-cocoon','map','rosaries','shards','key','keyitem','craftmetal','pale-oil','mossberry','silkeater'].includes(layer) ? 'Items'
  : ['needle','tool-pouch','crafting-kit','skills','arts','arts-other','crests','eva'].includes(layer) || layer.startsWith('tools-') ? 'Equipment' : 'Collectibles';
const labels = { bench:'Benches', bellway:'Bellway stations', ventrica:'Ventrica stations', boss:'Bosses', beast:"Journal enemies", shop:'Vendors', shakra:'Shakra', person:'Item givers', giver:'Wish givers', npc:'NPCs', gauntlet:'Arena battles', 'void-mass':'Void Masses', 'wall':'Breakable walls', shortcut:'Shortcuts', lever:'Levers and pressure plates', gate:'Gates', lock:'Locks', silkwall:'Silk barriers', lift:'Lifts', masked:'Hidden corners', qitem:'Quest items', goal:'Main objectives', wspot:'Wish objectives', wishwall:'Wishwalls', 'tools-red':'Red tools', 'tools-blue':'Blue tools', 'tools-yellow':'Yellow tools', 'tools-other':'Tool variants', arts:'Abilities', 'arts-other':'Additional abilities', skills:'Silk Skills', map:'Area maps', 'rosary-cache':'Rosary caches', 'shard-cache':'Shell Shard caches', bead:'Loose rosaries', 'silk-cocoon':'Silk cocoons', rosaries:'Rosary bundles', shards:'Shard pouches', 'bellshrine':'Bell shrines', 'mossberry':'Mossberries' };
const typeId = layer => categories[layer] ?? `map-type.${layer}`;
const layerLabels = new Map(S.app.mapApi.LAYERS.map(l => [l.id, l.name()]));
const types = [...new Set(marks.map(m => m.layer))].map(layer => ({ id:typeId(layer), label:labels[layer] ?? layerLabels.get(layer) ?? layer, group:groupOf(layer), aliases: layer.startsWith('tools-') ? ['category.tools'] : ['arts','arts-other','skills'].includes(layer) ? ['category.abilities'] : ['bone-scroll','weaver-effigy','choral-commandment','rune-harp','psalm-cylinder','arcane-egg'].includes(layer) ? ['category.relics'] : [] }));
const objectAliases = { 'Coral Ingredient':'Crustnut', 'Great Shard':'Beast Shard', 'Wood Witch Item':'Twisted Bud', 'Snare Soul Swamp Bug':"Seeker's Soul", 'Broken SilkShot':'Ruined Tool', 'Shell Flower':'Pollip Heart', 'Ward Key':'White Key' };
function legacyLayer(old) {
  const object = old.id.split('|')[1];
  if (object.startsWith('Rosary_Set_')) return 'rosaries';
  if (object.endsWith(' Map')) return 'map';
  if (object === 'Crest Socket Unlocker') return 'memory-locket';
  if (object === 'Shard Pouch') return 'shards';
  if (object.startsWith('Bell_bellShrine')) return 'bellshrine';
  return null;
}
const replaced = new Set();
const omissions = [];
const locations = [];
for (const m of marks) {
  const resolved = S.rooms.roomOf(m.scene);
  const ownerId = owners.get(m.scene.toLowerCase()) ?? owners.get(resolved?.scene.toLowerCase()) ?? resolved?.scene;
  const room = rooms.get(ownerId?.toLowerCase()) ?? rooms.get(S.rooms.graphScene(m.scene)?.toLowerCase());
  const geometry = room && placed.get(room.id.toLowerCase());
  const point = S.app.mapApi.pointOf(m);
  if (!room || !geometry || !point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    omissions.push({ key:m.key, scene:m.scene, reason:'No verified drawable scene transform' }); continue;
  }
  const entry = linked(m);
  const localPosition = geometry.width > 0 && geometry.height > 0;
  const x = localPosition ? (point.x - geometry.x) / geometry.width * room.width : room.width / 2;
  const y = localPosition ? (1 - (point.y - geometry.y) / geometry.height) * room.height : room.height / 2;
  const check = sourceCheck(m);
  const candidates = base.locations.filter(old => !replaced.has(old.id) && old.sceneId === room.id && (
    (entry && old.itemId === entry.id)
    || (m.key.startsWith('tools:') && S.collectibles.TOOLS[m.key.split(':')[1]]?.includes(old.id.split('|')[1]))
    || (objectAliases[old.id.split('|')[1]] === m.name)
    || (!localPosition && legacyLayer(old) === m.layer)
    || (check?.[0] === 'bool' && norm(old.id.split('|')[1]) === norm(check[2]))
    || (legacyLayer(old) === m.layer && Math.hypot(old.x-x,old.y-y) < 4)
    || (m.layer === 'bellshrine' && old.id.split('|')[1] === `Bell_${m.key.split(':')[1]}`)
    || ((norm(old.label) === norm(m.name) || norm(old.label).startsWith(norm(m.name))) && Math.hypot(old.x-x,old.y-y) < 5)
  ));
  const exactObjects = m.key.startsWith('tools:') ? candidates.filter(old => S.collectibles.TOOLS[m.key.split(':')[1]]?.includes(old.id.split('|')[1])) : [];
  const previous = exactObjects.length === 1 ? exactObjects[0] : candidates.length === 1 ? candidates[0] : null;
  if (previous) replaced.add(previous.id);
  // A mode-dependent pickup is one location (Dead Bug's Purse / Shell Satchel),
  // not an absent Classic-only object in a Steel Soul save.
  const linkedEntry = previous && entry?.variantOf && entry.variantOf === previous.itemId && entry.mode !== 'all'
    ? entries.find(candidate => candidate.id === previous.itemId) ?? entry : entry;
  const explicitPoint = m.at || S.spots.XY[m.key] || m.key.startsWith('pin:');
  const id = previous?.id ?? `pharloom:${m.key}`;
  locations.push({ id, sceneId:room.id, sourceSceneId:m.scene, sourceKey:m.key, label:linkedEntry?.label ?? (previous?.itemId ? previous.label : m.name), itemId:linkedEntry?.id ?? previous?.itemId ?? null,
    x:previous?.x ?? +x.toFixed(6), y:previous?.y ?? +y.toFixed(6), worldPosition:{x:point.x,y:point.y}, typeId:typeId(m.layer), localPosition:localPosition || !!previous, precision:explicitPoint ? 'point' : 'scene',
    ...(m.act ? { acts:[String(m.act)] } : {}), ...(m.layer === 'beast' ? { population:m.n ?? 1 } : {}),
  });
}
// Reviewed quest rewards share a quest rule with a task; preserve marker identity/position.
for (const location of locations) {
  const mark = marks.find(mark => mark.key === location.sourceKey);
  const reviewed = reviewedCollectibleItemId(location.id, location.sourceKey, mark && sourceCheck(mark), entries);
  if (reviewed) location.itemId = reviewed;
  const atlasReview = reviewedAtlasItemId(location, mark && sourceCheck(mark), entries);
  if (atlasReview) {
    location.itemId = atlasReview;
    const acts = reviewedAtlasActs(location);
    if (acts) location.acts = acts;
  }
}
// Remembered catalog-level type choices still enable their more specific map families.
for (const type of types) {
  const legacyCategories = locations.filter(marker => marker.typeId === type.id && marker.itemId)
    .flatMap(marker => entries.find(entry => entry.id === marker.itemId)?.categoryId ?? []);
  type.aliases = [...new Set([...type.aliases, ...legacyCategories])].filter(id => id !== type.id);
}
// Remaining legacy points retain their original provenance and identifiers.
const result = { version:1, sourceRevision:revision, sourceCount:marks.length, types, locations, replacedIds:[...replaced], omissions };
writeFileSync('src/content/atlas-locations.json',JSON.stringify(result)+'\n');
process.stdout.write(JSON.stringify({ source:marks.length, imported:locations.length, types:types.length, linked:locations.filter(x=>x.itemId).length, replaced:replaced.size, omitted:omissions.length })+'\n');
