import { expect, it } from "vitest";
import { catalog } from "../lib/catalog";
import { formatPlayTime, gameMode, matchesFilters, goalCounts, unavailableAlternative } from "../lib/progressSelectors";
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

it("counts exclusive goals once, excludes variants and keeps unknown distinct", () => {
  const first = { ...entry, id: "item.choice-a", exclusiveGroup: "choice.test" };
  const second = { ...entry, id: "item.choice-b", exclusiveGroup: "choice.test" };
  const variant = { ...entry, id: "item.variant", variantOf: first.id };
  const entries = [first, second, variant];
  const states = new Map([[first.id, { id: first.id, acquired: "yes" as const, quantity: null }], [second.id, { id: second.id, acquired: "no" as const, quantity: null }]]);
  expect(goalCounts(entries, states)).toEqual({ total: 1, yes: 1, no: 0, unknown: 0 });
  expect(unavailableAlternative(second, entries, states)).toBe(true);
  expect(goalCounts(entries, new Map())).toEqual({ total: 1, yes: 0, no: 0, unknown: 1 });
});
