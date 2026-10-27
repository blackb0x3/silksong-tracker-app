// @vitest-environment node
import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { sourceBoundaryErrors, configurationErrors, publicInputErrors } from "../lib/repository-guards.mjs";
const component = "src/components/Example.tsx";
test("allows validated services and non-IPC core APIs while keeping tests isolated", () => {
  expect(sourceBoundaryErrors(component, 'import { getAppInfo } from "../lib/ipc";')).toEqual([]);
  expect(sourceBoundaryErrors("src/lib/logger.ts", 'import { isTauri } from "@tauri-apps/api/core";')).toEqual([]);
  expect(sourceBoundaryErrors("src/lib/ipc.ts", 'import { invoke } from "@tauri-apps/api/core";')).toEqual([]);
  expect(sourceBoundaryErrors("src/__tests__/example.test.ts", 'import { invoke } from "@tauri-apps/api/core";')).toEqual([]);
});
test("rejects invoke aliases, namespaces, re-exports and dynamic loading", () => {
  for (const source of [
    'import { invoke as call } from "@tauri-apps/api/core";',
    'import * as core from "@tauri-apps/api/core";',
    'export { invoke as call } from "@tauri-apps/api/core";',
    'export * from "@tauri-apps/api/core";',
    'const core = await import("@tauri-apps/api/core");',
    'const core = require("@tauri-apps/api/core");',
  ]) expect(sourceBoundaryErrors(component, source), source).toHaveLength(1);
});
test("rejects UI content imports including normalized paths and re-exports", () => {
  for (const source of [
    'import content from "../content/catalog.json";',
    'export { default } from "../content/catalog.json";',
    'const data = import("../lib/../content/catalog.json");',
  ]) expect(sourceBoundaryErrors(component, source), source).toHaveLength(1);
  expect(sourceBoundaryErrors("src/lib/catalog.ts", 'import content from "../content/catalog.json";')).toEqual([]);
});
const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
function repository() {
  return {
    config: JSON.parse(read("src-tauri/tauri.conf.json")),
    capabilities: [JSON.parse(read("src-tauri/capabilities/default.json"))],
    lib: read("src-tauri/src/lib.rs"), build: read("src-tauri/build.rs"), trackedFiles: [],
  };
}
test("accepts current command registration and local security policy", () => {
  expect(configurationErrors(repository())).toEqual([]);
});
test("rejects mismatched or unparseable command lists", () => {
  const input = repository();
  input.build = input.build.replace('"app_info",', '"other_command",');
  expect(configurationErrors(input).join()).toContain("registration differs");
  input.build = input.build.replace('.commands(&[', '.commands(make_commands(&[');
  expect(configurationErrors(input).join()).toContain("literal command list");
});
test("rejects remote IPC, extra permissions, broader CSP, missing notices and tracked private art", () => {
  const mutations = [
    input => { input.capabilities[0].remote = { urls: ["https://example.org"] }; },
    input => { input.capabilities[0].permissions.push("fs:default"); },
    input => { input.config.app.security.csp += "; script-src *"; },
    input => { input.config.app.security.capabilities.push("extra"); },
    input => { input.config.bundle.resources = {}; },
    input => { input.trackedFiles.push("src/assets/maps/pharloom-pieces.webp"); },
  ];
  for (const mutate of mutations) {
    const input = repository();
    mutate(input);
    expect(configurationErrors(input).length).toBeGreaterThan(0);
  }
});
test("public packaging rejects local private artwork without removing it", () => {
  expect(publicInputErrors(false)).toEqual([]);
  expect(publicInputErrors(true)).toHaveLength(1);
});
