/* global module */
// Each set of distractors is chosen so none completes another familiar word.
const WORDS = [
  {word: 'CAT', emoji: '🐱', blank: 1, wrong: 'EIR'},
  {word: 'DOG', emoji: '🐶', blank: 0, wrong: 'QVZ'},
  {word: 'SUN', emoji: '☀️', blank: 2, wrong: 'FGH'},
  {word: 'HAT', emoji: '🎩', blank: 1, wrong: 'BDG'},
  {word: 'PIG', emoji: '🐷', blank: 0, wrong: 'HML'},
  {word: 'BUS', emoji: '🚌', blank: 2, wrong: 'HJK'},
  {word: 'CUP', emoji: '🥤', blank: 1, wrong: 'BDF'},
  {word: 'BED', emoji: '🛏️', blank: 2, wrong: 'FHP'},
  {word: 'FISH', emoji: '🐟', blank: 0, wrong: 'BGR'},
  {word: 'STAR', emoji: '⭐', blank: 3, wrong: 'DHK'},
  {word: 'MOON', emoji: '🌙', blank: 1, wrong: 'AEI'},
  {word: 'BALL', emoji: '⚽', blank: 2, wrong: 'MPR'},
  {word: 'DUCK', emoji: '🦆', blank: 0, wrong: 'QVZ'},
  {word: 'FROG', emoji: '🐸', blank: 3, wrong: 'BHT'},
  {word: 'CAKE', emoji: '🎂', blank: 1, wrong: 'BDF'},
  {word: 'TREE', emoji: '🌳', blank: 2, wrong: 'AIO'},
  {word: 'BOOK', emoji: '📖', blank: 3, wrong: 'GHP'},
  {word: 'BOAT', emoji: '⛵', blank: 0, wrong: 'DVZ'},
  {word: 'CAR', emoji: '🚗', blank: 1, wrong: 'BDF'},
  {word: 'BEE', emoji: '🐝', blank: 2, wrong: 'FHP'},
];

function shuffled(items, rng) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeWordRound(rng = Math.random) {
  // Guarantee a mix of beginning, middle and end blanks in every round.
  const groups = [0, 1, 2].map(position => shuffled(WORDS.filter(item =>
    position === 2 ? item.blank === item.word.length - 1 :
      position === 1 ? item.blank > 0 && item.blank < item.word.length - 1 : item.blank === 0), rng));
  const selected = [groups[0].pop(), groups[1].pop(), groups[2].pop()];
  const rest = shuffled(groups.flat(), rng).slice(0, 5);
  return shuffled([...selected, ...rest], rng).map(({word, emoji, blank, wrong}) => {
    const answer = word[blank];
    return {word, emoji, blank, prompt: `${word.slice(0, blank)}_${word.slice(blank + 1)}`,
      answer, choices: shuffled([answer, ...wrong], rng)};
  });
}

function makeAdditionRound(rng = Math.random) {
  const equations = [];
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; a + b <= 10; b++) equations.push({a, b, answer: a + b});
  }
  return shuffled(equations, rng).slice(0, 8).map(item => {
    const nearby = [-3, -2, -1, 1, 2, 3].map(n => item.answer + n).filter(n => n >= 0 && n <= 12);
    return {...item, choices: shuffled([item.answer, ...shuffled(nearby, rng).slice(0, 3)], rng)};
  });
}

if (typeof module !== 'undefined' && module.exports) module.exports = {makeWordRound, makeAdditionRound};

