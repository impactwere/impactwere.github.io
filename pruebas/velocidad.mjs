// Velocidad de cada página, en un portátil normal y con la CPU frenada (como un móvil modesto):
// peso y peticiones, cuándo pinta, tareas largas que bloquean, y fluidez (fotogramas) parada y al desplazar.
//   CHROME=… node pruebas/velocidad.mjs http://127.0.0.1:8793 [--paginas index,servicios] [--freno 4] [--movil]
import { navegador, pestana, espera } from './barrido.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const base = process.argv[2];
const PAG = arg('paginas', 'index,servicios,plantillas,trabajos,seguridad,mantenimiento,contratar,nosotros,contacto').split(',');
const freno = Number(arg('freno', 4));
const movil = process.argv.includes('--movil');

const b = await navegador();
// calentamiento: la primera página que abre el navegador paga su arranque (y el de la gráfica) y saldría varios segundos peor
{ const p = await pestana(b, { ancho: 1366, alto: 768, tactil: false }); await p.goto(`${base}/nosotros.html`, { waitUntil: 'load' }); await espera(3000); await p.close(); }
const filas = [];
for (const pag of PAG) {
  const p = await pestana(b, movil ? { ancho: 390, alto: 844 } : { ancho: 1366, alto: 768, tactil: false });
  const cdp = await p.createCDPSession();
  await cdp.send('Network.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: freno });
  let bytes = 0, pet = 0; const porTipo = {};
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; pet++; });
  cdp.on('Network.responseReceived', (e) => { porTipo[e.requestId] = e.type; });
  await p.evaluateOnNewDocument(() => {
    window.__largas = []; window.__pinta = {};
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__largas.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__pinta[e.name] = Math.round(e.startTime); })).observe({ type: 'paint', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__pinta.lcp = Math.round(e.startTime); })).observe({ type: 'largest-contentful-paint', buffered: true });
    window.__cls = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
  });
  const t0 = Date.now();
  await p.goto(`${base}/${pag}.html`, { waitUntil: 'load' }); const carga = Date.now() - t0;
  await espera(4000);
  // fotogramas: 3 s parada y 4 s desplazando
  const fps = (ms, mueve) => p.evaluate((ms, mueve) => new Promise((ok) => {
    const d = []; let a = performance.now(); const fin = a + ms; const alto = document.documentElement.scrollHeight - innerHeight;
    const paso = (t) => { d.push(t - a); a = t; if (mueve) scrollTo(0, alto * Math.min(1, 1 - (fin - t) / ms)); if (t < fin) requestAnimationFrame(paso); else { d.shift(); d.sort((x, y) => x - y); ok({ fps: Math.round(1000 / (d.reduce((s, x) => s + x, 0) / d.length)), p95: Math.round(d[Math.floor(d.length * .95)]), peor: Math.round(d[d.length - 1]) }); } };
    requestAnimationFrame(paso);
  }), ms, mueve);
  const quieta = await fps(3000, false);
  const m0 = await p.evaluate(() => window.__largas.length);
  const baja = await fps(4000, true);
  const r = await p.evaluate(() => ({ largas: window.__largas, pinta: window.__pinta, cls: window.__cls, dom: document.querySelectorAll('*').length, lienzos: document.querySelectorAll('canvas').length }));
  const heap = (await p.metrics()).JSHeapUsedSize;
  if (p.errores.length) console.log(`✗ ${pag}: ${[...new Set(p.errores)].join(' · ')}`);
  filas.push({ pag, carga, kb: Math.round(bytes / 1024), pet, fcp: r.pinta['first-contentful-paint'], lcp: r.pinta.lcp, cls: +r.cls.toFixed(3), bloqueo: r.largas.slice(0, m0).reduce((s, x) => s + Math.max(0, x - 50), 0), largasAlBajar: r.largas.slice(m0).length, quieta, baja, dom: r.dom, lienzos: r.lienzos, mb: Math.round(heap / 1048576) });
  await p.close();
}
await b.close();
console.log(`CPU ×${freno}${movil ? ' · móvil 390' : ' · portátil 1366'}`);
console.log('página         carga   KB  pet   FCP   LCP   CLS bloqueo | parada fps/p95 | bajando fps/p95/peor largas | DOM lienzos MB');
for (const f of filas) console.log(`${f.pag.padEnd(13)} ${String(f.carga).padStart(5)} ${String(f.kb).padStart(5)} ${String(f.pet).padStart(4)} ${String(f.fcp).padStart(5)} ${String(f.lcp).padStart(5)} ${String(f.cls).padStart(5)} ${String(f.bloqueo).padStart(6)} | ${String(f.quieta.fps).padStart(3)}/${String(f.quieta.p95).padStart(3)} | ${String(f.baja.fps).padStart(3)}/${String(f.baja.p95).padStart(3)}/${String(f.baja.peor).padStart(4)} ${String(f.largasAlBajar).padStart(3)} | ${String(f.dom).padStart(5)} ${f.lienzos} ${f.mb}`);
