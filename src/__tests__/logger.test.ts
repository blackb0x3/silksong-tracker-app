import { describe, expect, it, vi } from "vitest";
import { isTauri } from "@tauri-apps/api/core";
import { info } from "@tauri-apps/plugin-log";
import { logger, redact } from "../lib/logger";

vi.mock("@tauri-apps/api/core", () => ({ isTauri: vi.fn(() => true) }));
vi.mock("@tauri-apps/plugin-log", () => ({ info: vi.fn(), warn: vi.fn() }));

describe("safe logging", () => {
  it("drops arbitrary payload fields", async () => {
    const metadata = { operation: "stored_variable" as const, secret: "do-not-log" };
    await logger.info("frontend_initialized", metadata);
    expect(info).toHaveBeenCalledWith(
      '{"event":"frontend_initialized","operation":"stored_variable"}',
    );
    expect(redact(metadata)).toBe("[REDACTED]");
  });

  it("does not leak plugin errors or reject when logging fails", async () => {
    vi.mocked(isTauri).mockReturnValue(true);
    vi.mocked(info).mockRejectedValueOnce(new Error("do-not-log"));
    const fallback = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await expect(logger.info("frontend_initialized")).resolves.toBeUndefined();
    expect(fallback).toHaveBeenCalledWith('{"event":"logging_unavailable"}');
  });

  it("supports a browser preview without invoking native logging", async () => {
    vi.mocked(isTauri).mockReturnValue(false);
    const fallback = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await logger.info("frontend_initialized");
    expect(fallback).toHaveBeenCalledWith('{"event":"frontend_initialized"}');
    expect(info).not.toHaveBeenCalled();
  });
});
