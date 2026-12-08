// Lenguaje real (simulación Haiku 4): inglés, abreviaturas, jerga, referencias («la primera», «cuánto vale»), charla y pedidos sin prefijo.
//   node tiendas/prueba-lenguaje.cjs
const { execFileSync } = require('child_process'); const path = require('path');
const di = (c, m) => execFileSync('node', [path.join(__dirname, 'simular.cjs'), 'propuestas/aj7', c, m], { encoding: 'utf8' });
let n = 0, mal = 0; const caso = (c, m, re, t) => { const r = di(c, m); n++; const ok = re.test(r); if (!ok) { mal++; console.log(`✗ ${t}\n   «${m}» →\n${r.slice(0, 300)}`); } else console.log(`✓ ${t}`); };
execFileSync('node', [path.join(__dirname, 'simular.cjs'), 'propuestas/aj7', '--reiniciar']);
caso('l1', 'do you ship to UK?', /only reply in Spanish[\s\S]*península/, 'inglés: envíos fuera de España');
caso('l1', 'hello, protein vanilla price?', /only reply in Spanish[\s\S]*Vainilla/i, 'inglés: proteína de vainilla');
caso('l2', 'mi pedido 4521 no me ha llegado', /No encuentro el pedido \*AJ-4521\*/, 'pedido sin el prefijo AJ-');
caso('l3', 'eres un robot?', /asistente virtual/, '¿eres un robot?');
caso('l3', 'cuentame un chiste', /mancuerna/, 'chiste');
caso('l3', 'jajaja', /¿Te ayudo con algo más\?/, 'risas');
caso('l4', 'kiero proteina k sea barata', /más económico en \*proteínas\*/, 'abreviaturas de móvil');
caso('l4', 'la primera', /^ASISTENTE:\n\*REAL Vegan Amino PLUS\*/m, '«la primera» de la lista');
caso('l4', 'cuanto vale', /\*REAL Vegan Amino PLUS\*: 35,50 €/, '«cuánto vale» lo último que se vio');
caso('l5', 'estoy en bulk, que me recomiendas', /Para ganar músculo/, 'jerga: bulk');
caso('l5', 'y para cutting?', /Para definir/, 'jerga: cutting');
caso('l6', 'q tal esta la crea', /Creatina/, 'jerga: la crea');
caso('l7', 'cuanto vale la crea y si llega mañana y si tenéis de fresa', /24-48 h[\s\S]*lo demás que me preguntas/, 'varias preguntas en un mensaje');
console.log(`${n} comprobaciones · ${mal} mal`);
