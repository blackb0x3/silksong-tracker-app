import { z } from "zod";
import source from "../content/map-reveal-rules.json";
import type { MapReveal, SavedProgress } from "./ipc";
import { worldAtlas, worldPoint, type WorldPiece } from "./worldAtlas";
import type { AtlasMarker, AtlasRoom } from "./roomAtlas";

type Rule = boolean | ["flag", string] | ["is" | "has" | "lt" | "gt", string, string | number | boolean] | ["not", Rule] | ["all" | "any", ...Rule[]];
const rule: z.ZodType<Rule> = z.lazy(() => z.union([
  z.boolean(), z.tuple([z.literal("flag"), z.string()]),
  z.tuple([z.enum(["is", "has", "lt", "gt"]), z.string(), z.union([z.string(), z.number().finite(), z.boolean()])]),
  z.tuple([z.literal("not"), rule]), z.tuple([z.enum(["all", "any"])]).rest(rule),
]));
const index = z.number().int().min(-1);
const pieceSchema = z.strictObject({
  s: z.string(), a: z.string(), st: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  w: z.array(z.array(index).min(1)).min(1), r: index.optional(),
  ws: z.array(rule).optional(), wc: z.array(rule).optional(), hide: rule.optional(), off: rule.optional(),
  dark: z.number().optional(), asleep: z.number().optional(), act3: z.number().optional(),
  parent: z.string().optional(), ifAll: z.array(z.string()).optional(), ownerSceneId: z.string().nullable(),
});
export const mapRevealRules = z.strictObject({
  sourceRevision: z.string(), fields: z.array(z.string()), zones: z.record(z.string(), z.string().nullable()),
  pieces: z.array(pieceSchema),
}).parse(source);
type PieceRule = z.infer<typeof pieceSchema>;
type Truth = boolean | null;
const and = (values: Truth[]): Truth => values.includes(false) ? false : values.includes(null) ? null : true;
const or = (values: Truth[]): Truth => values.includes(true) ? true : values.includes(null) ? null : false;
function evaluate(condition: Rule, values: MapReveal["values"]): Truth {
  if (typeof condition === "boolean") return condition;
  const [operation] = condition;
  if (operation === "all" || operation === "any") {
    const results = condition.slice(1).map(value => evaluate(rule.parse(value), values));
    return operation === "all" ? and(results) : or(results);
  }
  if (operation === "not") { const result = evaluate(condition[1], values); return result === null ? null : !result; }
  if (operation !== "flag" && operation !== "is" && operation !== "has" && operation !== "lt" && operation !== "gt") return null;
  const value = values[condition[1]];
  if (value === undefined) return null;
  if (operation === "flag") return typeof value === "boolean" ? value : null;
  if (operation === "is") return value === condition[2];
  if (operation === "has") return typeof value === "string" && typeof condition[2] === "string" ? value.includes(condition[2]) : null;
  if (typeof value !== "number" || typeof condition[2] !== "number") return null;
  return operation === "lt" ? value < condition[2] : value > condition[2];
}
function alternate(conditions: Rule[], values: MapReveal["values"]): number | null {
  for (let i = 0; i < conditions.length; i++) {
    const result = evaluate(conditions[i] ?? false, values);
    if (result === null) return null;
    if (result) return i;
  }
  return conditions.length;
}
function wholeCell(piece: PieceRule, values: MapReveal["values"]): number | null {
  const sprite = alternate(piece.ws ?? [], values), tint = alternate(piece.wc ?? [], values);
  return sprite === null || tint === null ? null : piece.w[sprite]?.[tint] ?? null;
}
/** Exact saved map records, ownership, quill and per-piece conditions; never infer from visits. */
export function unlockedMapPieces(progress: SavedProgress | null): WorldPiece[] {
  const reveal = progress?.mapReveal;
  if (!reveal) return [];
  const mappedIds = reveal.mappedSceneIds === null ? null : new Set(reveal.mappedSceneIds);
  const byId = new Map(mapRevealRules.pieces.map(piece => [piece.s, piece]));
  const memo = new Map<string, Truth>();
  const mapped = (piece: PieceRule): Truth => {
    if (memo.has(piece.s)) return memo.get(piece.s) ?? null;
    memo.set(piece.s, false); // Cycle protection for parent references.
    const result = or([
      reveal.allRooms,
      mappedIds === null ? null : mappedIds.has(piece.s),
      piece.ifAll ? mappedIds === null ? null : piece.ifAll.every(id => mappedIds.has(id)) : false,
      piece.parent ? byId.has(piece.parent) ? mapped(byId.get(piece.parent) ?? piece) : null : false,
    ]);
    memo.set(piece.s, result);
    return result;
  };
  return mapRevealRules.pieces.flatMap(piece => {
    const flag = mapRevealRules.zones[piece.a];
    const ownership = flag ? reveal.values[flag] : false;
    if (or([reveal.allRooms, typeof ownership === "boolean" ? ownership : null]) !== true) return [];
    if (piece.dark || evaluate(piece.off ?? false, reveal.values) !== false || evaluate(piece.hide ?? false, reveal.values) !== false
      || (piece.act3 && reveal.values.act3MapUpdated !== true)) return [];
    const drawnWhole = and([or([piece.st === 2, mapped(piece)]), reveal.hasQuill]);
    // Unknown quill/mapping must not silently choose a more revealing drawing.
    if (drawnWhole === null && piece.st !== 2) return [];
    const cellIndex = drawnWhole === true || piece.st === 2 ? wholeCell(piece, reveal.values)
      : piece.asleep ? null : piece.st === 1 ? piece.r ?? null : null;
    if (cellIndex === null || cellIndex < 0 || !worldAtlas.cells[cellIndex]) return [];
    return [{ sceneId: piece.s, ownerSceneId: piece.ownerSceneId, region: piece.a, cellIndex }];
  });
}
export function pieceRooms(pieces: WorldPiece[]): Set<string> {
  return new Set(pieces.flatMap(piece => piece.ownerSceneId ? [piece.ownerSceneId] : []));
}
export function markerInMapPieces(marker: AtlasMarker, room: AtlasRoom, pieces: WorldPiece[]): boolean {
  const point = worldPoint(marker, room);
  return point !== null && pieces.some(piece => {
    if (piece.ownerSceneId !== marker.sceneId) return false;
    const cell = worldAtlas.cells[piece.cellIndex];
    return cell !== undefined && point.x >= cell.x && point.x <= cell.x + cell.width && point.y >= cell.y && point.y <= cell.y + cell.height;
  });
}
