// Original factual rendering of pinned Pharloom's structured acquisition tables.
// No upstream HTML, game flavour text or executable expressions are rendered.
export const PHARLOOM_SOURCE = 'source.pharloom';
export const plainName = value => typeof value === 'string' ? value : value?.en ?? '';
export function fact(kind, text, path = 'js/how.js', extra = {}) {
  return { kind, text, sourceId: PHARLOOM_SOURCE, sourcePath: path, review: 'reviewed', ...extra };
}
const flagRequirements = {
  ArchitectMentionedWebShot: 'Discuss the Ruined Tool repair with the Twelfth Architect.',
  ForgeDaughterMentionedWebShot: 'Discuss the Ruined Tool repair with the Forge Daughter.',
  hasBrolly: 'Drifter\'s Cloak is required.',
  hasHarpoonDash: 'Clawline is required.',
};
const artNames = { needolin: 'Needolin', clawline: 'Clawline', 'swift-step': 'Swift Step', 'faydown-cloak': 'Faydown Cloak' };
export function acquisitionWays(ways, tables, { label = 'this item', path = 'js/how.js', alternate = false } = {}) {
  const how = tables.how ?? tables;
  const co = tables.collectibles ?? {};
  const marks = tables.marks ?? [];
  const npc = id => plainName(how.NPCS?.[id]) || id?.split('-').map(word => word[0]?.toUpperCase() + word.slice(1)).join(' ') || 'the item giver';
  const wish = index => plainName(co.WISHES?.[index]?.[4]);
  const result = [];
  for (const way of ways ?? []) {
    const extras = way.act ? { acts: [String(way.act)] } : {};
    const block = (kind, text, more = {}) => result.push(fact(kind, text, path, { ...extras, ...more }));
    const action = alternate || ways.length > 1 ? 'alternative' : 'step';
    switch (way.kind) {
      case 'shop':
        block(action, `Purchase ${label} from ${npc(way.vendor)}.`, way.price == null || action !== 'alternative' ? {} : { amount: way.price, currency: 'Rosaries' });
        if (way.price != null && action !== 'alternative') block('cost', `${npc(way.vendor)} purchase.`, { amount: way.price, currency: 'Rosaries' });
        if (way.craftmetal) block('cost', 'The purchase also requires Craftmetal.', { amount: way.craftmetal, currency: 'Craftmetal' });
        if (way.paleOil) block('cost', 'The purchase also requires Pale Oil.', { amount: way.paleOil, currency: 'Pale Oil' });
        break;
      case 'wish': {
        const title = wish(way.wish) || marks.find(mark => mark.quest === way.quest)?.sub;
        block(action, `Complete ${title ? `the “${title}” wish` : 'the associated wish'}${way.by ? ` and collect the reward from ${npc(way.by)}` : ' and claim its reward'}.`);
        break;
      }
      case 'boss': {
        const name = plainName(tables.enemies?.FOES?.find(foe => foe.id === way.foe)?.name) || marks.find(mark => mark.key === `boss:${way.foe}`)?.name || way.foe.split('-').join(' ');
        block(action, `Defeat ${name} and claim ${label}.`);
        break;
      }
      case 'craft': block(action, `Craft ${label} at a crafting table.`); if (way.craftmetal) block('cost', 'Crafting material required.', { amount: way.craftmetal, currency: 'Craftmetal' }); break;
      case 'npc':
        block(action, `Receive ${label} from ${plainName(way.who) || npc(way.npc)}.`);
        if (way.bring) block('requirement', `Bring ${plainName(way.bring.name)} first.`);
        break;
      case 'challenge': block(action, `Complete ${plainName(way.who) || npc(way.npc)}'s challenge to receive ${label}.`); break;
      case 'fleas': block(action, `Rescue ${way.fleas === 'all' ? 'all Lost Fleas' : `${way.fleas} Lost Fleas`}, then collect ${label} from ${npc(way.npc)}.`); break;
      case 'found': block(action, `Collect ${label} at its marked pickup location.`); if (way.when) block('caveat', 'This pickup alternative depends on its owner or quest state; an Act label alone does not establish availability.'); break;
      case 'speed': block(action, `Complete the speed challenge and claim ${label} as its prize.`); break;
      case 'chapel': { const title = plainName(co.WISHES?.find(row => row[2]?.[0] === 'quest' && row[2][1] === way.wish)?.[4]); block(action, `Reach ${label} through ${plainName(way.place)} after ${title ? `completing “${title}”` : 'completing the associated wish'}.`); break; }
      case 'moved': block(action, `${label} moves to this location${way.npc ? ` with ${npc(way.npc)}` : ''}${way.act ? ` in Act ${way.act}` : ''}.`); break;
      default: throw new Error(`Unreviewed acquisition method: ${way.kind}`);
    }
    for (const index of way.after ?? []) {
      const title = typeof index === 'number' ? wish(index) : plainName(co.WISHES?.find(row => row[2]?.[0] === 'quest' && row[2][1] === index)?.[4]) || marks.find(mark => mark.quest === index)?.sub;
      block('requirement', title ? `Complete “${title}” before this offer becomes available.` : 'A preceding wish must be completed before this offer becomes available.');
    }
    for (const flag of way.needs ?? []) block('requirement', flagRequirements[flag] ?? 'An additional conversation or progression condition is required; its player-facing requirement has not been verified.');
  }
  return result;
}
export function acquisitionNeeds(need, tables) {
  if (!need) return [];
  const how = tables.how ?? tables;
  const keys = (need.keys ?? []).map(id => plainName(how.KEYS?.[id]?.name) || id);
  const arts = (need.arts ?? []).map(id => artNames[id] || tables.marks?.find(mark => mark.key === `arts:${id}`)?.name || id);
  const result = [];
  if (keys.length) result.push(fact('requirement', `${keys.join(' and ')} ${keys.length === 1 ? 'is' : 'are'} required for the locked route${need.or ? `; ${artNames[need.or] || need.or} provides an alternative` : ''}.`));
  if (arts.length) result.push(fact('requirement', `${arts.join(' and ')} ${arts.length === 1 ? 'is' : 'are'} required.`));
  return result;
}
