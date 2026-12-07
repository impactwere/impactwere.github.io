// foco.mjs <base>: recorre cada página con Tab y apunta paradas sin foco visible, invisibles o fuera de pantalla
import { navegador, pestana, espera } from './barrido.mjs';
const base = process.argv[2];
const PAG = (process.argv[3] || 'index,servicios,plantillas,trabajos,seguridad,mantenimiento,contratar,nosotros,contacto').split(',');
const b = await navegador();
for (const pag of PAG) {
  const p = await pestana(b, { ancho: 1366, alto: 768, tactil: false });
  await p.goto(`${base}/${pag}.html`, { waitUntil: 'load' }); await espera(1500);
  const malas = new Set(); let n = 0, visto = new Set(), vueltas = 0;
  for (let k = 0; k < 140; k++) {
    await p.keyboard.press('Tab'); await espera(350);
    // el desplazamiento es suave: se mide cuando la página deja de moverse, no a mitad de camino
    for (let i = 0, antes = -1, quieta = 0; i < 16 && quieta < 3; i++) { const y = await p.evaluate(() => Math.round(scrollY)); quieta = y === antes ? quieta + 1 : 0; antes = y; await espera(130); }
    const r = await p.evaluate(() => {
      const e = document.activeElement; if (!e || e === document.body) return null;
      const s = getComputedStyle(e), c = e.getBoundingClientRect();
      const nombre = (e.getAttribute('aria-label') || e.innerText || e.value || e.title || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 30);
      const id = `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${String(e.className?.baseVal ?? e.className).split(' ')[0]} «${nombre}»`;
      const anillo = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1.5) || /rgb/.test(s.boxShadow) && s.boxShadow !== 'none';
      const oculto = c.width < 2 || c.height < 2 || s.visibility === 'hidden' || s.opacity === '0';
      const fuera = c.bottom < 0 || c.top > innerHeight || c.right < 0 || c.left > innerWidth;
      const tapado = (() => { if (oculto || fuera) return false; const t = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, c.left + c.width / 2)), Math.min(innerHeight - 2, Math.max(1, c.top + c.height / 2))); if (t && !e.contains(t) && !t.contains(e)) return (t.tagName + '.' + String(t.className).slice(0, 30)); return false && !e.contains(t) && !t.contains(e) && !t.closest('label')?.contains(e); })();
      return { id, anillo, oculto, fuera, tapado, sinNombre: !nombre && !e.querySelector('img[alt]:not([alt=""])') };
    });
    if (!r) continue; if (visto.has(r.id)) { if (++vueltas > 3) break; continue; } visto.add(r.id); n++;
    if (!r.anillo) malas.add(`sin foco visible: ${r.id}`);
    if (r.oculto) malas.add(`foco en algo invisible: ${r.id}`);
    if (r.fuera) malas.add(`foco fuera de pantalla: ${r.id}`);
    if (r.tapado) malas.add(`foco tapado por ${r.tapado}: ${r.id}`);
    if (r.sinNombre) malas.add(`sin nombre: ${r.id}`);
  }
  console.log(`${pag}: ${n} paradas${malas.size ? '\n  ' + [...malas].join('\n  ') : ' · bien'}${p.errores.length ? '\n  ERR ' + p.errores.join(' | ') : ''}`);
  await p.close();
}
await b.close();
