// Serve site/dist on :8080 first, then: node scripts/test_site.js
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), path = require('path');
const B = 'http://localhost:8080', axe = fs.readFileSync(path.join(__dirname, '../node_modules/axe-core/axe.min.js'), 'utf8');
const pages = ['/', ...fs.readdirSync(path.join(__dirname, '../site/dist/work')).map(s => `/work/${s}/`), '/404.html'];
const W = [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920], out = process.env.SHOTS; let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  await Promise.all(W.map(async w => { const bad = []; const p = await b.newPage({ viewport: { width: w, height: w < 700 ? 800 : 900 } });
    p.on('console', m => m.type() === 'error' && errs.push(w + ' ' + m.text())); p.on('pageerror', e => errs.push(w + ' ' + e)); p.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
    for (const u of pages) { await p.goto(B + u); await p.waitForTimeout(150);
      const r = await p.evaluate(() => { const vw = document.documentElement.clientWidth, o = document.documentElement.scrollWidth - vw; const clip = [...document.querySelectorAll('main *, .ntp-copy *')].filter(x => { const r = x.getBoundingClientRect(); return r.width && (r.right > vw + 1 || r.left < -1); }).length; return { o, clip }; });
      if (r.o > 0 || r.clip) bad.push(u + JSON.stringify(r)); }
    if (out) { await p.goto(B + '/'); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/home-${w}.png` }); }
    ok(!bad.length, `${w}px: no sideways overflow on ${pages.length} pages ${bad.join(' ')}`); await p.close(); }));
  ok(!errs.length, 'no console errors or failed requests ' + errs.slice(0, 4).join(' | '));
  const p = await b.newPage({ viewport: { width: 1280, height: 850 } });
  const links = new Set(), ext = new Set();
  for (const u of pages) { await p.goto(B + u);
    const s = await p.evaluate(() => ({ h1: document.querySelectorAll('h1').length, t: document.title, d: document.querySelector('meta[name=description]').content, c: document.querySelector('link[rel=canonical]')?.href, alt: [...document.images].filter(i => !i.hasAttribute('alt')).length, ld: [...document.querySelectorAll('[type="application/ld+json"]')].map(x => JSON.parse(x.textContent)['@graph'].map(g => g['@type']).join('+')), a: [...document.querySelectorAll('a[href]')].map(a => a.href), hs: [...document.querySelectorAll('main h1,main h2,main h3,main h4')].map(h => +h.tagName[1]) }));
    let skip = false; s.hs.reduce((a, c) => { if (c - a > 1) skip = true; return c; }, 1);
    ok(s.h1 === 1 && s.t.length <= 75 && s.d.length <= 170 && !s.alt && !skip && (u === '/404.html' || (s.c && s.ld.length)), `${u} title ${s.t.length}, description ${s.d.length}, one H1, heading order, alt text, structured data [${s.ld}]`);
    s.a.forEach(h => h.startsWith(B) ? links.add(h) : ext.add(h));
    await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true)); await p.evaluate(axe);
    const v = await p.evaluate(() => axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] }).then(r => r.violations.map(v => v.id + ' x' + v.nodes.length + ' ' + v.nodes[0].target)));
    ok(!v.length, `${u} axe accessibility ${v.join('; ')}`); }
  let broken = []; for (const l of links) { const [u, h] = l.split('#'); const r = await p.request.get(u); if (!r.ok()) broken.push(l); else if (h && !(await r.text()).includes(`id="${h}"`)) broken.push(l); }
  ok(!broken.length, `${links.size} internal links and anchors ${broken}`); if (process.env.EXT) fs.writeFileSync(process.env.EXT, [...ext].join('\n'));
  await p.goto(B); await p.click('#tiles a[data-open=wise-builders]'); await p.waitForTimeout(500);
  ok(await p.isVisible('#projPane') && (await p.textContent('#info h2')).includes('Wise'), 'browser: tile opens a project'); await p.click('#back'); ok(await p.isVisible('#ntp'), 'browser: back returns home');
  await p.fill('#q', 'avada'); ok(await p.locator('#tiles li:not([hidden])').count() === 3, 'browser: search finds 3 Avada sites'); await p.keyboard.press('Enter'); ok(await p.isVisible('#projPane'), 'browser: Enter opens the first match');
  await p.click('button[data-cat=church]'); ok(await p.locator('.hrow:visible').count() === 7, 'filter: 7 church sites');
  await p.goto(B); await p.keyboard.press('Tab'); ok(await p.evaluate(() => document.activeElement.className) === 'skip', 'keyboard: skip link is first');
  let seen = 0, vis = 0; for (let i = 0; i < 30; i++) { await p.keyboard.press('Tab'); seen++; if (await p.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle !== 'none' || s.boxShadow !== 'none'; })) vis++; } ok(seen === vis, `keyboard: visible focus on ${vis}/${seen} stops`);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('.cta a[download]')]); ok(dl.suggestedFilename().endsWith('Portfolio-Resume.pdf'), 'resume downloads: ' + dl.suggestedFilename());
  await p.click('a[data-inquiry="Freelance project"]'); ok(await p.inputValue('#c-type') === 'Freelance project', 'contact path preselects the topic');
  await p.click('#hireForm button'); ok((await p.textContent('.msg')).includes('name'), 'form: empty fields give a clear message');
  let sent; await p.route('https://formsubmit.co/**', r => { sent = r.request().postDataJSON(); return r.fulfill({ json: { success: 'true' } }); });
  await p.fill('#c-name', 'Test'); await p.fill('#c-email', 'bad'); await p.fill('#c-msg', 'Hello'); await p.click('#hireForm button'); ok(!sent, 'form: bad email is stopped'); await p.fill('#c-email', 'test@example.com'); await p.click('#hireForm button'); await p.waitForTimeout(300); ok(sent?.email === 'test@example.com' && (await p.textContent('.msg')).startsWith('Message sent'), 'form: sends name, email, topic, message (service simulated)');
  await p.unroute('https://formsubmit.co/**'); await p.route('https://formsubmit.co/**', r => r.abort()); await p.fill('#c-name', 'T'); await p.fill('#c-email', 't@example.com'); await p.fill('#c-msg', 'x'); await p.click('#hireForm button'); await p.waitForTimeout(300); ok((await p.textContent('.msg')).includes('ajmdapetilla'), 'form: failure shows the email address');
  const c = await b.newContext({ javaScriptEnabled: false }); const n = await c.newPage(); await n.goto(B); ok(await n.locator('.hrow').count() === 14 && await n.isVisible('.hrow >> nth=0'), 'without JavaScript: all 14 projects readable');
  const all = fs.readdirSync(path.join(__dirname, '../site/dist'), { recursive: true }).filter(f => /html|js|json|xml$/.test(f)).map(f => { try { return fs.readFileSync(path.join(__dirname, '../site/dist', f), 'utf8') } catch { return '' } }).join(''); ok(!/PRIVATE|Local Legends|Most Improved|Southeastern/.test(all), 'no private resume notes in public files');
  await b.close(); console.log(fails ? fails + ' failed' : 'All passed'); process.exit(fails ? 1 : 0);
})();
