// Simulación masiva: cientos de pedidos aleatorios (cupones, pagos, entregas, estados, anulaciones, entradas de stock)
// y comprobación de que todo cuadra: stock por producto, totales, numeración, huellas y registro (Logs).
// Uso: CHROME=<ruta> node tiendas/prueba-estres.mjs http://localhost:8766 [n]
import { execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json')); const puppeteer = require('puppeteer-core');
const base = process.argv[2] || 'http://localhost:8766'; const N = Number(process.argv[3] || 300);
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true });
let bien = 0, mal = 0; const ok = (c, t) => { if (c) { bien++; console.log('✓', t); } else { mal++; console.log('✗', t); } };
const errores = [];
for (const tienda of ['propuestas/aj7', 'tiendas/suplementos', 'tiendas/moda']) {
  const p = await b.newPage(); p.on('pageerror', (x) => errores.push(`${tienda}: ${x.message}`));
  await p.goto(`${base}/${tienda}/`, { waitUntil: 'networkidle2' }); await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'networkidle2' });
  const r = await p.evaluate((N) => {
    const T = window.TO; const C = T.C; const E = T.E();
    let semilla = 7; const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647; const elige = (l) => l[Math.floor(rnd() * l.length)];
    const prods = C.productos.filter((p) => !p.servicio);
    const ini = Object.fromEntries(prods.map((p) => [p.id, T.stock(p.id)])); const vendido = {}; const devuelto = {}; const entra = {};
    const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
    const movIni = E.mov.length; const pedIni = E.pedidos.length; const fallosTotal = []; const pedidos = [];
    for (let i = 0; i < N; i++) {
      const disp = prods.filter((p) => T.stock(p.id) > 0); if (!disp.length) break;
      const lineas = []; const k = 1 + Math.floor(rnd() * 3);
      for (let j = 0; j < k; j++) { const pr = elige(disp); if (lineas.some((l) => l.id === pr.id)) continue; const max = T.stock(pr.id); const cant = Math.min(max, 1 + Math.floor(rnd() * 2)); if (!cant) continue; lineas.push({ id: pr.id, cant, precio: pr.precio, ...(pr.variantes ? { var: elige(pr.variantes.opciones) } : {}) }); }
      if (!lineas.length) continue;
      const cup = rnd() < 0.3 ? elige(E.cupones || [])?.codigo : undefined;
      const pago = elige(C.pagos.filter((x) => x !== 'tienda')); const envio = C.tiendaFisica && rnd() < 0.3 ? 'tienda' : 'mrw';
      const ped = T.crearPedido({ origen: rnd() < 0.5 ? 'web' : 'whatsapp', cliente: { nombre: `Cliente ${i}`, tel: `600${String(i).padStart(6, '0')}` }, lineas, envio, pago, cupon: cup, clave: `estres-${i}` });
      for (const l of lineas) add(vendido, l.id, l.cant);
      const sub = lineas.reduce((t, l) => t + l.precio * l.cant, 0) - (ped.cupon?.descuento || 0);
      const gastos = envio === 'tienda' || Math.round(sub * 100) / 100 >= C.envio.gratisDesde ? 0 : C.envio.coste;
      if (Math.abs(ped.total - (Math.round(sub * 100) / 100 + gastos)) > 0.011 || ped.gastos !== gastos) fallosTotal.push(ped.id);
      // reintento con la misma clave: no debe duplicar
      if (i % 25 === 0) { const otra = T.crearPedido({ origen: 'web', cliente: { nombre: `Cliente ${i}` }, lineas, envio, pago, clave: `estres-${i}` }); if (otra.id !== ped.id) fallosTotal.push(`dup ${ped.id}`); }
      pedidos.push(ped.id);
      const x = rnd();
      if (x < 0.12) { T.estadoPedido(ped.id, 'anulado'); for (const l of lineas) add(devuelto, l.id, l.cant); }
      else if (x < 0.7) { if (ped.estado === 'pendiente') T.estadoPedido(ped.id, 'pagado'); T.estadoPedido(ped.id, 'preparado'); if (rnd() < 0.6) { T.estadoPedido(ped.id, envio === 'tienda' ? 'listo' : 'enviado'); if (rnd() < 0.5) T.estadoPedido(ped.id, 'entregado'); } }
      if (i % 40 === 39) { const pr = elige(prods); T.entrada(pr.id, 5); add(entra, pr.id, 5); }
    }
    const descuadres = prods.filter((p) => T.stock(p.id) !== Math.max(0, ini[p.id] - (vendido[p.id] || 0) + (devuelto[p.id] || 0) + (entra[p.id] || 0))).map((p) => `${p.id}: ${T.stock(p.id)} ≠ ${ini[p.id]}-${vendido[p.id] || 0}+${devuelto[p.id] || 0}+${entra[p.id] || 0}`);
    const ctrl = T.controlPedidos ? T.controlPedidos() : { ok: true };
    const nuevos = E.pedidos.length - pedIni; const mov = E.mov.slice(0, E.mov.length - movIni);
    const ventasLog = mov.filter((m) => m.tipo === 'stock' && m.delta < 0 && /^Venta /.test(m.txt)).reduce((t, m) => t + -m.delta, 0);
    const devLog = mov.filter((m) => m.tipo === 'stock' && /^Anulado /.test(m.txt)).reduce((t, m) => t + m.delta, 0);
    const negativos = prods.filter((p) => T.stock(p.id) < 0).length;
    return { n: pedidos.length, nuevos, fallosTotal, descuadres, ctrl: { ok: ctrl.ok, huecos: ctrl.huecos?.length, dup: ctrl.duplicados?.length, alt: ctrl.alterados?.length }, ventasLog, vendidas: Object.values(vendido).reduce((a, b) => a + b, 0), devLog, devueltas: Object.values(devuelto).reduce((a, b) => a + b, 0), pedLog: mov.filter((m) => m.tipo === 'pedido').length, estLog: mov.filter((m) => m.tipo === 'estado').length, negativos, movCap: E.mov.length };
  }, N);
  ok(r.n >= 100 && r.nuevos === r.n, `${tienda}: ${r.n} pedidos creados (hasta agotar stock o ${N}), ninguno duplicado por reintento`);
  ok(!r.fallosTotal.length, `${tienda}: totales correctos (productos − cupón + envío) ${r.fallosTotal.slice(0, 3).join(' ')}`);
  ok(!r.descuadres.length, `${tienda}: stock cuadra producto a producto ${r.descuadres.slice(0, 3).join(' | ')}`);
  ok(!r.negativos, `${tienda}: ningún stock negativo`);
  ok(r.ctrl.ok && !r.ctrl.huecos && !r.ctrl.dup && !r.ctrl.alt, `${tienda}: numeración sin huecos ni duplicados y pedidos sin alterar (${JSON.stringify(r.ctrl)})`);
  ok(r.movCap >= 3000 || (r.ventasLog === r.vendidas && r.devLog === r.devueltas), `${tienda}: Logs: unidades vendidas (${r.ventasLog}/${r.vendidas}) y devueltas (${r.devLog}/${r.devueltas})`);
  ok(r.movCap >= 3000 || r.pedLog === r.n, `${tienda}: Logs: un registro por pedido (${r.pedLog}/${r.n})`);
  await p.close();
}
ok(!errores.length, `sin errores de JavaScript ${errores.slice(0, 3).join(' | ')}`);
console.log(`${bien + mal} comprobaciones · ${mal} mal`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */ process.exit(mal ? 1 : 0);
