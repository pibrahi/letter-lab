const {test} = require('node:test');
const assert = require('node:assert/strict');
const {makeRound} = require('../public/letter-pop/game.js');

test('rounds contain eight unique targets and distinct letter choices', () => {
  for (const rng of [Math.random, () => 0, () => 0.999]) {
    for (let n = 0; n < 20; n++) {
      const round = makeRound(rng);
      assert.equal(round.length, 8);
      assert.equal(new Set(round.map(item => item.target)).size, 8);
      for (const {target, choices} of round) {
        assert.match(target, /^[A-Z]$/);
        assert.equal(choices.length, 4);
        assert.equal(new Set(choices).size, 4);
        assert.equal(choices.filter(letter => letter === target).length, 1);
        assert.ok(choices.every(letter => /^[A-Z]$/.test(letter)));
      }
    }
  }
});
