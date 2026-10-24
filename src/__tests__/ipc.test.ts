import { beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import fixture from "./fixtures/app-info.json";
import {
  appInfoSchema, deleteStoredVariable, getAppInfo, getStoredVariable,
  ipcErrorSchema, mutationResultSchema, setStoredVariable, storedVariableSchema,
} from "../lib/ipc";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const mockedInvoke = vi.mocked(invoke);
beforeEach(() => {
  mockedInvoke.mockReset();
});

describe("IPC boundary", () => {
  it("validates app metadata returned by the backend", async () => {
    mockedInvoke.mockResolvedValue(fixture);
    await expect(getAppInfo()).resolves.toEqual(fixture);
    expect(mockedInvoke).toHaveBeenCalledWith("app_info");
  });

  it.each([null, {}, { ...fixture, version: 1 }, { ...fixture, extra: true }])(
    "rejects malformed metadata: %j", async (payload) => {
      expect(appInfoSchema.safeParse(payload).success).toBe(false);
      mockedInvoke.mockResolvedValue(payload);
      await expect(getAppInfo()).rejects.toThrow();
    },
  );

  it.each(["example-secret", null])("accepts a stored value or absence", async (value) => {
    mockedInvoke.mockResolvedValue(value);
    await expect(getStoredVariable("example")).resolves.toBe(value);
  });

  it.each([{}, 1, false, undefined])("rejects malformed stored values: %j", async (value) => {
    expect(storedVariableSchema.safeParse(value).success).toBe(false);
    mockedInvoke.mockResolvedValue(value);
    await expect(getStoredVariable("example")).rejects.toThrow();
  });

  it("validates mutation acknowledgements", async () => {
    mockedInvoke.mockResolvedValue(null);
    await expect(setStoredVariable("example", "secret")).resolves.toBeUndefined();
    expect(mockedInvoke).toHaveBeenCalledWith("set_stored_variable", { name: "example", value: "secret" });
    await expect(deleteStoredVariable("example")).resolves.toBeUndefined();
    mockedInvoke.mockResolvedValue({ ok: true });
    await expect(setStoredVariable("example", "secret")).rejects.toThrow();
    await expect(deleteStoredVariable("example")).rejects.toThrow();
    expect(mutationResultSchema.safeParse(undefined).success).toBe(false);
  });

  it("rejects invalid inputs before invoking the backend", async () => {
    await expect(getStoredVariable("../invalid")).rejects.toThrow();
    await expect(deleteStoredVariable("")).rejects.toThrow();
    await expect(setStoredVariable("example", "x".repeat(1025))).rejects.toThrow();
    expect(mockedInvoke).not.toHaveBeenCalled();
  });

  it("recognizes only documented error codes", () => {
    for (const code of ["invalid_name", "invalid_value", "keychain_unavailable"]) {
      expect(ipcErrorSchema.safeParse(code).success).toBe(true);
    }
    expect(ipcErrorSchema.safeParse({ message: "secret" }).success).toBe(false);
  });

  it("preserves backend failures for the caller", async () => {
    mockedInvoke.mockRejectedValue("keychain_unavailable");
    await expect(getStoredVariable("example")).rejects.toBe("keychain_unavailable");
  });
});
