(function () {
  function start({skill, engine, widget, theme}) {
    const {levels, adapt, store} = NumberLab, el = id => document.getElementById(id);
    const timers = new Set(), reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let state = store.load(), challenge, gameState, previous, priorTier, round = 0, wins = 0, phaseErrors = 0, scored = false, locked = false, keyboard = false, cue = false;
    applyGrownup(state.grownup);
    function schedule(fn, delay) { const id = setTimeout(() => { timers.delete(id); fn(); }, delay); timers.add(id); }
    function draw(feedback = '', attempt = null, action = null) {
      const key = document.activeElement?.dataset.key;
      widget.render(challenge, gameState, {picture:el('picture'), actions:el('actions'), dispatch, submit, pick, feedback, attempt, cue, action});
      el('picture').setAttribute('role', 'group'); el('picture').setAttribute('aria-label', widget.stageLabel || 'Game area');
      if (key) {
        const target = [...document.querySelectorAll('[data-key]')].find(n => n.dataset.key === key && !n.disabled);
        if (target) target.focus();
      }
    }
    function dispatch(action) {
      if (locked) return;
      const before = gameState, focused = document.activeElement;
      gameState = engine.reduce(challenge, gameState, action); draw(phaseErrors ? 'hint' : '', null, gameState !== before ? action : null);
      if (focused?.dataset.key && !document.activeElement?.dataset.key) el('picture').querySelector('button:not(:disabled)')?.focus();
    }
    function record(correct) {
      if (scored) return;
      state.skills[skill] = adapt.recordAnswer(state.skills[skill], correct, {floor:state.floorTier}).state;
      state = store.save(state); scored = true;
      if (correct) { wins++; renderStars(wins); }
    }
    function next() {
      if (round === 5) { end(); return; }
      const info = state.skills[skill], tier = info.tier;
      cue = (round === 0 && !previous) || (priorTier !== undefined && tier !== priorTier); priorTier = tier;
      challenge = engine.makeChallenge(tier, Math.random, {hintLevel:info.hintLevel, round, previous}); previous = challenge;
      gameState = engine.initial(challenge); phaseErrors = 0; scored = false; locked = false;
      el('level').textContent = levels.tierById(tier).icon; el('level').setAttribute('aria-label', levels.levelLabel(tier));
      el('status').textContent = widget.roundPrompt?.(round) || `Round ${round + 1}.`; draw();
      if (keyboard) (el('picture').querySelector('button:not(:disabled)') || el('actions').querySelector('button:not(:disabled)'))?.focus();
    }
    function submit(event) {
      if (locked || (!engine.isTilePhase(challenge, gameState) && !engine.canConfirm(challenge, gameState))) return;
      keyboard = event?.detail === 0;
      const value = engine.answer(challenge, gameState);
      if (!engine.checkAnswer(challenge, value, gameState.phase)) {
        record(false); phaseErrors++;
        if (phaseErrors === 1) {
          if (engine.isTilePhase(challenge, gameState)) gameState = engine.reduce(challenge, gameState, {type:'disable-tile', value});
          el('status').textContent = 'Try again. The blue outline shows a hint.'; draw('hint', value);
        } else {
          locked = true; el('picture').replaceChildren(widget.correction(challenge, gameState));
          el('actions').replaceChildren();
          const button = document.createElement('button'); button.type = 'button'; button.className = 'continue'; button.textContent = '→'; button.dataset.action = 'continue'; button.dataset.key = 'continue'; button.setAttribute('aria-label', 'Next round');
          button.addEventListener('click', e => { keyboard = e.detail === 0; round++; next(); }); el('actions').append(button);
          el('status').textContent = `Look at the worked solution. ${engine.equationText(challenge)}.`;
          if (keyboard) button.focus();
        }
        return;
      }
      if (gameState.phase < challenge.phaseTargets.length - 1) {
        gameState = engine.reduce(challenge, gameState, {type:'advance-phase'}); phaseErrors = 0; draw();
        el('status').textContent = widget.phasePrompt?.(challenge, gameState) || 'Choose an answer.';
        if (keyboard) (el('actions').querySelector('button:not(:disabled)') || el('picture').querySelector('button:not(:disabled)'))?.focus();
        return;
      }
      record(true); locked = true; draw('correct'); el('status').textContent = `Correct. ${engine.equationText(challenge)}.`;
      round++; schedule(next, 1050);
    }
    function pick(value, event) { if (locked) return; const nextState = engine.reduce(challenge, gameState, {type:'pick', value}); if (nextState === gameState) return; gameState = nextState; submit(event); }
    function end() {
      el('play').hidden = true; el('end').hidden = false; el('parade').textContent = (theme || '👾').repeat(Math.max(1, wins));
      if (!reduced.matches) el('parade').classList.add('chomp'); el('status').textContent = `Round complete. ${wins} stars.`;
      if (keyboard) el('again').focus();
    }
    el('again').addEventListener('click', event => {
      timers.forEach(clearTimeout); timers.clear(); keyboard = event.detail === 0; round = 0; wins = 0; previous = undefined; priorTier = undefined;
      renderStars(0); el('end').hidden = true; el('play').hidden = false; next();
    });
    document.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
      const container = event.target.closest('.snack-plate, .tile-row, .control-row'); if (!container) return;
      const buttons = [...container.querySelectorAll('button:not(:disabled)')], index = buttons.indexOf(event.target); if (index < 0 || !buttons.length) return;
      event.preventDefault(); const delta = ['ArrowRight','ArrowDown'].includes(event.key) ? 1 : -1; buttons[(index + delta + buttons.length) % buttons.length].focus();
    });
    renderStars(0); next();
  }
  NumberLab.tactileGame = {start};
})();
