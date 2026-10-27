import { spawnSync } from "node:child_process";

// CI provisions Python; local Windows installations may expose only py -3.
const candidates = process.platform === "win32"
  ? [["python", []], ["py", ["-3"]], ["python3", []]]
  : [["python3", []], ["python", []]];
const selected = candidates.find(([command, args]) => {
  const probe = spawnSync(command, [...args, "-c", "import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)"], { stdio: "ignore" });
  return !probe.error && probe.status === 0;
});
if (!selected) {
  process.stderr.write("Python 3.10+ is required for the synthetic map-preparation safety tests.\n");
  process.exitCode = 1;
} else {
  const [command, args] = selected;
  const result = spawnSync(command, [...args, "-m", "unittest", "discover", "-s", "scripts", "-p", "test_prepare_local_map.py"], { stdio: "inherit" });
  if (result.error) process.stderr.write(`${result.error.message}\n`);
  process.exitCode = result.status ?? 1;
}
