import { RoomMap } from "./RoomMap";
import { useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
import { CompletionTracker } from "./CompletionTracker";
import { SaveInspection } from "./SaveInspection";
import { SaveHelp } from "./SaveHelp";
import { TrackingPanel } from "./TrackingPanel";
import { DetailsDialog } from "./DetailsDialog";
import { SaveSelection } from "./SaveSelection";
import { SavedProgress } from "./SavedProgress";
import { SavedStatusDock } from "./SavedStatusDock";
import { PageHeader } from "./PageHeader";
import { HeaderActionsContext } from "../lib/headerActions";
import { AppNavigationContext, type AppTab, type ProgressTarget } from "../lib/appNavigation";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import "../AppShell.css";
import "../TrackedMode.css";
import { trackedMode } from "../lib/trackedMode";

const titles: Record<AppTab, string> = { Progress: "Progress overview", "Room atlas": "Silksong Tracker", "Save data": "Save data", Help: "Help & references" };
export function AppMainLayout() {
  const [tab, setTab] = useState<AppTab>("Progress");
  const [mapTarget, setMapTarget] = useState<{ sceneId: string; itemId: string } | null>(null);
  const progressRequest = useRef(0);
  const [progressTarget, setProgressTarget] = useState<ProgressTarget | null>(null);
  const [actionsHost, setActionsHost] = useState<HTMLDivElement | null>(null);
  const [dockHeight, setDockHeight] = useState(112);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { snapshot, unavailable } = useTrackingSnapshot();
  const mode = trackedMode(snapshot, unavailable);
  const showLocation = useCallback((sceneId: string, itemId: string) => { setMapTarget({ sceneId, itemId }); setTab("Room atlas"); }, []);
  const showProgress = useCallback((itemId: string) => { setProgressTarget({ itemId, requestId: ++progressRequest.current }); setTab("Progress"); }, []);
  const clearProgressTarget = useCallback(() => setProgressTarget(null), []);
  const navigation = useMemo(() => ({ showLocation, showProgress, progressTarget, clearProgressTarget }), [showLocation, showProgress, progressTarget, clearProgressTarget]);
  return <AppNavigationContext value={navigation}><HeaderActionsContext value={actionsHost}><div className="tracked-save-theme" data-save-theme={mode.theme}>
    <SavedStatusDock onHeightChange={setDockHeight} active={tab} navigate={setTab} openSettings={() => setSettingsOpen(true)} />
    <main className={`app-shell app-view-${tab.replaceAll(" ", "-").toLowerCase()}`} style={{ paddingBottom: dockHeight + 32, "--app-dock-height": `${dockHeight}px` } as CSSProperties}>
      <PageHeader title={titles[tab]} subtitle={tab === "Room atlas" ? "Offline companion" : "Silksong Tracker · Offline companion"} actionsRef={setActionsHost} />
      <div className="tab-content" aria-labelledby="app-page-title">
        {!snapshot?.selection && <TrackingPanel />}
        {tab === "Progress" && <CompletionTracker showLocation={showLocation} />}
        {tab === "Room atlas" && <RoomMap key={mapTarget?.sceneId ?? "atlas"} target={mapTarget} />}
        {tab === "Save data" && <SaveInspection />}
        {tab === "Help" && <SaveHelp />}
      </div>
    </main>
    {settingsOpen && <DetailsDialog title="Save settings" closeLabel="Close save settings" close={() => setSettingsOpen(false)}><SaveSelection /><SavedProgress /></DetailsDialog>}
  </div></HeaderActionsContext></AppNavigationContext>;
}
