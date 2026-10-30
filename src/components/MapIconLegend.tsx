import { completedMarkerBadgeUrl, getMarkerTypeIcon } from "../lib/atlasMarkerIcons";

function StatusSample({ state, count }: { state: "yes" | "no" | "unknown" | "mixed"; count?: number }) {
  const icon = getMarkerTypeIcon("unrecognized");
  return <svg className="map-key-sample" viewBox="0 0 24 24" aria-hidden="true">
    <circle className={`room-marker state-${state}`} cx={12} cy={12} r={9} style={{ r: 9 }} />
    {count === undefined && <image href={icon.src} x={5} y={5} width={14} height={14} />}
    {count !== undefined && <text x={12} y={12} dominantBaseline="central" textAnchor="middle">{count}</text>}
    {state === "yes" && <image href={completedMarkerBadgeUrl} x={14} y={14} width={9} height={9} />}
  </svg>;
}

/** The type filters below are also the icon key, so there is only one type list. */
export function MapIconLegend() {
  const fallback = getMarkerTypeIcon("unrecognized");
  return <details className="map-icon-key">
    <summary>Map key</summary>
    <p>The icon beside each item type below matches its map image. The checkbox shows or hides that type.</p>
    <dl>
      <div><dt><StatusSample state="yes" />Completed</dt><dd>Saved evidence marks this location complete.</dd></div>
      <div><dt><StatusSample state="no" />Missing</dt><dd>Saved evidence marks this location incomplete.</dd></div>
      <div><dt><StatusSample state="unknown" />Unknown</dt><dd>No reliable completion evidence is available.</dd></div>
      <div><dt><StatusSample state="mixed" count={3} />Overlapping locations</dt><dd>A number counts visible locations grouped together. Select it to inspect each one. A green outline with amber fill means their completion states differ.</dd></div>
      <div><dt><img src={fallback.src} alt="" aria-hidden="true" />Other location</dt><dd>A general location image is used when no specific type image is available. It does not indicate completion.</dd></div>
    </dl>
  </details>;
}
