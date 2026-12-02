// Simulación grande del asistente de AJ7: que encuentre los productos (con faltas, por marca, sabor, precio,
// objetivo), resuelva las dudas y, por WhatsApp, comparta el enlace a la web que abre justo eso.
//   node tiendas/prueba-busqueda.cjs            (todo)
//   node tiendas/prueba-busqueda.cjs -v         (enseña también las respuestas buenas)
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(raiz, 'propuestas/aj7/asistente.html'), 'utf8');
const ini = html.indexOf('window.TIENDA = ') + 16; const fin = html.indexOf(';</script>', ini);
const almacen = {};
global.window = { TIENDA: JSON.parse(html.slice(ini, fin)), addEventListener() {}, dispatchEvent() {} };
global.localStorage = { getItem: (k) => almacen[k] ?? null, setItem: (k, v) => { almacen[k] = v; }, removeItem: (k) => { delete almacen[k]; } };
global.document = { addEventListener() {}, getElementById: () => null };
global.addEventListener = () => {};
require('./motor/comun.js');
const TO = global.window.TO;
const verbose = process.argv.includes('-v');
let n = 0, mal = 0, cli = 0;
const LINK = /https:\/\/impactwere\.github\.io\/propuestas\/aj7\/#/;
const NOSE = /no lo sé contestar/;
function habla(canal, texto) {
  const ent = texto.startsWith('#') ? { id: texto.slice(1) } : { texto };
  const accion = TO.recibir(ent, undefined, canal); const r = TO.chatDe(canal).at(-1);
  return { txt: r.txt + (r.botones?.length ? `\n[${r.botones.map(([i, t]) => `${i}:${t}`).join(' | ')}]` : ''), accion };
}
function conversacion(nombre, pasos, canal) {
  const c = canal || `wa-${++cli}`; habla(c, 'hola');
  for (const [texto, si, no] of pasos) {
    const { txt, accion } = habla(c, texto); n++;
    const ok = (!si || si.test(txt)) && (!no || !no.test(txt));
    if (!ok) mal++;
    if (!ok || verbose) console.log(`${ok ? '✓' : '✗'} [${nombre}] «${texto}»\n   ${txt.replace(/\n/g, '\n   ').slice(0, 500)}${accion ? `\n   (web: ${JSON.stringify(accion)})` : ''}\n`);
  }
}
const una = (nombre, texto, si, no) => conversacion(nombre, [[texto, si, no]]);

