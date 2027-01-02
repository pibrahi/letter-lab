// Shared catalog and one lazily created player for user-initiated playback.
const WordAudio = (() => {
  const catalog = {
    en: [
      {"word": "the", "slug": "the", "emoji": "📌"},
      {"word": "of", "slug": "of", "emoji": "🧩"},
      {"word": "a", "slug": "a", "emoji": "🅰️"},
      {"word": "to", "slug": "to", "emoji": "➡️"},
      {"word": "in", "slug": "in", "emoji": "📥"},
      {"word": "is", "slug": "is", "emoji": "✅"},
      {"word": "you", "slug": "you", "emoji": "👉"},
      {"word": "that", "slug": "that", "emoji": "👆"},
      {"word": "it", "slug": "it", "emoji": "🔹"},
      {"word": "he", "slug": "he", "emoji": "👦"},
      {"word": "for", "slug": "for", "emoji": "🎁"},
      {"word": "was", "slug": "was", "emoji": "⌛"},
      {"word": "on", "slug": "on", "emoji": "🔛"},
      {"word": "are", "slug": "are", "emoji": "👥"},
      {"word": "as", "slug": "as", "emoji": "🟰"},
      {"word": "with", "slug": "with", "emoji": "🤝"},
      {"word": "his", "slug": "his", "emoji": "👕"},
      {"word": "they", "slug": "they", "emoji": "🧑‍🤝‍🧑"},
      {"word": "at", "slug": "at", "emoji": "📍"},
      {"word": "be", "slug": "be", "emoji": "🐝"},
      {"word": "this", "slug": "this", "emoji": "👇"},
      {"word": "from", "slug": "from", "emoji": "↗️"},
      {"word": "I", "slug": "capital-i", "emoji": "🙋"},
      {"word": "have", "slug": "have", "emoji": "✋"},
      {"word": "or", "slug": "or", "emoji": "↔️"},
      {"word": "by", "slug": "by", "emoji": "🚶"},
      {"word": "one", "slug": "one", "emoji": "1️⃣"},
      {"word": "had", "slug": "had", "emoji": "📦"},
      {"word": "not", "slug": "not", "emoji": "🚫"},
      {"word": "but", "slug": "but", "emoji": "🔀"},
      {"word": "what", "slug": "what", "emoji": "❓"},
      {"word": "all", "slug": "all", "emoji": "🌟"},
      {"word": "were", "slug": "were", "emoji": "⏳"},
      {"word": "when", "slug": "when", "emoji": "🕒"},
      {"word": "we", "slug": "we", "emoji": "👨‍👩‍👧"},
      {"word": "there", "slug": "there", "emoji": "📍"},
      {"word": "can", "slug": "can", "emoji": "💪"},
      {"word": "she", "slug": "she", "emoji": "👧"},
      {"word": "your", "slug": "your", "emoji": "🫵"},
      {"word": "said", "slug": "said", "emoji": "💬"},
      {"word": "an", "slug": "an", "emoji": "🔤"},
      {"word": "will", "slug": "will", "emoji": "🔮"},
      {"word": "do", "slug": "do", "emoji": "🛠️"},
      {"word": "if", "slug": "if", "emoji": "🤔"},
      {"word": "up", "slug": "up", "emoji": "⬆️"},
      {"word": "out", "slug": "out", "emoji": "🚪"},
      {"word": "about", "slug": "about", "emoji": "💭"},
      {"word": "how", "slug": "how", "emoji": "❔"},
      {"word": "their", "slug": "their", "emoji": "🏠"},
      {"word": "so", "slug": "so", "emoji": "✨"},
      {"word": "ant", "slug": "ant", "emoji": "🐜"},
      {"word": "apple", "slug": "apple", "emoji": "🍎"},
      {"word": "bag", "slug": "bag", "emoji": "👜"},
      {"word": "ball", "slug": "ball", "emoji": "⚽"},
      {"word": "banana", "slug": "banana", "emoji": "🍌"},
      {"word": "bear", "slug": "bear", "emoji": "🐻"},
      {"word": "bed", "slug": "bed", "emoji": "🛏️"},
      {"word": "bee", "slug": "bee", "emoji": "🐝"},
      {"word": "bird", "slug": "bird", "emoji": "🐦"},
      {"word": "boat", "slug": "boat", "emoji": "⛵"},
      {"word": "book", "slug": "book", "emoji": "📚"},
      {"word": "box", "slug": "box", "emoji": "📦"},
      {"word": "bug", "slug": "bug", "emoji": "🐛"},
      {"word": "bus", "slug": "bus", "emoji": "🚌"},
      {"word": "butterfly", "slug": "butterfly", "emoji": "🦋"},
      {"word": "cake", "slug": "cake", "emoji": "🎂"},
      {"word": "car", "slug": "car", "emoji": "🚗"},
      {"word": "carrot", "slug": "carrot", "emoji": "🥕"},
      {"word": "cat", "slug": "cat", "emoji": "🐱"},
      {"word": "corn", "slug": "corn", "emoji": "🌽"},
      {"word": "cow", "slug": "cow", "emoji": "🐮"},
      {"word": "crab", "slug": "crab", "emoji": "🦀"},
      {"word": "cup", "slug": "cup", "emoji": "☕"},
      {"word": "deer", "slug": "deer", "emoji": "🦌"},
      {"word": "dog", "slug": "dog", "emoji": "🐶"},
      {"word": "duck", "slug": "duck", "emoji": "🦆"},
      {"word": "eagle", "slug": "eagle", "emoji": "🦅"},
      {"word": "fish", "slug": "fish", "emoji": "🐟"},
      {"word": "fox", "slug": "fox", "emoji": "🦊"},
      {"word": "frog", "slug": "frog", "emoji": "🐸"},
      {"word": "grape", "slug": "grape", "emoji": "🍇"},
      {"word": "grapes", "slug": "grapes", "emoji": "🍇"},
      {"word": "hat", "slug": "hat", "emoji": "🎩"},
      {"word": "hen", "slug": "hen", "emoji": "🐔"},
      {"word": "horse", "slug": "horse", "emoji": "🐴"},
      {"word": "kite", "slug": "kite", "emoji": "🪁"},
      {"word": "koala", "slug": "koala", "emoji": "🐨"},
      {"word": "lamb", "slug": "lamb", "emoji": "🐑"},
      {"word": "lemon", "slug": "lemon", "emoji": "🍋"},
      {"word": "lion", "slug": "lion", "emoji": "🦁"},
      {"word": "llama", "slug": "llama", "emoji": "🦙"},
      {"word": "map", "slug": "map", "emoji": "🗺️"},
      {"word": "moon", "slug": "moon", "emoji": "🌙"},
      {"word": "mouse", "slug": "mouse", "emoji": "🐭"},
      {"word": "nest", "slug": "nest", "emoji": "🪺"},
      {"word": "net", "slug": "net", "emoji": "🥅"},
      {"word": "otter", "slug": "otter", "emoji": "🦦"},
      {"word": "owl", "slug": "owl", "emoji": "🦉"},
      {"word": "panda", "slug": "panda", "emoji": "🐼"},
      {"word": "penguin", "slug": "penguin", "emoji": "🐧"},
      {"word": "pig", "slug": "pig", "emoji": "🐷"},
      {"word": "pizza", "slug": "pizza", "emoji": "🍕"},
      {"word": "plant", "slug": "plant", "emoji": "🌿"},
      {"word": "pot", "slug": "pot", "emoji": "🪴"},
      {"word": "rain", "slug": "rain", "emoji": "🌧️"},
      {"word": "rainbow", "slug": "rainbow", "emoji": "🌈"},
      {"word": "rhino", "slug": "rhino", "emoji": "🦏"},
      {"word": "rocket", "slug": "rocket", "emoji": "🚀"},
      {"word": "shark", "slug": "shark", "emoji": "🦈"},
      {"word": "snake", "slug": "snake", "emoji": "🐍"},
      {"word": "snow", "slug": "snow", "emoji": "❄️"},
      {"word": "sock", "slug": "sock", "emoji": "🧦"},
      {"word": "spider", "slug": "spider", "emoji": "🕷️"},
      {"word": "star", "slug": "star", "emoji": "⭐"},
      {"word": "sun", "slug": "sun", "emoji": "☀️"},
      {"word": "teddy", "slug": "teddy", "emoji": "🧸"},
      {"word": "tiger", "slug": "tiger", "emoji": "🐯"},
      {"word": "train", "slug": "train", "emoji": "🚂"},
      {"word": "tree", "slug": "tree", "emoji": "🌳"},
      {"word": "turtle", "slug": "turtle", "emoji": "🐢"},
      {"word": "umbrella", "slug": "umbrella", "emoji": "☂️"},
      {"word": "watermelon", "slug": "watermelon", "emoji": "🍉"},
      {"word": "whale", "slug": "whale", "emoji": "🐋"},
      {"word": "wolf", "slug": "wolf", "emoji": "🐺"},
      {"word": "worm", "slug": "worm", "emoji": "🪱"},
      {"word": "zebra", "slug": "zebra", "emoji": "🦓"},
    ],
    fr: [
      {"word": "chat", "slug": "chat", "emoji": "🐱"},
      {"word": "chien", "slug": "chien", "emoji": "🐶"},
      {"word": "soleil", "slug": "soleil", "emoji": "☀️"},
      {"word": "pomme", "slug": "pomme", "emoji": "🍎"},
      {"word": "lune", "slug": "lune", "emoji": "🌙"},
      {"word": "fleur", "slug": "fleur", "emoji": "🌸"},
      {"word": "maison", "slug": "maison", "emoji": "🏠"},
      {"word": "voiture", "slug": "voiture", "emoji": "🚗"},
      {"word": "bateau", "slug": "bateau", "emoji": "⛵"},
      {"word": "poisson", "slug": "poisson", "emoji": "🐟"},
      {"word": "oiseau", "slug": "oiseau", "emoji": "🐦"},
      {"word": "étoile", "slug": "etoile", "emoji": "⭐"},
      {"word": "arbre", "slug": "arbre", "emoji": "🌳"},
      {"word": "livre", "slug": "livre", "emoji": "📖"},
      {"word": "ballon", "slug": "ballon", "emoji": "⚽"},
      {"word": "canard", "slug": "canard", "emoji": "🦆"},
      {"word": "grenouille", "slug": "grenouille", "emoji": "🐸"},
      {"word": "gâteau", "slug": "gateau", "emoji": "🎂"},
      {"word": "vache", "slug": "vache", "emoji": "🐄"},
      {"word": "abeille", "slug": "abeille", "emoji": "🐝"},
    ],
  };
  // Remove a slug when its recording is added.
  const pending = {
    en: ["apple", "bag", "ball", "banana", "bear", "bed", "bee", "bird", "boat", "book", "box", "bug", "bus", "butterfly", "cake", "car", "carrot", "corn", "cow", "crab", "cup", "deer", "dog", "duck", "eagle", "fish", "fox", "frog", "grape", "grapes", "hat", "hen", "horse", "kite", "koala", "lamb", "lemon", "lion", "llama", "map", "moon", "mouse", "nest", "net", "otter", "owl", "panda", "penguin", "pig", "pizza", "plant", "pot", "rain", "rainbow", "rhino", "rocket", "shark", "snake", "snow", "sock", "spider", "star", "sun", "teddy", "tiger", "train", "tree", "turtle", "umbrella", "watermelon", "whale", "wolf", "worm", "zebra"],
    fr: ["chat", "chien", "soleil", "pomme", "lune", "fleur", "maison", "voiture", "bateau", "poisson", "oiseau", "etoile", "arbre", "livre", "ballon", "canard", "grenouille", "gateau", "vache", "abeille"],
  };
  let player;
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function getWord(word, lang = 'en') {
    if (typeof word !== 'string' || !Object.hasOwn(catalog, lang)) return null;
    const entry = catalog[lang].find(item => normalize(item.word) === normalize(word) || item.slug === normalize(word));
    return entry ? {...entry, path: `/_shared/audio/${lang}/${entry.slug}.mp3`} : null;
  }
  function stopWord() {
    if (!player) return;
    try { player.pause(); player.currentTime = 0; } catch { /* Player may not be seekable yet. */ }
  }
  function hasRecording(word, lang = 'en') {
    const entry = getWord(word, lang);
    return !!entry && !pending[lang].includes(entry.slug);
  }
  function playWord(word, lang = 'en') {
    const entry = getWord(word, lang);
    stopWord();
    if (!entry) return null;
    if (!hasRecording(word, lang)) return entry;
    try {
      if (!player) { player = new Audio(); player.preload = 'auto'; }
      player.src = entry.path;
      const result = player.play();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch { /* Playback can be blocked or unavailable. */ }
    return entry;
  }
  return {catalog, pending, getWord, hasRecording, playWord, stopWord};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WordAudio;
