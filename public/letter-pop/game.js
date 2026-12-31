/* global module */
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const LOOKALIKES = {B: 'D', D: 'B', M: 'N', N: 'M', P: 'R', R: 'P', O: 'Q', Q: 'O'};

function shuffled(items, rng) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeRound(rng = Math.random) {
  return shuffled(LETTERS, rng).slice(0, 8).map(target => {
    const pool = shuffled(LETTERS.filter(letter => letter !== target && letter !== LOOKALIKES[target]), rng);
    const distractors = LOOKALIKES[target] && rng() < 0.5
      ? [LOOKALIKES[target], ...pool.slice(0, 2)] : pool.slice(0, 3);
    return {target, choices: shuffled([target, ...distractors], rng)};
  });
}

if (typeof module !== 'undefined' && module.exports) module.exports = {makeRound};

if (typeof document !== 'undefined') {
  let grownup = false;
  try { grownup = JSON.parse(localStorage.getItem('lab_dark') || 'false'); } catch { /* Storage may be unavailable. */ }
  applyGrownup(grownup);
  const target = document.getElementById('target');
  const sky = document.getElementById('sky');
  const stars = document.getElementById('stars');
  const status = document.getElementById('status');
  const play = document.getElementById('play');
  const end = document.getElementById('end');
  const again = document.getElementById('again');
  let round, index, busy, keyboard;

  function showItem() {
    const item = round[index];
    busy = false;
    target.textContent = item.target;
    target.setAttribute('aria-label', `Find ${item.target}`);
    status.textContent = `Find the letter ${item.target}.`;
    sky.replaceChildren();
    item.choices.forEach((letter, i) => {
      const lane = document.createElement('div');
      lane.className = `balloon-lane balloon-lane-${i} speed-${i} rising`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `balloon balloon-c${i}`;
      button.setAttribute('aria-label', `Letter ${letter}`);
      const face = document.createElement('span');
      face.className = 'balloon-face';
      face.textContent = letter;
      button.append(face);
      for (let n = 0; n < 4; n++) {
        const particle = document.createElement('span');
        particle.className = `particle particle-${n}`;
        particle.setAttribute('aria-hidden', 'true');
        button.append(particle);
      }
      lane.append(button);
      sky.append(lane);
      lane.addEventListener('animationend', event => {
        if (event.target !== lane || event.animationName !== 'rise') return;
        lane.classList.remove('rising');
        void lane.offsetWidth;
        lane.classList.add('rising');
      });
      button.addEventListener('click', event => {
        if (busy) return;
        keyboard = event.detail === 0;
        if (letter !== item.target) {
          button.classList.remove('wrong');
          void button.offsetWidth;
          button.classList.add('wrong');
          status.textContent = 'Try another balloon.';
          return;
        }
        busy = true;
        button.classList.add('popped');
        lane.classList.add('paused');
        index++;
        stars.children[index - 1].classList.add('lit', 'star-pop');
        stars.setAttribute('aria-label', `${index} of 8 stars`);
        status.textContent = 'Pop! You found it!';
        setTimeout(() => {
          if (index === round.length) finish();
          else {
            showItem();
            if (keyboard) sky.querySelector('button').focus();
          }
        }, 650);
      });
    });
  }

  function finish() {
    play.hidden = true;
    end.hidden = false;
    launchConfetti(grownup);
    status.textContent = 'All eight stars! Play again or go back to the Learning Centre.';
    if (keyboard) again.focus();
  }
  function start() {
    round = makeRound(); index = 0;
    Array.from(stars.children).forEach(star => star.classList.remove('lit', 'star-pop'));
    stars.setAttribute('aria-label', '0 of 8 stars');
    end.hidden = true; play.hidden = false;
    showItem();
    if (keyboard) sky.querySelector('button').focus();
  }
  again.addEventListener('click', event => { keyboard = event.detail === 0; start(); });
  start();
}