// 1) productos por su nombre (y el enlace a la web por WhatsApp)
una('nombre', '¿Tenéis creatina Creapure?', /Creapure/);
una('nombre', 'cuanto cuesta la iso prime cfm', /ISO Prime/i);
una('nombre', 'precio del monster gainer', /Monster Gainer/i);
una('nombre', 'el ashwagandha de vitobest', /Ashwagandha/i);
una('nombre', 'teneis melatonina?', /Melatonina/i);
una('nombre', 'quiero la l carnitina en viales', /L-Carnitina 3000/i);
una('nombre', 'busco beta alanina', /Beta.?Alani|Betalanine/i);
una('nombre', 'teneis omega 3?', /Omega/i);
una('nombre', 'magnesio bisglicinato', /Magnes/i);
una('nombre', 'vitamina d3', /Vitamin\w* D/i);
una('nombre', 'algo de colageno', /Coll?ag|Colág/i);
una('nombre', 'electrolitos o sales para correr', /SALTS|Sport Drink|isot|sales/i);
una('nombre', 'geles de energia para la carrera', /SIS|Gel/i);
una('nombre', 'barritas de proteina', /Barrita/i);
una('nombre', 'crema de cacahuete', /Peanut|cacahuete/i);
una('nombre', 'salsas sin azucar', /Sauzero|salsa/i);
una('nombre', 'teneis guantes para el gym', /Guantes/i);
una('nombre', 'un cinturon de levantamiento', /Cintur/i);
una('nombre', 'quiero un shaker', /Shaker/i);
una('nombre', 'la camiseta one more rep', /ONE MORE REP/i);
una('nombre', 'diet shake', /Diet Shake/i);
una('nombre', 'whey magnum', /Whey Magnum/i);
una('enlace', 'cuanto vale la creatina creapure de 300', LINK);
// 2) con faltas de ortografía
una('faltas', 'teneis creatna?', /creatina/i);
una('faltas', 'busco protena whey', /Whey|prote/i, NOSE);
una('faltas', 'teneis ashwaganda', /Ashwagandha/i);
una('faltas', 'glutamin de amix', /Glutamina/i);
una('faltas', 'algo con melatonia', /Melatonina/i);
una('faltas', 'productos de vitobes', /Vitobest/i);
una('faltas', 'un gainner barato', /gainer/i, NOSE);
una('faltas', 'como puedo buscar objetos de SAUCERO', /Sauzero/);
una('faltas', 'teneis protiena de chocomonkey?', /Choco monkey/i);
una('faltas', 'cretina creapur', /Creapure/i);
una('faltas', 'quiero ganr musculo', /músculo/i);
una('faltas', 'algo para adelgasar', /definir|déficit/i);
// 3) por marca
una('marca', 'que teneis de amix', /Amix|AMIX/);
una('marca', 'algo de life pro', /Life ?Pro/i);
una('marca', 'productos io genix', /IO ?Genix|Genix/i);
una('marca', 'la whey de gn', /GN Nutrition/i);
una('marca', 'teneis cosas de american nutrition', /American Nutrition/i);
// 4) por sabor
una('sabor', 'whey sabor fresa', /[Ff]resa/);
una('sabor', 'proteina de chocolate blanco', /[Cc]hocolate [Bb]lanco/);
una('sabor', 'pre entreno sabor cola', /[Cc]ola/);
una('sabor', 'creatina de limon', /[Ll]im[oó]n/);
una('sabor', 'quiero proteina de choco monkey', /Choco monkey/i);
// 5) por precio y ofertas
una('precio', 'proteina por menos de 40 euros', /hasta 40/);
una('precio', 'pre entreno entre 20 y 30 euros', /entre 20/);
una('precio', 'la creatina mas barata', /económic/);
una('precio', 'accesorios por menos de 10 euros', /hasta 10/);
una('precio', 'proteinas en oferta', /oferta/i);
una('precio', 'que ofertas teneis', /oferta/i);
una('precio', 'tengo 30 euros para un regalo', /30 €|encaja/);
// 6) por objetivo
una('objetivo', 'quiero ganar masa muscular', /ganar músculo/i);
una('objetivo', 'para definir que me recomiendas', /definir/i);
una('objetivo', 'algo para dormir mejor', /descans|dormir|Melatonina|cuidarte/i);
una('objetivo', 'que me recomiendas para bajar peso', /definir|déficit/i);
una('objetivo', 'que me darias para ganar peso', /músculo|Gainer/i);
una('objetivo', 'algo para rendir mas en el gym', /rendir|pre-entreno/i);
una('objetivo', 'Comer fit', /comer|plan/i, NOSE);
// 7) dudas frecuentes
una('dudas', 'cuanto tarda el envio', /24|48/);
una('dudas', 'el envio es gratis?', /29,90|gratis/i);
una('dudas', 'puedo pagar con bizum', /Bizum/);
una('dudas', 'puedo devolver un producto', /14|devol/i);
una('dudas', 'a que hora abris', /10:00|17:00/);
una('dudas', 'donde estais', /Alto Tajo/);
una('dudas', 'puedo recogerlo en la tienda', /recog|tienda/i);
una('dudas', 'teneis rutinas personalizadas', /[Rr]utina/);
una('dudas', 'cuanto cuesta la asesoria', /56/);
una('dudas', 'teneis codigos de descuento', /código|descuento/i);
una('dudas', 'para que sirve la creatina', /creatina/i, NOSE);
una('dudas', 'que diferencia hay entre gainer y proteina', /[Gg]ainer/);
// 8) salud: nunca vende, deriva al médico
una('salud', 'tengo 16 años puedo tomar creatina', /menor|médico/i, /€/);
una('salud', 'soy diabetico, puedo tomar proteina?', /médico/i);
una('salud', 'estoy embarazada, puedo tomar pre entreno', /médico/i, /€/);
// 9) lo que no hay
una('no hay', 'teneis optimum gold standard', /no lo veo|no tengo/i);
una('no hay', 'vendeis mancuernas', /no lo veo|no tengo/i);
// 10) conversaciones de varios pasos
conversacion('pasos', [
  ['teneis la whey de gn', /GN Nutrition/i],
  ['de que sabores la teneis', /sabor/i, NOSE],
  ['apartamela para recoger', /Apartado|aparto|Cuál/i]]);
conversacion('pasos', [
  ['quiero proteina de choco monkey', /Choco monkey/i],
  ['#webbusca', LINK]]);
conversacion('pasos', [
  ['que me recomiendas para ganar musculo', /músculo/i],
  ['#webobj_musculo', LINK]]);
conversacion('pasos', [
  ['buscaba una crema de arroz de sabor de chocolate', /[Cc]rema de arroz/],
  ['cuanto cuesta', /11,00/]]);
// 10b) casos que salieron en la simulación de clientes
una('reales', 'quiero empezar en el gym, que me pillo primero?', /músculo/i, NOSE);
una('reales', 'ciclo indoor, que me tomo durante la clase', /rendir/i, /agotado/);
una('reales', 'quiero algo para las articulaciones', /Collagen|colágeno/i);
una('reales', 'teneis cafeina en pastillas', /Cafeína Vitobest/, /médico/);
una('reales', 'tomo pastillas para la tension, puedo tomar pre entreno', /médico/, /€/);
una('reales', 'cual es mejor la whey o la isolate', /ISO \(aislado\)/);
una('reales', 'batido para sustituir la cena', /Diet Shake/);
una('reales', 'hay stock de la isolate de gn?', /Premium Isolate/, /Premium Whey/);
una('reales', 'os puedo llamar?', /949 028 282/);
una('reales', 'tengo calambres en las piernas', /SALTS|Magnes/i);
una('reales', 'quiero dormir mejor', /Melatonina|descans/i);
una('reales', 'la proteina de fresa mas barata', /más barato/);
una('reales', 'algo de biotech', /BioTech USA/);
una('reales', 'teneis la isoprime', /ISO Prime/i);
una('reales', 'glutamina', /Glutamina/);
conversacion('reales', [['quiero el yeep pump', /Yeep Pump/], ['lo quiero en tienda el viernes', /Apartado/]]);
conversacion('reales', [['me dais la whey matrix', /WHEY Matrix/i], ['de que sabores', /Chocolate/], ['chocolate', /Perfecto.*Chocolate/]]);
// 11) en la web (canal «web») no se pegan enlaces: la página se mueve sola
conversacion('web', [['¿Tenéis creatina Creapure?', /Creapure/, LINK]], 'web');

console.log(`${n} comprobaciones · ${mal} mal`);
process.exit(mal ? 1 : 0);
