import { readFileSync, readdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { sourceBoundaryErrors, configurationErrors, publicInputErrors } from "./lib/repository-guards.mjs";

const read = path => readFileSync(path, "utf8");
const json = path => JSON.parse(read(path));
function sources(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = `${directory}/${entry.name}`;
    return entry.isDirectory() ? sources(path) : /\.[cm]?[jt]sx?$/.test(path) ? [path] : [];
  });
}
const capabilityDirectory = "src-tauri/capabilities";
const errors = [
  ...sources("src").flatMap(path => sourceBoundaryErrors(path, read(path))),
  ...configurationErrors({
    config: json("src-tauri/tauri.conf.json"),
    capabilities: readdirSync(capabilityDirectory).map(name => {
      if (!name.endsWith(".json")) throw new Error(`Unreviewed capability format: ${name}`);
      return json(`${capabilityDirectory}/${name}`);
    }),
    lib: read("src-tauri/src/lib.rs"), build: read("src-tauri/build.rs"),
    trackedFiles: execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0"),
  }),
  ...(process.argv.includes("--public") ? publicInputErrors(existsSync("src/assets/maps/pharloom-pieces.webp")) : []),
];
if (errors.length) {
  process.stderr.write(`${errors.join("\n")}\n`);
  process.exitCode = 1;
}
