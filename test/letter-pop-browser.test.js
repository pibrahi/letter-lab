/* global document, getComputedStyle */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer-core');
const {makeWordRound, makeAdditionRound} = require('../public/letter-pop/game.js');

test('wrong balloons disappear in both modes, with and without reduced motion', {timeout:30000}, async t => {
  const executablePath = process.env.CHROME_PATH || '/usr/bin/google-chrome';
  if (!fs.existsSync(executablePath)) {
    assert.ok(!process.env.CI, `Chrome not found at ${executablePath}; set CHROME_PATH`);
    t.skip(`Chrome not found at ${executablePath}; set CHROME_PATH to run browser coverage`);
    return;
  }
  const root = path.resolve('public');
  const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml'};
  const server = http.createServer(async (req, res) => {
    try {
      let file = path.resolve(root, `.${decodeURIComponent(new URL(req.url, 'http://localhost').pathname)}`);
      if (!file.startsWith(`${root}${path.sep}`)) { res.writeHead(403).end(); return; }
      if ((await fs.promises.stat(file)).isDirectory()) file = path.join(file, 'index.html');
      res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream'}).end(await fs.promises.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const browser = await puppeteer.launch({executablePath, headless:true, args:['--no-sandbox', '--disable-dev-shm-usage']});
  t.after(() => browser.close());
  for (const mode of ['word', 'addition']) for (const reduced of [false, true]) {
    const page = await browser.newPage();
    try {
      await page.emulateMediaFeatures([{name:'prefers-reduced-motion', value:reduced ? 'reduce' : 'no-preference'}]);
      await page.evaluateOnNewDocument(() => { Math.random = () => 0; });
      await page.goto(`http://127.0.0.1:${server.address().port}/letter-pop/`);
      if (mode === 'addition') await page.click('[data-mode="addition"]');
      const answer = String((mode === 'word' ? makeWordRound : makeAdditionRound)(() => 0)[0].answer);
      const result = await page.evaluate(async ({answer, reduced}) => {
        const buttons = [...document.querySelectorAll('#sky .balloon')];
        const correct = buttons.find(button => button.querySelector('.balloon-face').textContent === answer);
        const wrong = buttons.filter(button => button !== correct);
        const lanes = [...document.querySelectorAll('.balloon-lane')];
        const positions = lanes.map(lane => lane.getBoundingClientRect().left);
        const blank = document.querySelector('.blank');
        wrong[0].focus();
        wrong[0].click();
        const immediate = {
          disabled: wrong[0].disabled, hiddenFromAT: wrong[0].getAttribute('aria-hidden'),
          pointerEvents: getComputedStyle(wrong[0]).pointerEvents, hidden: wrong[0].hidden,
          focusMoved: document.activeElement !== wrong[0],
          blank: blank.textContent, stars: document.querySelectorAll('.stars .lit').length,
          burst: document.querySelectorAll('.popped, .flying-answer').length,
        };
        wrong[0].click();
        const hintAfterRepeat = correct.classList.contains('hint');
        await new Promise(resolve => setTimeout(resolve, reduced ? 0 : 350));
        const disappeared = wrong[0].hidden;
        document.querySelector('.home').focus();
        wrong[1].click();
        const focusPreserved = document.activeElement === document.querySelector('.home');
        const hinted = correct.classList.contains('hint');
        const lanePositions = lanes.map(lane => lane.getBoundingClientRect().left);
        const noReward = !blank.textContent && !document.querySelector('.stars .lit, .popped, .flying-answer');
        correct.click();
        const rewarded = document.querySelectorAll('.stars .lit').length === 1 && correct.classList.contains('popped');
        await new Promise(resolve => setTimeout(resolve, 1100));
        return {immediate, hintAfterRepeat, disappeared, focusPreserved, hinted, positions, lanePositions,
          noReward, rewarded, fresh: document.querySelectorAll('#sky .balloon:not(:disabled)').length};
      }, {answer, reduced});
      assert.deepEqual(result.immediate, {disabled:true, hiddenFromAT:'true', pointerEvents:'none', hidden:reduced,
        focusMoved:true, blank:'', stars:0, burst:0}, `${mode}, reduced=${reduced}`);
      assert.equal(result.hintAfterRepeat, false);
      assert.equal(result.disappeared, true);
      assert.equal(result.focusPreserved, true);
      assert.equal(result.hinted, true);
      assert.deepEqual(result.lanePositions, result.positions);
      assert.equal(result.noReward, true);
      assert.equal(result.rewarded, true);
      assert.equal(result.fresh, 4);
    } finally { await page.close(); }
  }
});
