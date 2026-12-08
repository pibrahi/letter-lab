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
  for (const file of fs.readdirSync('public/sight-words').filter(f => fs.statSync(`public/sight-words/${f}`).isFile())) assert.doesNotMatch(fs.readFileSync(`public/sight-words/${file}`, 'utf8'), /(?:dragstart|dragend|dragover|drop|pointerdown|pointermove|pointerup|touchstart|touchmove|touchend)/i);
});

const clipName = word => `${word === 'I' ? 'capital-i' : word}.mp3`;
test('every sight word has a small self-hosted MP3 clip and speech synthesis is gone', () => {
  const dir = 'public/sight-words/audio';
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.mp3')).sort();
  assert.deepEqual(files, SIGHT_WORDS.map(clipName).sort());
  for (const file of files) {
    const data = fs.readFileSync(`${dir}/${file}`);
    assert.ok(data.length < 20 * 1024, `${file} is ${data.length} bytes`);
    // ID3 tag or MPEG audio frame sync.
    assert.ok(data.subarray(0, 3).toString('latin1') === 'ID3' || (data[0] === 0xff && (data[1] & 0xe0) === 0xe0), `${file} is not MP3`);
  }
  assert.match(fs.readFileSync(`${dir}/LICENSE.txt`, 'utf8'), /ElevenLabs[\s\S]*Matilda[\s\S]*eleven_v4[\s\S]*plan used to generate\s*\n?\s*them is unknown/);
  assert.doesNotMatch(fs.readFileSync(`${dir}/LICENSE.txt`, 'utf8'), /Kokoro/);
  for (const file of ['game.js', 'words.js', 'index.html']) assert.doesNotMatch(fs.readFileSync(`public/sight-words/${file}`, 'utf8'), /speechSynthesis|SpeechSynthesisUtterance/);
  const game = fs.readFileSync('public/sight-words/game.js', 'utf8');
  assert.match(game, /const player = new Audio\(\)/);
  assert.match(game, /\$\('hear'\)\.addEventListener\('click', \(\) => playClip\(currentWord\(\)\)\)/);
});
test('the security headers allow self-hosted media only', () => {
  const csp = fs.readFileSync('public/_headers', 'utf8').match(/Content-Security-Policy: (.*)/)[1];
  assert.match(csp, /media-src 'self'(;|$)/);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|\*/);
});
test('all 50 clips are mono MP3 and under the 20 KB size limit', () => {
  const dir = 'public/sight-words/audio';
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.mp3'));
  assert.equal(files.length, 50);
  assert.equal(SIGHT_WORDS.length, 50);
  for (const word of SIGHT_WORDS) {
    const file = `${dir}/${clipName(word)}`;
    const data = fs.readFileSync(file);
    assert.ok(data.length <= 20 * 1024, `${file} is ${data.length} bytes`);
    // Skip an ID3v2 tag if present, then parse the MPEG audio frame header.
    let off = 0;
    if (data.subarray(0, 3).toString('latin1') === 'ID3') off = 10 + ((data[6] & 0x7f) << 21 | (data[7] & 0x7f) << 14 | (data[8] & 0x7f) << 7 | (data[9] & 0x7f));
    assert.ok(data[off] === 0xff && (data[off + 1] & 0xe0) === 0xe0, `${file} has no MP3 frame`);
    const channelMode = data[off + 3] >> 6; // 3 = single channel (mono)
    assert.equal(channelMode, 3, `${file} is not mono`);
  }
});
test('the end screen credits ElevenLabs with a plain, safe external link', () => {
  const html = fs.readFileSync('public/sight-words/index.html', 'utf8');
  const end = html.match(/<section id="end"[\s\S]*?<\/section>/)[0];
  const link = end.match(/<a [^>]*class="credit"[^>]*>Voice by ElevenLabs<\/a>/);
  assert.ok(link, 'credit link missing from the end screen');
  assert.match(link[0], /href="https:\/\/elevenlabs\.io"/);
  assert.match(link[0], /rel="noopener noreferrer"/);
  const outsideEnd = html.replace(end, '');
  assert.doesNotMatch(outsideEnd, /class="credit"/);
  // No third-party assets: every script, stylesheet, image and audio source is same-origin.
  assert.doesNotMatch(html, /<(?:script|img|iframe|audio|source)\b[^>]*\bsrc="(?:https?:)?\/\//i);
  assert.doesNotMatch(html, /<link\b(?![^>]*rel="canonical")[^>]*\bhref="(?:https?:)?\/\//i);
  for (const file of ['game.css', 'game.js']) assert.doesNotMatch(fs.readFileSync(`public/sight-words/${file}`, 'utf8'), /url\(\s*['"]?(?:https?:)?\/\//i);
});
