/* global SIGHT_WORDS, createSpellState, tapTile, checkSpelling, quizRound */
try { applyGrownup(JSON.parse(localStorage.getItem('lab_dark') || 'false')); } catch { /* Keep the default theme. */ }
const $ = id => document.getElementById(id);
let mode = 'spell', index = 0, round = 0, score = 0, state, answer = '', locked = false, timer;
// Standard QWERTY rows; ⌫ and ✓ sit at the ends of the bottom row.
const QWERTY_ROWS = ['qwertyuiop', 'asdfghjkl', '⌫zxcvbnm✓'].map(row => [...row]);
// Pre-recorded clips (ElevenLabs, voice Matilda, model eleven_v4), one MP3 per sight word.
// One player element is used for every clip: once the ▶ Start tap has played it, iOS Safari lets the same element play again later.
const player = new Audio();
player.preload = 'auto';
const preloader = new Audio();
preloader.preload = 'auto';
let playerWord = null, audioBroken = false;
function clipUrl(word) { return `audio/${word === 'I' ? 'capital-i' : word}.mp3`; }
function stopAudio() { try { player.pause(); } catch { /* ignore */ } }
function audioFailed() {
  audioBroken = true;
  if (mode === 'quiz' && !$('play').hidden) showFallback();
}
player.addEventListener('error', audioFailed);
function playClip(word) {
  if (audioBroken) { showFallback(); return; }
  if (playerWord !== word) { player.src = clipUrl(word); playerWord = word; }
  else { try { player.currentTime = 0; } catch { /* not seekable yet */ } }
  let promise;
  try { promise = player.play(); } catch { audioFailed(); return; }
  if (promise && promise.catch) promise.catch(error => {
    // Blocked autoplay is not a broken clip; the 🔊 button (a user gesture) can still play it.
    if (error && (error.name === 'NotAllowedError' || error.name === 'AbortError')) return;
    audioFailed();
  });
}
function preloadNext() {
  if (mode !== 'quiz') return;
  const words = quizRound(round);
  const next = index + 1 < words.length ? words[index + 1] : quizRound(round + 1)[0];
  try { preloader.src = clipUrl(next); preloader.load(); } catch { /* ignore */ }
}
// iOS Safari only lets audio start from a user gesture. The ▶ Start tap calls render(), which plays the first clip on this
// same player inside the tap; one reused element stays unlocked for later automatic plays.
function currentWord() { return mode === 'spell' ? SIGHT_WORDS[index] : quizRound(round)[index]; }
function showFallback() { $('notice').hidden = !audioBroken; $('word').textContent = audioBroken ? currentWord() : ''; }
function cased(value) { const word = currentWord(); return [...value].map((letter, i) => word[i] && word[i].toLowerCase() === letter.toLowerCase() ? word[i] : letter).join(''); }
function slots(value, complete = false) {
  value = cased(value);
  $('slots').replaceChildren();
  $('slots').classList.toggle('complete', complete);
  for (let i = 0; i < currentWord().length; i++) {
    const slot = document.createElement('span'); slot.className = 'slot'; slot.textContent = value[i] || ''; $('slots').append(slot);
  }
}
function showScreen(name) { for (const id of ['play', 'start', 'end']) $(id).hidden = id !== name; }
function celebrate() { launchConfetti(document.body.classList.contains('grownup')); }
function advance(delay) { locked = true; timer = setTimeout(() => { index++; if (index === (mode === 'spell' ? 50 : 10)) finish(); else render(); }, delay); }
function finish() { locked = true; stopAudio(); showScreen('end'); $('progress').textContent = ''; $('score').textContent = mode === 'spell' ? '⭐' : `${score} / 10`; $('status').textContent = mode === 'spell' ? 'All done!' : `Score: ${score} out of 10`; }
function render() {
  locked = false; answer = ''; $('attempt').textContent = ''; showScreen('play');
  $('progress').textContent = `${index + 1} / ${mode === 'spell' ? 50 : 10}`;
  $('hear').hidden = mode === 'spell'; $('notice').hidden = true;
  $('choices').replaceChildren(); $('choices').classList.toggle('keyboard', mode === 'quiz');
  slots('');
  if (mode === 'spell') {
    state = createSpellState(currentWord()); $('word').textContent = currentWord(); $('status').textContent = `Spell the word: ${currentWord()}`;
    for (const tile of state.tiles) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'tile'; button.textContent = tile.letter; button.setAttribute('aria-label', tile.letter);
      button.addEventListener('click', () => {
        if (locked) return;
        const result = tapTile(state, tile.id);
        if (result.result === 'wrong') {
          const correct = $('choices').querySelector(`[data-id="${result.correctTileId}"]`);
          correct.classList.add('hint'); setTimeout(() => correct.classList.remove('hint'), 1000);
        } else if (result.result === 'correct') {
          button.setAttribute('aria-disabled', 'true'); slots(state.word.slice(0, state.position), result.complete);
          if (result.complete) { $('status').textContent = 'Well done!'; celebrate(); advance(1200); }
        }
      });
      button.dataset.id = tile.id; $('choices').append(button);
    }
  } else {
    $('word').textContent = '';
    showFallback(); $('status').textContent = 'Listen and spell the word.';
    for (const row of QWERTY_ROWS) {
      const rowEl = document.createElement('div'); rowEl.className = 'key-row';
      for (const key of row) {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'key';
        if (key === '⌫') { button.setAttribute('aria-label', 'Backspace'); button.classList.add('key-back'); button.textContent = '⌫'; }
        else if (key === '✓') { button.setAttribute('aria-label', 'Check spelling'); button.classList.add('key-check'); button.textContent = '✓'; }
        else button.textContent = key;
        button.addEventListener('click', () => inputKey(key)); rowEl.append(button);
      }
      $('choices').append(rowEl);
    }
    playClip(currentWord());
    preloadNext();
  }
}
function inputKey(key) {
  if (mode !== 'quiz' || $('play').hidden || locked) return;
  if (key === '⌫') answer = answer.slice(0, -1);
  else if (key === '✓') {
    if (!answer) return;
    const correct = checkSpelling(answer, currentWord());
    if (correct) { score++; slots(currentWord(), true); $('status').textContent = 'Well done!'; celebrate(); }
    else { $('attempt').textContent = cased(answer); slots(currentWord(), true); $('status').textContent = `The word is: ${currentWord()}`; playClip(currentWord()); }
    advance(correct ? 1200 : 2000); return;
  } else if (/^[a-z]$/.test(key) && answer.length < currentWord().length) answer += key;
  slots(answer);
}
function switchMode(next) {
  clearTimeout(timer); stopAudio(); mode = next; index = 0; round = 0; score = 0; locked = false;
  $('spellMode').setAttribute('aria-pressed', String(mode === 'spell')); $('quizMode').setAttribute('aria-pressed', String(mode === 'quiz'));
  if (mode === 'spell') render(); else { showScreen('start'); $('progress').textContent = ''; $('status').textContent = 'Start the quiz.'; }
}
$('spellMode').addEventListener('click', () => switchMode('spell'));
$('quizMode').addEventListener('click', () => switchMode('quiz'));
$('startButton').addEventListener('click', render);
$('hear').addEventListener('click', () => playClip(currentWord()));
$('again').addEventListener('click', () => { index = 0; score = 0; if (mode === 'quiz') round++; render(); });
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'Enter' && document.activeElement.matches('a, #startButton, #again, .modes button')) return;
  const key = event.key === 'Backspace' ? '⌫' : event.key === 'Enter' ? '✓' : event.key.toLowerCase();
  if (mode === 'quiz' && !$('play').hidden && (/^[a-z]$/.test(key) || key === '⌫' || key === '✓')) { event.preventDefault(); inputKey(key); }
});
render();
