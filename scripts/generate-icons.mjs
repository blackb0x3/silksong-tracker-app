import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const iconDirectory = join(root, "src-tauri", "icons");
const output = mkdtempSync(join(tmpdir(), "silksong-tracker-icons-"));

try {
  execFileSync(process.execPath, [
    join(root, "node_modules", "@tauri-apps", "cli", "tauri.js"),
    "icon",
    join(iconDirectory, "app-icon.svg"),
    "--output",
    output,
  ], { cwd: root, stdio: "inherit" });

  for (const entry of readdirSync(output, { withFileTypes: true })) {
    if (entry.isFile() && [".png", ".ico", ".icns"].includes(extname(entry.name))) {
      copyFileSync(join(output, entry.name), join(iconDirectory, entry.name));
    }
  }
} finally {
  rmSync(output, { recursive: true, force: true });
}
