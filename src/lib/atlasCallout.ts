export type ScreenBox = { x: number; y: number; width: number; height: number };
const intersects = (a: ScreenBox, b: ScreenBox) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** Clamp a screen-space preview to its map stage and prefer a side clear of the palette. */
export function placeAtlasCallout(anchor: { x: number; y: number }, size: { width: number; height: number }, stage: { width: number; height: number }, obstacle?: ScreenBox) {
  const inset = 12;
  const maxX = Math.max(inset, stage.width - size.width - inset);
  const maxY = Math.max(inset, stage.height - size.height - inset);
  const clamp = (x: number, y: number) => ({ x: Math.max(inset, Math.min(maxX, x)), y: Math.max(inset, Math.min(maxY, y)) });
  if (stage.width < 720) return clamp((stage.width - size.width) / 2, maxY);
  const candidates = [
    clamp(anchor.x + 20, anchor.y - size.height / 2),
    clamp(anchor.x - size.width - 20, anchor.y - size.height / 2),
    clamp(anchor.x - size.width / 2, anchor.y + 20),
    clamp(anchor.x - size.width / 2, anchor.y - size.height - 20),
    clamp(maxX, maxY),
  ];
  return candidates.find(candidate => !obstacle || !intersects({ ...candidate, ...size }, obstacle)) ?? candidates[0]!;
}
