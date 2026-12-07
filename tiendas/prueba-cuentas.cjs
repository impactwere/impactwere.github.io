// Pedidos, devoluciones y cuentas (simulación Haiku 3).
//   node tiendas/prueba-cuentas.cjs
const { execFileSync } = require('child_process'); const path = require('path');
const di = (c, m) => execFileSync('node', [path.join(__dirname, 'simular.cjs'), 'propuestas/aj7', c, m], { encoding: 'utf8' });
let n = 0, mal = 0; const caso = (c, m, re, t) => { const r = di(c, m); n++; const ok = re.test(r); if (!ok) { mal++; console.log(`✗ ${t}\n   «${m}» →\n${r.slice(0, 300)}`); } else console.log(`✓ ${t}`); };
execFileSync('node', [path.join(__dirname, 'simular.cjs'), 'propuestas/aj7', '--reiniciar']);
caso('k1', 'olvidé la contraseña, cómo la recupero?', /¿Olvidaste la contraseña?/, 'contraseña olvidada (no RecoPro)');
caso('k2', 'quiero borrar mi cuenta y todos mis datos, lo que dice la ley', /Borrar mi cuenta[\s\S]*info@aj7fitness\.com/, 'borrar cuenta y datos (RGPD)');
caso('k3', 'quiero cambiar el correo de mi cuenta', /Mi cuenta › Mis datos/, 'cambiar el correo');
caso('k4', 'me ha llegado roto el bote, estaba abierto', /Haz una foto del paquete/, 'llegó roto (no el horario)');
caso('k5', 'me equivoqué de sabor, quería vainilla y pedí chocolate', /14 días desde que lo recibes/, 'se equivocó de sabor');
caso('k6', 'y dadme de baja de los correos', /desmarca «Quiero recibir ofertas/, 'baja de los correos');
caso('k7', 'los 14 días cuentan desde que pido o desde que llega?', /desde que recibes el pedido/, 'desde cuándo cuentan los 14 días');
caso('k8', 'el pedido me llegó con un bote menos, qué hago', /Haz una foto del paquete/, 'falta un bote');
caso('k9', 'si no me gusta el plan me devolvéis el dinero?', /Los planes los prepara el equipo/, 'devolución de un plan');
caso('k10', 'quiero crear una cuenta, cómo lo hago?', /Créala en un momento/, 'crear una cuenta');
console.log(`${n} comprobaciones · ${mal} mal`);
