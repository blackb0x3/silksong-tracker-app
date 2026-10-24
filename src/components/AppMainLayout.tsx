import { SaveInspection } from "./SaveInspection";
import { SaveHelp } from "./SaveHelp";
import { SavedProgress } from "./SavedProgress";
import { SaveSelection } from "./SaveSelection";

export function AppMainLayout() {
  return (
    <main className="app-shell">
      <p className="eyebrow">Offline companion</p>
      <h1>Silksong Tracker</h1>
      <SaveSelection />
      <SavedProgress />
      <SaveInspection />
      <SaveHelp />
      <p className="muted">
        Map content and broader progress coverage are still in development.
      </p>
    </main>
  );
}
