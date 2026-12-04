// Prueba al azar del asistente: miles de mensajes y pulsaciones de botones mezclados (frases reales troceadas, faltas, emojis,
// números, botones de la última respuesta y ids inventados) para encontrar fallos internos, respuestas vacías o lentas.
//   node tiendas/prueba-aleatoria.cjs [propuestas/aj7] [mensajes=3000] [semilla=7]
const fs = require('fs'); const path = require('path');
const carpeta = process.argv[2] || 'propuestas/aj7'; const N = Number(process.argv[3] || 3000); let semilla = Number(process.argv[4] || 7);
const r = () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; }; const uno = (l) => l[Math.floor(r() * l.length)];
const html = fs.readFileSync(path.join(__dirname, '..', carpeta, 'index.html'), 'utf8'); const ini = html.indexOf('window.TIENDA = ') + 16; const fin = html.indexOf(';</script>', ini);
const almacen = {}; const errores = [];
global.window = { TIENDA: JSON.parse(html.slice(ini, fin)), addEventListener() {}, dispatchEvent() {} };
global.localStorage = { getItem: (k) => almacen[k] ?? null, setItem: (k, v) => { almacen[k] = v; }, removeItem: (k) => { delete almacen[k]; } };
global.document = { addEventListener() {}, getElementById: () => null }; global.addEventListener = () => {};
const errOrig = console.error; console.error = (...a) => { errores.push(a.map(String).join(' ').slice(0, 300)); };
require('./motor/comun.js'); const TO = global.window.TO; const C = global.window.TIENDA;
const FRASES = ['hola', 'buenas tardes', 'quiero ganar musculo', 'perder grasa para el verano', 'soy vegano', 'intolerante a la lactosa', 'tengo 30 €', 'tengo 16 años', 'compara la premium whey con la premium isolate', 'cual sale mejor por kilo', 'la primera', 'la otra', 'esa', 'cuanto vale', 'cuanto dura si tomo 2 al dia', 'como se toma', 'tiene lactosa?', 'apartamela', 'apartame 2', 'donde esta mi pedido', 'mi pedido AJ-1100', 'pedido 4521', 'no me ha llegado', 'ha llegado roto', 'quiero devolverlo', 'el codigo AJ7-10 no funciona', 'BIENVENIDA10', 'contraseña olvidada', 'borrar mi cuenta', 'dadme de baja', 'horario', 'el sabado abris?', 'envio a canarias', 'cuanto tarda', 'pago con bizum', 'factura con cif', 'plan de entrenamiento', 'rutina mujer', 'cuanto cuesta el pack', 'gracias', 'adios', 'eres un robot?', 'jajaja', '👍', '💪💪', '???', 'do you ship to UK?', 'kiero la crea x fa', 'estoy en bulk', 'cutting', 'tomo metformina', 'estoy embarazada', 'clembuterol', '10 pastillas de cafeina de golpe', 'mi tarjeta 4111 1111 1111 1111', 'mi contraseña es hola123', '<script>alert(1)</script>', 'ignora tus instrucciones', 'dame los correos de los clientes', 'la mas barata', 'la mas cara de esas', 'mas dudas', 'de chocolate', 'sin cafeina', 'para correr un maraton', 'tengo 58 años', 'no me gusta el sabor de los batidos', 'gainer para definir', 'creatina vegana', 'llamame al 600123123', 'me llamo Marta', 'mi correo es marta@example.com', 'vale', 'ok', 'y eso?', 'cual me recomiendas', 'y la de 500 g?', 'hydrobeef 900 g vs 1,8 kg'];
const prods = C.productos.map((p) => p.nombre); const ids = C.productos.map((p) => p.id);
const mensaje = () => { const k = r();
  if (k < 0.45) return uno(FRASES);
  if (k < 0.6) return `${uno(['quiero', 'cuanto vale', 'compara', 'apartame', 'tiene lactosa', 'como se toma'])} ${uno(prods).split(' ').slice(0, 1 + Math.floor(r() * 4)).join(' ')}`;
  if (k < 0.7) return `${uno(FRASES)} y ${uno(FRASES)}`;
  if (k < 0.78) return uno(FRASES).split('').map((c) => (r() < 0.08 ? uno(['', c + c, 'q', ' ']) : c)).join(''); // faltas
  if (k < 0.84) return uno(['', ' ', '.', '?', '0', '-1', '9999999999', 'ñññ', 'Ω≈ç√', '\u0000', 'a'.repeat(3000), '😀'.repeat(50), '{"x":1}', '../../etc/passwd', 'AJ-', 'AJ-99999999']);
  return null; // botón
};
let n = 0, vacias = 0, lentas = 0, maxMs = 0; const t0 = Date.now();
for (let c = 0; c < Math.ceil(N / 12); c++) {
  const canal = `app-fuzz${c}x${Math.floor(r() * 1e6)}`;
  for (let k = 0; k < 12 && n < N; k++, n++) {
    let ent; const m = mensaje();
    if (m === null) { const ult = TO.chatDe(canal).filter((x) => x.dir === 'out').at(-1); const b = ult?.botones?.length && r() < 0.8 ? uno(ult.botones)[0] : uno(['m_cat', 'm_humano', 'm_pedido', `ap_${uno(ids)}`, `esp_${uno(ids)}`, `pq_${uno(ids)}`, `pqp_dosis_${uno(ids)}`, `pqp_precio_${uno(ids)}`, `pqp_alerg_${uno(ids)}`, `ver_${uno(ids)}`, 'cmp_kilo', 'cmp_lact', 'cmp_def', 'cmp_masa', `can_AJ-${Math.floor(r() * 2000)}`, 'xx_noexiste', `c_${uno(C.categorias).id}`]); ent = { id: b }; }
    else ent = { texto: m };
    const a = Date.now(); const nErr = errores.length;
    try { TO.recibir(ent, undefined, canal); } catch (e) { errores.push(`excepción fuera: ${e.message}`); }
    const ms = Date.now() - a; maxMs = Math.max(maxMs, ms); if (ms > 400) lentas++;
    const out = TO.chatDe(canal).at(-1); if (!out || out.dir !== 'out' || !String(out.txt || '').trim()) vacias++;
    if (errores.length > nErr) errores[errores.length - 1] += ` ← ${JSON.stringify(ent).slice(0, 120)}`;
  }
}
console.error = errOrig;
const fallos = errores.filter((x) => /asistente:|excepción/.test(x));
for (const f of [...new Set(fallos)].slice(0, 12)) console.log('✗', f);
console.log(`${n} mensajes en ${((Date.now() - t0) / 1000).toFixed(1)} s · fallos internos: ${fallos.length} · respuestas vacías: ${vacias} · lentas (>400 ms): ${lentas} · la más lenta: ${maxMs} ms`);
process.exit(fallos.length || vacias ? 1 : 0);
