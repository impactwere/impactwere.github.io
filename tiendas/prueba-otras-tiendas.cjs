// El motor es el mismo para todas las tiendas: aquí se comprueba que el asistente de cada tienda de ejemplo habla de la suya.
// Ninguna respuesta puede llevar un dato que falta («undefined»), nombrar a AJ7 ni, si no vende suplementos, hablar de ellos por su cuenta.
//   node tiendas/prueba-otras-tiendas.cjs [--ver]        (medio minuto; --ver enseña todas las respuestas)
const fs = require('fs'), path = require('path');
const ver = process.argv.includes('--ver');
const FRASES = ['hola', '¿qué puedes hacer?', '¿quién eres?', '¿eres un robot?', 'asdf qwer zxcv', '¿me lo podéis pintar de marciano?', 'no me ha llegado y quiero que me lo cambien', 'mi pedido está roto y quiero devolverlo',
  'tengo un problema con el paquete, me falta una cosa', 'como va mi pedido', '¿dónde está el pedido XX-1042?', 'quiero cancelar mi pedido', 'hablar con una persona', 'quiero poner una reclamación', 'que me llamen',
  '¿cuál es vuestro teléfono?', '¿tenéis correo?', '¿tenéis instagram?', '¿dónde estáis?', '¿qué horario tenéis?', '¿cuánto tarda el envío?', '¿cuánto cuesta el envío?', '¿hacéis envíos a canarias?', '¿cómo puedo pagar?', '¿se puede pagar con bizum?',
  'el cupón VERANO20 no funciona', 'tengo el código NAVIDAD24', '¿tenéis algún descuento?', '¿puedo devolverlo?', '¿qué garantía tiene?', 'quiero una factura', 'quiero que borréis mis datos', 'no me llega el código de acceso',
  '¿va a llover mañana?', 'cuéntame un chiste', 'jajaja', 'eres tonto', 'gracias', '¿qué me recomiendas?', 'lo más barato', 'lo más vendido', 'algo para regalar', '¿tenéis muestras?', 'quiero dos', '¿tenéis tarjetas regalo?',
  '¿tenéis lavadoras?', '¿vendéis al por mayor?', '¿estáis contratando?', 'soy menor de edad, ¿puedo comprar?', '¿es seguro comprar aquí?', 'do you ship to france?', 'https://bit.ly/abc123', '¿tenéis tienda física?', 'aparta uno para recoger', '¿cuándo vuelve a haber stock?',
  'avísame cuando haya', '¿tenéis novedades?', 'quiero darme de baja del boletín', 'busco algo para entrenar con mi perro en marte', '¿por qué es tan caro?', '¿es de buena calidad?', '¿de dónde viene?', 'ok', 'no', 'sí', '???', '👍'];
let mal = 0, n = 0;
for (const t of ['moda', 'perfumeria', 'alimentacion', 'suplementos']) {
  const html = fs.readFileSync(path.join(__dirname, t, 'index.html'), 'utf8'), ini = html.indexOf('window.TIENDA = ') + 16, C = JSON.parse(html.slice(ini, html.indexOf(';</script>', ini)));
  const almacen = {}, motor = require.resolve('./motor/comun.js');
  global.window = { TIENDA: C, addEventListener() {}, dispatchEvent() {} }; global.document = { addEventListener() {}, getElementById: () => null }; global.addEventListener = () => {};
  global.localStorage = { getItem: (k) => almacen[k] ?? null, setItem: (k, v) => { almacen[k] = v; }, removeItem: (k) => { delete almacen[k]; } };
  delete require.cache[motor]; require(motor); const TO = global.window.TO;
  const malo = [/undefined|\bnull\b|NaN|\[object|\*\*/, /AJ7|Chechu/i]; if (t !== 'suplementos') malo.push(/suplement|prote[ií]na|creatina|pre-?entreno|mancuerna|según tu objetivo|qué tomar/i);
  const pregunta = (texto, canal) => {
    TO.recibir({ texto }, undefined, canal); const r = TO.chatDe(canal).at(-1), todo = `${r.txt}\n${(r.botones || []).map((b) => b[1]).join(' · ')}`; n++;
    if (ver) console.log(`[${t}] «${texto}» → ${todo.replace(/\n/g, ' / ').slice(0, 260)}`);
    for (const x of malo) if (x.test(todo) && !x.test(texto)) { mal++; console.log(`✗ [${t}] «${texto}» → ${todo.match(new RegExp(`.{0,70}(${x.source}).{0,70}`, x.flags))[0]}`); break; }
  };
  FRASES.forEach((f, i) => pregunta(f, `suelta-${i}`));            // cada una, como primera pregunta de un cliente nuevo
  FRASES.forEach((f) => pregunta(f, 'seguido'));                   // y todas seguidas, en una misma conversación
  C.productos.forEach((p, i) => { pregunta(`¿tenéis ${p.nombre}?`, `prod-${i}`); pregunta('¿y cuánto cuesta el envío?', `prod-${i}`); });
  // lo que el propio chat propone pulsar tiene que saber contestarlo
  const propone = new Set(C.bot.sugerencias); for (const f of ['asdf qwer zxcv', 'tengo un problema con el paquete, me falta una cosa']) { TO.recibir({ texto: f }, undefined, 'propone'); for (const [, b] of TO.chatDe('propone').at(-1).botones || []) if (b !== 'Ver productos') propone.add(b); }
  [...propone].forEach((f, i) => { TO.recibir({ texto: f }, undefined, `boton-${i}`); const r = TO.chatDe(`boton-${i}`).at(-1).txt; n++; if (ver) console.log(`[${t}] botón «${f}» → ${r.replace(/\n/g, ' / ').slice(0, 260)}`); if (/No he entendido|no lo veo en nuestro/.test(r)) { mal++; console.log(`✗ [${t}] propone «${f}» y no sabe contestarlo`); } });
  // el saludo de la web, que no pasa por el asistente: lo escribe tienda.js
  n++; if (!C.bot.ayuda) { mal++; console.log(`✗ [${t}] falta «ayuda» en su asistente (crear.py): el saludo del chat no dice en qué ayuda`); }
}
console.log(`${n} comprobaciones · ${mal} mal`); process.exit(mal ? 1 : 0);
