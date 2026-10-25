import type { SavedProgress } from "../lib/ipc";
import { formatPlayTime } from "../lib/progressSelectors";
import { DetailsDialog } from "./DetailsDialog";

export function SavedStatsDialog({ progress, counts, context, close }: {
  progress: SavedProgress | null | undefined;
  counts: { yes: number; no: number; unknown: number };
  context: string;
  close: () => void;
}) {
  const number = (value: number | null | undefined) => value == null ? "Unknown" : value.toLocaleString();
  return <DetailsDialog title="Saved stats" closeLabel="Close saved stats" close={close}>
    <p>{context}</p>
    <dl className="saved-stats-details">
      <div><dt>Game completion</dt><dd>{progress?.summary.completionPercentage == null ? "Unknown" : `${number(progress.summary.completionPercentage)}%`}</dd></div>
      <div><dt>Saved play time</dt><dd>{formatPlayTime(progress?.summary.playTime ?? null)}</dd></div>
      <div><dt>Rosaries</dt><dd>{number(progress?.summary.rosaries)}</dd></div>
      <div><dt>Shell shards</dt><dd>{number(progress?.summary.shellShards)}</dd></div>
      <div><dt>Catalog records</dt><dd>{counts.yes.toLocaleString()} completed / {counts.no.toLocaleString()} missing / {counts.unknown.toLocaleString()} unknown</dd></div>
    </dl>
    <p>Catalog goal counts are separate from the game’s completion percentage. These totals cover all records applicable to this save’s mode, independently of Progress filters.</p>
    <p>{progress ? "Values reflect the last successfully read save, not unsaved gameplay." : "Choose a supported save to establish progress; unknown does not mean missing."}</p>
  </DetailsDialog>;
}
