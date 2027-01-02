/* global module */
const LETTERS = ['A', 'B', 'D', 'E', 'F', 'G', 'H', 'M', 'N', 'Q', 'R', 'T', 'Y'];

function shuffled(items, rng) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeRound(rng = Math.random) {
  const letters = shuffled(LETTERS, rng).slice(0, 8);
  const cases = shuffled(['upper', 'upper', 'upper', 'upper', 'lower', 'lower', 'lower', 'lower'], rng);
  return letters.map((letter, i) => ({letter: cases[i] === 'upper' ? letter : letter.toLowerCase(), answer: cases[i]}));
}

if (typeof module !== 'undefined' && module.exports) module.exports = {makeRound};

if (typeof document !== 'undefined') {
  let grownup = false;
  try { grownup = JSON.parse(localStorage.getItem('lab_dark') || 'false'); } catch { /* Keep the default when storage is unavailable. */ }
  applyGrownup(grownup);

  const card = document.getElementById('card');
  const status = document.getElementById('status');
  const play = document.getElementById('play');
  const end = document.getElementById('end');
  const again = document.getElementById('again');
  const stars = [...document.querySelectorAll('.stars span')];
  const baskets = [...document.querySelectorAll('.basket')];
  let round, index, busy, keyboard;

  function showCard() {
    card.className = 'card';
    card.textContent = round[index].letter;
    card.setAttribute('aria-label', `Letter ${round[index].letter}`);
    status.textContent = `Card ${index + 1} of 8. Sort the letter ${round[index].letter}.`;
  }

  function start() {
    round = makeRound(); index = 0; busy = false;
    stars.forEach(star => star.classList.remove('lit', 'pop'));
    end.hidden = true; play.hidden = false;
    showCard();
    if (keyboard) baskets[0].focus();
  }

  function choose(button, event) {
    if (busy) return;
    keyboard = event.detail === 0;
    if (button.dataset.case !== round[index].answer) {
      button.classList.remove('wrong');
      void button.offsetWidth;
      button.classList.add('wrong');
      status.textContent = 'Try the other basket.';
      return;
    }
    busy = true;
    button.classList.remove('wrong');
    button.classList.add('correct');
    card.classList.add(button.dataset.case === 'upper' ? 'drop-left' : 'drop-right');
    stars[index].classList.add('lit', 'pop');
    status.textContent = 'Yes!';
    setTimeout(() => {
      button.classList.remove('correct');
      index++;
      if (index === round.length) {
        play.hidden = true; end.hidden = false;
        status.textContent = 'Round complete! Play again or go back to the Learning Centre.';
        launchConfetti(grownup);
        if (keyboard) again.focus();
      } else {
        busy = false;
        showCard();
      }
    }, 600);
  }

  baskets.forEach(button => button.addEventListener('click', event => choose(button, event)));
  again.addEventListener('click', event => { keyboard = event.detail === 0; start(); });
  start();
}
