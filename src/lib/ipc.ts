import { invoke } from "@tauri-apps/api/core";
import { z } from "zod";

export const appInfoSchema = z.strictObject({
  name: z.literal("silksong-tracker-app"),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
});
export type AppInfo = z.infer<typeof appInfoSchema>;

export const storedVariableNameSchema = z.string().regex(/^[a-zA-Z0-9_.-]{1,64}$/);
export const storedVariableValueSchema = z.string().max(1024);
export const storedVariableSchema = z.string().nullable();
export const mutationResultSchema = z.null();
export const ipcErrorSchema = z.enum([
  "invalid_name",
  "invalid_value",
  "keychain_unavailable",
]);
export type IpcErrorCode = z.infer<typeof ipcErrorSchema>;

export async function getAppInfo(): Promise<AppInfo> {
  return appInfoSchema.parse(await invoke<unknown>("app_info"));
}

export async function getStoredVariable(name: string): Promise<string | null> {
  const validName = storedVariableNameSchema.parse(name);
  return storedVariableSchema.parse(
    await invoke<unknown>("get_stored_variable", { name: validName }),
  );
}

export async function setStoredVariable(name: string, value: string): Promise<void> {
  const validName = storedVariableNameSchema.parse(name);
  const validValue = storedVariableValueSchema.parse(value);
  mutationResultSchema.parse(
    await invoke<unknown>("set_stored_variable", { name: validName, value: validValue }),
  );
}

export async function deleteStoredVariable(name: string): Promise<void> {
  const validName = storedVariableNameSchema.parse(name);
  mutationResultSchema.parse(
    await invoke<unknown>("delete_stored_variable", { name: validName }),
  );
}
