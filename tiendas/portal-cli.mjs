// Manejar el portal de gestión desde la consola (para simular a Chechu con un agente). El navegador guarda su estado entre llamadas
// en tiendas/.portal-cli/ (no se publica), así que lo que cambies sigue ahí en la siguiente orden.
//   node tiendas/portal-cli.mjs ver [pestaña]                 → qué hay en pantalla (texto y botones numerados)
//   node tiendas/portal-cli.mjs pulsa "<texto o nº>" [pestaña] → pulsa el botón o enlace que contiene ese texto (o el número de «ver»)
//   node tiendas/portal-cli.mjs escribe "<campo>" "<valor>" [pestaña] → escribe en el campo cuya etiqueta o texto de ayuda contiene <campo>
//   node tiendas/portal-cli.mjs elige "<campo>" "<opción>" [pestaña] → elige una opción de un desplegable
//   node tiendas/portal-cli.mjs hacer <pestaña> "pulsa:Ha llegado" "escribe:Unidades=12" "pulsa:Sumar" → varios pasos seguidos
//                                                             (las ventanas siguen abiertas entre paso y paso)
//   «pulsa» busca por texto; «#12» pulsa el botón número 12 de la lista de «ver».
//   node tiendas/portal-cli.mjs reiniciar                     → vuelve a los datos de ejemplo
// Pestañas: hoy, pedidos, planes, productos, usuarios, cifras (estadísticas), mov (actividad), seguridad.
// Variables: PORTAL_URL (por defecto http://localhost:8766/propuestas/aj7-gestion/), CHROME (ruta de Chrome).
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const AQUI = path.dirname(fileURLToPath(import.meta.url)); const PERFIL = path.join(AQUI, '.portal-cli'); fs.mkdirSync(PERFIL, { recursive: true });
const URL = process.env.PORTAL_URL || 'http://localhost:8766/propuestas/aj7-gestion/';
const [orden = 'ver', a1, a2, a3] = process.argv.slice(2); const e = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = process.env.CHROME || (await import(new globalThis.URL('../../../Hecsport/scripts/navegador.js', import.meta.url)).then((m) => m.buscarChrome()).catch(() => ''));
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: PERFIL });
const p = await b.newPage(); await p.setViewport(process.env.PORTAL_MOVIL ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1366, height: 900 }); /* PORTAL_MOVIL=1: como en un iPhone */ const errs = []; p.on('pageerror', (x) => errs.push(x.message)); p.on('dialog', (d) => { console.log(`[ventana del navegador] ${d.message()}`); d.accept(); });
await p.goto(URL, { waitUntil: 'networkidle0' }); await e(1200);
if (orden === 'reiniciar') { await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload({ waitUntil: 'networkidle0' }); await e(1000); console.log('Datos de ejemplo de nuevo.'); await b.close(); process.exit(0); }
const pest = { pulsa: a2, escribe: a3, elige: a3, ver: a1, hacer: a1 }[orden];
if (pest) { const okp = await p.evaluate((k) => { const x = document.querySelector(`#pest [data-p="${k}"]`); if (x) x.click(); return !!x; }, pest); if (!okp) console.log(`(No hay pestaña «${pest}»)`); await e(800); }
const visibles = () => p.evaluate(() => { const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const raiz = document.querySelector('dialog[open]') || document.querySelector('.pide-fondo, #pide') && [...document.querySelectorAll('.pide-fondo, #pide, [role=dialog]')].find(vis) || document.body;
  return [...raiz.querySelectorAll('button, a[href], summary, [role=tab]')].filter(vis).map((x) => (x.innerText || x.getAttribute('aria-label') || x.title || '').trim().replace(/\s+/g, ' ')).filter(Boolean); });
