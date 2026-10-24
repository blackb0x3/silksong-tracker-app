import { useEffect } from "react";
import { logger } from "../lib/logger";

export function useStartupLogging() {
  useEffect(() => {
    void logger.info("frontend_initialized");
  }, []);
}
