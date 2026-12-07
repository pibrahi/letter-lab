/* global document, window, innerWidth, innerHeight, getComputedStyle, KeyboardEvent */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer-core');
const viewports = [[320,568], [375,667], [390,844], [430,932], [1280,800], [667,375], [568,320], [844,390], [932,430]];
test('Sight Words screens fit supported viewports in both themes', {timeout:90000}, async t => {
  const executablePath = process.env.CHROME_PATH || '/usr/bin/google-chrome';
  if (!fs.existsSync(executablePath)) { assert.ok(!process.env.CI, `Chrome not found at ${executablePath}; set CHROME_PATH`); t.skip('Chrome not available'); return; }
  const root = path.resolve('public');
  const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.mp3':'audio/mpeg'};
  const server = http.createServer(async (req, res) => {
    try {
      let file = path.resolve(root, `.${decodeURIComponent(new URL(req.url, 'http://localhost').pathname)}`);
      if (!file.startsWith(`${root}${path.sep}`)) { res.writeHead(403).end(); return; }
      if ((await fs.promises.stat(file)).isDirectory()) file = path.join(file, 'index.html');
      res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream'}).end(await fs.promises.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = await puppeteer.launch({executablePath, headless:true, args:['--no-sandbox', '--disable-dev-shm-usage']}); t.after(() => browser.close());
  for (const [width,height] of viewports) {
    const page = await browser.newPage();
    try {
      await page.setViewport({width,height,isMobile:Math.min(width,height)<500,hasTouch:true,isLandscape:width>height});
      await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
      await page.evaluateOnNewDocument(() => { const later = window.setTimeout.bind(window); let pending; window.setTimeout = (fn, delay, ...args) => { if (delay === 1200 || delay === 2000) { pending = () => fn(...args); return 999999; } return later(fn, delay, ...args); }; window.__advance = () => { const fn = pending; pending = null; if (fn) fn(); }; });
      await page.goto(`http://127.0.0.1:${server.address().port}/sight-words/`); await page.evaluate(() => document.fonts.ready);
      const failures = await page.evaluate(() => {
        const errors = [];
        function inspect(label) {
          for (const dark of [false,true]) {
            document.body.classList.toggle('grownup', dark);
            for (const el of document.querySelectorAll('main, main *')) {
              const r = el.getBoundingClientRect();
              if (!r.width || !r.height || getComputedStyle(el).visibility !== 'visible' || el.classList.contains('sr-only')) continue;
              if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) errors.push(`${label}: ${el.id || el.className} outside`);
            }
            const regions = ['.topbar', '#prompt', '#choices'].map(s => document.querySelector(s)).filter(el => el.getBoundingClientRect().width && !el.closest('[hidden]'));
            for (let i = 0; i < regions.length; i++) for (let j = i + 1; j < regions.length; j++) {
              const a = regions[i].getBoundingClientRect(), b = regions[j].getBoundingClientRect();
              if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) errors.push(`${label}: regions overlap`);
            }
          }
        }
        for (const target of [22,46]) {
          while (Number(document.getElementById('progress').textContent.split(' / ')[0]) < target + 1) {
            const word = document.getElementById('word').textContent;
            for (const letter of word) [...document.querySelectorAll('.tile')].find(el => el.textContent.toLowerCase() === letter.toLowerCase() && el.getAttribute('aria-disabled') !== 'true').click();
            // Drive the pending transition without waiting for its delay.
            window.__advance();
          }
          inspect('practice');
          const word = document.getElementById('word').textContent;
          [...document.querySelectorAll('.tile')].find(el => !word.toLowerCase().includes(el.textContent.toLowerCase())).click(); inspect('wrong tile');
          [...document.querySelectorAll('.tile')].find(el => el.textContent.toLowerCase() === word[0].toLowerCase()).click(); inspect('mid word');
          if (word.length === 1) window.__advance();
        }
        document.getElementById('quizMode').click(); inspect('start');
        // QWERTY keyboard: three standard rows with ⌫ and ✓ at the ends of the bottom row.
        document.getElementById('startButton').click();
        const rows = [...document.querySelectorAll('#choices .key-row')].map(row => [...row.children].map(key => key.getAttribute('aria-label') === 'Backspace' ? '⌫' : key.getAttribute('aria-label') === 'Check spelling' ? '✓' : key.textContent).join(''));
        if (JSON.stringify(rows) !== JSON.stringify(['qwertyuiop', 'asdfghjkl', '⌫zxcvbnm✓'])) errors.push(`keyboard rows ${rows.join(' / ')}`);
        const keys = [...document.querySelectorAll('#choices .key')];
        const rects = keys.map(key => key.getBoundingClientRect());
        for (const r of rects) {
          if (r.height < 44) errors.push(`key only ${Math.round(r.height)}px tall`);
          if (r.width < 26) errors.push(`key only ${Math.round(r.width)}px wide`);
        }
        for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i], b = rects[j];
          if (a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5) errors.push('keys overlap');
        }
        // Rows are stacked top to bottom in order and keys within a row share a line.
        const rowTops = [...document.querySelectorAll('#choices .key-row')].map(row => row.getBoundingClientRect().top);
        if (!(rowTops[0] < rowTops[1] && rowTops[1] < rowTops[2])) errors.push('rows out of order');
        // Typed letters appear in the answer slots, including from a physical keyboard.
        [...keys].find(key => key.textContent === 't').click();
        document.dispatchEvent(new KeyboardEvent('keydown', {key: 'h', bubbles: true}));
        const typed = [...document.querySelectorAll('#slots .slot')].map(slot => slot.textContent).join('');
        if (typed !== 'th') errors.push(`typed "${typed}"`);
        document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Backspace', bubbles: true}));
        if ([...document.querySelectorAll('#slots .slot')].map(slot => slot.textContent).join('') !== 't') errors.push('physical Backspace failed');
        // Start this round over so later steps begin with an empty answer.
        document.getElementById('quizMode').click(); document.getElementById('startButton').click();
        document.querySelector('.key').click(); inspect('quiz typing'); document.querySelector('[aria-label="Check spelling"]').click(); inspect('quiz wrong');
        for (let i = 0; i < 10; i++) { window.__advance(); if (i < 9) { document.querySelector('.key').click(); document.querySelector('[aria-label="Check spelling"]').click(); } }
        inspect('end'); return errors;
      });
      assert.deepEqual(failures, [], `${width}x${height}: ${failures.join(', ')}`);
    } finally { await page.close(); }
  }
});
