// Busca en el catálogo de una tienda (para comprobar si lo que dice el asistente es verdad).
//   node tiendas/catalogo.cjs propuestas/aj7 "creatina"      → productos cuyo nombre, marca o sabor contiene esa palabra
const fs = require('fs'); const path = require('path');
const [carpeta, q = ''] = process.argv.slice(2);
const h = fs.readFileSync(path.join(__dirname, '..', carpeta, 'index.html'), 'utf8');
const C = JSON.parse(h.slice(h.indexOf('window.TIENDA = ') + 16, h.indexOf(';</script>', h.indexOf('window.TIENDA = '))));
const n = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const l = C.productos.filter((p) => n(`${p.nombre} ${p.marca || ''} ${(p.variantes?.opciones || []).join(' ')} ${p.cat}`).includes(n(q)));
console.log(`${l.length} productos para «${q}»`);
for (const p of l.slice(0, 25)) console.log(`- ${p.id} | ${p.nombre} | ${p.marca || '-'} | ${p.precio} €${p.antes ? ` (antes ${p.antes})` : ''} | cat ${p.cat}${p.variantes ? ` | ${p.variantes.nombre}: ${p.variantes.opciones.join(', ')}` : ''}`);
console.log('Envío:', JSON.stringify(C.envio), '· Horario:', C.horarioTexto, '· Dirección:', C.direccion, '· Tel:', C.telefono);
