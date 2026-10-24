import { beforeEach, expect, it, vi } from "vitest";
import { inspectSave } from "../lib/ipc";
import { inspectFile } from "../lib/inspection";
vi.mock("../lib/ipc", () => ({ inspectSave: vi.fn() }));
beforeEach(() => { vi.clearAllMocks(); });
it("rejects oversize before reading and keeps binary/JSON paths explicit", async () => {
  const arrayBuffer = vi.fn().mockResolvedValue(new Uint8Array([1, 2]).buffer);
  await expect(inspectFile({ size: 9 * 1024 * 1024, arrayBuffer }, "binary")).rejects.toThrow("save_too_large");
  expect(arrayBuffer).not.toHaveBeenCalled();
  await inspectFile({ size: 2, arrayBuffer }, "json");
  expect(inspectSave).toHaveBeenCalledWith(new Uint8Array([1, 2]), "json");
  vi.mocked(inspectSave).mockRejectedValue("invalid_save");
  await expect(inspectFile({ size: 2, arrayBuffer }, "binary")).rejects.toBe("invalid_save");
  expect(inspectSave).toHaveBeenCalledTimes(2);
});
