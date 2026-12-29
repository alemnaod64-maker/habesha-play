// Buys a motorbike and delivers food by tapping through the real screens. Real local Postgres with all migrations.
import { openTab } from './tabs.mjs';
import { readFileSync } from 'node:fs';
import { open } from './shots.mjs';
import { startDatabase } from '../tests/helpers/database.ts';
const results = [], check = (name, ok, info = '') => { results.push(!!ok); console.log(ok ? 'PASS' : 'FAIL', name, info); }, db = startDatabase(55447), C = 3072;
const b = await open({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), { page } = b;
await b.ctx.route('https://*.supabase.co/**', async (r) => { const q = r.request(), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h }); const { action, token, key, body } = q.postDataJSON(); await r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(db.hp(action, token, body, key)) }); });
const wait = (f, arg, t = 25000) => page.waitForFunction(f, arg, { timeout: t, polling: 60 }).then(() => true, () => false), me = () => page.evaluate(() => window.__game.eco.me), biz = async () => (await me()).business, shop = async () => (await biz()).shop, coins = async () => (await me()).coins, idle = () => wait(() => !window.__game.eco.purse.busy), at = (x, z, h = 0) => page.evaluate(([x, z, h]) => window.__game.player.place(x, z, h), [x, z, h]), action = (k) => wait((k) => window.__game.snapshot.action?.key === k, k);
const click = async (sel) => { await idle(); await page.locator(sel).first().click({ timeout: 15000 }); await page.waitForTimeout(80); await idle(); }, shut = () => click('.bye'), shot = (n) => page.screenshot({ path: `/tmp/shots/${n}.jpg`, type: 'jpeg' }), who = '(select id from play.players limit 1)', text = (s) => page.textContent(s), refresh = async () => { await page.evaluate(() => window.__game.eco.connect()); await idle(); }, notice = (r) => wait((r) => new RegExp(r).test(document.querySelector('.notice')?.textContent ?? ''), r);
const stand = async (id) => page.evaluate((id) => { const g = window.__game, v = g.villagers.find((k) => k.who.id === id); g.player.place(v.x + Math.sin(v.h) * 2.2, v.z + Math.cos(v.h) * 2.2, v.h + Math.PI); }, id), talk = async (id) => { await stand(id); await action('talk'); await click('.use'); await page.waitForSelector('.talk h2'); }, setHour = (h) => page.evaluate((h) => { const g = window.__game; g.save.hour = h; g.populate(); }, h), tab = async (n) => { await click('.menuB'); await openTab(click, n); };
const run = (tx, tz, secs) => page.evaluate(async ([tx, tz, secs]) => { const g = window.__game, end = performance.now() + secs * 1000; while (performance.now() < end) { const p = g.player, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < 0.4) break; g.yaw = Math.atan2(dx, dz); g.input.stick = { x: 0, y: 0.6 }; await new Promise((r) => setTimeout(r, 40)); } g.input.stick = { x: 0, y: 0 }; return Math.hypot(tx - g.player.x, tz - g.player.z); }, [tx, tz, secs]), inShop = () => page.evaluate(() => window.__game.inShop), sql = (set) => db.sql(`update play.businesses set ${set}`);
try {
  await page.goto(`${b.url}?quality=LOW`); await page.waitForFunction(() => window.__game && document.querySelector('.title'), null, { timeout: 90000, polling: 200 }); await page.click('.langs button:has-text("English")'); await page.locator('.card .main').click(); await page.waitForSelector('.hud'); await setHour(10);
  await tab('Coins'); await page.fill('#account-name', 'Senay'); await click('.entry > .main'); await click('.head .main'); db.sql(`select play.pay(${who}, 300, 0, 'welcome')`); await refresh();
  const fr = (secs) => page.evaluate(async (secs) => { const g = window.__game; for (let i = 0; i < Math.round(secs * 60); i++) { g.frame(1 / 60); if (i % 6 === 0) await new Promise((r) => setTimeout(r, 4)); } }, secs);
  const stick = (x, y, sprint = false) => page.evaluate(([x, y, sprint]) => { const g = window.__game; g.input.stick = { x, y }; g.input.sprint = sprint; }, [x, y, sprint]);
  const go = async () => { db.sql(`update play.players set town = 'asmara' where id = ${who}`); await refresh(); await page.evaluate(() => window.__game.arrive('asmara')); await wait(() => window.__game.snapshot.phase === 'play', null, 30000); await idle(); await setHour(10); };
  db.sql(`select play.pay(${who}, 5000, 0, 'welcome')`); await go();
  
  const dealer = async () => { await at(C - 172 + 1, 10.5); await action('dealer'); await click('.use'); await page.waitForSelector('.eco .rows'); };
  await dealer(); await click('.eco .rows > div:has-text("Motorbike") button'); check('the motorbike is bought', (await me()).cars.garage.some((g) => g.vehicle === 'moto')); await shot('moto1'); await shut();
  await at(C + 100, 10.5); await action('food'); await click('.use'); await page.waitForSelector('.eco .rows'); check('the food stand lists four orders', (await page.locator('.eco .rows > div').count()) === 4); await shot('food1');
  const order = (await me()).food[0]; await click('.eco .rows > div:nth-child(1) button'); await fr(1); await idle();
  check('taking an order marks the way', await page.evaluate((to) => window.__game.snapshot.marker === `fd-${to}`, order.to), await page.evaluate(() => window.__game.snapshot.marker));
  db.sql(`update play.food_runs set started_at = now() - interval '3 minutes'`); const c0 = await coins();
  const spot = { d1: [255, 0], d2: [-85, -92], d3: [125, 62], d4: [-160, 130], d5: [200, -78], d6: [-30, 62] }[order.to];
  await at(C + spot[0], spot[1]); await fr(1.5); await idle(); await page.waitForTimeout(400);
  check('arriving pays the server price', (await coins()) === c0 + order.pay, `${order.to} ${(await coins()) - c0}/${order.pay}`);
  const e = b.errors.filter((x) => !/GPU stall|GL Driver|swiftshader/i.test(x)); check('no errors in the browser', e.length === 0, e.slice(0, 3).join(' | '));
} finally { console.log(`${results.filter(Boolean).length} of ${results.length} passed`); await b.close(); db.stop(); }
