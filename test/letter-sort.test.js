const {test} = require('node:test');
const assert = require('node:assert/strict');
const {makeRound} = require('../public/letter-sort/game.js');

test('rounds contain eight distinct letters and balanced cases', () => {
  for (const rng of [Math.random, () => 0, () => 0.999]) {
    for (let i = 0; i < 100; i++) {
      const round = makeRound(rng);
      assert.equal(round.length, 8);
      assert.equal(new Set(round.map(item => item.letter.toUpperCase())).size, 8);
      assert.equal(round.filter(item => item.answer === 'upper').length, 4);
      assert.equal(round.filter(item => item.answer === 'lower').length, 4);
      for (const {letter, answer} of round) {
        assert.match(letter.toUpperCase(), /^[ABDEFGHMNQRTY]$/);
        assert.equal(letter, answer === 'upper' ? letter.toUpperCase() : letter.toLowerCase());
      }
    }
  }
});
