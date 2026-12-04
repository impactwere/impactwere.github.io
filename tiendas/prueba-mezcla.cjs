// Casos de la simulación Haiku 6 (mezcla de temas): cupones que no existen, «engordar», guisantes, principiante sin cifra,
// correo que no llega, baja del boletín y comparación de creatinas sin lácteos.
//   node tiendas/prueba-mezcla.cjs
const { execFileSync } = require('child_process'); const path = require('path');
const di = (c, m) => execFileSync('node', [path.join(__dirname, 'simular.cjs'), 'propuestas/aj7', c, m], { encoding: 'utf8' });
let n = 0, mal = 0; const caso = (c, m, re, t) => { const r = di(c, m); n++; const ok = re.test(r); if (!ok) { mal++; console.log(`✗ ${t}\n   «${m}» →\n${r.slice(0, 300)}`); } else console.log(`✓ ${t}`); };
execFileSync('node', [path.join(__dirname, 'simular.cjs'), 'propuestas/aj7', '--reiniciar']);
caso('x1', 'y si pongo BIENVENIDA10 que pasa, da error o no?', /BIENVENIDA10\* no existe/, 'cupón inventado: no existe');
caso('x1', 'el codigo AJ7-10 funciona?', /AJ7-10\* está activo/, 'cupón real: activo');
caso('x2', 'no quiero tomar nada que me haga engordar', /no engorda por sí sola/, '«que no me haga engordar»');
caso('x3', 'soy vegano, la de guisantes o arroz', /^(?![\s\S]*(Camiseta|Guantes))/, '«guisantes» no son guantes');
caso('x4', 'soy nuevo en el gym y tengo poco presupuesto', /Para empezar no necesitas mucho/, 'principiante sin cifra');
caso('x5', 'mi correo es el de siempre, pero no me llega nada', /spam/, 'el correo no llega: spam');
caso('x6', 'compara la creapure 300gr con la premium creatina creapure', /Te comparo/, 'compara dos creatinas');
caso('x6', '#cmp_lact', /Ninguna de estas es de leche/, 'creatinas: no son de leche');
caso('x7', 'hola, quiero comparar la whey isolate de GN con la premium whey de GN, cual me conviene', /Te comparo los dos[\s\S]*Premium Isolate[\s\S]*Premium Whey/, 'compara «la whey isolate de GN» con «la premium whey de GN»');
caso('x7', '#cmp_lact', /te sentará mejor \*GN Nutrition Premium Isolate/, 'botón de lactosa con esa comparación');
caso('x8', 'y el hydrobeef de 900g vs el de 1,8kg, cual es mejor', /Te comparo los dos/, 'dos tamaños del mismo producto');
caso('x8', '#cmp_kilo', /Por kilo sale mejor[\s\S]*1,8 kg/, 'por kilo, el grande');
console.log(`${n} comprobaciones · ${mal} mal`);
