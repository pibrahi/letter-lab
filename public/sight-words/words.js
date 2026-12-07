const SIGHT_WORDS = Object.freeze('the of a to in is you that it he for was on are as with his they at be this from I have or by one had not but what all were when we there can she your said an will do if up out about how their so'.split(' '));

function buildTiles(word, rng = Math.random) {
  const pool = 'abcdefghijklmnopqrstuvwxyz'.split('').filter(letter => !word.toLowerCase().includes(letter));
  const letters = [...word];
  const count = word.length <= 3 ? 1 : 2;
  for (let i = 0; i < count; i++) letters.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  const tiles = letters.map((letter, id) => ({id, letter}));
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return tiles;
}
function createSpellState(word, rng = Math.random) {
  return {word, tiles: buildTiles(word, rng), position: 0, used: new Set()};
}
function tapTile(state, tileId) {
  const tile = state.tiles.find(item => item.id === tileId);
  if (!tile || state.used.has(tileId) || state.position >= state.word.length) return {result:'ignored', correctTileId:null, complete:state.position >= state.word.length};
  const expected = state.word[state.position].toLowerCase();
  if (tile.letter.toLowerCase() !== expected) {
    const correct = state.tiles.find(item => !state.used.has(item.id) && item.letter.toLowerCase() === expected);
    return {result:'wrong', correctTileId:correct.id, complete:false};
  }
  state.used.add(tileId);
  state.position++;
  return {result:'correct', correctTileId:tileId, complete:state.position === state.word.length};
}
function checkSpelling(typed, word) { return typed.toLowerCase() === word.toLowerCase(); }
function quizRound(roundIndex) { const start = ((roundIndex % 5) + 5) % 5 * 10; return SIGHT_WORDS.slice(start, start + 10); }
if (typeof module !== 'undefined' && module.exports) module.exports = {SIGHT_WORDS, buildTiles, createSpellState, tapTile, checkSpelling, quizRound};
