import { guidanceForItem, guidanceForLocation, guidanceForFamily, guidanceSources, type GuidanceBlock } from "../lib/acquisitionGuidance";
import { catalog } from "../lib/catalog";
import type { SavedProgress } from "../lib/ipc";

const labels = { yes: "Acquired in saved progress", no: "Missing in saved progress", unknown: "Saved state unknown" };
const sections: { kind: GuidanceBlock["kind"]; heading: string }[] = [
  { kind: "use", heading: "What it does" },
  { kind: "location", heading: "Where to look" },
  { kind: "requirement", heading: "Requirements" },
  { kind: "step", heading: "Steps" },
  { kind: "cost", heading: "Costs" },
  { kind: "reward", heading: "Rewards" },
  { kind: "alternative", heading: "Alternatives" },
  { kind: "repeatability", heading: "Repeatability" },
  { kind: "caveat", heading: "Things to know" },
];

function GuidanceFact({ block, progress }: { block: GuidanceBlock; progress: SavedProgress | null }) {
  return <>
    <p>{block.text}</p>
    {block.amount !== undefined && block.currency && <p className="guidance-cost">{block.amount.toLocaleString()} {block.currency}</p>}
    {(block.acts?.length || (block.mode && block.mode !== "all")) && <p className="muted guidance-availability">{block.acts?.map(act => `Act ${act}`).join(", ")}{block.acts?.length && block.mode && block.mode !== "all" ? " · " : ""}{block.mode === "steel" ? "Steel Soul" : block.mode === "classic" ? "Classic" : ""}</p>}
    {block.kind === "requirement" && block.relatedItemIds?.map(id => {
      const entry = catalog.entries.find(entry => entry.id === id);
      const state = progress?.items.find(item => item.id === id)?.acquired ?? "unknown";
      return <p key={id} className={`guidance-requirement-state state-${state}`}>{entry?.label ?? "Related requirement"}: {labels[state]}</p>;
    })}
  </>;
}

/** Only render after the caller applies its Progress spoiler or Atlas discovery gate. */
export function AcquisitionGuidance({ itemId, markerId, familyId, progress }: { itemId?: string | undefined; markerId?: string | undefined; familyId?: string | undefined; progress: SavedProgress | null }) {
  const guide = (markerId ? guidanceForLocation(markerId, itemId) : undefined) ?? (familyId ? guidanceForFamily(familyId) : undefined) ?? (itemId ? guidanceForItem(itemId) : undefined);
  const blocks = guide?.blocks ?? [];
  const sources = [...new Map(blocks.map(block => [`${block.sourceId}:${block.sourcePath}`, block])).values()];
  return <section className="acquisition-guidance" aria-label="How to obtain">
    <h3>How to obtain</h3>
    <p className="muted guidance-coverage">{!guide || guide.coverage === "missing" ? "Acquisition instructions have not been verified for this record."
      : guide.coverage === "location-only" ? "Location information only. A route and its requirements have not been verified."
      : guide.coverage === "hint" ? "Partial acquisition guidance. These hints may not describe every step or requirement."
      : "Reviewed acquisition steps. Availability can still depend on act and quest state."}</p>
    {blocks.filter(block => block.kind === "summary").map((block, index) => <GuidanceFact key={index} block={block} progress={progress} />)}
    {sections.map(({ kind, heading }) => {
      const matching = blocks.filter(block => block.kind === kind);
      if (!matching.length) return null;
      const content = matching.map((block, index) => <li key={index}><GuidanceFact block={block} progress={progress} /></li>);
      return <section key={kind}><h4>{heading}</h4>{kind === "step" ? <ol>{content}</ol> : <ul>{content}</ul>}
        {kind === "requirement" && <p className="muted">Requirement states reflect the last read save; they do not establish that the route is currently accessible.</p>}
      </section>;
    })}
    {guide && guide.coverage !== "missing" && !blocks.some(block => block.kind === "requirement") && <p className="muted">Additional requirements have not been verified.</p>}
    {sources.length > 0 && <details className="guidance-sources"><summary>Guidance sources</summary><ul>{sources.map(block => {
      const source = guidanceSources.get(block.sourceId);
      return <li key={`${block.sourceId}:${block.sourcePath}`}><strong>{source?.label ?? block.sourceId}</strong><p>{block.review === "reviewed" ? "Reviewed against the pinned source" : "Imported source hint"}; {source?.license}.</p><p>Revision: <code>{source?.revision}</code><br />Source file: <code>{block.sourcePath}</code></p>{source && <p>Source: <code>{source.url}</code></p>}</li>;
    })}</ul><p>Source review does not imply a complete walkthrough. All guidance is bundled for offline use.</p></details>}
  </section>;
}
