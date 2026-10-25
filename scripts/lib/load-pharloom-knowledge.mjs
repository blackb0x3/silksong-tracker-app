import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';

export const PHARLOOM_REVISION = 'ebcc2e9bda3c84ba3529d982d429a724b94597eb';
export const PHARLOOM_LATEST_REVIEWED = '9deeb3a9d5c14fd1ca24b208adbf589f7408ff44';
const tables = {
  how: ['NPCS', 'HOW', 'TRAPS', 'KEYS', 'NEEDS'],
  shop: ['VENDORS', 'SHOP', 'REWARDS', 'NEEDLE', 'UNSOLD', 'MACHINES'],
  collectibles: ['TOOLS', 'COUNTED', 'CRESTS', 'JOURNAL', 'AREAS', 'WHERE', 'PIECES', 'WISH_TYPES', 'PURSE', 'WISHES'],
  spots: ['AT', 'ALSO', 'PLACES', 'VARIANTS', 'LEFT', 'EXTRAS', 'BOSSES', 'VENDORS', 'PEOPLE', 'BELLS', 'KEYS', 'MAPS', 'TASKS', 'HUNTS', 'ASKS', 'XY', 'SEATS', 'GIVER', 'QUEST_GIVER', 'JOURNAL', 'OPENS', 'STEPS', 'GOAL_ACT'],
  quests: ['GROUPS', 'CHAIN', 'BELLSHRINES', 'SNARE', 'FROM', 'LOCKS'],
  people: ['PEOPLE', 'TRADE', 'VARS'],
  enemies: ['FOES', 'BOSSES'],
  data: ['NEEDLES', 'CRESTS', 'OTHER_CRESTS', 'VESTICREST', 'TOOLS', 'SKILLS', 'ARTS', 'MODIFIERS', 'ITEMS', 'HORNET'],
};
function literal(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isIdentifier(node) && node.text === 'undefined') return undefined;
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(node.operand)) return -Number(node.operand.text);
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
  if (ts.isObjectLiteralExpression(node)) {
    const output = Object.create(null);
    for (const property of node.properties) {
      if (!ts.isPropertyAssignment(property) || ts.isComputedPropertyName(property.name)) throw new Error('Non-literal source property');
      const name = property.name.text;
      if (Object.hasOwn(output, name)) throw new Error('Duplicate source property');
      output[name] = literal(property.initializer);
    }
    return output;
  }
  throw new Error(`Non-literal source value ${node.getText().slice(0, 120)}; upstream code is never executed`);
}
/** Development-only AST extraction. Function calls, spreads and executable values are rejected. */
export function extractLiteralTables(source, names) {
  const selected = new Set(names);
  const result = Object.create(null);
  const tree = ts.createSourceFile('facts.js', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && selected.has(node.name.text)) {
      if (!node.initializer || Object.hasOwn(result, node.name.text)) throw new Error('Missing or duplicate source table');
      result[node.name.text] = literal(node.initializer);
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  for (const name of names) if (!Object.hasOwn(result, name)) throw new Error(`Missing source table: ${name}`);
  return result;
}
export function loadPharloomKnowledge(checkout, revision = PHARLOOM_REVISION) {
  if (![PHARLOOM_REVISION, PHARLOOM_LATEST_REVIEWED].includes(revision)) throw new Error('Unreviewed source revision');
  if (execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() !== revision) throw new Error('Source revision mismatch');
  const paths = ['LICENSE', ...Object.keys(tables).map(name => `js/${name}.js`)];
  execFileSync('git', ['-C', checkout, 'diff', '--exit-code', 'HEAD', '--', ...paths], { stdio: 'pipe' });
  const license = readFileSync(join(checkout, 'LICENSE'), 'utf8');
  if (!license.includes('MIT License') || !license.includes('Permission is hereby granted')) throw new Error('Missing permitted source notice');
  return Object.fromEntries(Object.entries(tables).map(([name, keys]) => [name, extractLiteralTables(readFileSync(join(checkout, 'js', `${name}.js`), 'utf8'), keys)]));
}
