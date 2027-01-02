const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const audio = require('../public/_shared/audio.js');
const {SIGHT_WORDS} = require('../public/sight-words/words.js');
const {PICTURES} = require('../public/first-sound/game.js');
const LAB_WORDS = require('../public/_shared/words.js');
const letterPop = fs.readFileSync('public/letter-pop/game.js', 'utf8');
const literal = letterPop.match(/const WORDS = (\[[\s\S]*?\n\]);/)[1];
const popWords = vm.runInNewContext(literal).map(item => item.word);

test('referenced words are cataloged and pending recordings match the files on disk', () => {
  const words = [...SIGHT_WORDS, ...PICTURES.map(item => item.word), ...popWords, ...Object.keys(LAB_WORDS.emojis)];
  for (const word of new Set(words)) assert.ok(audio.getWord(word), `missing catalog entry: ${word}`);
  for (const [lang, entries] of Object.entries(audio.catalog)) {
    assert.equal(new Set(audio.pending[lang]).size, audio.pending[lang].length, `${lang}: duplicate pending slug`);
    for (const slug of audio.pending[lang]) assert.ok(entries.some(entry => entry.slug === slug), `${lang}: unknown pending ${slug}`);
    for (const entry of entries) {
      const exists = fs.existsSync(`public/_shared/audio/${lang}/${entry.slug}.mp3`);
      assert.notEqual(exists, audio.pending[lang].includes(entry.slug), `${lang}: ${entry.slug}`);
      assert.equal(audio.hasRecording(entry.word, lang), exists);
    }
  }
  for (const word of SIGHT_WORDS) assert.ok(audio.hasRecording(word), word);
});

test('every catalog entry and lookup has an emoji', () => {
  for (const [lang, entries] of Object.entries(audio.catalog)) {
    for (const entry of entries) {
      assert.ok(typeof entry.emoji === 'string' && entry.emoji.trim(), `${lang}: ${entry.word}`);
      assert.equal(audio.getWord(entry.word, lang).emoji, entry.emoji);
    }
  }
});

test('lookup and playback use known paths and one player', () => {
  const instances = [];
  global.Audio = class {
    constructor() { instances.push(this); this.plays = []; }
    pause() { this.paused = true; }
    play() { this.plays.push(this.src); return Promise.reject(new Error('blocked')); }
  };
  try {
    assert.equal(audio.getWord('i').path, '/_shared/audio/en/capital-i.mp3');
    assert.equal(audio.getWord('ÉTOILE', 'fr').path, '/_shared/audio/fr/etoile.mp3');
    assert.equal(audio.getWord('etoile', 'fr').word, 'étoile');
    audio.playWord('CAT'); audio.playWord('étoile', 'fr');
    assert.equal(instances.length, 1);
    assert.deepEqual(instances[0].plays, ['/_shared/audio/en/cat.mp3']);
    assert.equal(instances[0].paused, true);
    assert.equal(audio.hasRecording('étoile', 'fr'), false);
    assert.equal(audio.hasRecording('missing'), false);
    assert.equal(audio.getWord('missing'), null);
    assert.equal(audio.playWord('chat', 'unknown'), null);
    assert.equal(audio.playWord('missing'), null);
    assert.equal(instances[0].plays.length, 1);
    audio.stopWord(); assert.equal(instances[0].paused, true);
  } finally { delete global.Audio; }
});

test('audio is self-hosted and uses no speech synthesis', () => {
  for (const file of ['public/_shared/audio.js', 'public/first-sound/game.js']) assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /speechSynthesis|SpeechSynthesisUtterance/);
  function walk(dir) {
    return fs.readdirSync(dir, {withFileTypes: true}).flatMap(entry => entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
  }
  for (const file of walk('public').filter(file => file.endsWith('.mp3'))) assert.ok(file.startsWith('public/_shared/audio/'), file);
});
