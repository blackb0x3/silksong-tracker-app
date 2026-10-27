import { spawnSync } from "node:child_process";

const commands = [
  ["node", ["scripts/check-versions.mjs"]],
  ["node", ["scripts/check-boundaries.mjs"]],
  ["node", ["scripts/test-python.mjs"]],
  ["npm", ["run", "lint"]],
  ["npm", ["run", "build"]],
  ["npm", ["run", "test"]],
  ["cargo", ["fmt", "--check", "--manifest-path", "src-tauri/Cargo.toml"]],
  ["cargo", ["clippy", "--manifest-path", "src-tauri/Cargo.toml", "--all-targets", "--", "-D", "warnings"]],
  ["cargo", ["test", "--manifest-path", "src-tauri/Cargo.toml"]],
];
for (const [command, args] of commands) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.error || result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
