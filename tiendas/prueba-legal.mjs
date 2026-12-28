// Prueba de lo legal y la confidencialidad: cookies con consentimiento real, mapa bloqueado hasta aceptar, páginas
// legales, desistimiento de 14 días, aviso de complementos, boletín con casilla, invitado sin datos personales y
// derechos RGPD (descargar y borrar los datos de un cliente).
//   CHROME=<chrome> node tiendas/prueba-legal.mjs http://localhost:8766/propuestas/aj7 [carpeta de capturas]
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json'));
const puppeteer = require('puppeteer-core');
const [base, salida] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0, n = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const errores = [];
const t = await b.newPage(); t.on('pageerror', (e) => errores.push('tienda: ' + e.message)); await t.setViewport({ width: 1366, height: 860 });
const mapsPedidos = []; t.on('request', (r) => { if (/google\.com\/maps/.test(r.url())) mapsPedidos.push(r.url()); });
await t.goto(`${base}/`, { waitUntil: 'networkidle2' }); await t.evaluate(() => localStorage.clear()); await t.reload({ waitUntil: 'networkidle2' }); await espera(400);
mapsPedidos.length = 0; await t.reload({ waitUntil: 'networkidle2' }); await espera(400);
const foto = async (pg, nom) => { if (salida) await pg.screenshot({ path: path.join(salida, `leg-${nom}.png`) }); };
const clic = (pg, sel) => pg.$eval(sel, (e) => e.click());
const txt = (pg, sel) => pg.$eval(sel, (e) => e.innerText).catch(() => '');

// ---- cookies
ok(await t.$('#avisoCookies'), 'al entrar sale el aviso de cookies');
ok((await t.$$eval('#avisoCookies .ck-bt button', (l) => l.map((x) => x.textContent))).join('|') === 'Rechazar opcionales|Configurar|Aceptar todas', 'con Rechazar, Configurar y Aceptar al mismo nivel');
ok(!mapsPedidos.length && await t.$eval('#tienda iframe', (f) => !f.getAttribute('src')), 'sin consentimiento, el mapa de Google no se carga');
await foto(t, '1-cookies');
await clic(t, '[data-cookies="rechazar"]'); await espera(200);
ok(!(await t.$('#avisoCookies')) && await t.$('.mapa-aviso'), 'al rechazar se cierra el aviso y el mapa queda como botón');
await t.reload({ waitUntil: 'networkidle2' }); await espera(300);
ok(!(await t.$('#avisoCookies')), 'la elección se recuerda al volver');
await clic(t, '[data-cookies-mapa]'); await espera(800);
ok(await t.$eval('#tienda iframe', (f) => /google\.com\/maps/.test(f.src)), '«Ver el mapa» lo carga (y cuenta como aceptar)');
await clic(t, 'footer [data-cookies-config]'); await espera(200);
ok(await t.$('#cfgCookies[open]'), 'desde el pie se puede volver a configurar');
await t.$eval('#cfgCookies [name=mapas]', (e) => { e.checked = false; }); await clic(t, '#cfgCookies [value=guardar]'); await espera(200);
ok(await t.evaluate(() => JSON.parse(localStorage.getItem('cookies-aj7')).mapas === false), 'y retirar el consentimiento');

// ---- pie y páginas legales
const enlaces = await t.$$eval('footer a', (l) => l.map((a) => a.getAttribute('href')));
for (const pag of ['aviso-legal.html', 'privacidad.html', 'cookies.html', 'condiciones.html', 'desistimiento.html']) ok(enlaces.some((h) => h?.startsWith(pag)), `el pie enlaza ${pag}`);
const lg = await b.newPage(); lg.on('pageerror', (e) => errores.push('legal: ' + e.message));
const leer = async (pag) => { await lg.goto(`${base}/${pag}`, { waitUntil: 'networkidle2' }); return txt(lg, 'main'); };
ok(/LSSI/.test(await leer('aviso-legal.html')), 'aviso legal con los datos que pide la LSSI');
const priv = await leer('privacidad.html');
ok(/Agencia Española de Protección de Datos/.test(priv) && /PCI DSS/.test(priv) && /72 horas/.test(priv) && /portabilidad/.test(priv), 'privacidad: base legal, encargados, PCI DSS, brechas en 72 h y derechos');
const cond = await leer('condiciones.html');
ok(/14 días naturales/.test(cond) && /3 años/.test(cond) && /desprecintado/.test(cond), 'condiciones: 14 días de desistimiento, excepción de precintados y 3 años de garantía');
ok(/Programa de puntos/.test(cond) && /uno por pedido/.test(cond) && /no se pueden cambiar por dinero/.test(cond), 'condiciones: reglas del programa de puntos');
ok(/dieta variada y equilibrada|dieta equilibrada/.test(cond), 'y el aviso legal de los complementos alimenticios');
await foto(lg, '2-condiciones');
await leer('desistimiento.html'); await clic(lg, '#fDesist .lg-btn'); await espera(150);
ok(!(await lg.$eval('#desErr', (e) => e.hidden)), 'el formulario de desistimiento dice qué falta');
await lg.type('#fDesist [name=productos]', 'Creatina Creapure 300 g, sin abrir'); await lg.type('#fDesist [name=pedido]', 'AJ-1050');
await lg.type('#fDesist [name=nombre]', 'Ana Prueba'); await lg.type('#fDesist [name=correo]', 'ana@correo.es');
ok(!(await lg.$('#fDesist [name=priv]')) && /privacidad\.html/.test(await lg.$eval('#fDesist .lg-nota', (e) => e.innerHTML)), 'sin casilla de privacidad (base legal: obligación legal, no consentimiento) y con el aviso que enlaza a la privacidad');
await clic(lg, '#fDesist .lg-btn'); await espera(200);
ok(/Desistimiento confirmado|desistimiento ya escrito/.test(await txt(lg, '#desOk')), 'y con todo relleno lo envía (con servidor) o deja el correo ya escrito (sin servidor)');
await foto(lg, '3-desistimiento');

