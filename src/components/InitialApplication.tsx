import { useCallback, useState } from "react";
import App from "../App";
import { StartupReadiness } from "./StartupReadiness";
import type { StartupState } from "../lib/startupReadiness";

/** The initial settled outcome is terminal; later watcher changes never replay startup. */
export function InitialApplication({ report }: { report: (state: StartupState) => void }) {
  const [ready, setReady] = useState(false);
  const receive = useCallback((state: StartupState) => {
    report(state);
    if (state.status !== "pending") setReady(true);
  }, [report]);
  return <>{!ready && <StartupReadiness report={receive} />}<App /></>;
}
