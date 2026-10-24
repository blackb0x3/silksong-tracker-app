import { readFileSync } from "node:fs";

const readJson = (name) => JSON.parse(readFileSync(name, "utf8"));
const packageVersion = readJson("package.json").version;
const lockfile = readJson("package-lock.json");
const cargo = readFileSync("src-tauri/Cargo.toml", "utf8");
const cargoLock = readFileSync("src-tauri/Cargo.lock", "utf8");
const cargoPackage = cargo.split("[package]")[1]?.split(/\n\[/)[0];
const rustVersion = cargoPackage?.match(/^version = "([^"]+)"/m)?.[1];
const rustLockVersion = cargoLock.match(/name = "silksong-tracker-app"\nversion = "([^"]+)"/)?.[1];
const versions = [
  readJson("src-tauri/tauri.conf.json").version,
  lockfile.version,
  lockfile.packages[""].version,
  rustVersion,
  rustLockVersion,
];
if (!packageVersion || versions.some((version) => version !== packageVersion)) {
  process.stderr.write("Package, lockfile, Cargo, and Tauri versions must match.\n");
  process.exit(1);
}
process.stdout.write("Package versions are aligned.\n");
