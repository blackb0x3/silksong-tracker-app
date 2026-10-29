import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MapCategoryFilters } from "../components/MapCategoryFilters";
import { markerTypeEnabled, markerTypeId, markerTypeVisible } from "../lib/atlasMarkerTypes";
import { roomAtlas } from "../lib/roomAtlas";
import { uiPreferencesSchema } from "../lib/ipc";

const availableIds = ["map-type.needle", "map-type.tool-pouch", "category.mossberries"];
const markers = availableIds.map(id => {
  const marker = roomAtlas.locations.find(location => markerTypeId(location) === id);
  if (!marker) throw new Error(`Missing test marker type: ${id}`);
  return marker;
});
const defaults = uiPreferencesSchema.parse({
  version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all",
  spoilers: true, mapVisitedOnly: false, mapCategories: [],
});

function Filters({ initial = [], changed = () => {}, emptyView = false }: {
  initial?: string[]; changed?: (selection: string[]) => void; emptyView?: boolean;
}) {
  const [selection, setSelection] = useState(initial);
  return <>
    <MapCategoryFilters
      selection={selection}
      markers={emptyView ? [] : markers}
      availableMarkers={markers}
      onChange={next => {
        // Use the same persisted payload validation and JSON round trip as storage.
        const saved = uiPreferencesSchema.parse(JSON.parse(JSON.stringify({ ...defaults, mapCategories: next })));
        changed(saved.mapCategories);
        setSelection(saved.mapCategories);
      }}
    />
    <ul aria-label="Visible fixture markers">
      {markers.filter(marker => markerTypeVisible(marker, selection)).map(marker => <li key={marker.id}>{markerTypeId(marker)}</li>)}
    </ul>
  </>;
}

const equipment = () => screen.getByRole("checkbox", { name: "Equipment item types" });
const needle = () => screen.getByRole("checkbox", { name: /Needle upgrades/ });
const pouch = () => screen.getByRole("checkbox", { name: /Tool Pouch/ });
const berry = () => screen.getByRole("checkbox", { name: /Mossberries/ });

describe("map item group checkboxes", () => {
  it("hides and restores the coverage-available group without changing unrelated or unavailable types", () => {
    const changed = vi.fn<(selection: string[]) => void>();
    render(<Filters changed={changed} />);
    expect(equipment()).toBeChecked();
    fireEvent.click(equipment());
    expect(equipment()).not.toBeChecked();
    expect(equipment()).not.toBePartiallyChecked();
    expect(needle()).not.toBeChecked();
    expect(pouch()).not.toBeChecked();
    expect(berry()).toBeChecked();
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(1);
    const selection = changed.mock.calls.at(-1)?.[0];
    if (!selection) throw new Error("Expected persisted group selection");
    expect(markerTypeEnabled("map-type.crafting-kit", selection)).toBe(true);
    fireEvent.click(equipment());
    expect(equipment()).toBeChecked();
    expect(needle()).toBeChecked();
    expect(pouch()).toBeChecked();
    expect(berry()).toBeChecked();
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
  });

  it("reflects mixed child state and selects the entire group from mixed", () => {
    render(<Filters />);
    fireEvent.click(needle());
    expect(equipment()).toBePartiallyChecked();
    expect(equipment()).not.toBeChecked();
    expect(pouch()).toBeChecked();
    fireEvent.click(equipment());
    expect(equipment()).toBeChecked();
    expect(equipment()).not.toBePartiallyChecked();
    expect(needle()).toBeChecked();
    fireEvent.click(needle());
    fireEvent.click(pouch());
    expect(equipment()).not.toBeChecked();
    expect(equipment()).not.toBePartiallyChecked();
    expect(berry()).toBeChecked();
  });

  it("supports hide-all and show-all while keeping zero-count group types available", () => {
    render(<Filters initial={["category.none"]} emptyView />);
    expect(equipment()).not.toBeChecked();
    expect(equipment()).not.toBePartiallyChecked();
    fireEvent.click(equipment());
    expect(needle()).toBeChecked();
    expect(pouch()).toBeChecked();
    expect(berry()).not.toBeChecked();
    expect(needle().closest("label")).toHaveTextContent("0");
    fireEvent.click(screen.getByRole("button", { name: "Hide all types" }));
    expect(equipment()).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Show all types" }));
    expect(equipment()).toBeChecked();
    expect(berry()).toBeChecked();
  });

  it("restores persisted group state and expands a legacy selection before changing it", () => {
    let saved: string[] = [];
    const view = render(<Filters initial={["category.upgrades"]} changed={next => { saved = next; }} />);
    expect(equipment()).toBeChecked();
    expect(berry()).not.toBeChecked();
    fireEvent.click(equipment());
    expect(markerTypeEnabled("map-type.crafting-kit", saved)).toBe(true);
    view.unmount();
    render(<Filters initial={saved} />);
    expect(equipment()).not.toBeChecked();
    expect(needle()).not.toBeChecked();
    expect(pouch()).not.toBeChecked();
    expect(berry()).not.toBeChecked();
  });

  it("uses a labelled native checkbox with focus access and updates its mixed state", () => {
    render(<Filters initial={["map-type.needle"]} />);
    const group = equipment();
    expect(group).toHaveAttribute("type", "checkbox");
    expect(group).not.toHaveAttribute("tabindex", "-1");
    expect(group).toBePartiallyChecked();
    group.focus();
    expect(group).toHaveFocus();
    fireEvent.click(group);
    expect(group).toHaveFocus();
    expect(group).toBeChecked();
    expect(group).not.toBePartiallyChecked();
  });
});
