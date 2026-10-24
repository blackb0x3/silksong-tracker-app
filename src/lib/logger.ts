import { isTauri } from "@tauri-apps/api/core";
import { info, warn } from "@tauri-apps/plugin-log";

type WorkflowEvent = "frontend_initialized" | "ipc_failed";
type SafeMetadata = { operation?: "app_info" | "stored_variable"; outcome?: "success" | "failure" };

export function redact(_value: unknown): string {
  void _value;
  return "[REDACTED]";
}

function serialize(event: WorkflowEvent, metadata: SafeMetadata): string {
  return JSON.stringify({
    event: event === "frontend_initialized" ? event : "ipc_failed",
    ...(metadata.operation === "app_info" || metadata.operation === "stored_variable"
      ? { operation: metadata.operation }
      : {}),
    ...(metadata.outcome === "success" || metadata.outcome === "failure"
      ? { outcome: metadata.outcome }
      : {}),
  });
}

async function write(level: "info" | "warn", event: WorkflowEvent, metadata: SafeMetadata) {
  const message = serialize(event, metadata);
  if (!isTauri()) {
    console[level](message);
    return;
  }
  try {
    await (level === "info" ? info(message) : warn(message));
  } catch {
    console.warn('{"event":"logging_unavailable"}');
  }
}

export const logger = {
  info: (event: WorkflowEvent, metadata: SafeMetadata = {}) => write("info", event, metadata),
  warn: (event: WorkflowEvent, metadata: SafeMetadata = {}) => write("warn", event, metadata),
};