if (typeof document !== 'undefined') {
  let grownup = false;
  try { grownup = JSON.parse(localStorage.getItem('lab_dark') || 'false'); } catch { /* Storage may be unavailable. */ }
  applyGrownup(grownup);
  const el = id => document.getElementById(id);
  const sky = el('sky');
  const stars = el('stars');
  const status = el('status');
  const modes = [...document.querySelectorAll('.mode')];
  let mode = 'word';
  let round, index, misses, busy, keyboard, nextTimer;

  function showItem() {
    const item = round[index];
    busy = false;
    misses = 0;
    const picture = el('picture');
    picture.replaceChildren();
    picture.classList.toggle('counters', mode === 'addition');
    if (mode === 'word') picture.textContent = item.emoji;
    else [item.a, item.b].forEach((count, groupIndex) => {
      const group = document.createElement('div');
      group.className = `counter-group counter-group-${groupIndex}`;
      for (let n = 0; n < count; n++) {
        const dot = document.createElement('span');
        dot.className = 'counter';
        group.append(dot);
      }
      picture.append(group);
    });
    el('picture').setAttribute('aria-hidden', 'true');
    const prompt = el('prompt');
    prompt.replaceChildren();
    const values = mode === 'word' ? [...item.prompt] : [item.a, '+', item.b, '=', '_'];
    values.forEach(value => {
      const part = document.createElement('span');
      part.textContent = value === '_' ? '' : value;
      if (value === '_') part.className = 'blank';
      prompt.append(part);
    });
    status.textContent = mode === 'word'
      ? `${item.word.split('').map((letter, i) => i === item.blank ? 'blank' : letter).join(' ')}. Choose the missing letter.`
      : `${item.a} plus ${item.b} equals blank. Choose the answer.`;
    sky.replaceChildren();
    let correctBalloon;
    item.choices.forEach((choice, i) => {
      const lane = document.createElement('div');
      lane.className = `balloon-lane balloon-lane-${i}`;
      const sway = document.createElement('div');
      sway.className = 'sway';
      const button = document.createElement('button');
      button.type = 'button';
      if (choice === item.answer) correctBalloon = button;
      button.className = `balloon balloon-c${i}`;
      button.setAttribute('aria-label', mode === 'word' ? `Letter ${choice}` : `Number ${choice}`);
      const face = document.createElement('span');
      face.className = 'balloon-face';
      face.textContent = choice;
      button.append(face);
      for (let n = 0; n < 8; n++) {
        const particle = document.createElement('span');
        particle.className = `particle particle-${n}`;
        particle.setAttribute('aria-hidden', 'true');
        button.append(particle);
      }
      sway.append(button);
      lane.append(sway);
      sky.append(lane);
      button.addEventListener('click', event => {
        if (busy || button.disabled) return;
        keyboard = event.detail === 0;
        if (choice !== item.answer) {
          if (document.activeElement === button) {
            sky.querySelectorAll('.balloon:not(:disabled)').forEach(other => {
              if (other !== button && document.activeElement === button) other.focus();
            });
          }
          button.disabled = true;
          button.setAttribute('aria-hidden', 'true');
          misses++;
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) button.hidden = true;
          else {
            button.classList.add('wrong-pop');
            setTimeout(() => { button.hidden = true; }, 300);
          }
          if (misses >= 2) correctBalloon.classList.add('hint');
          status.textContent = 'Try another balloon.';
          return;
        }
        busy = true;
        button.classList.remove('hint');
        button.classList.add('popped');
        lane.classList.add('paused');
        const blank = prompt.querySelector('.blank');
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const from = button.getBoundingClientRect();
          const to = blank.getBoundingClientRect();
          const flying = document.createElement('span');
          flying.className = 'flying-answer';
          flying.textContent = item.answer;
          flying.setAttribute('aria-hidden', 'true');
          document.body.append(flying);
          flying.animate([
            {transform: `translate(${from.left + from.width / 2}px, ${from.top + from.height / 2}px) translate(-50%, -50%) scale(1.3)`},
            {transform: `translate(${to.left + to.width / 2}px, ${to.top + to.height / 2}px) translate(-50%, -50%) scale(1)`},
          ], {duration: 450, easing: 'ease-in-out'}).onfinish = () => {
            flying.remove();
            if (blank.isConnected) { blank.textContent = item.answer; blank.classList.add('filled'); }
          };
        } else {
          blank.textContent = item.answer;
          blank.classList.add('filled');
        }
        index++;
        stars.children[index - 1].classList.add('lit', 'star-pop');
        stars.setAttribute('aria-label', `${index} of 8 stars`);
        status.textContent = mode === 'word' ? `${item.word}!` : `${item.a} plus ${item.b} equals ${item.answer}!`;
        nextTimer = setTimeout(() => {
          if (index === round.length) finish();
          else {
            showItem();
            if (keyboard) sky.querySelector('button').focus();
          }
        }, 1000);
      });
    });
  }

  function finish() {
    el('play').hidden = true;
    el('end').hidden = false;
    launchConfetti(grownup);
    status.textContent = 'All eight stars! Play again or go back to the Learning Centre.';
    if (keyboard) el('again').focus();
  }
  function start() {
    clearTimeout(nextTimer);
    round = mode === 'word' ? makeWordRound() : makeAdditionRound();
    index = 0;
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
    Array.from(stars.children).forEach(star => star.classList.remove('lit', 'star-pop'));
    stars.setAttribute('aria-label', '0 of 8 stars');
    el('end').hidden = true;
    el('play').hidden = false;
    showItem();
  }
  modes.forEach(button => button.addEventListener('click', () => {
    if (mode === button.dataset.mode) return;
    mode = button.dataset.mode;
    start();
  }));
  el('again').addEventListener('click', event => {
    keyboard = event.detail === 0;
    start();
    if (keyboard) sky.querySelector('button').focus();
  });
  start();
}
