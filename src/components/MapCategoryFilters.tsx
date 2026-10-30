import { useEffect, useRef } from "react";
import { atlasMarkerTypes, markerGroups, markerTypeCounts, markerTypeEnabled, setMarkerTypesEnabled, toggleMarkerType } from "../lib/atlasMarkerTypes";
import type { AtlasMarker } from "../lib/roomAtlas";
import { getMarkerTypeIcon } from "../lib/atlasMarkerIcons";
import { MapIconLegend } from "./MapIconLegend";
import "../MapCategoryFilters.css";

function GroupCheckbox({ group, checked, mixed, onChange }: {
  group: string; checked: boolean; mixed: boolean; onChange: (enabled: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (input.current) input.current.indeterminate = mixed;
  }, [mixed]);

  return <label className="map-type-group-option">
    <input
      ref={input}
      type="checkbox"
      aria-label={`${group} item types`}
      checked={checked}
      onChange={event => onChange(event.currentTarget.checked)}
    />
    <span>{group}</span>
  </label>;
}

export function MapCategoryFilters({ selection, markers, availableMarkers = markers, onChange }: {
  selection: string[]; markers: AtlasMarker[]; availableMarkers?: AtlasMarker[]; onChange: (selection: string[]) => void;
}) {
  const counts = markerTypeCounts(markers);
  const available = markerTypeCounts(availableMarkers);
  return <section className="map-type-filters" aria-labelledby="map-types-heading">
    <h3 id="map-types-heading">Map item types</h3>
    <MapIconLegend />
    <div className="map-type-actions"><button onClick={() => onChange([])}>Show all types</button><button onClick={() => onChange(["category.none"])}>Hide all types</button></div>
    <p className="muted map-type-help" id="map-types-help">Counts are locations in the current view and filters, before type toggles. Types follow map coverage; hidden types remain selectable.</p>
    {available.size === 0 && <p>No item types are available in this map coverage.</p>}
    {markerGroups.map(group => {
      const types = atlasMarkerTypes.filter(type => type.group === group && available.has(type.id));
      const selectedCount = types.filter(type => markerTypeEnabled(type.id, selection)).length;
      return types.length > 0 && <fieldset key={group} aria-describedby="map-types-help">
        <legend><GroupCheckbox
          group={group}
          checked={selectedCount === types.length}
          mixed={selectedCount > 0 && selectedCount < types.length}
          onChange={enabled => onChange(setMarkerTypesEnabled(types.map(type => type.id), selection, enabled))}
        /></legend>
        {types.map(type => {
          const checked = markerTypeEnabled(type.id, selection);
          const icon = getMarkerTypeIcon(type.id);
          return <label className={`map-type-option ${checked ? "" : "is-hidden"}`} key={type.id}>
            <input type="checkbox" checked={checked} onChange={() => onChange(toggleMarkerType(type.id, selection))} />
            <img className="map-type-icon" src={icon.src} alt="" aria-hidden="true" />
            <span className="map-type-name">{type.label}</span>{" "}
            <span className="map-type-count" aria-label={`${counts.get(type.id) ?? 0} locations`}>{counts.get(type.id) ?? 0}</span>
          </label>;
        })}
      </fieldset>;
    })}
  </section>;
}
