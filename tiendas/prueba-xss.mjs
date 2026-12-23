// Inyección de código (XSS): se mete HTML/JS malicioso por todas las entradas de texto y se comprueba que no se ejecuta.
// Uso: CHROME=<ruta> node tiendas/prueba-xss.mjs http://localhost:8766
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const base = process.argv[2] || 'http://localhost:8766';
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true });
let bien = 0, mal = 0; const ok = (c, t) => { if (c) { bien++; console.log('✓', t); } else { mal++; console.log('✗', t); } };
const e = (ms) => new Promise((r) => setTimeout(r, ms));
const ATAQUES = ['<img src=x onerror="window.__pwn=1">', '"><svg onload="window.__pwn=1">', '<script>window.__pwn=1</script>', 'javascript:window.__pwn=1', '*<img src=x onerror="window.__pwn=1">*', 'https://x.com/"onmouseover="window.__pwn=1'];
const t = await b.newPage(); const dialogos = []; t.on('dialog', (d) => { dialogos.push(d.message()); d.dismiss(); });
await t.goto(`${base}/propuestas/aj7/`, { waitUntil: 'networkidle2' }); await t.evaluate(() => localStorage.clear()); await t.reload({ waitUntil: 'networkidle2' }); await e(400);
// 1) chat de la tienda
for (const a of ATAQUES) await t.evaluate((a) => window.TO.recibir({ texto: a }, undefined, 'web'), a);
await t.evaluate(() => document.getElementById('chatBtn').click()); await e(500);
ok(!(await t.evaluate(() => window.__pwn)), 'chat de la tienda: el código metido en un mensaje no se ejecuta');
ok(!(await t.evaluate(() => document.querySelector('#chatCuerpo img[src="x"], #chatCuerpo svg[onload], #chatCuerpo script'))), 'chat de la tienda: no se crean etiquetas a partir del texto del cliente');
ok(!(await t.evaluate(() => [...document.querySelectorAll('#chatCuerpo a')].some((a) => /^javascript:/i.test(a.getAttribute('href')) || a.hasAttribute('onmouseover')))), 'chat de la tienda: ningún enlace con javascript: ni atributos inyectados');
// 2) buscador y datos del pedido
await t.evaluate((a) => { const i = document.getElementById('busca'); i.value = a; i.closest('form')?.requestSubmit?.(); }, ATAQUES[0]); await e(400);
const ped = await t.evaluate((a, d) => window.TO.crearPedido({ origen: 'web', cliente: { nombre: a, tel: a, email: 'x@x.es', direccion: d }, lineas: [{ id: 'p399', cant: 1, precio: 34.9, var: d }], envio: 'mrw', pago: 'tarjeta' }).id, ATAQUES[1], ATAQUES[0]);
ok(!(await t.evaluate(() => window.__pwn)), 'buscador: el código metido en la búsqueda no se ejecuta');
// 3) portal: pedido con nombre malicioso, chat y producto editado con código
const g = await b.newPage(); g.on('dialog', (d) => { dialogos.push(d.message()); d.dismiss(); });
await g.goto(`${base}/propuestas/aj7-gestion/`, { waitUntil: 'networkidle2' }); await e(600);
for (const k of ['hoy', 'pedidos', 'mov', 'atencion']) { await g.evaluate((k) => document.querySelector(`#pest [data-p="${k}"]`)?.click(), k); await e(350); }
await g.evaluate(() => document.querySelector('#pest [data-p="pedidos"]').click()); await e(300);
await g.evaluate(() => document.querySelectorAll('#cont details.ped-res').forEach((d) => { d.open = true; })); await e(200);
ok(!(await g.evaluate(() => window.__pwn)), `portal: el nombre de cliente malicioso del pedido ${ped} no se ejecuta en Hoy, Pedidos, Logs ni Atención`);
await g.evaluate(() => { const T = window.TO; T.guardarProducto({ id: 'p399', nombre: 'Creatina <img src=x onerror="window.__pwn=1">', detalle: '<script>window.__pwn=1</script>' }); }); await e(400);
await g.evaluate(() => document.querySelector('#pest [data-p="productos"]').click()); await e(400);
ok(!(await g.evaluate(() => window.__pwn)), 'portal: un producto con código en el nombre no se ejecuta en la lista');
await t.reload({ waitUntil: 'networkidle2' }); await e(500);
await t.evaluate(() => { location.hash = 'p=p399'; }); await e(700);
ok(!(await t.evaluate(() => window.__pwn)), 'tienda: el producto con código en el nombre y la descripción no se ejecuta en la ficha');
await t.evaluate(() => window.TO.recibir({ texto: 'creatina' }, undefined, 'web')); await t.evaluate(() => document.getElementById('chatBtn').click()); await e(500);
ok(!(await t.evaluate(() => window.__pwn)), 'asistente: al nombrar ese producto en el chat tampoco se ejecuta');
ok(!dialogos.length, `no se ha abierto ninguna ventana inesperada ${dialogos.join(' | ')}`);
console.log(`${bien + mal} comprobaciones · ${mal} mal`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(mal ? 1 : 0);
