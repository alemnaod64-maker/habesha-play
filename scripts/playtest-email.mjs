// Email sign-in in a real browser on a phone-sized screen. Supabase Auth is stood in for: it "sends" code 123456. The game server is a real local Postgres.
import { open } from './shots.mjs';
import { openTab } from './tabs.mjs';
import { startDatabase } from '../tests/helpers/database.ts';
const results = [], check = (name, ok, info = '') => { results.push(!!ok); console.log(ok ? 'PASS' : 'FAIL', name, info); }, db = startDatabase(55452), sub = crypto.randomUUID(), sent = [];
const b = await open({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), { page } = b;
await b.ctx.route('https://*.supabase.co/**', async (r) => {
  const q = r.request(), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, u = new URL(q.url()); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h });
  if (u.pathname === '/auth/v1/otp') { sent.push(q.postDataJSON().email); return r.fulfill({ status: 200, headers: h, contentType: 'application/json', body: '{}' }); }
  if (u.pathname === '/auth/v1/verify') { const j = q.postDataJSON(); return j.token === '123456' ? r.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify({ access_token: `pass.${j.email}` }) }) : r.fulfill({ status: 403, headers: h, body: '{}' }); }
  const { action, token, key, body } = q.postDataJSON(), pass = q.headers().authorization?.replace('Bearer pass.', '');
  const out = pass ? db.sql(`set request.jwt.claims = '${JSON.stringify({ role: 'authenticated', sub, email: pass })}'; select public.hp('${action}', ${token ? `'${token}'` : 'null'}, ${key ? `'${key}'` : 'null'}, '${JSON.stringify(body).replace(/'/g, "''")}'::jsonb);`, 'authenticated') : JSON.stringify(db.hp(action, token, body, key));
  await r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: out });
});
const click = async (sel) => { await page.locator(sel).first().click({ timeout: 15000 }); await page.waitForTimeout(150); }, me = () => page.evaluate(() => window.__game.eco.me), wait = (f, t = 15000) => page.waitForFunction(f, null, { timeout: t, polling: 80 }).then(() => true, () => false);
try {
  await page.goto(`${b.url}?quality=LOW`); await page.waitForFunction(() => window.__game && document.querySelector('.title'), null, { timeout: 90000, polling: 200 }); await page.click('.langs button:has-text("English")'); await page.locator('.card .main').click(); await page.waitForSelector('.hud');
  await click('.menuB'); await openTab((s) => click(s), 'Coins'); check('Play now comes first', (await page.textContent('.entry > .main')).includes('Play now')); await click('.entry details summary'); await page.waitForSelector('#account-email');
  await page.fill('#account-email', 'Senay@Example.com'); await click('.email .main'); await page.waitForSelector('#email-code'); check('a code is asked for after sending', sent[0] === 'senay@example.com', sent.join());
  await page.fill('#email-code', '111111'); await click('.email .main'); check('a wrong code is refused', await wait(() => document.querySelector('.email .warnText')));
  await page.fill('#email-code', '123456'); await click('.email .main'); check('a new email asks for a name', await wait(() => document.querySelector('#email-name')));
  await page.fill('#email-name', 'Senay'); await click('.email .main'); check('signing in opens an account with the welcome coins', await wait(() => window.__game.eco.me?.coins === 100)); check('the account shows the email', (await me()).email === 'senay@example.com'); await page.screenshot({ path: '/tmp/shots/email1.jpg', type: 'jpeg' });
  const first = await page.evaluate(() => window.__game.eco.code);
  // A second phone: the same email gets the same account back.
  await page.evaluate(() => { localStorage.clear(); }); await page.reload(); await page.waitForFunction(() => window.__game && document.querySelector('.title'), null, { timeout: 90000, polling: 200 }); await page.click('.langs button:has-text("English")'); await page.locator('.card .main').click(); await page.waitForSelector('.hud');
  await click('.menuB'); await openTab((s) => click(s), 'Coins'); await click('.entry details summary'); await page.fill('#account-email', 'senay@example.com'); await click('.email .main'); await page.fill('#email-code', '123456'); await click('.email .main');
  check('the same email on a new phone brings the same account back', await wait(() => window.__game.eco.me?.name === 'Senay')); check('the old phone\'s code stops working', await page.evaluate((c) => window.__game.eco.code !== c, first));
  const e = b.errors.filter((x) => !/GPU stall|GL Driver|swiftshader|status of 403/i.test(x)); check('no errors (the wrong code gives the one expected 403) in the browser', e.length === 0, e.slice(0, 3).join(' | '));
} catch (e) { check('test ran to the end', false, e.message.slice(0, 600)); await page.screenshot({ path: '/tmp/shots/efail.jpg', type: 'jpeg' }).catch(() => {}); }
console.log(`${results.filter(Boolean).length} of ${results.length} passed`); await b.close(); db.stop(); process.exit(results.every(Boolean) ? 0 : 1);
