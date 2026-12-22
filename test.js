const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(__dirname + '/src/main.js', 'utf8');
const context = {
  module: { exports: {} },
  require: () => ({ MarkdownView: class {}, Plugin: class {}, PluginSettingTab: class {}, Setting: class {} })
};
vm.runInNewContext(source + '\nthis.ancestors = ancestors;\nthis.siblings = siblings;', context);

const headings = [
  { level: 1, line: 0, text: 'Title' },
  { level: 2, line: 5, text: 'Chapter' },
  { level: 3, line: 12, text: 'Section' },
  { level: 2, line: 30, text: 'Next chapter' },
  { level: 6, line: 40, text: 'Detail' }
];

const trail = line => Array.from(context.ancestors(headings, h => h.line <= line), h => h.text);
assert.deepEqual(trail(-1), []);
assert.deepEqual(trail(16), ['Title', 'Chapter', 'Section']);
assert.deepEqual(trail(35), ['Title', 'Next chapter']);
assert.deepEqual(trail(42), ['Title', 'Next chapter', 'Detail']);
console.log('Heading path checks passed.');

// Siblings have the same level and the same parent heading. A skipped level (H2 -> H6) is a child, not a sibling of other levels.
const siblingTexts = text => Array.from(
  context.siblings(headings, headings.find(h => h.text === text)), h => h.text);
assert.deepEqual(siblingTexts('Title'), ['Title']);
assert.deepEqual(siblingTexts('Chapter'), ['Chapter', 'Next chapter']);
assert.deepEqual(siblingTexts('Section'), ['Section']);
assert.deepEqual(siblingTexts('Detail'), ['Detail']);

// A heading under a skipped level must not appear in the menu of a different level below the same parent.
const skipped = [
  { level: 1, line: 0, text: 'Title' },
  { level: 3, line: 3, text: 'Skipped H3' },
  { level: 2, line: 8, text: 'H2 chapter' }
];
const skippedTexts = text => Array.from(
  context.siblings(skipped, skipped.find(h => h.text === text)), h => h.text);
assert.deepEqual(skippedTexts('H2 chapter'), ['H2 chapter']);
assert.deepEqual(skippedTexts('Skipped H3'), ['Skipped H3']);

// The same level under different parents is not a sibling.
const parents = [
  { level: 1, line: 0, text: 'A' },
  { level: 2, line: 2, text: 'A child' },
  { level: 1, line: 5, text: 'B' },
  { level: 2, line: 7, text: 'B child' }
];
const parentTexts = text => Array.from(
  context.siblings(parents, parents.find(h => h.text === text)), h => h.text);
assert.deepEqual(parentTexts('A child'), ['A child']);
assert.deepEqual(parentTexts('A'), ['A', 'B']);
console.log('Sibling checks passed.');
