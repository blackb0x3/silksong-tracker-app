import { PaletteMarker } from "./PaletteMarker";

/** The type filters below are also the icon key, so there is only one type list. */
export function MapIconLegend() {
  return <details className="map-icon-key">
    <summary>Map key</summary>
    <p>The icon beside each item type below matches its map image. The checkbox shows or hides that type.</p>
    <dl>
      <div><dt><PaletteMarker typeId="unrecognized" state="yes" />Completed</dt><dd>Saved evidence marks this location complete.</dd></div>
      <div><dt><PaletteMarker typeId="unrecognized" state="no" />Missing</dt><dd>Saved evidence marks this location incomplete.</dd></div>
      <div><dt><PaletteMarker typeId="unrecognized" state="unknown" />Unknown</dt><dd>No reliable completion evidence is available.</dd></div>
      <div><dt><PaletteMarker typeId="unrecognized" state="mixed" />Mixed type completion</dt><dd>A green outline with amber fill means the type has different completion states. Only a solid green circle with a tick means every known location of that type is complete.</dd></div>
      <div><dt><PaletteMarker typeId="unrecognized" state="mixed" count={3} />Overlapping locations</dt><dd>A number counts visible locations grouped together. Select it to inspect each one. A green outline with amber fill means their completion states differ.</dd></div>
      <div><dt><PaletteMarker typeId="unrecognized" state="unknown" />Other location</dt><dd>A general location image is used when no specific type image is available. It does not indicate completion.</dd></div>
    </dl>
  </details>;
}
