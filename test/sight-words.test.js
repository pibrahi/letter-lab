const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {SIGHT_WORDS, buildTiles, createSpellState, tapTile, checkSpelling, quizRound} = require('../public/sight-words/words.js');
const expected = 'the of a to in is you that it he for was on are as with his they at be this from I have or by one had not but what all were when we there can she your said an will do if up out about how their so'.split(' ');
function rng() { let seed = 42; return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
test('word list and rounds preserve order', () => {
  assert.deepEqual(SIGHT_WORDS, expected); assert.ok(Object.isFrozen(SIGHT_WORDS));
  for (let i = 0; i <= 5; i++) assert.deepEqual(quizRound(i), expected.slice(i % 5 * 10, i % 5 * 10 + 10));
});
test('tiles contain every letter and distinct distractors', () => {
  for (const word of ['I', 'a', 'all', 'there', 'about']) {
    const tiles = buildTiles(word, rng()); assert.deepEqual(tiles, buildTiles(word, rng()));
    assert.equal(new Set(tiles.map(t => t.id)).size, tiles.length);
    const remaining = tiles.map(t => t.letter);
    for (const letter of word) remaining.splice(remaining.indexOf(letter), 1);
    assert.equal(remaining.length, word.length <= 3 ? 1 : 2);
    assert.equal(new Set(remaining).size, remaining.length);
    assert.ok(remaining.every(c => !word.toLowerCase().includes(c)));
  }
});
test('taps handle wrong, used, repeated and one-letter tiles', () => {
  for (const word of ['all', 'there', 'a', 'I']) {
    const state = createSpellState(word, rng());
    const wrong = state.tiles.find(t => !word.toLowerCase().includes(t.letter.toLowerCase()));
    const hint = tapTile(state, wrong.id); assert.equal(hint.result, 'wrong'); assert.equal(state.tiles.find(t => t.id === hint.correctTileId).letter.toLowerCase(), word[0].toLowerCase());
    for (const letter of word) {
      const tile = state.tiles.find(t => !state.used.has(t.id) && t.letter.toLowerCase() === letter.toLowerCase());
      assert.equal(tapTile(state, tile.id).result, 'correct');
      assert.equal(tapTile(state, tile.id).result, 'ignored');
    }
    assert.equal(tapTile(state, wrong.id).complete, true);
  }
});
test('spelling is case insensitive without trimming', () => {
  assert.ok(checkSpelling('i', 'I')); assert.ok(checkSpelling('ThE', 'the')); assert.equal(checkSpelling(' the', 'the'), false); assert.equal(checkSpelling('th', 'the'), false);
});
test('site links and interaction constraints', () => {
  assert.match(fs.readFileSync('public/index.html', 'utf8'), /href="sight-words\/"/);
  assert.match(fs.readFileSync('public/sitemap.xml', 'utf8'), /https:\/\/letterlab\.cc\/sight-words\//);
  for (const file of fs.readdirSync('public/sight-words')) assert.doesNotMatch(fs.readFileSync(`public/sight-words/${file}`, 'utf8'), /(?:dragstart|dragend|dragover|drop|pointerdown|pointermove|pointerup|touchstart|touchmove|touchend)/i);
});
