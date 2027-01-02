const {test} = require('node:test');
const assert = require('node:assert/strict');
const {PICTURES, makeRound} = require('../public/first-sound/game.js');

test('rounds contain eight unique pictures with distinct valid choices', () => {
  for (const rng of [Math.random, () => 0, () => 0.999]) {
    for (let i = 0; i < 30; i++) {
      const round = makeRound(rng);
      assert.equal(round.length, 8);
      assert.equal(new Set(round.map(item => item.emoji)).size, 8);
      for (const item of round) {
        assert.ok(PICTURES.some(picture => picture.emoji === item.emoji && picture.answer === item.answer));
        assert.equal(item.word[0].toUpperCase(), item.answer);
        assert.equal(item.choices.length, 3);
        assert.equal(new Set(item.choices).size, 3);
        assert.ok(item.choices.includes(item.answer));
        assert.ok(item.choices.every(letter => /^[A-Z]$/.test(letter)));
      }
    }
  }
});
