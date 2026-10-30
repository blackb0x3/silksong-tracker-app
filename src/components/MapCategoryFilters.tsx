import { useEffect, useId, useMemo, useRef } from "react";
import { atlasMarkerTypes, markerGroups, markerTypeCounts, markerTypeEnabled, setMarkerTypesEnabled, toggleMarkerType } from "../lib/atlasMarkerTypes";
import { roomAtlas, type AtlasMarker } from "../lib/roomAtlas";
import type { SavedProgress } from "../lib/ipc";
import { atlasTypeCompletion, atlasTypeCompletionLabel } from "../lib/atlasTypeCompletion";
import { PaletteMarker } from "./PaletteMarker";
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

export function MapCategoryFilters({ selection, markers, availableMarkers = markers, progress = null, onChange }: {
  selection: string[]; markers: AtlasMarker[]; availableMarkers?: AtlasMarker[]; progress?: SavedProgress | null; onChange: (selection: string[]) => void;
}) {
  const descriptionId = useId();
  const completion = useMemo(() => atlasTypeCompletion(roomAtlas.locations, progress), [progress]);
  const counts = markerTypeCounts(markers);
  const available = markerTypeCounts(availableMarkers);
  return <section className="map-type-filters" aria-labelledby="map-types-heading">
    <h3 id="map-types-heading">Map item types</h3>
    <MapIconLegend />
    <div className="map-type-actions"><button onClick={() => onChange([])}>Show all types</button><button onClick={() => onChange(["category.none"])}>Hide all types</button></div>
    <p className="muted map-type-help" id="map-types-help">Counts are locations in the current view and filters, before type toggles. Types follow map coverage; hidden types remain selectable.</p>
    <p className="muted map-type-help">Circle colours summarize all known atlas locations of each type, regardless of filters. A green tick means all are collected; unknown locations prevent it. This is atlas coverage, not total game completion.</p>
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
          const total = completion.get(type.id);
          const summary = atlasTypeCompletionLabel(total);
          const statusId = `${descriptionId}-${type.id}`;
          return <label className={`map-type-option ${checked ? "" : "is-hidden"}`} key={type.id}>
            <input type="checkbox" checked={checked} aria-describedby={statusId} onChange={() => onChange(toggleMarkerType(type.id, selection))} />
            <span className="map-type-marker" title={summary}><PaletteMarker typeId={type.id} state={total?.state ?? "unknown"} /></span>
            <span id={statusId} hidden>{summary}</span>
            <span className="map-type-name">{type.label}</span>{" "}
            <span className="map-type-count" aria-label={`${counts.get(type.id) ?? 0} locations`}>{counts.get(type.id) ?? 0}</span>
          </label>;
        })}
      </fieldset>;
    })}
  </section>;
}
