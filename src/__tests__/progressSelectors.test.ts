import { expect, it } from "vitest";
import { catalog } from "../lib/catalog";
import { formatPlayTime, gameMode, matchesFilters } from "../lib/progressSelectors";
const entry = catalog.entries[0]!;
const base = { acts: ["1", "2", "3"], status: "all", query: "", spoilers: false };
it("filters multiple acts without treating unknown as missing", () => {
  expect(matchesFilters(entry, undefined, base)).toBe(true);
  expect(matchesFilters(entry, undefined, { ...base, acts: [] })).toBe(false);
  expect(matchesFilters(entry, undefined, { ...base, status: "no" })).toBe(false);
  expect(matchesFilters(entry, { id: entry.id, acquired: "no", quantity: null }, { ...base, status: "no" })).toBe(true);
});
it("does not reveal protected names through search", () => {
  expect(matchesFilters(entry, undefined, { ...base, query: entry.label })).toBe(false);
  expect(matchesFilters(entry, undefined, { ...base, query: entry.label, spoilers: true })).toBe(true);
  expect(matchesFilters(entry, { id: entry.id, acquired: "yes", quantity: null }, { ...base, query: entry.label })).toBe(true);
});
it("only labels evidenced modes and formats long play time", () => {
  expect([undefined, null, 99].map(gameMode)).toEqual(["unknown", "unknown", "unknown"]);
  expect(gameMode(0)).toBe("classic"); expect(gameMode(1)).toBe("steel");
  expect(formatPlayTime(null)).toBe("Unknown"); expect(formatPlayTime(360061)).toBe("100h 1m");
});
