import type { TrackingSnapshot } from "./ipc";

export type StartupState = { status: "pending" | "ready" | "degraded"; phase: string };
export function initialReadiness({ preferences, snapshot, unavailable, discovery }: {
  preferences: { loaded: boolean; error: boolean };
  snapshot: TrackingSnapshot | null;
  unavailable: boolean;
  discovery: { settled: boolean; error: boolean };
}): StartupState {
  if (!preferences.loaded) return { status: "pending", phase: "Loading display preferences" };
  if (!snapshot && !unavailable) return { status: "pending", phase: "Reading saved progress" };
  if (snapshot?.selection && snapshot.health === "reading" && !unavailable) return { status: "pending", phase: "Reading selected save" };
  if (!snapshot?.selection && !unavailable && !discovery.settled) return { status: "pending", phase: "Finding local saves" };
  const degraded = preferences.error || unavailable || (!snapshot?.selection && discovery.error)
    || (snapshot?.selection && snapshot.health !== "watching");
  return { status: degraded ? "degraded" : "ready", phase: "Preparing your workspace" };
}
