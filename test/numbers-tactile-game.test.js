const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const engine = require('../public/numbers/engine/tactile-subtraction.js');

function setup(overrides = {}) {
  const listeners = {}, timers = new Map(), stars = [], records = [], requests = [];
  let clock = 0, saves = 0, current;
  class Element {
    constructor() { this.attributes = {}; this.dataset = {}; this.children = []; this.classList = {add:() => {}}; this.listeners = {}; }
    setAttribute(name, value) { this.attributes[name] = value; } replaceChildren(...children) { this.children = children; } append(...children) { this.children.push(...children); }
    addEventListener(name, fn) { this.listeners[name] = fn; } querySelector() { return null; } focus() {} click(detail = 1) { this.listeners.click({detail}); }
  }
  const ids = Object.fromEntries(['level','picture','actions','status','play','end','parade','again'].map(id => [id, new Element()]));
  const state = {floorTier:2, grownup:false, skills:{subtraction:{tier:2, hintLevel:0}}};
  const mockEngine = {...engine, makeChallenge(tier, random, opts) { requests.push({tier, opts}); return engine.makeChallenge(tier, () => 0, opts); }};
  const context = {NumberLab:{levels:{tierById:() => ({icon:'🧱'}), levelLabel:() => 'Builder'}, adapt:{recordAnswer(s, correct, opts) { records.push({correct, opts}); return {state:s}; }}, store:{load:() => state, save(s) { saves++; return s; }}},
    document:{getElementById:id => ids[id], createElement:() => new Element(), activeElement:null, querySelectorAll:() => [], addEventListener:(name, fn) => { listeners[name] = fn; }},
    window:{matchMedia:() => ({matches:true})}, applyGrownup:() => {}, renderStars:n => stars.push(n),
    setTimeout:fn => { const id = ++clock; timers.set(id, fn); return id; }, clearTimeout:id => timers.delete(id)};
  const widget = {render(c, s, ui) { current = {c, s, ui}; }, correction:() => new Element(), ...overrides};
  vm.runInNewContext(fs.readFileSync('public/numbers/games/shared/tactile-game.js', 'utf8'), context);
  context.NumberLab.tactileGame.start({skill:'subtraction', engine:mockEngine, widget, theme:'👾'});
  return {ids, records, stars, requests, get current() { return current; }, get saves() { return saves; }, tick() { const pending = [...timers.values()]; timers.clear(); pending.forEach(fn => fn()); }};
}
function feed(game, count) { for (let i = 0; i < count; i++) game.current.ui.dispatch({type:game.current.s.ones ? 'feed-one' : 'open-ten'}); }

test('runner records a failed round once, keeps work for retry, and awards only clean rounds', () => {
  const game = setup(); feed(game, 2); game.current.ui.submit({detail:1});
  assert.equal(game.saves, 1); assert.equal(game.records[0].correct, false); assert.equal(game.records[0].opts.floor, 2); assert.equal(game.current.ui.feedback, 'hint');
  game.current.ui.dispatch({type:'undo'}); game.current.ui.submit({detail:1});
  assert.equal(game.current.s.phase, 1); game.current.ui.pick(game.current.c.answer, {detail:1});
  assert.equal(game.saves, 1); assert.equal(game.stars.at(-1), 0); game.tick();
  for (let round = 1; round < 5; round++) {
    feed(game, game.current.c.b); game.current.ui.submit({detail:1}); const {c, ui} = game.current; ui.pick(c.answer, {detail:1}); ui.pick(c.answer, {detail:1});
    assert.equal(game.saves, round + 1); game.tick();
  }
  assert.equal(game.ids.end.hidden, false); assert.equal(game.stars.at(-1), 4);
  game.ids.again.click(); assert.equal(game.stars.at(-1), 0); assert.equal(game.requests.length, 6);
});

test('a second error requires an explicit continuation and does not save twice', () => {
  const game = setup(); feed(game, 2); game.current.ui.submit({detail:1}); game.current.ui.submit({detail:1});
  assert.equal(game.saves, 1); assert.equal(game.ids.actions.children[0].dataset.action, 'continue');
  assert.equal(game.requests.length, 1); game.ids.actions.children[0].click(0);
  assert.equal(game.requests.length, 2); assert.equal(game.saves, 1);
});

test('a wrong tile is disabled and a correct retry records no success', () => {
  const game = setup(); feed(game, game.current.c.b); game.current.ui.submit({detail:1});
  const {c, ui} = game.current, wrong = c.choices.find(value => value !== c.answer);
  ui.pick(wrong, {detail:1}); assert.ok(game.current.s.disabledTiles.includes(wrong)); assert.equal(game.saves, 1);
  game.current.ui.pick(c.answer, {detail:1}); assert.equal(game.saves, 1); assert.equal(game.stars.at(-1), 0);
});


test('runner uses generic labels or widget-provided prompts', () => {
  const generic = setup();
  assert.equal(generic.ids.picture.attributes['aria-label'], 'Game area');
  assert.equal(generic.ids.status.textContent, 'Round 1.');
  feed(generic, generic.current.c.b); generic.current.ui.submit({detail:1});
  assert.equal(generic.ids.status.textContent, 'Choose an answer.');
  const custom = setup({stageLabel:'Custom area', roundPrompt:round => `Turn ${round + 1}`, phasePrompt:(challenge, state) => `${challenge.kind} phase ${state.phase}`});
  assert.equal(custom.ids.picture.attributes['aria-label'], 'Custom area');
  assert.equal(custom.ids.status.textContent, 'Turn 1');
  feed(custom, custom.current.c.b); custom.current.ui.submit({detail:1});
  assert.equal(custom.ids.status.textContent, 'remainder phase 1');
});