// ---- tienda: aviso de complementos, casillas
await t.evaluate(() => { const p = TO.C.productos.find((x) => x.cat === 'creatinas'); const z = document.createElement('button'); z.dataset.ver = p.id; z.hidden = true; document.body.append(z); z.click(); z.remove(); }); await espera(400);
ok(/Complemento alimenticio/.test(await txt(t, '.ficha')), 'la ficha de un suplemento lleva el aviso legal de complemento alimenticio');
await t.evaluate(() => document.querySelector('#modal [data-cerrar]')?.click()); await espera(200);
await t.evaluate(() => { const p = TO.C.productos.find((x) => x.cat === 'ropa'); const z = document.createElement('button'); z.dataset.ver = p.id; z.hidden = true; document.body.append(z); z.click(); z.remove(); }); await espera(400);
ok(!/Complemento alimenticio/.test(await txt(t, '.ficha')), 'la ropa no');
await t.evaluate(() => document.querySelector('#modal [data-cerrar]')?.click()); await espera(200);
if (await t.$('#fBoletin')) ok(await t.$eval('#fBoletin [name=consiente]', (e) => e.required && !e.checked), 'el boletín pide marcar la casilla (sin marcar de serie)');
const resp = await t.evaluate(() => { TO.recibir({ texto: 'quiero que borreis mis datos' }, undefined, 'web'); const a = TO.chatDe('web').at(-1).txt; TO.recibir({ texto: 'puedo devolver la creatina?' }, undefined, 'web'); return [a, TO.chatDe('web').at(-1).txt]; });
ok(/info@aj7fitness.com/.test(resp[0]), 'el asistente atiende peticiones de borrar datos');
ok(/14 días/.test(resp[1]), 'y da el plazo legal de devolución (14 días)');

// ---- panel: invitado sin datos personales; administrador con derechos RGPD
const g = await b.newPage(); await g.evaluateOnNewDocument(() => sessionStorage.setItem('acceso-panel-aj7', JSON.stringify({ nombre: 'Invitado', rol: 'invitado' })));
await g.goto(`${base}/panel.html?acceso=1#p=pedidos`, { waitUntil: 'networkidle2' }); await espera(300);
const filas = await txt(g, '#cont');
ok(/•••/.test(filas) && !/Laura Gómez/.test(filas), 'el invitado ve los nombres de clientes ocultos');
ok(!(await g.$('[data-p="atencion"]')), 'el portal ya no tiene pestaña de conversaciones (el asistente funciona solo)');
const a = await b.newPage(); a.on('pageerror', (e) => errores.push('panel: ' + e.message)); await a.evaluateOnNewDocument(() => sessionStorage.setItem('acceso-panel-aj7', JSON.stringify({ nombre: 'Chechu', correo: 'chechu@aj7fitness.com', rol: 'admin' })));
await a.goto(`${base}/panel.html?acceso=1#p=usuarios`, { waitUntil: 'networkidle2' }); await espera(300);
await a.evaluateOnNewDocument(() => {});
await a.evaluate(() => { window.__descargas = 0; const o = URL.createObjectURL; URL.createObjectURL = (x) => { window.__descargas++; return o(x); }; });
await a.$eval('#qRgpd', (e) => { e.value = 'Laura'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await espera(300);
ok(/Laura Gómez/.test(await txt(a, '#cont')), 'buscar un cliente por nombre');
await foto(a, '4-rgpd');
await clic(a, '[data-rgpd="exporta"]'); await espera(200);
ok(await a.evaluate(() => window.__descargas) === 1, '«Descargar sus datos» genera el archivo');
await clic(a, '[data-rgpd="borra"]'); await espera(100);
ok(/Seguro/.test(await txt(a, '[data-rgpd="borra"]')), '«Borrar» pide confirmación');
await clic(a, '[data-rgpd="borra"]'); await espera(300);
const quedan = await a.evaluate(() => TO.E().pedidos.filter((p) => p.cliente.nombre === 'Laura Gómez'));
ok(quedan.some((p) => p.cliente.bloqueado) && quedan.filter((p) => p.cliente.bloqueado).every((p) => !p.cliente.tel && !p.cliente.email && !p.cliente.dir), 'borrar quita teléfono, correo y dirección de sus pedidos (se conservan bloqueados para la contabilidad)');
await clic(a, '[data-p="pedidos"]'); await espera(300); if (await a.$('[data-fped="todos"]')) { await clic(a, '[data-fped="todos"]'); await espera(300); } // sus pedidos ya están entregados: se ven en «Todos»
await a.waitForFunction(() => /Datos borrados \(RGPD\)/.test(document.getElementById('cont').innerText), { timeout: 8000 }).catch(() => {});
ok(/Datos borrados \(RGPD\)/.test(await txt(a, '#cont')), 'en Pedidos ya sale «Datos borrados (RGPD)»');
await clic(a, '[data-p="mov"]'); await espera(300);
ok(/Borró datos de un cliente/.test(await a.$eval('#cont', (x) => x.textContent)), 'y queda registrado quién lo hizo');
ok(!errores.length, `sin errores de JavaScript ${errores.join(' | ')}`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */
console.log(`${n} comprobaciones · ${mal} mal`);
process.exit(mal ? 1 : 0);