async function pulsa(q) {
  const n = /^#\d+$/.test(q) ? Number(q.slice(1)) : null; const lista = await visibles(); const txt = n != null ? lista[n - 1] : lista.find((x) => x.toLowerCase().includes(String(q).toLowerCase()));
  if (!txt) { console.log(`No encuentro ningún botón con «${q}». Botones: ${lista.slice(0, 60).map((x, i) => `[${i + 1}] ${x}`).join(' · ')}`); return false; }
  await p.evaluate((txt) => { const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; }; const raiz = document.querySelector('dialog[open]') || [...document.querySelectorAll('.pide-fondo, #pide, [role=dialog]')].find(vis) || document.body; const el = [...raiz.querySelectorAll('button, a[href], summary, [role=tab]')].filter(vis).find((x) => (x.innerText || x.getAttribute('aria-label') || x.title || '').trim().replace(/\s+/g, ' ') === txt); el?.scrollIntoView({ block: 'center' }); el?.click(); }, txt);
  console.log(`Pulsado: «${txt}»`); await e(900); return true;
}
async function campo(q, valor, desplegable) {
  const r = await p.evaluate((q, valor, desplegable) => { const vis = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; }; const raiz = document.querySelector('dialog[open]') || document.body; const ql = q.toLowerCase();
    const cand = [...raiz.querySelectorAll(desplegable ? 'select' : 'input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), textarea')].filter(vis);
    const et = (el) => [el.closest('label')?.innerText, el.id && document.querySelector(`label[for="${el.id}"]`)?.innerText, el.getAttribute('aria-label'), el.placeholder, el.name, el.closest('td, .campo, div')?.previousElementSibling?.innerText].filter(Boolean).join(' | ').toLowerCase();
    const el = cand.find((x) => et(x).includes(ql)); if (!el) return { ok: false, opciones: cand.map(et).slice(0, 30) };
    if (desplegable) { const o = [...el.options].find((x) => x.text.toLowerCase().includes(String(valor).toLowerCase())); if (!o) return { ok: false, opciones: [...el.options].map((x) => x.text) }; el.value = o.value; }
    else { el.focus(); el.value = valor; el.dispatchEvent(new Event('input', { bubbles: true })); }
    el.dispatchEvent(new Event('change', { bubbles: true })); el.blur?.(); return { ok: true, et: et(el).slice(0, 80) }; }, q, valor, desplegable);
  console.log(r.ok ? `Escrito en «${r.et}»: ${valor}` : `No encuentro «${q}». Hay: ${r.opciones.join(' · ')}`); await e(600);
}
if (orden === 'pulsa') await pulsa(a1);
else if (orden === 'hacer') for (const paso of process.argv.slice(4)) { const [k, ...r] = paso.split(':'); const v = r.join(':'); if (k === 'pulsa') await pulsa(v); else if (k === 'escribe' || k === 'elige') { const [c, ...val] = v.split('='); await campo(c, val.join('='), k === 'elige'); } else console.log(`Paso no entendido: ${paso} (usa pulsa:…, escribe:campo=valor o elige:campo=opción)`); }
else if (orden === 'escribe') await campo(a1, a2, false);
else if (orden === 'elige') await campo(a1, a2, true);
// lo que se ve ahora: avisos, ventana abierta o la sección, y los botones
const vista = await p.evaluate(() => { const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none'; };
  const toast = [...document.querySelectorAll('#toast, .toast')].filter(vis).map((x) => x.innerText.trim()).filter(Boolean).join(' / ');
  const dlg = document.querySelector('dialog[open]') || [...document.querySelectorAll('.pide-fondo, #pide, [role=dialog]')].find(vis);
  const sel = document.querySelector('#pest button.sel')?.innerText.trim().replace(/\s+/g, ' ');
  const txt = (dlg || document.getElementById('cont') || document.body).innerText.replace(/\n{2,}/g, '\n').trim();
  const campos = [...(dlg || document.getElementById('cont') || document.body).querySelectorAll('input:not([type=hidden]):not([type=file]), select, textarea')].filter(vis).slice(0, 40).map((x) => { const et = (x.getAttribute('aria-label') || x.closest('label')?.innerText.split('\n')[0] || x.placeholder || x.name || '').trim().slice(0, 50); const v = x.type === 'checkbox' ? (x.checked ? 'sí' : 'no') : x.tagName === 'SELECT' ? x.options[x.selectedIndex]?.text : x.value; return `${et}: ${String(v).slice(0, 60)}`; });
  return { toast, dlg: !!dlg, sel, txt, campos }; });
if (vista.toast) console.log(`[aviso en pantalla] ${vista.toast}`);
console.log(`\n=== ${vista.dlg ? 'VENTANA ABIERTA' : `Sección: ${vista.sel || '?'}`} ===\n${vista.txt.slice(0, 4500)}${vista.txt.length > 4500 ? '\n… (sigue)' : ''}`);
if (vista.campos?.length) console.log(`\n--- Campos (valor actual) ---\n${vista.campos.join('\n')}`);
const bs = await visibles(); console.log(`\n--- Botones (${bs.length}) ---\n${bs.slice(0, 70).map((x, i) => `[${i + 1}] ${x.slice(0, 60)}`).join('\n')}`);
if (process.env.PORTAL_MOVIL) { const fuera = await p.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll('#cont *, header *')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.right > W + 2 && !x.closest('.filtros, .saltos, .pest, .tabla'); }).slice(0, 8).map((x) => `${x.tagName.toLowerCase()}.${String(x.className).split(' ')[0]} «${(x.innerText || '').trim().slice(0, 40)}»`); }); if (fuera.length) console.log(`
!!! SE SALE DE LA PANTALLA DEL MÓVIL: ${fuera.join(' | ')}`); const shot = process.env.PORTAL_FOTO; if (shot) { await p.screenshot({ path: shot, type: 'jpeg', quality: 60 }); console.log(`(captura en ${shot})`); } }
if (errs.length) console.log(`\n!!! ERRORES DE LA PÁGINA: ${errs.join(' | ')}`);
await b.close();
