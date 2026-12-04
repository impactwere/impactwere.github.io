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
caso('x9', 'la premium isolate', /Premium Isolate/, 've el aislado');
caso('x9', 'si tomo 2 al día, ¿cuánto me dura el de 2kg?', /A \*2 tomas\* al día te dura unos 33 días/, '«2 al día» parte las tomas');
caso('x10', 'que creatinas teneis', /Creatinas/, 'lista de creatinas');
caso('x10', 'y la más barata?', /De esas, la más barata es \*Crealuxe/, 'la más barata de esa lista');
caso('x10', '¿y la más cara de esas?', /De esas, la más cara es/, 'la más cara de esa lista');
caso('x10', 'más dudas', /qué quieres saber de/, '«más dudas» ofrece las dudas del producto');
caso('x11', 'npro multiprobiota', /Multiprobiota/, 'producto en cápsulas');
caso('x11', '¿cuánto dura si tomo 2 al día?', /Con \*2 al día\* te duran unos \*15 días\*/, 'cápsulas: días con 2 al día');
caso('x11', 'como se toma', /no te doy una cifra a ciegas/, 'cápsulas: dosis de la etiqueta, sin inventar gramos');
caso('x12', 'Compárame la Llave Ácida de 340 g con la Creapure de 500 g, ¿cuál sale mejor por gramo?', /Te comparo los dos/, 'compara dos creatinas por tamaño');
caso('x12', 'Pues apártame los 2 botes de Creapure 500 g para recoger en tienda', /2 × Premium Creatina Creapure monohidrato 500G/, 'aparta lo que se nombra y cuántos');
caso('x13', '¿Cómo recupero la contraseña?', /contraseña olvidada/, 'recuperar la contraseña (no RecoPro)');
caso('x14', '¿La HydroBeef de 900 g es sin lactosa? Es de vacuno, ¿no?', /HydroBeef[\s\S]*no lleva lactosa/, 'lactosa de un producto concreto');
caso('x14', 'Dime solo una proteína sin lactosa de verdad', /Te diría \*GN NUTRITION HydroBeef/, 'una sola sin lactosa');
caso('x15', 'Con 20 € al mes, ¿qué me llevo?', /Con 20 € de tope/, 'presupuesto con «con 20 €»');
caso('x16', 'Gracias por todo, me ha quedado claro. Adiós!', /¡A ti/, 'despedida');
caso('x17', 'tengo 17 años y juego al futbol', /A menores no les recomendamos/, 'menor');
caso('x17', '¿Qué como para ganar músculo a mi edad?', /prefiero no recomendarte/, 'menor: no sale el consejo de creatina');
console.log(`${n} comprobaciones · ${mal} mal`);
