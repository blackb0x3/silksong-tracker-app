import { roomAtlas } from "./roomAtlas";
import { markerInMapPieces, pieceRooms } from "./mapReveal";
import { worldPoint, type WorldPiece } from "./worldAtlas";

const rooms = new Map(roomAtlas.rooms.map(room => [room.id, room]));
/** Discovery options ignore their own checkboxes and transient search/status filters. */
export function atlasCoverageMarkers(pieces?: WorldPiece[]) {
  const owners = pieces ? pieceRooms(pieces) : null;
  return roomAtlas.locations.filter(marker => {
    const room = rooms.get(marker.sceneId);
    return room && (!owners || owners.has(room.id)) && worldPoint(marker, room) !== null
      && (!pieces || markerInMapPieces(marker, room, pieces));
  });
}
