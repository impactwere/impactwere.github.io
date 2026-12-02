// Graba un recorrido de una tienda (portada, compra, asistente y panel) con rótulos y cursor.
//   CHROME=<chrome> node tiendas/video.mjs http://localhost:8766/propuestas/aj7 salida.webm
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json'));
const puppeteer = require('puppeteer-core');
const [base, salida] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true, args: ['--window-size=1280,720', '--hide-scrollbars'] });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function prepara() {
  await p.evaluate(() => {
    if (document.getElementById('v-rot')) return;
    const st = document.createElement('style');
    st.textContent = `#v-rot{position:fixed;left:28px;bottom:28px;z-index:9999;max-width:70%;padding:14px 20px;border-radius:14px;background:rgba(10,10,14,.92);color:#fff;font:800 24px/1.2 system-ui,sans-serif;box-shadow:0 18px 40px -16px #000;opacity:0;transform:translateY(12px);transition:opacity .35s,transform .35s}#v-rot.ver{opacity:1;transform:none}#v-rot small{display:block;font-size:14px;font-weight:600;color:#9db8ff;margin-bottom:3px;letter-spacing:.02em}
      #v-cur{position:fixed;left:0;top:0;z-index:10000;width:22px;height:22px;pointer-events:none;transition:transform .7s cubic-bezier(.22,1,.36,1)}#v-cur svg{filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}
      #v-cur.pulsa::after{content:"";position:absolute;left:-12px;top:-12px;width:36px;height:36px;border-radius:50%;border:3px solid #5b8cff;animation:vp .45s ease-out forwards}@keyframes vp{from{transform:scale(.4);opacity:1}to{transform:scale(1.3);opacity:0}}
      .aviso-demo{display:none!important}#chatBtn{bottom:96px!important}body:not(:has(.area-demo)) #chat{bottom:160px!important;height:min(520px,calc(100dvh - 180px))!important}`;
    document.head.appendChild(st);
    const r = document.createElement('div'); r.id = 'v-rot'; document.body.appendChild(r);
    const c = document.createElement('div'); c.id = 'v-cur'; c.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 2l15 9-6.500 1.500L9 20z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>'; c.style.transform = 'translate(640px,400px)'; document.body.appendChild(c);
  });
}
const rotulo = (t, sub = '') => p.evaluate((t2, s2) => { const r = document.getElementById('v-rot'); r.classList.remove('ver'); setTimeout(() => { r.innerHTML = (s2 ? `<small>${s2}</small>` : '') + t2; r.classList.add('ver'); }, 180); }, t, sub);
async function clic(sel, pausa = 700, indice = 0) {
  const pos = await p.evaluate((s, i) => { const el = [...document.querySelectorAll(s)].filter((x) => x.offsetParent !== null || x.getClientRects().length)[i]; if (!el) return null; el.scrollIntoView({ block: 'center', behavior: 'instant' in window ? 'instant' : 'auto' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel, indice);
  if (!pos) { console.log('no encuentro', sel); return; }
  await p.evaluate((x, y) => { document.getElementById('v-cur').style.transform = `translate(${x}px,${y}px)`; }, pos.x, pos.y);
  await espera(780);
  await p.evaluate(() => { const c = document.getElementById('v-cur'); c.classList.remove('pulsa'); void c.offsetWidth; c.classList.add('pulsa'); });
  await p.evaluate((s, i) => [...document.querySelectorAll(s)].filter((x) => x.offsetParent !== null || x.getClientRects().length)[i].click(), sel, indice);
  await espera(pausa);
}
const baja = (y, ms = 1100) => p.evaluate((y2, d) => new Promise((ok) => { const y0 = scrollY; const t0 = performance.now(); const paso = (t) => { const k = Math.min(1, (t - t0) / d); const e2 = 1 - Math.pow(1 - k, 3); scrollTo(0, y0 + (y2 - y0) * e2); if (k < 1) requestAnimationFrame(paso); else ok(); }; requestAnimationFrame(paso); }), y, ms);
const escribe = async (sel, t) => { await p.focus(sel); for (const ch of t) { await p.keyboard.type(ch); await espera(38); } };

await p.goto(`${base}/`, { waitUntil: 'networkidle2', timeout: 60000 });
await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'networkidle2' }); await prepara(); await espera(600);
const rec = await p.screencast({ path: salida });
await rotulo('La tienda online, renovada', 'AJ7 FITNESS · PROPUESTA DE IMPACTWERE'); await espera(3000);
await rotulo('Categorías, ofertas y novedades'); await baja(620); await espera(1500); await baja(1250, 1300); await espera(1700);
await rotulo('Compra por objetivo'); await baja(560, 900); await clic('[data-obj="musculo"]', 1900);
await rotulo('Ficha con sabores reales y stock al día'); await clic('#grid .prod:not(.agotado) [data-ver]', 2300);
await clic('.vars label span', 600, 1); await clic('.ficha [data-add]', 1800);
await rotulo('Carrito: te dice cuánto falta para el envío gratis'); await espera(2600);
await rotulo('Compra en tres pasos'); await clic('[data-comprar]', 900); await clic('[data-ejemplo]', 1300); await clic('#fDatos .btn', 1300); await clic('#fEnvio .btn', 1200);
await rotulo('Tarjeta, Bizum, PayPal, contra reembolso o transferencia'); await espera(2300);
await clic('#fPago [name=legal]', 500); await clic('#fPago .btn', 1100);
await rotulo('Pasarela segura del banco (aquí, en modo prueba)'); await espera(1800); await clic('[data-pagar]', 2300);
await rotulo('Pedido confirmado y stock descontado'); await espera(2600);
await clic('[data-cierra-modal]', 500, 1);
await rotulo('Asistente de WhatsApp dentro de la web'); await clic('#chatBtn', 1200);
await escribe('#chatTexto', 'Quiero ganar músculo, ¿qué me recomiendas?'); await p.keyboard.press('Enter'); await espera(2800);
await escribe('#chatTexto', '¿Cómo va mi pedido?'); await p.keyboard.press('Enter'); await espera(2800);
await rotulo('Y por dentro: el WhatsApp del cliente y el panel, a la vez'); await espera(1300);
await p.goto(`${base}/asistente.html`, { waitUntil: 'networkidle2' }); await prepara(); await rotulo('A la izquierda escribe el cliente; a la derecha, la tienda', 'ASISTENTE DE WHATSAPP + PANEL'); await espera(2800);
await escribe('#texto', '¿Tenéis creatina Creapure?'); await p.keyboard.press('Enter'); await espera(2400);
await rotulo('Aparta el producto y el pedido entra solo en el panel', 'ASISTENTE DE WHATSAPP + PANEL'); await clic('#chat .bts button', 2800, 1);
await rotulo('Con temas de salud no recomienda: avisa al equipo', 'ASISTENTE DE WHATSAPP + PANEL'); await clic('[data-canal-demo="nuevo"]', 900);
await escribe('#texto', 'Estoy embarazada, ¿puedo tomar creatina?'); await p.keyboard.press('Enter'); await espera(2600);
await rotulo('El equipo contesta desde el panel y le llega al cliente', 'ASISTENTE DE WHATSAPP + PANEL'); await clic('[data-p="atencion"]', 1500);
await escribe('#resp', 'Hola, soy Chechu. Te llamo y lo vemos.'); await p.keyboard.press('Enter'); await espera(2600);
await rotulo('Chechu gestiona sus productos: precios, fotos, sabores y rebajas', 'GESTIÓN DE PRODUCTOS'); await clic('[data-p="productos"]', 2000);
await clic('[data-adm="editar"]', 1700, 0);
await rotulo('Rebaja en un toque, con vista previa de cómo se verá', 'GESTIÓN DE PRODUCTOS'); await clic('#fProd [data-rapida="20"]', 2200);
await rotulo('Al guardar, la tienda y el asistente ya lo usan', 'GESTIÓN DE PRODUCTOS'); await clic('#fProd button[type=submit]', 2200);
await rotulo('Rebajas por categoría o marca, de golpe', 'GESTIÓN DE PRODUCTOS'); await clic('[data-adm="rebajas"]', 2600);
await rotulo('Stock con mínimos y aviso de reposición', 'PANEL DE LA TIENDA'); await clic('[data-p="stock"]', 2600);
await rotulo('Pedidos de la web y de WhatsApp, juntos', 'PANEL DE LA TIENDA'); await clic('[data-p="pedidos"]', 2400);
await rotulo('Ventas, lo más vendido y cómo pagan', 'PANEL DE LA TIENDA'); await clic('[data-p="cifras"]', 3200);
await rotulo('Tienda, asistente y stock, todo conectado', 'IMPACTWERE · impactwere.github.io'); await espera(3000);
await rec.stop(); await b.close();
console.log('grabado', salida);
