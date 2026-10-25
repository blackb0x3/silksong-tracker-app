import ts from 'typescript';

const allowed = new Set(['name', 'sections', 'items', 'completionDetails', 'prereqs']);
const slug = value => value.normalize('NFKD').replace(/[^\x20-\x7E]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function literal(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
  if (ts.isObjectLiteralExpression(node)) {
    const result = {};
    for (const property of node.properties) {
      if (!ts.isPropertyAssignment(property)) continue;
      const name = property.name.getText().replace(/^['"]|['"]$/g, '');
      if (allowed.has(name)) result[name] = literal(property.initializer);
    }
    return result;
  }
  throw new Error('Non-literal acquisition field: refusing to evaluate upstream code');
}
/** Parse only approved literal fields; never import/evaluate upstream TS or JSX. */
export function extractGuidance(source, filename) {
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, filename.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const entries = [];
  for (const statement of file.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!declaration.initializer || !ts.isObjectLiteralExpression(declaration.initializer)) continue;
      const category = literal(declaration.initializer);
      if (!category.sections) continue;
      for (const section of category.sections) for (const item of section.items) {
        let itemId = `item.${slug(category.name)}.${slug(item.name)}`;
        if (entries.some(entry => entry.itemId === itemId)) itemId += `.${slug(section.name ?? String(entries.length))}`;
        entries.push({ itemId, guidance: item.completionDetails, prerequisites: item.prereqs ?? [], sourcePath: `src/dictionary/categories/${filename}` });
      }
    }
  }
  return entries;
}
export function classifyGuidance(text, locations) {
  if (!text?.trim()) return 'missing';
  if (/work in progress/i.test(text)) return 'placeholder';
  return locations.has(text.trim()) ? 'location-only' : 'hint';
}
export function makeImportedRecord(entry, locations) {
  const coverage = classifyGuidance(entry.guidance, locations);
  if (coverage === 'missing' || coverage === 'placeholder') return null;
  return { itemId: entry.itemId, coverage, reviewed: false, blocks: [
    { kind: coverage === 'location-only' ? 'location' : 'summary', text: entry.guidance, sourceId: 'source.completionist', sourcePath: entry.sourcePath, review: 'imported' },
    ...entry.prerequisites.map(text => ({ kind: 'requirement', text, sourceId: 'source.completionist', sourcePath: entry.sourcePath, review: 'imported' })),
  ] };
}
