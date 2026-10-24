import { RoomMap } from "./RoomMap";
import { useState } from "react";
import { CompletionTracker } from "./CompletionTracker";
import { SaveInspection } from "./SaveInspection";
import { SaveHelp } from "./SaveHelp";
import { SavedProgress } from "./SavedProgress";
import { SaveSelection } from "./SaveSelection";

export function AppMainLayout() {
  const [tab, setTab] = useState("Progress");
  const [mapTarget, setMapTarget] = useState<{ sceneId: string; itemId: string } | null>(null);
  const showLocation = (sceneId: string, itemId: string) => { setMapTarget({ sceneId, itemId }); setTab("Room atlas"); };
  return (
    <main className="app-shell">
      <p className="eyebrow">Offline companion</p>
      <h1>Silksong Tracker</h1>
      <nav className="main-tabs" aria-label="Main navigation">{["Progress", "Room atlas", "Save data", "Help"].map(name => <button key={name} aria-current={tab === name ? "page" : undefined} onClick={() => setTab(name)}>{name}</button>)}</nav>
      {tab === "Progress" && <><SaveSelection /><SavedProgress /><CompletionTracker showLocation={showLocation} /></>}
      {tab === "Room atlas" && <RoomMap key={mapTarget?.sceneId ?? "atlas"} target={mapTarget} />}
      {tab === "Save data" && <SaveInspection />}
      {tab === "Help" && <SaveHelp />}
    </main>
  );
}
