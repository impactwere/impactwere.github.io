// Comparaciones del asistente (simulación Haiku 1): varios productos nombrados, preguntas sobre la última comparación, gainer, sin lactosa.
//   node tiendas/prueba-comparar.cjs
const { execFileSync } = require('child_process'); const path = require('path');
const di = (c, m) => execFileSync('node', [path.join(__dirname, 'simular.cjs'), 'propuestas/aj7', c, m], { encoding: 'utf8' });
let n = 0, mal = 0; const caso = (c, m, re, t) => { const r = di(c, m); n++; const ok = re.test(r); if (!ok) { mal++; console.log(`✗ ${t}\n   «${m}» →\n${r.slice(0, 400)}`); } else console.log(`✓ ${t}`); };
execFileSync('node', [path.join(__dirname, 'simular.cjs'), 'propuestas/aj7', '--reiniciar']);
caso('c1', 'compara la premium whey con la premium isolate', /Premium Whey[\s\S]*Premium Isolate[\s\S]*Por kilo sale mejor \*GN Nutrition Premium Whey/, 'compara dos productos nombrados');
caso('c1', 'cual sale mejor por kilo entre las dos', /Por kilo sale mejor \*GN Nutrition Premium Whey[\s\S]*28,45/, 'por kilo entre las dos');
caso('c1', 'y cual tiene mas sabores', /Las dos tienen \*8 sabores\*/, 'empate de sabores');
caso('c1', 'dame la ficha de la mas barata', /^ASISTENTE:\n\*GN Nutrition Premium Whey 100% 2kg\*\n56,90/m, 'ficha de la más barata');
caso('c2', 'compara la real vegan amino con la iso american y la whey magnum', /REAL Vegan[\s\S]*ISO American[\s\S]*Whey Magnum/, 'compara tres');
caso('c2', 'y la que es vegana cual era', /La vegana es \*REAL Vegan Amino PLUS\*/, 'la vegana de la comparación');
caso('c2', 'cual me sale mejor por proteina por euro', /proteína por euro[\s\S]*1\. /i, 'ranking de proteína por euro');
caso('c3', 'comparame la creapure de 300gr con la premium creatina creapure', /Creapure – Neutra 300gr[\s\S]*Premium Creatina Creapure/, 'creatinas por nombre');
caso('c3', 'cuanto dura el bote de 300gr', /300gr AN\*: 25,00[\s\S]*tomas/, 'el bote de 300 g');
caso('c4', 'hola quiero ganar masa, ¿y el gainer?, ¿engorda mucho?', /Un \*gainer\*[\s\S]*Los que tenemos/, 'el gainer: qué es y si engorda');
caso('c5', 'soy intolerante a la lactosa, que proteina me recomiendas', /^(?![\s\S]*Sport Drink)[\s\S]*REAL Vegan/, 'sin lactosa sin bebida isotónica');
console.log(`${n} comprobaciones · ${mal} mal`);
