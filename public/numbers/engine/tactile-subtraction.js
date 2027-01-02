(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const integer = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
  function makeChallenge(tier, rng = Math.random, opts = {}) {
    tier = Math.max(0, Math.min(5, Number.isFinite(tier) ? Math.trunc(tier) : 0));
    function generate() {
      const round = opts.round || 0;
      if (tier < 2) {
        const start = tier === 0 ? 5 : 10, targetFeed = integer(rng, 1, start);
        return {tier, kind:'direct', start, targetFeed, answer:targetFeed, phaseTargets:[targetFeed]};
      }
      const kind = tier === 5 && round % 3 === 2 ? 'two-step' : tier >= 3 && round % (tier === 5 ? 3 : 2) === 1 ? 'missing-subtrahend' : 'remainder';
      let a = integer(rng, tier === 2 || (tier === 3 && kind === 'missing-subtrahend') ? 6 : tier === 3 ? 11 : 21, tier === 2 || (tier === 3 && kind === 'missing-subtrahend') ? 20 : tier === 3 ? 50 : 100);
      let b;
      if (tier === 3 && kind === 'remainder') {
        const options = Array.from({length:a - 1}, (_, i) => i + 1).filter(n => n % 10 <= a % 10);
        b = options[integer(rng, 0, options.length - 1)];
      } else if (tier === 4) {
        const regroup = round % 4 < 2;
        if (regroup && a % 10 === 9) a--;
        const options = Array.from({length:a - 1}, (_, i) => i + 1).filter(n => (n % 10 > a % 10) === regroup);
        b = options[integer(rng, 0, options.length - 1)];
      } else b = integer(rng, 1, tier === 2 ? Math.min(9, a - 1) : a - (kind === 'two-step' ? 2 : 1));
      const c = kind === 'two-step' ? integer(rng, 1, a - b - 1) : 0;
      const leave = a - b, answer = kind === 'missing-subtrahend' ? b : a - b - c;
      const phaseTargets = kind === 'missing-subtrahend' ? [leave, answer] : kind === 'two-step' ? [b, c, answer] : [b, answer];
      const choices = [answer];
      for (const offset of [-1, 1, -2, 2, -3, 3, 10]) if (answer + offset >= 0 && choices.length < 3) choices.push(answer + offset);
      return {tier, kind, start:a, a, b, c, leave, targetFeed:b, answer, phaseTargets, choices:choices.sort((x, y) => x - y)};
    }
    let result;
    for (let i = 0; i < 6; i++) {
      result = generate();
      if (!opts.previous || JSON.stringify(result) !== JSON.stringify(opts.previous)) break;
    }
    return result;
  }
  function initial(c) {
    const common = {history:[], phase:0, disabledTiles:[], picked:null};
    return c.kind === 'direct' ? {...common, slots:Array(c.start).fill(true), fed:0} : {...common, tens:Math.floor(c.start / 10), ones:c.start % 10, fedStep:0, fedTotal:0, openedTen:false, singlesHint:false};
  }
  function isTilePhase(c, s) { return c.kind !== 'direct' && s.phase === c.phaseTargets.length - 1; }
  function reduce(c, s, action) {
    if (!action || typeof action.type !== 'string') return s;
    if (action.type === 'undo') {
      if (!s.history.length || isTilePhase(c, s)) return s;
      return {...s.history[s.history.length - 1], history:s.history.slice(0, -1)};
    }
    if (action.type === 'advance-phase') {
      if (s.phase >= c.phaseTargets.length - 1) return s;
      return {...s, phase:s.phase + 1, fedStep:0, history:[], singlesHint:false, disabledTiles:[], picked:null};
    }
    if (action.type === 'disable-tile' && isTilePhase(c, s) && c.choices.includes(action.value) && !s.disabledTiles.includes(action.value)) return {...s, disabledTiles:[...s.disabledTiles, action.value]};
    if (action.type === 'pick' && isTilePhase(c, s) && c.choices.includes(action.value) && !s.disabledTiles.includes(action.value)) return {...s, picked:action.value};
    if (isTilePhase(c, s)) return s;
    const snapshot = {...s}; delete snapshot.history;
    const history = [...s.history, snapshot];
    if (c.kind === 'direct' && action.type === 'feed-snack' && Number.isInteger(action.index) && s.slots[action.index] === true) {
      const slots = [...s.slots]; slots[action.index] = false;
      return {...s, slots, fed:s.fed + 1, history};
    }
    if (c.kind === 'direct') return s;
    if (action.type === 'open-ten' && s.tens > 0 && s.ones > 0) return s.singlesHint ? s : {...s, singlesHint:true};
    if (action.type === 'feed-one' && s.ones > 0) return {...s, ones:s.ones - 1, fedStep:s.fedStep + 1, fedTotal:s.fedTotal + 1, singlesHint:false, history};
    if (action.type === 'open-ten' && s.tens > 0 && s.ones === 0) return {...s, tens:s.tens - 1, ones:9, fedStep:s.fedStep + 1, fedTotal:s.fedTotal + 1, openedTen:true, singlesHint:false, history};
    if (action.type === 'feed-ten' && c.tier >= 3 && s.tens > 0) return {...s, tens:s.tens - 1, fedStep:s.fedStep + 10, fedTotal:s.fedTotal + 10, singlesHint:false, history};
    return s;
  }
  function canConfirm(c, s) { return !isTilePhase(c, s) && (c.kind === 'direct' ? s.fed > 0 : s.fedStep > 0); }
  function answer(c, s) { return isTilePhase(c, s) ? s.picked : c.kind === 'direct' ? s.fed : c.kind === 'missing-subtrahend' ? s.tens * 10 + s.ones : s.fedStep; }
  function checkAnswer(c, value, phase) { return Number.isInteger(value) && value === (phase === undefined ? c.answer : c.phaseTargets[phase]); }
  function solution(c) { return {answer:c.answer, phaseTargets:[...c.phaseTargets]}; }
  function equationText(c) { return c.kind === 'direct' ? `${c.start} − ${c.targetFeed} = ${c.start - c.targetFeed}` : `${c.a} − ${c.b}${c.kind === 'two-step' ? ` − ${c.c}` : ''} = ${c.kind === 'missing-subtrahend' ? c.leave : c.answer}`; }
  const api = {makeChallenge, initial, reduce, isTilePhase, canConfirm, answer, checkAnswer, solution, equationText};
  root.NumberLab = root.NumberLab || {}; root.NumberLab.tactile = root.NumberLab.tactile || {}; root.NumberLab.tactile.subtraction = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
