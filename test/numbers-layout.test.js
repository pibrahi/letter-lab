/* global window, document, getComputedStyle, innerWidth, innerHeight */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer-core');

const viewports = [[320,568], [375,667], [390,844], [430,932], [1280,800], [667,375], [568,320], [844,390], [932,430]];
const countingCases = [
  {type:'count', count:20, answer:20, choices:[19,20,18]},
  ...[[10,9], [4,2], [1,10], [99,98]].map(([left,right]) => ({type:'more', left, right, answer:Math.max(left,right), choices:[left,right]})),
  {type:'missing', sequence:[120,110,100,90,80], blankIndex:2, answer:100, choices:[99,100,101]},
  {type:'missing', sequence:[100,95,90,85], blankIndex:1, answer:95, choices:[94,95,96]},
];
const additionCases = [
  ...[[10,10], [9,9], [1,19], [78,19]].map(([a,b]) => ({type:'add', a, b, answer:a+b, choices:[a+b-1,a+b,a+b+1]})),
  ...[[10,20], [73,100]].map(([a,total]) => ({type:'missing', a, total, answer:total-a, choices:[total-a-1,total-a,total-a+1]})),
];

test('NumberLab pictures and controls fit every supported viewport and tier', {timeout:90000}, async t => {
  const executablePath = process.env.CHROME_PATH || '/usr/bin/google-chrome';
  if (!fs.existsSync(executablePath)) {
    assert.ok(!process.env.CI, `Chrome not found at ${executablePath}; set CHROME_PATH`);
    t.skip(`Chrome not found at ${executablePath}; set CHROME_PATH to run layout coverage`);
    return;
  }
  const root = path.resolve('public');
  const csp = fs.readFileSync(path.join(root, '_headers'), 'utf8').match(/^ {2}Content-Security-Policy: (.+)$/m)[1];
  const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.png':'image/png', '.ico':'image/x-icon'};
  const server = http.createServer(async (req,res) => {
    try {
      let file = path.resolve(root, `.${decodeURIComponent(new URL(req.url, 'http://localhost').pathname)}`);
      if (!file.startsWith(`${root}${path.sep}`)) { res.writeHead(403).end(); return; }
      if ((await fs.promises.stat(file)).isDirectory()) file = path.join(file, 'index.html');
      const body = await fs.promises.readFile(file);
      res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream', 'Content-Security-Policy':csp}).end(body);
    } catch { res.writeHead(404).end(); }
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  await new Promise((resolve,reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const browser = await puppeteer.launch({executablePath, headless:true, args:['--no-sandbox', '--disable-dev-shm-usage']});
  t.after(() => browser.close());
  for (const [game,skill,cases] of [['dino-egg-rescue','counting',countingCases], ['rocket-fuel','addition',additionCases]]) {
    for (const [width,height] of viewports) for (let tier = 0; tier <= 5; tier++) {
      const page = await browser.newPage();
      try {
        await page.setViewport({width,height,isMobile:Math.min(width,height) < 500,hasTouch:Math.min(width,height) < 500,isLandscape:width > height});
        await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
        await page.evaluateOnNewDocument(({tier,skill}) => {
          // Seed both the initial render and the subsequent real challenges.
          let seed = 12345 + tier;
          Math.random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
          const later = window.setTimeout.bind(window);
          window.setTimeout = (fn, _delay, ...args) => later(fn, 0, ...args);
          localStorage.clear();
          localStorage.setItem('nl_v1', JSON.stringify({version:1,startTier:tier,floorTier:tier,skills:{[skill]:{tier,streak:0,recent:[],hintLevel:0,answered:0,correct:0}},grownup:false}));
        }, {tier,skill});
        await page.goto(`http://127.0.0.1:${server.address().port}/numbers/games/${game}/`, {waitUntil:'load'});
        await page.evaluate(() => document.fonts.ready);
        const failures = await page.evaluate(async ({skill,tier,cases}) => {
          const engine = window.NumberLab[skill], real = engine.makeChallenge;
          const queue = [...cases.map(c => ({...c,tier})), ...Array.from({length:20}, () => real(tier, Math.random))];
          let index = -1;
          engine.makeChallenge = () => queue[++index];
          // Keep the tested tier stable while still exercising real answer/round behaviour.
          window.NumberLab.adapt.recordAnswer = state => ({state});
          document.getElementById('again').click();
          const failures = [];
          function inspect(c) {
            const selector = el => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${[...el.classList].map(v => `.${v}`).join('')}`;
            for (const el of document.querySelectorAll('main, main *')) {
              const r = el.getBoundingClientRect();
              if (!r.width || !r.height || getComputedStyle(el).visibility !== 'visible') continue;
              if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) failures.push({selector:selector(el),case:c,rect:r.toJSON()});
            }
            const obstacles = [...document.querySelectorAll('#actions button, .game header')];
            for (const el of document.querySelectorAll('#picture *')) {
              const r = el.getBoundingClientRect();
              if (!r.width || !r.height || getComputedStyle(el).visibility !== 'visible') continue;
              for (const other of obstacles) {
                const b = other.getBoundingClientRect();
                if (r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) failures.push({selector:selector(el), overlaps:selector(other),case:c});
              }
            }
            for (const el of document.querySelectorAll('.picture, .picture *')) {
              if (el.scrollWidth > el.clientWidth + 1) failures.push({selector:selector(el),case:c,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth});
            }
          }
          for (let n = 0; n < queue.length; n++) {
            if (index !== n) throw new Error(`Expected challenge ${n}, rendered ${index}`);
            // Check both token themes on the same rendered challenge.
            document.body.classList.remove('grownup'); inspect(queue[n]);
            document.body.classList.add('grownup'); inspect(queue[n]);
            if (n === queue.length - 1) break;
            document.querySelector('#actions button').click();
            await new Promise(resolve => setTimeout(resolve, 0));
            if (document.getElementById('play').hidden) document.getElementById('again').click();
          }
          return failures;
        }, {skill,tier,cases});
        assert.deepEqual(failures, [], `${game} tier ${tier} at ${width}x${height}: ${JSON.stringify(failures)}`);
      } finally { await page.close(); }
    }
  }
  const fixtures = [
    {tier:0, kind:'direct', start:5, targetFeed:3, answer:3, phaseTargets:[3]},
    {tier:1, kind:'direct', start:10, targetFeed:3, answer:3, phaseTargets:[3]},
    {tier:2, kind:'remainder', start:20, a:20, b:9, answer:11, phaseTargets:[9,11], choices:[10,11,12]},
    {tier:3, kind:'missing-subtrahend', start:14, a:14, b:5, leave:9, answer:5, phaseTargets:[9,5], choices:[4,5,6]},
    {tier:4, kind:'remainder', start:99, a:99, b:19, answer:80, phaseTargets:[19,80], choices:[79,80,81]},
    {tier:5, kind:'two-step', start:99, a:99, b:19, c:10, answer:70, phaseTargets:[19,10,70], choices:[69,70,71]},
  ];
  async function monsterPage(width, height, fixture, motion = 'reduce') {
    const page = await browser.newPage(), errors = [];
    await page.setViewport({width,height});
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion', value:motion}]);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('request', request => { if (!request.url().startsWith(`http://127.0.0.1:${server.address().port}/`)) errors.push(request.url()); });
    page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    await page.evaluateOnNewDocument(tier => {
      const later = window.setTimeout.bind(window);
      window.setTimeout = (fn, delay, ...args) => later(fn, delay === 1050 ? 20 : delay, ...args);
      window.violations = [];
      document.addEventListener('securitypolicyviolation', event => window.violations.push(event.violatedDirective));
      localStorage.setItem('nl_v1', JSON.stringify({version:1,startTier:tier,floorTier:tier,skills:{subtraction:{tier,streak:0,recent:[],hintLevel:0,answered:0,correct:0}},grownup:false}));
    }, fixture.tier);
    await page.goto(`http://127.0.0.1:${server.address().port}/numbers/games/monster-munch/`, {waitUntil:'load'});
    await page.evaluate(c => {
      window.NumberLab.tactile.subtraction.makeChallenge = () => c;
      window.NumberLab.adapt.recordAnswer = state => ({state});
      document.getElementById('again').click();
    }, fixture);
    await page.evaluate(() => document.fonts.ready);
    return {page, errors};
  }
  for (const [width,height] of viewports) for (const fixture of fixtures) {
    const {page, errors} = await monsterPage(width, height, fixture);
    try {
      const problems = await page.evaluate(async c => {
        const problems = [], click = selector => document.querySelector(selector)?.click();
        function inspect(state) {
          for (const dark of [false,true]) {
            document.body.classList.toggle('grownup', dark);
            const label = `${state} ${dark ? 'dark' : 'light'}`;
            for (const element of document.querySelectorAll('main, main *')) {
              const box = element.getBoundingClientRect();
              if (!box.width || !box.height || getComputedStyle(element).visibility !== 'visible') continue;
              if (box.left < -0.5 || box.top < -0.5 || box.right > innerWidth + 0.5 || box.bottom > innerHeight + 0.5) problems.push(`${label}: outside ${element.className}`);
              if (element.matches('button, a') && (box.width < 44 || box.height < 44)) problems.push(`${label}: small ${element.className}`);
            }
            for (const element of document.querySelectorAll('#picture *')) {
              const a = element.getBoundingClientRect();
              if (!a.width || !a.height) continue;
              for (const obstacle of document.querySelectorAll('#actions button, .game header')) {
                const b = obstacle.getBoundingClientRect();
                if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) problems.push(`${label}: overlap ${element.className} ${obstacle.className}`);
              }
            }
            if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight) problems.push(`${label}: overflow`);
          }
          if (document.querySelector('[style], style, script:not([src])')) problems.push('inline content');
          for (const element of document.querySelectorAll('*')) if ([...element.attributes].some(a => /^on/i.test(a.name))) problems.push('inline handler');
        }
        function feedOne() { click(document.querySelector('[data-action="feed-one"]') ? '[data-action="feed-one"]' : '[data-action="feed-snack"]:not(:disabled), [data-action="open-ten"]'); }
        function feed(count) { for (let i = 0; i < count; i++) feedOne(); }
        inspect('initial');
        if (c.start === 99) {
          click('[data-action="open-ten"]');
          if (document.querySelector('.snack-plate.hint') || !document.querySelector('[data-action="feed-one"].hint') || document.querySelector('[data-action="open-ten"].hint')) problems.push('singles hint');
          inspect('singles hint');
        }
        feedOne(); inspect('mid-feed'); click('[data-action="confirm"]'); inspect('first error');
        if (!document.querySelector('.hint')) problems.push('missing first error hint');
        click('[data-action="confirm"]'); inspect('correction');
        if (!document.querySelector('.correction-wrap')) problems.push('missing correction');
        click('[data-action="continue"]'); inspect('next initial');
        for (let round = 0; round < 4; round++) {
          feed(c.targetFeed || c.b); click('[data-action="confirm"]');
          if (c.kind === 'two-step') { feed(c.c); click('[data-action="confirm"]'); }
          if (c.kind !== 'direct') {
            inspect('tiles');
            const tile = [...document.querySelectorAll('[data-action="pick"]')].find(b => b.getAttribute('aria-label') === `Choose ${c.answer}`);
            if (!tile) problems.push('missing tiles'); else tile.click();
          }
          inspect('success');
          if (!document.querySelector('.success')) problems.push('missing success');
          await new Promise(resolve => setTimeout(resolve, 40));
        }
        inspect('end'); if (document.getElementById('end').hidden) problems.push('missing end');
        problems.push(...window.violations); return problems;
      }, fixture);
      assert.deepEqual(errors, [], `Monster Munch browser errors at ${width}x${height}, tier ${fixture.tier}`);
      assert.deepEqual(problems, [], `Monster Munch layout at ${width}x${height}, tier ${fixture.tier}: ${JSON.stringify(problems)}`);
    } finally { await page.close(); }
  }
  await t.test('Monster Munch keyboard-only correct and correction rounds', async () => {
    const {page, errors} = await monsterPage(320,568,fixtures[0]);
    try {
      await page.keyboard.press('Tab');
      while (await page.evaluate(() => document.activeElement.dataset.action !== 'feed-snack')) await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await page.keyboard.press('ArrowRight'); await page.keyboard.press('Space');
      await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
      while (await page.evaluate(() => document.activeElement.dataset.action !== 'confirm')) await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('.success'));
      await page.waitForFunction(() => document.querySelector('[data-action="feed-snack"]:not(:disabled)'));
      await page.keyboard.press('Enter');
      while (await page.evaluate(() => document.activeElement.dataset.action !== 'confirm')) await page.keyboard.press('Tab');
      await page.keyboard.press('Space'); await page.keyboard.press('Enter');
      await page.waitForSelector('.correction-wrap');
      assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'continue');
      await page.keyboard.press('Enter');
      assert.ok(await page.$('[data-action="feed-snack"]'));
      assert.deepEqual(errors, []); assert.deepEqual(await page.evaluate(() => window.violations), []);
    } finally { await page.close(); }
  });
  await t.test('Monster Munch reduced motion stops animations and transitions', async () => {
    const {page, errors} = await monsterPage(320,568,fixtures[0]);
    try {
      await page.click('[data-action="feed-snack"]');
      assert.deepEqual(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').map(a => a.animationName || 'transition')), []);
      assert.deepEqual(errors, []); assert.deepEqual(await page.evaluate(() => window.violations), []);
    } finally { await page.close(); }
  });

});
