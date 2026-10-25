import React from "react";
import ReactDOM from "react-dom/client";
import { InitialApplication } from "./components/InitialApplication";
import "./lib/acquisitionGuidance";
import type { StartupState } from "./lib/startupReadiness";
import { decodeStartupArtwork } from "./lib/startupArtwork";
import { worldAtlasImageUrl, disableWorldAtlasImage } from "./lib/worldAtlas";

export function mountApplication(element: HTMLElement, report: (state: StartupState) => void) {
  const root = ReactDOM.createRoot(element);
  root.render(<React.StrictMode><InitialApplication report={report} /></React.StrictMode>);
  return () => root.unmount();
}
export function loadSharedArtwork() { return decodeStartupArtwork(worldAtlasImageUrl); }
export { disableWorldAtlasImage };
