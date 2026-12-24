// «Añadir al móvil»: en Android abre la ventana del navegador, en iPhone explica los pasos, en ordenador no sale, y nunca tapa las cookies.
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
const sale = (p) => p.evaluate(() => !!document.getElementById('avisoMovil')); const pulsa = (p, s) => p.evaluate((x) => document.querySelector(x).click(), s);
const pie = (p) => p.evaluate(() => !!document.querySelector('.pie [data-movil]')?.getClientRects().length);
try {
  let p = await abre(null, { ancho: 1280 }); ok(!await sale(p) && !await pie(p), 'en el ordenador no sale nada');
  const man = await p.evaluate(async () => { const u = document.querySelector('link[rel=manifest]').href; const m = await (await fetch(u)).json(); const t = await Promise.all(m.icons.map(async (i) => { const im = new Image(); im.src = new URL(i.src, u); await im.decode(); return `${im.naturalWidth}x${im.naturalHeight}` === i.sizes; })); return { ini: new URL(m.start_url, u).href, t, d: m.display }; }); ok(man.ini === U && man.t.every(Boolean) && man.d === 'minimal-ui', 'el manifiesto abre la tienda y sus iconos miden lo que dicen', JSON.stringify(man));
  p = await abre('android', { avisa: true, cookies: false }); ok(!await sale(p), 'con el aviso de cookies abierto, espera'); await pulsa(p, '[data-cookies=rechazar]'); await e(2800); ok(await sale(p), 'al contestar las cookies se ofrece'); if (CAP) await p.screenshot({ path: `${CAP}/movil-android.png` });
  const m = await p.evaluate(() => { const r = document.getElementById('avisoMovil').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth; }); ok(m, 'cabe en la pantalla');
  await pulsa(p, '[data-movil-si]'); await e(200); ok(await p.evaluate(() => window.pedido === 1) && !await sale(p), '«Añadir» abre la ventana del navegador, una vez'); await p.reload(); await e(3600); ok(!await sale(p), 'ya añadido, no se vuelve a ofrecer');
  p = await abre('android'); ok(!await sale(p) && await pie(p), 'si el navegador no lo permite, no molesta, pero queda en el pie'); await pulsa(p, '.pie [data-movil]'); ok(await p.evaluate(() => /menú/.test(document.getElementById('avisoMovil')?.innerText)), 'y desde el pie explica cómo hacerlo');
  p = await abre('iphone'); ok(await sale(p), 'en el iPhone se ofrece'); await pulsa(p, '[data-movil-si]'); await e(150); ok(await p.evaluate(() => /Compartir[\s\S]*Añadir a pantalla de inicio/.test(document.getElementById('avisoMovil').innerText)), 'y explica los pasos'); if (CAP) await p.screenshot({ path: `${CAP}/movil-iphone.png` });
  await pulsa(p, '[data-movil-no]'); await p.reload(); await e(3600); ok(!await sale(p), 'si se cierra, no insiste'); ok(await p.evaluate(() => getComputedStyle(document.getElementById('flot')).visibility === 'visible'), 'y vuelven los botones de ayuda');
  p = await abre('iphone', { q: '?pago=ko&clave=x' }); ok(!await sale(p), 'a quien vuelve del banco no se le ofrece');
  p = await abre('instagram'); ok(!await sale(p) && await pie(p), 'dentro de Instagram no se ofrece solo'); await pulsa(p, '.pie [data-movil]'); ok(await p.evaluate(() => /Safari/.test(document.getElementById('avisoMovil')?.innerText)), 'y desde el pie dice que se abra en Safari');
  p = await abre('iphone', { ancho: 320 }); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'cabe en un móvil de 320');
  ok(!errs.length, 'sin errores de JavaScript ni de seguridad (CSP)', errs.join(' | '));
} catch (x) { ok(false, 'la prueba ha llegado al final', x.message); } finally { await b.close(); }
console.log(`${n} comprobaciones · ${mal} mal`); process.exit(mal ? 1 : 0);
