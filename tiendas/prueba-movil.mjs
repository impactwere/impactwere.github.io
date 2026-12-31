// En el móvil: la tienda cabe, el chat se puede cerrar, los campos no hacen zoom y no se ofrece ninguna app (no va incluida).
//   CHROME=<ruta> node tiendas/prueba-movil.mjs http://localhost:8766 [carpeta de capturas]
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const pp = require('puppeteer-core');
const U = `${process.argv[2] || 'http://localhost:8766'}/propuestas/aj7/`; const CAP = process.argv[3]; const e = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0, mal = 0; const ok = (c, t, x = '') => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}${c ? '' : ` → ${x}`}`); };
const UA = { android: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' }; UA.instagram = `${UA.iphone} Instagram 380.0`;
const b = await pp.launch({ executablePath: process.env.CHROME, headless: true, args: ['--no-sandbox'] }); const errs = [];
async function abre(ua, { cookies = true, avisa = false, q = '', ancho = 390 } = {}) {
  const cx = await b.createBrowserContext(); const p = await cx.newPage(); p.on('pageerror', (x) => errs.push(x.message)); p.on('console', (m) => /Content Security|manifest/i.test(m.text()) && errs.push(m.text()));
  if (ua) await p.setUserAgent(UA[ua]); await p.setViewport({ width: ancho, height: 800, isMobile: !!ua, hasTouch: !!ua });
  await p.evaluateOnNewDocument((c, a) => { if (c) localStorage.setItem('cookies-aj7', JSON.stringify({ mapas: false, ts: Date.now() }));
    if (a) addEventListener('DOMContentLoaded', () => setTimeout(() => { const v = new Event('beforeinstallprompt', { cancelable: true }); v.prompt = () => { window.pedido = (window.pedido || 0) + 1; }; v.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(v); }, 200)); }, cookies, avisa);
  await p.goto(U + q, { waitUntil: 'load' }); await e(3600); return p; }
try {
  for (const [ua, ancho] of [[null, 1280], ['android', 390], ['iphone', 390], ['iphone', 320]]) { const p = await abre(ua, { ancho, avisa: ua === 'android' }); const r = await p.evaluate(() => ({ algo: !!document.querySelector('#avisoMovil,[data-movil],#appBtn,link[rel=manifest]') || /instalar la app|añadir al móvil/i.test(document.body.innerText), cabe: document.documentElement.scrollWidth <= innerWidth })); ok(!r.algo && r.cabe, `${ua || 'ordenador'} a ${ancho}: no se ofrece ninguna app y cabe`, JSON.stringify(r)); }
  { const p = await abre('iphone'); await p.evaluate(() => { scrollTo(0, 1500); }); await e(500); await p.evaluate(() => { scrollTo(0, 1300); }); await e(700); ok(await p.evaluate(() => getComputedStyle(document.getElementById('flot')).visibility === 'visible'), 'al bajar están los botones de ayuda'); }
  { // el chat cabe entero y se puede cerrar, también en un iPhone pequeño; y ningún campo hace que el iPhone amplíe la página
  for (const [w, h] of [[320, 568], [390, 664], [390, 800]]) { const p = await abre('iphone', { ancho: w }); await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true }); await p.evaluate(() => document.getElementById('chatBtn').click()); await new Promise((r) => setTimeout(r, 900));
    const o = await p.evaluate(() => { const c = document.getElementById('chat').getBoundingClientRect(), x = document.getElementById('chatCierra').getBoundingClientRect(); const e = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2); return { cabe: c.top >= 0 && c.bottom <= innerHeight && c.left >= 0 && c.right <= innerWidth, cierra: !!e?.closest('#chatCierra'), letra: Math.min(...[...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]),select,textarea')].filter((y) => y.getClientRects().length).map((y) => parseFloat(getComputedStyle(y).fontSize))) }; });
    ok(o.cabe && o.cierra, `el chat cabe y se puede cerrar en ${w}×${h}`, JSON.stringify(o)); ok(o.letra >= 16, `los campos no provocan zoom en ${w}×${h}`, o.letra); await p.close(); } }
  ok(!errs.length, 'sin errores de JavaScript ni de seguridad (CSP)', errs.join(' | '));
} catch (x) { ok(false, 'la prueba ha llegado al final', x.message); } finally { await Promise.race([b.close(), e(5000)]); try { b.process()?.kill(); } catch { /* ya cerrado */ } }
console.log(`${n} comprobaciones · ${mal} mal`); process.exit(mal ? 1 : 0);
