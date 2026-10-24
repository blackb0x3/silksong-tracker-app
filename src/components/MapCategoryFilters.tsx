import { atlasMarkerTypes, markerGroups, markerTypeCounts, markerTypeEnabled, toggleMarkerType } from "../lib/atlasMarkerTypes";
import type { AtlasMarker } from "../lib/roomAtlas";
import "../MapCategoryFilters.css";

export function MapCategoryFilters({ selection, markers, availableMarkers = markers, onChange }: {
  selection: string[]; markers: AtlasMarker[]; availableMarkers?: AtlasMarker[]; onChange: (selection: string[]) => void;
}) {
  const counts = markerTypeCounts(markers);
  const available = markerTypeCounts(availableMarkers);
  return <section className="map-type-filters" aria-labelledby="map-types-heading">
    <h3 id="map-types-heading">Map item types</h3>
    <div className="map-type-actions"><button onClick={() => onChange([])}>Show all types</button><button onClick={() => onChange(["category.none"])}>Hide all types</button></div>
    <p className="muted map-type-help" id="map-types-help">Counts are locations in the current view and filters, before type toggles. Types follow map coverage; hidden types remain selectable.</p>
    {available.size === 0 && <p>No item types are available in this map coverage.</p>}
    {markerGroups.map(group => {
      const types = atlasMarkerTypes.filter(type => type.group === group && available.has(type.id));
      return types.length > 0 && <fieldset key={group} aria-describedby="map-types-help"><legend>{group}</legend>
        {types.map(type => {
          const checked = markerTypeEnabled(type.id, selection);
          return <label className={`map-type-option ${checked ? "" : "is-hidden"}`} key={type.id}>
            <input type="checkbox" checked={checked} onChange={() => onChange(toggleMarkerType(type.id, selection))} />
            <span className="map-type-name">{type.label}</span><span className="map-type-count" aria-label={`${counts.get(type.id) ?? 0} locations`}>{counts.get(type.id) ?? 0}</span>
          </label>;
        })}
      </fieldset>;
    })}
  </section>;
}
