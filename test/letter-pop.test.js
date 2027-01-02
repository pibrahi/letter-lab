const {test} = require('node:test');
const assert = require('node:assert/strict');
const {makeWordRound, makeAdditionRound} = require('../public/letter-pop/game.js');

for (const rng of [Math.random, () => 0, () => 0.999]) {
  test('word rounds have eight valid items with varied blanks', () => {
    for (let n = 0; n < 20; n++) {
      const round = makeWordRound(rng);
      assert.equal(round.length, 8);
      const positions = new Set();
      for (const item of round) {
        assert.match(item.word, /^[A-Z]{3,4}$/);
        assert.ok(item.emoji);
        assert.equal((item.prompt.match(/_/g) || []).length, 1);
        assert.equal(item.prompt.indexOf('_'), item.blank);
        assert.equal(item.answer, item.word[item.blank]);
        assert.equal(item.prompt.replace('_', item.answer), item.word);
        assert.equal(item.choices.length, 4);
        assert.equal(new Set(item.choices).size, 4);
        assert.equal(item.choices.filter(choice => choice === item.answer).length, 1);
        assert.ok(item.choices.every(choice => /^[A-Z]$/.test(choice)));
        positions.add(item.blank === 0 ? 'start' : item.blank === item.word.length - 1 ? 'end' : 'middle');
      }
      assert.equal(positions.size, 3);
    }
  });
  test('addition rounds have eight consistent sums and distinct choices', () => {
    for (let n = 0; n < 20; n++) {
      const round = makeAdditionRound(rng);
      assert.equal(round.length, 8);
      for (const {a, b, answer, choices} of round) {
        assert.ok(Number.isInteger(a) && a >= 1 && Number.isInteger(b) && b >= 1);
        assert.equal(a + b, answer);
        assert.ok(answer <= 10);
        assert.equal(choices.length, 4);
        assert.equal(new Set(choices).size, 4);
        assert.equal(choices.filter(choice => choice === answer).length, 1);
        assert.ok(choices.every(choice => Number.isInteger(choice) && choice >= 0 && choice <= 12 && Math.abs(choice - answer) <= 3));
      }
    }
  });
}
