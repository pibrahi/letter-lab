/* global checkSpelling, quizRound */
try { applyGrownup(JSON.parse(localStorage.getItem('lab_dark') || 'false')); } catch { /* Keep the default theme. */ }
const $ = id => document.getElementById(id);
let index = 0, round = quizRound(), score = 0, answer = '', locked = false;
// Standard QWERTY rows; ⌫ and ✓ sit at the ends of the bottom row.
const QWERTY_ROWS = ['qwertyuiop', 'asdfghjkl', '⌫zxcvbnm✓'].map(row => [...row]);
// Pre-recorded clips (ElevenLabs, voice Matilda, model eleven_v4), one MP3 per sight word.
// One player element is used for every clip: once the ▶ Start tap has played it, iOS Safari lets the same element play again later.
const player = new Audio();
player.preload = 'auto';
let playerWord = null, audioBroken = false;
function clipUrl(word) { return `/_shared/audio/en/${word === 'I' ? 'capital-i' : word}.mp3`; }
function stopAudio() { try { player.pause(); } catch { /* ignore */ } }
function audioFailed() {
  audioBroken = true;
  if (!$('play').hidden) showFallback();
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
// iOS Safari only lets audio start from a user gesture. The ▶ Start tap calls render(), which plays the first clip on this
// same player inside the tap; one reused element stays unlocked for later automatic plays.
function currentWord() { return round[index]; }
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
function advance(delay) { locked = true; setTimeout(() => { index++; if (index === 10) finish(); else render(); }, delay); }
function finish() { locked = true; stopAudio(); showScreen('end'); $('progress').textContent = ''; $('score').textContent = `${score} / 10`; $('status').textContent = `Score: ${score} out of 10`; }
function render() {
  locked = false; answer = ''; $('attempt').textContent = ''; showScreen('play');
  $('progress').textContent = `${index + 1} / 10`;
  $('hear').hidden = false; $('notice').hidden = true;
  $('choices').replaceChildren(); $('choices').classList.add('keyboard');
  slots('');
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

}
function inputKey(key) {
  if ($('play').hidden || locked) return;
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
$('startButton').addEventListener('click', render);
$('hear').addEventListener('click', () => playClip(currentWord()));
$('again').addEventListener('click', () => { index = 0; score = 0; round = quizRound(round); render(); });
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'Enter' && document.activeElement.matches('a, #startButton, #again')) return;
  const key = event.key === 'Backspace' ? '⌫' : event.key === 'Enter' ? '✓' : event.key.toLowerCase();
  if (!$('play').hidden && (/^[a-z]$/.test(key) || key === '⌫' || key === '✓')) { event.preventDefault(); inputKey(key); }
});
showScreen('start');
$('status').textContent = 'Start the quiz.';
