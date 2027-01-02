const SIGHT_WORDS = Object.freeze('the of a to in is you that it he for was on are as with his they at be this from I have or by one had not but what all were when we there can she your said an will do if up out about how their so'.split(' '));

function checkSpelling(typed, word) { return typed.toLowerCase() === word.toLowerCase(); }
function quizRound(previous = [], rng = Math.random) {
  const words = [...SIGHT_WORDS];
  for (let i = words.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [words[i], words[j]] = [words[j], words[i]];
  }
  const round = words.slice(0, 10);
  if (round.length === previous.length && round.every((word, i) => word === previous[i])) {
    [round[0], round[1]] = [round[1], round[0]];
  }
  return round;
}
if (typeof module !== 'undefined' && module.exports) module.exports = {SIGHT_WORDS, checkSpelling, quizRound};
