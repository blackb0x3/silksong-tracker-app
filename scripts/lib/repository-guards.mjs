import ts from "typescript";
import { posix } from "node:path";

/** Check actual module syntax, including aliases, re-exports and dynamic imports. */
export function sourceBoundaryErrors(path, source) {
  if (!path.startsWith("src/") || path.includes("/__tests__/")) return [];
  const errors = [];
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const report = (node, message) => {
    const { line } = tree.getLineAndCharacterOfPosition(node.getStart(tree));
    errors.push(`${path}:${line + 1}: ${message}`);
  };
  function visit(node) {
    let specifier;
    let named;
    if (ts.isImportDeclaration(node)) {
      specifier = node.moduleSpecifier;
      named = node.importClause?.namedBindings;
    } else if (ts.isExportDeclaration(node)) {
      specifier = node.moduleSpecifier;
      named = node.exportClause;
    } else if (ts.isCallExpression(node)
      && (node.expression.kind === ts.SyntaxKind.ImportKeyword
        || (ts.isIdentifier(node.expression) && node.expression.text === "require"))) {
      specifier = node.arguments[0];
    }
    if (specifier && ts.isStringLiteralLike(specifier)) {
      const module = specifier.text;
      if (module === "@tauri-apps/api/core" && path !== "src/lib/ipc.ts") {
        const safeNamed = named && (ts.isNamedImports(named) || ts.isNamedExports(named))
          && named.elements.every(element => (element.propertyName ?? element.name).text !== "invoke");
        if (!safeNamed) report(node, "Native invoke belongs in src/lib/ipc.ts; use explicit non-invoke imports for other core APIs.");
      }
      const resolved = posix.normalize(posix.join(posix.dirname(path), module));
      if ((path.startsWith("src/components/") || path.startsWith("src/hooks/"))
        && (resolved.startsWith("src/content/") || /(?:^|\/)content\/.*\.json(?:\?|$)/.test(module))) {
        report(node, "Consume validated content services from src/lib instead of raw content JSON.");
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return errors;
}

// These two Rust lists deliberately support only literal command paths/names.
// Fail closed if their syntax changes rather than silently skipping registration.
function rustList(source, pattern, entry, label) {
  const matches = [...source.matchAll(pattern)];
  if (matches.length !== 1) throw new Error(`${label}: expected one literal command list`);
  const body = matches[0][1].replace(/\/\/[^\n]*/g, "");
  const values = body.split(",").map(value => value.trim()).filter(Boolean);
  if (!values.length || values.some(value => !entry.test(value))) {
    throw new Error(`${label}: unsupported command list syntax`);
  }
  return values.map(value => value.replaceAll('"', "").split("::").at(-1));
}
export function configurationErrors({ config, capabilities, lib, build, trackedFiles }) {
  const errors = [];
  const security = config.app?.security;
  const expectedCsp = "default-src 'self'; connect-src ipc: http://ipc.localhost; img-src 'self' data:; style-src 'self'; object-src 'none'; base-uri 'self'; frame-src 'none'";
  if (security?.csp !== expectedCsp) errors.push("tauri.conf.json: production CSP changed; review and update the explicit policy test.");
  if (JSON.stringify(security?.capabilities) !== '["default"]') errors.push("tauri.conf.json: only the reviewed default capability may be enabled.");
  if (capabilities.length !== 1 || capabilities[0].identifier !== "default") errors.push("capabilities: expected only the reviewed default capability.");
  for (const capability of capabilities) {
    if (capability.remote || capability.local === false || capability.webviews
      || JSON.stringify(capability.windows) !== '["main"]') {
      errors.push("capabilities: IPC must remain restricted to the local main window.");
    }
  }
  try {
    const handlers = rustList(lib, /generate_handler!\s*\[([^\]]*)\]/g, /^(?:[a-z_][a-z0-9_]*::)*[a-z_][a-z0-9_]*$/, "lib.rs");
    const commands = rustList(build, /\.commands\(\s*&\[([^\]]*)\]/g, /^"[a-z_][a-z0-9_]*"$/, "build.rs");
    const same = (a, b) => a.length === new Set(a).size && b.length === new Set(b).size
      && JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    if (!same(handlers, commands)) errors.push("Command registration differs between lib.rs and build.rs.");
    const permissions = capabilities.flatMap(capability => capability.permissions ?? []);
    const expected = [...commands.map(command => `allow-${command.replaceAll("_", "-")}`), "log:allow-log"];
    if (!same(permissions, expected)) errors.push("Capability permissions differ from registered commands and the reviewed log permission.");
  } catch (error) {
    errors.push(error.message);
  }
  const resources = config.bundle?.resources;
  if (JSON.stringify(resources) !== JSON.stringify({ "../LICENSE": "LICENSE", "../THIRD_PARTY_NOTICES.txt": "THIRD_PARTY_NOTICES.txt" })) {
    errors.push("bundle.resources: preserve notices and review additional bundled resources.");
  }
  if (trackedFiles.includes("src/assets/maps/pharloom-pieces.webp")) errors.push("Private map artwork must not be tracked.");
  return errors;
}

export function publicInputErrors(privateSheetExists) {
  return privateSheetExists ? ["Private map artwork exists locally. Build public packages from a clean checkout without src/assets/maps/pharloom-pieces.webp; do not delete the user's sheet."] : [];
}
