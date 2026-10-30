import { useState } from "react";
import { completedMarkerBadgeUrl, getMarkerTypeIcon } from "../lib/atlasMarkerIcons";
import type { AtlasCompletionState } from "../lib/atlasTypeCompletion";

/** Fixed-size palette version of the map's circle, item image and state badge.
 * Labels/descriptions belong to its enclosing type control or key entry. */
export function PaletteMarker({ typeId, state, count }: {
  typeId: string; state: AtlasCompletionState; count?: number;
}) {
  const icon = getMarkerTypeIcon(typeId);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const source = failedSource === icon.src ? getMarkerTypeIcon("unknown").src : icon.src;
  return <svg className="map-key-sample" viewBox="0 0 24 24" aria-hidden="true">
    <circle className={`room-marker state-${state}`} cx={12} cy={12} r={9} style={{ r: 9 }} />
    {count === undefined
      ? <image href={source} x={5} y={5} width={14} height={14} onError={() => setFailedSource(icon.src)} />
      : <text x={12} y={12} dominantBaseline="central" textAnchor="middle">{count}</text>}
    {state === "yes" && <image href={completedMarkerBadgeUrl} x={14} y={14} width={9} height={9} />}
  </svg>;
}
