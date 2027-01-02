const SIGHT_WORDS = Object.freeze('the of a to in is you that it he for was on are as with his they at be this from I have or by one had not but what all were when we there can she your said an will do if up out about how their so'.split(' '));

function checkSpelling(typed, word) { return typed.toLowerCase() === word.toLowerCase(); }
function quizRound(roundIndex) { const start = ((roundIndex % 5) + 5) % 5 * 10; return SIGHT_WORDS.slice(start, start + 10); }
if (typeof module !== 'undefined' && module.exports) module.exports = {SIGHT_WORDS, checkSpelling, quizRound};
