const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {SIGHT_WORDS, checkSpelling, quizRound} = require('../public/sight-words/words.js');
const expected = 'the of a to in is you that it he for was on are as with his they at be this from I have or by one had not but what all were when we there can she your said an will do if up out about how their so'.split(' ');
test('word list is unchanged and rounds shuffle the full pool without repeats', () => {
  assert.deepEqual(SIGHT_WORDS, expected); assert.ok(Object.isFrozen(SIGHT_WORDS));
  const first = quizRound([], () => 0);
  const second = quizRound(first, () => 0.5);
  for (const round of [first, second]) {
    assert.equal(round.length, 10);
    assert.equal(new Set(round).size, 10);
    assert.ok(round.every(word => SIGHT_WORDS.includes(word)));
  }
  assert.notDeepEqual(first, second);
  assert.ok(first.some(word => expected.indexOf(word) >= 10));
  assert.deepEqual(SIGHT_WORDS, expected);
});
test('identical shuffles produce a different round without retrying', () => {
  let calls = 0;
  const rng = () => { calls++; return 0; };
  const first = quizRound([], rng);
  const second = quizRound(first, rng);
  assert.equal(calls, 98);
  assert.notDeepEqual(second, first);
  assert.deepEqual(second, [first[1], first[0], ...first.slice(2)]);
  assert.equal(new Set(second).size, 10);
  assert.deepEqual(SIGHT_WORDS, expected);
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
  const dir = 'public/_shared/audio/en';
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.mp3')).sort();
  for (const word of SIGHT_WORDS) assert.ok(files.includes(clipName(word)), `${word} clip missing`);
  for (const file of files) {
    const data = fs.readFileSync(`${dir}/${file}`);
    assert.ok(data.length < 20 * 1024, `${file} is ${data.length} bytes`);
    // ID3 tag or MPEG audio frame sync.
    assert.ok(data.subarray(0, 3).toString('latin1') === 'ID3' || (data[0] === 0xff && (data[1] & 0xe0) === 0xe0), `${file} is not MP3`);
  }
  assert.match(fs.readFileSync('public/_shared/audio/LICENSE.txt', 'utf8'), /ElevenLabs[\s\S]*Matilda[\s\S]*eleven_v4[\s\S]*plan used to generate\s*\n?\s*them is unknown/);
  assert.doesNotMatch(fs.readFileSync('public/_shared/audio/LICENSE.txt', 'utf8'), /Kokoro/);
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
test('all library clips are mono MP3 and under the 20 KB size limit', () => {
  assert.equal(SIGHT_WORDS.length, 50);
  const files = ['en', 'fr'].flatMap(lang => {
    const dir = `public/_shared/audio/${lang}`;
    return fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.mp3')).map(f => `${dir}/${f}`) : [];
  });
  for (const file of files) {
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
// Minimal model of Cloudflare's _headers semantics: rules apply in file order, a request inherits
// every matching rule, a repeated header is joined with ", ", and "! Name" detaches what earlier rules set.
function parseHeadersFile(text) {
  const rules = [];
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    if (!/^\s/.test(raw)) { current = {pattern: raw.trim(), ops: []}; rules.push(current); continue; }
    const line = raw.trim();
    if (line.startsWith('! ')) current.ops.push({detach: true, name: line.slice(2).trim().toLowerCase()});
    else { const i = line.indexOf(':'); current.ops.push({detach: false, name: line.slice(0, i).trim().toLowerCase(), value: line.slice(i + 1).trim()}); }
  }
  return rules;
}
function patternMatches(pattern, path) {
  const re = new RegExp(`^${pattern.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`);
  return re.test(path);
}
function mergedHeaders(text, path) {
  const headers = new Map();
  for (const rule of parseHeadersFile(text)) {
    if (!patternMatches(rule.pattern, path)) continue;
    for (const op of rule.ops) {
      if (op.detach) { headers.delete(op.name); continue; }
      headers.set(op.name, headers.has(op.name) ? `${headers.get(op.name)}, ${op.value}` : op.value);
    }
  }
  return headers;
}
test('mp3 clips are served as audio/mpeg and keep every security header', () => {
  const text = fs.readFileSync('public/_headers', 'utf8');
  const rules = parseHeadersFile(text);
  const star = rules.findIndex(r => r.pattern === '/*');
  const mp3 = rules.findIndex(r => r.pattern === '/*.mp3');
  assert.ok(mp3 > star && star >= 0, '/*.mp3 rule must come after /*');
  const ops = rules[mp3].ops;
  assert.deepEqual(ops.map(o => [o.detach, o.name, o.value]), [[true, 'content-type', undefined], [false, 'content-type', 'audio/mpeg']]);
  const base = mergedHeaders(text, '/sight-words/');
  for (const clip of ['/_shared/audio/en/the.mp3', '/_shared/audio/en/a.mp3', '/_shared/audio/en/capital-i.mp3', '/_shared/audio/en/an.mp3']) {
    const h = mergedHeaders(text, clip);
    assert.equal(h.get('content-type'), 'audio/mpeg', clip);
    for (const [name, value] of base) if (name !== 'content-type') assert.equal(h.get(name), value, `${clip}: ${name}`);
    assert.equal(h.get('x-content-type-options'), 'nosniff');
    assert.match(h.get('content-security-policy'), /media-src 'self'/);
  }
  assert.equal(base.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(mergedHeaders(text, '/').get('content-type'), 'text/html; charset=utf-8');
});
