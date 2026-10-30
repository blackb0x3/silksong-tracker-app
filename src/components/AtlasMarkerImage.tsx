import { useState } from "react";
import { completedMarkerBadgeUrl, getMarkerTypeIcon, markerIcon } from "../lib/atlasMarkerIcons";
import type { AtlasMarker } from "../lib/roomAtlas";

/** Item identity remains visible after completion; the small check is a separate
 * state badge. Labels and keyboard interaction belong to the enclosing target. */
export function AtlasMarkerImage({ marker, completed }: { marker: AtlasMarker; completed: boolean }) {
  const icon = markerIcon(marker);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const source = failedSource === icon.src ? getMarkerTypeIcon("unknown").src : icon.src;
  return <>
    <image
      className="atlas-marker-image"
      href={source}
      aria-hidden="true"
      pointerEvents="none"
      preserveAspectRatio="xMidYMid meet"
      onError={() => setFailedSource(icon.src)}
    />
    {completed && <image
      className="atlas-marker-completed"
      href={completedMarkerBadgeUrl}
      aria-hidden="true"
      pointerEvents="none"
    />}
  </>;
}
