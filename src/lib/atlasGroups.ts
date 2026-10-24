import type { AtlasRoom } from "./roomAtlas";
import { sceneRegionName } from "./sceneMap";

/** Coverage alone determines available groups; search and marker filters must not hide options. */
export function availableMapGroups(rooms: readonly AtlasRoom[], unlockedRooms: ReadonlySet<string> | null): string[] {
  return [...new Set(rooms
    .filter(room => unlockedRooms === null || unlockedRooms.has(room.id))
    .map(room => sceneRegionName(room.id))
    .filter((name): name is string => name !== null))].sort();
}

/** A previously chosen group may disappear after a coverage or saved-profile change. */
export function effectiveMapGroup(selected: string, available: readonly string[]): string {
  return available.includes(selected) ? selected : "";
}
