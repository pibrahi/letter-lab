const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../public/numbers/engine/tactile-subtraction.js');
const rng = seed => () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);

test('all tiers generate deterministic, reachable subtraction rounds', () => {
  for (let tier = 0; tier < 6; tier++) for (let hintLevel = 0; hintLevel < 3; hintLevel++) for (let round = 0; round < 200; round++) {
    const opts = {round, hintLevel}, c = engine.makeChallenge(tier, rng(round + 1), opts);
    assert.deepEqual(c, engine.makeChallenge(tier, rng(round + 1), opts));
    assert.ok(c.answer >= 1); assert.equal(engine.checkAnswer(c, c.answer), true);
    for (const value of [null, undefined, NaN, 0.5, c.answer + 1]) assert.equal(engine.checkAnswer(c, value), false);
    let s = engine.initial(c);
    if (tier < 2) {
      assert.equal(c.start, tier ? 10 : 5);
      for (let i = 0; i < c.targetFeed; i++) s = engine.reduce(c, s, {type:'feed-snack', index:i});
    } else {
      assert.ok(c.b > 0 && c.a - c.b >= 1);
      if (tier === 2) assert.ok(c.a >= 6 && c.a <= 20 && c.b <= 9);
      if (tier === 3 && c.kind === 'remainder') assert.ok(c.b % 10 <= c.a % 10);
      if (tier >= 4) assert.ok(c.a >= 21 && c.a <= 100);
      if (c.kind === 'two-step') assert.ok(c.c > 0 && c.a - c.b - c.c >= 1);
      assert.equal(new Set(c.choices).size, 3); assert.deepEqual(c.choices, [...c.choices].sort((a,b) => a-b));
      for (let phase = 0; phase < c.phaseTargets.length - 1; phase++) {
        const feed = phase === 0 ? c.b : c.c;
        for (let n = 0; n < feed; n++) {
          const before = s;
          s = engine.reduce(c, s, {type:s.ones ? 'feed-one' : 'open-ten'});
          assert.equal(s.tens * 10 + s.ones + s.fedTotal, c.start);
          const undone = engine.reduce(c, s, {type:'undo'}); assert.equal(undone.tens, before.tens); assert.equal(undone.ones, before.ones);
        }
        assert.equal(engine.checkAnswer(c, engine.answer(c, s), s.phase), true);
        s = engine.reduce(c, s, {type:'advance-phase'});
      }
      s = engine.reduce(c, s, {type:'pick', value:c.answer});
    }
    assert.equal(engine.checkAnswer(c, engine.answer(c, s), s.phase), true);
    assert.equal(engine.reduce(c, s, {type:'invalid'}), s);
  }
});
