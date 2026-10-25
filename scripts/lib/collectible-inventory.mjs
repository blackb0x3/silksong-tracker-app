/** Classify scope independently of optional completion links. No identity guessing. */
export function mergedLocations(base, expanded) {
  const replaced = new Set(expanded.replacedIds);
  return [...base.locations.filter(location => !replaced.has(location.id)), ...expanded.locations];
}
export function isCollectibleLocation(location, types) {
  const type = types.find(type => type.id === location.typeId);
  return ['Collectibles', 'Items', 'Equipment'].includes(type?.group)
    || location.typeId === 'map-type.qitem'
    || location.id === 'Room_CrowCourt_02|Crawbell';
}
