// Pictures of the city, a bus and the controls at phone size, for a visual check.
import { open } from './shots.mjs';
const b = await open({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), { page } = b;
await page.goto(`${b.url}?quality=MEDIUM`); await page.waitForFunction(() => window.__game && document.querySelector('.title'), null, { timeout: 90000, polling: 200 }); await page.click('.langs button:has-text("English")'); await page.locator('.card .main').click(); await page.waitForSelector('.hud');
await page.evaluate(() => window.__game.arrive('asmara')); await page.waitForFunction(() => window.__game.snapshot.phase === 'play', null, { timeout: 60000 });
const go = async (x, z, h, yaw, name, pitch = 0.2) => { await page.evaluate(([x, z, h, yaw, pitch]) => { const g = window.__game; g.player.place(3072 + x, z, h); g.yaw = yaw; g.pitch = pitch; g.save.hour = 10; for (let i = 0; i < 90; i++) g.frame(1 / 30); }, [x, z, h, yaw, pitch]); await page.waitForTimeout(600); await page.screenshot({ path: `/tmp/shots/${name}.jpg`, type: 'jpeg', quality: 80, timeout: 150000 }); };
await go(185, 108, Math.PI, Math.PI, 'look-bus', 0.1);
await go(-60, 9, Math.PI / 2, Math.PI / 2 + 0.5, 'look-street', 0.15);
await b.close(); process.exit(0);
