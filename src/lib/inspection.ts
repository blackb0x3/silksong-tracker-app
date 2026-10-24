import { inspectSave } from "./ipc";
import type { SaveInspection } from "./ipc";

export async function inspectFile(file: Pick<File, "size" | "arrayBuffer">, format: "binary" | "json"): Promise<SaveInspection> {
  const limit = (format === "binary" ? 8 : 4) * 1024 * 1024;
  if (file.size > limit) throw new Error("save_too_large");
  const buffer = await file.arrayBuffer();
  if (buffer.byteLength > limit) throw new Error("save_too_large");
  return inspectSave(new Uint8Array(buffer), format);
}
