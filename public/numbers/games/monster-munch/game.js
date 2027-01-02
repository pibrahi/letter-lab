(function () {
  const engine = NumberLab.tactile.subtraction;
  function node(tag, cls, text = '') { const n = document.createElement(tag); n.className = cls; n.textContent = text; return n; }
  function button(text, action, key, label, handler, disabled = false) {
    const b = node('button', 'tactile-button', text); b.type = 'button'; b.dataset.action = action; b.dataset.key = key; b.setAttribute('aria-label', label); b.disabled = disabled; b.addEventListener('click', handler); return b;
  }
  function group(value, cls = 'quantity') {
    const result = node('span', cls);
    for (let i = 0; i < Math.floor(value / 10); i++) result.append(node('span', 'pack-mini', '10'));
    for (let i = 0; i < value % 10; i++) result.append(node('span', 'dot-mini', '●'));
    return result;
  }
  function render(c, s, ui) {
    const {picture, actions} = ui; picture.replaceChildren(); actions.replaceChildren();
    const top = node('div', 'monster-top'), monster = node('div', `monster ${ui.feedback === 'correct' || ['feed-snack', 'feed-one', 'feed-ten'].includes(ui.action?.type) || (ui.action?.type === 'open-ten' && !s.singlesHint) ? 'chomp' : ''}`, '👾');
    const bubble = node('div', `bubble ${ui.feedback === 'hint' ? 'hint' : ''}`);
    if (c.kind === 'direct') { bubble.append(group(c.targetFeed), node('span', 'goal-number', c.targetFeed)); monster.append(node('span', 'belly', '●'.repeat(s.fed))); }
    else if (c.kind === 'missing-subtrahend') bubble.textContent = `🍽 ${c.leave}   ${c.a} − ? = ${c.leave}`;
    else bubble.textContent = `😋 − ${s.phase === 1 && c.kind === 'two-step' ? c.c : c.b}   ${c.a} − ${c.b}${c.kind === 'two-step' ? ` − ${c.c}` : ''} = ?`;
    top.append(monster, bubble); picture.append(top);
    if (ui.feedback === 'correct') { picture.append(node('div', 'equation success', engine.equationText(c))); return; }
    if (engine.isTilePhase(c, s)) {
      picture.append(group(c.kind === 'missing-subtrahend' ? s.fedTotal : s.tens * 10 + s.ones, 'quantity visual-group'));
      const row = node('div', 'tile-row');
      c.choices.forEach((value, i) => {
        const b = button('', 'pick', `tile-${i}`, `Choose ${value}`, e => ui.pick(value, e), s.disabledTiles.includes(value));
        b.append(group(value), node('span', 'tile-number', value)); if (s.disabledTiles.includes(value)) b.classList.add('hint'); row.append(b);
      }); actions.append(row); return;
    }
    const plate = node('div', 'snack-plate');
    if (c.kind === 'direct') s.slots.forEach((available, i) => {
      const b = button(available ? '🍪' : '', 'feed-snack', `snack-${i}`, `Feed snack ${i + 1}`, () => ui.dispatch({type:'feed-snack', index:i}), !available);
      if (!available) b.classList.add('eaten'); plate.append(b);
    });
    else {
      for (let i = 0; i < s.tens; i++) plate.append(button('10', 'open-ten', `ten-${i}`, 'Open a ten pack', () => ui.dispatch({type:'open-ten'})));
      for (let i = 0; i < s.ones; i++) {
        const single = button('🍪', 'feed-one', `one-${i}`, 'Feed one snack', () => ui.dispatch({type:'feed-one'}));
        if (s.singlesHint) single.classList.add('hint');
        plate.append(single);
      }
    }
    picture.append(plate);
    if (ui.feedback === 'hint') {
      const target = c.phaseTargets[s.phase], actual = engine.answer(c, s);
      const hint = group(Math.abs(target - actual), 'quantity hint-difference'); hint.setAttribute('aria-label', target > actual ? 'More needed' : 'Too many'); picture.append(hint);
    }
    const row = node('div', 'control-row');
    row.append(button('↩', 'undo', 'undo', 'Undo', () => ui.dispatch({type:'undo'}), !s.history.length));
    if (c.tier >= 3) row.append(button('10 ➜ 😋', 'feed-ten', 'feed-ten', 'Feed ten snacks', () => ui.dispatch({type:'feed-ten'}), !s.tens));
    const confirm = button('😋', 'confirm', 'confirm', 'Confirm', ui.submit, !engine.canConfirm(c, s)); if (ui.cue) confirm.classList.add('cue-pulse'); row.append(confirm); actions.append(row);
  }
  function correction(c, s) {
    const wrap = node('div', 'correction-wrap'), panels = node('div', 'correction-panels');
    const attempt = node('div', 'correction-panel attempt'); attempt.append(group(engine.isTilePhase(c, s) ? s.picked : c.kind === 'direct' ? s.fed : s.fedTotal));
    const correct = node('div', 'correction-panel'); correct.append(node('span', 'check', '✓'));
    const original = node('div', 'worked');
    const eaten = c.kind === 'direct' ? c.targetFeed : c.kind === 'two-step' ? c.b + c.c : c.b;
    function showPart(amount, crossed) {
      for (let i = 0; i < Math.floor(amount / 10); i++) original.append(node('span', `worked-pack ${crossed ? 'crossed' : ''}`, '10'));
      for (let i = 0; i < amount % 10; i++) original.append(node('span', `worked-one ${crossed ? 'crossed' : ''}`, crossed ? '●' : i + 1));
    }
    showPart(eaten, true); showPart(c.start - eaten, false);
    correct.append(original); panels.append(attempt, correct); wrap.append(panels, node('div', 'equation', engine.equationText(c))); return wrap;
  }
  NumberLab.tactileGame.start({skill:'subtraction', engine, widget:{render, correction, stageLabel:'Monster and snacks', roundPrompt:round => `Round ${round + 1}. Feed the monster.`, phasePrompt:() => 'Choose the matching group.'}, theme:'👾'});
})();
