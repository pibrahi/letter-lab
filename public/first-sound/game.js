/* global module */
const PICTURES = [
  {emoji: '🍎', word: 'apple', answer: 'A'},
  {emoji: '🐶', word: 'dog', answer: 'D'},
  {emoji: '🐱', word: 'cat', answer: 'C'},
  {emoji: '☀️', word: 'sun', answer: 'S'},
  {emoji: '🚗', word: 'car', answer: 'C'},
  {emoji: '🐟', word: 'fish', answer: 'F'},
  {emoji: '🎩', word: 'hat', answer: 'H'},
  {emoji: '🌙', word: 'moon', answer: 'M'},
  {emoji: '⭐', word: 'star', answer: 'S'},
  {emoji: '🍌', word: 'banana', answer: 'B'},
  {emoji: '⚽', word: 'ball', answer: 'B'},
  {emoji: '🐷', word: 'pig', answer: 'P'},
  {emoji: '🦁', word: 'lion', answer: 'L'},
  {emoji: '🐢', word: 'turtle', answer: 'T'},
  {emoji: '🐸', word: 'frog', answer: 'F'},
  {emoji: '🍇', word: 'grapes', answer: 'G'},
  {emoji: '🐝', word: 'bee', answer: 'B'},
  {emoji: '🦆', word: 'duck', answer: 'D'},
  {emoji: '🐧', word: 'penguin', answer: 'P'},
  {emoji: '🦊', word: 'fox', answer: 'F'},
  {emoji: '🌈', word: 'rainbow', answer: 'R'},
  {emoji: '🧦', word: 'sock', answer: 'S'},
  {emoji: '🧸', word: 'teddy', answer: 'T'},
  {emoji: '☂️', word: 'umbrella', answer: 'U'},
  {emoji: '🦓', word: 'zebra', answer: 'Z'},
  {emoji: '🍉', word: 'watermelon', answer: 'W'},
  {emoji: '🪺', word: 'nest', answer: 'N'},
  {emoji: '🪁', word: 'kite', answer: 'K'},
  {emoji: '🍋', word: 'lemon', answer: 'L'},
  {emoji: '🐭', word: 'mouse', answer: 'M'},
  {emoji: '🐴', word: 'horse', answer: 'H'},
  {emoji: '🐮', word: 'cow', answer: 'C'},
  {emoji: '🦋', word: 'butterfly', answer: 'B'},
  {emoji: '🚀', word: 'rocket', answer: 'R'},
  {emoji: '🐍', word: 'snake', answer: 'S'},
  {emoji: '🕷️', word: 'spider', answer: 'S'},
  {emoji: '🌽', word: 'corn', answer: 'C'},
  {emoji: '🥕', word: 'carrot', answer: 'C'},
];

function shuffled(items, rng) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeRound(rng = Math.random) {
  const letters = [...new Set(PICTURES.map(picture => picture.answer))];
  return shuffled(PICTURES, rng).slice(0, 8).map(picture => ({
    ...picture,
    choices: shuffled([picture.answer, ...shuffled(letters.filter(letter => letter !== picture.answer), rng).slice(0, 2)], rng),
  }));
}

if (typeof module !== 'undefined' && module.exports) module.exports = {PICTURES, makeRound};

if (typeof document !== 'undefined') {
  let grownup = false;
  try { grownup = JSON.parse(localStorage.getItem('lab_dark') || 'false'); } catch { /* Keep the default if storage is unavailable. */ }
  applyGrownup(grownup);
  const el = id => document.getElementById(id);
  let round, index, misses, locked, keyboard = false;

  function renderStars() {
    const stars = el('stars');
    stars.setAttribute('aria-label', `${index} of 8 stars`);
    [...stars.children].forEach((star, i) => star.classList.toggle('lit', i < index));
  }

  function showPicture() {
    const item = round[index];
    WordAudio.stopWord();
    misses = 0; locked = false;
    el('picture').textContent = item.emoji;
    el('picture').setAttribute('aria-label', item.word);
    el('hear').setAttribute('aria-label', `Hear ${item.word}`);
    el('hear').hidden = !WordAudio.hasRecording(item.word, 'en');
    el('actions').replaceChildren();
    item.choices.forEach(letter => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'choice'; button.textContent = letter;
      button.setAttribute('aria-label', letter);
      button.addEventListener('click', event => answer(letter, button, event));
      el('actions').append(button);
    });
    el('status').textContent = `Picture ${index + 1} of 8: ${item.word}. Choose its first letter.`;
    if (keyboard) el('actions').firstElementChild.focus();
  }

  function answer(letter, button, event) {
    if (locked) return;
    keyboard = event.detail === 0;
    if (letter !== round[index].answer) {
      misses++;
      button.classList.remove('wrong');
      void button.offsetWidth;
      button.classList.add('wrong');
      el('status').textContent = 'Try again.';
      if (misses >= 2) {
        const hint = [...el('actions').children].find(choice => choice.textContent === round[index].answer);
        hint.classList.remove('hint');
        void hint.offsetWidth;
        hint.classList.add('hint');
      }
      return;
    }
    locked = true;
    WordAudio.stopWord();
    button.classList.remove('hint');
    button.classList.add('correct');
    index++;
    renderStars();
    el('stars').children[index - 1].classList.add('pop');
    el('status').textContent = 'Correct!';
    setTimeout(() => {
      if (index < 8) showPicture();
      else {
        el('play').hidden = true; el('end').hidden = false;
        el('status').textContent = 'Round complete! Play again or go back to the Learning Centre.';
        launchConfetti(grownup);
        if (keyboard) el('again').focus();
      }
    }, 900);
  }

  function start() {
    round = makeRound(); index = 0;
    [...el('stars').children].forEach(star => star.classList.remove('pop'));
    renderStars(); el('end').hidden = true; el('play').hidden = false; showPicture();
  }
  el('hear').addEventListener('click', () => { if (!locked) WordAudio.playWord(round[index].word, 'en'); });
  el('again').addEventListener('click', event => { keyboard = event.detail === 0; start(); });
  start();
}
