/* global SIGHT_WORDS, createSpellState, tapTile, checkSpelling, quizRound */
try { applyGrownup(JSON.parse(localStorage.getItem('lab_dark') || 'false')); } catch { /* Keep the default theme. */ }
const $ = id => document.getElementById(id);
let mode = 'spell', index = 0, round = 0, score = 0, state, answer = '', locked = false, timer, voices = [], soundAvailable = true;
const synth = window.speechSynthesis;
function cancelSpeech() { try { if (synth) synth.cancel(); } catch { soundAvailable = false; } }
function loadVoices() { try { if (synth) voices = synth.getVoices(); } catch { soundAvailable = false; } }
if (synth) { loadVoices(); synth.addEventListener('voiceschanged', loadVoices); } else soundAvailable = false;
function currentWord() { return mode === 'spell' ? SIGHT_WORDS[index] : quizRound(round)[index]; }
function showFallback() { $('notice').hidden = soundAvailable; $('word').textContent = soundAvailable ? '' : currentWord(); }
function englishVoice() {
  if (typeof SpeechSynthesisVoice === 'undefined') return null;
  return voices.find(voice => voice instanceof SpeechSynthesisVoice && /^en-US\b/i.test(voice.lang))
    || voices.find(voice => voice instanceof SpeechSynthesisVoice && /^en[-_]/i.test(voice.lang)) || null;
}
function speak() {
  if (!soundAvailable || !window.SpeechSynthesisUtterance) { soundAvailable = false; showFallback(); return; }
  try {
    cancelSpeech();
    const utterance = new SpeechSynthesisUtterance(currentWord());
    utterance.lang = 'en-US';
    const voice = englishVoice();
    if (voice) utterance.voice = voice;
    utterance.rate = 0.8;
    utterance.onerror = event => {
      if (event.error === 'canceled' || event.error === 'interrupted' || event.error === 'not-allowed') return;
      // The engine could not speak (e.g. no voices installed): show the word so the child can still play.
      soundAvailable = false; if (mode === 'quiz' && !$('play').hidden) showFallback();
    };
    synth.speak(utterance);
  } catch { soundAvailable = false; showFallback(); }
}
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
function finish() { locked = true; cancelSpeech(); showScreen('end'); $('progress').textContent = ''; $('score').textContent = mode === 'spell' ? '⭐' : `${score} / 10`; $('status').textContent = mode === 'spell' ? 'All done!' : `Score: ${score} out of 10`; }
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
    showFallback(); $('status').textContent = 'Listen and spell the word.';
    for (const key of [...'abcdefghijklmnopqrstuvwxyz', '⌫', '✓']) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'key'; button.textContent = key;
      if (key === '⌫') button.setAttribute('aria-label', 'Backspace');
      if (key === '✓') button.setAttribute('aria-label', 'Check spelling');
      button.addEventListener('click', () => inputKey(key)); $('choices').append(button);
    }
    speak();
  }
}
function inputKey(key) {
  if (mode !== 'quiz' || $('play').hidden || locked) return;
  if (key === '⌫') answer = answer.slice(0, -1);
  else if (key === '✓') {
    if (!answer) return;
    const correct = checkSpelling(answer, currentWord());
    if (correct) { score++; slots(currentWord(), true); $('status').textContent = 'Well done!'; celebrate(); }
    else { $('attempt').textContent = cased(answer); slots(currentWord(), true); $('status').textContent = `The word is: ${currentWord()}`; speak(); }
    advance(correct ? 1200 : 2000); return;
  } else if (/^[a-z]$/.test(key) && answer.length < currentWord().length) answer += key;
  slots(answer);
}
function switchMode(next) {
  clearTimeout(timer); cancelSpeech(); mode = next; index = 0; round = 0; score = 0; locked = false;
  $('spellMode').setAttribute('aria-pressed', String(mode === 'spell')); $('quizMode').setAttribute('aria-pressed', String(mode === 'quiz'));
  if (mode === 'spell') render(); else { showScreen('start'); $('progress').textContent = ''; $('status').textContent = 'Start the quiz.'; }
}
$('spellMode').addEventListener('click', () => switchMode('spell'));
$('quizMode').addEventListener('click', () => switchMode('quiz'));
$('startButton').addEventListener('click', render);
$('hear').addEventListener('click', speak);
$('again').addEventListener('click', () => { index = 0; score = 0; if (mode === 'quiz') round++; render(); });
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'Enter' && document.activeElement.matches('a, #startButton, #again, .modes button')) return;
  const key = event.key === 'Backspace' ? '⌫' : event.key === 'Enter' ? '✓' : event.key.toLowerCase();
  if (mode === 'quiz' && !$('play').hidden && (/^[a-z]$/.test(key) || key === '⌫' || key === '✓')) { event.preventDefault(); inputKey(key); }
});
render();
