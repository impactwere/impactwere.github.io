// Habla con el asistente de una tienda desde la consola (para simular clientes sin navegador).
//   node tiendas/simular.cjs <carpeta> <cliente> "<mensaje>"     p. ej.  node tiendas/simular.cjs propuestas/aj7 ana "hola, ¿tenéis creatina?"
//   node tiendas/simular.cjs <carpeta> <cliente> "#<id>"         pulsa un botón de la última respuesta (el id sale entre corchetes)
//   node tiendas/simular.cjs <carpeta> <cliente> --estado        pedidos, avisos y lista de espera de ese cliente
//   node tiendas/simular.cjs <carpeta> --reiniciar               borra todas las conversaciones simuladas de esa tienda
// Cada cliente es una conversación aparte; el estado se guarda en tiendas/.sim/ (no se publica).
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const [carpeta, cliente, ...resto] = process.argv.slice(2);
if (!carpeta || !cliente) { console.log('Uso: node tiendas/simular.cjs <carpeta> <cliente> "<mensaje>"'); process.exit(1); }
const html = fs.readFileSync(path.join(raiz, carpeta, 'asistente.html'), 'utf8');
const ini = html.indexOf('window.TIENDA = ') + 16; const fin = html.indexOf(';</script>', ini);
const dir = path.join(__dirname, '.sim'); fs.mkdirSync(dir, { recursive: true });
const fich = path.join(dir, carpeta.replace(/[\\/]/g, '_') + '.json');
if (cliente === '--reiniciar') { fs.rmSync(fich, { force: true }); console.log('Simulación reiniciada.'); process.exit(0); }
let almacen = {}; try { almacen = JSON.parse(fs.readFileSync(fich, 'utf8')); } catch { /* primera vez */ }
global.window = { TIENDA: JSON.parse(html.slice(ini, fin)), addEventListener() {}, dispatchEvent() {} };
global.localStorage = { getItem: (k) => almacen[k] ?? null, setItem: (k, v) => { almacen[k] = v; }, removeItem: (k) => { delete almacen[k]; } };
global.document = { addEventListener() {}, getElementById: () => null };
global.addEventListener = () => {};
require('./motor/comun.js');
const TO = global.window.TO; const E = TO.E();
const texto = resto.join(' ').trim();
if (texto === '--estado') {
  const ped = E.pedidos.filter((p) => p.cliente.canal === cliente);
  console.log(JSON.stringify({ pedidos: ped.map((p) => ({ id: p.id, estado: p.estado, pago: p.pago, envio: p.envio, total: p.total, lineas: p.lineas })), espera: E.espera.filter((e) => e.canal === cliente), avisos: E.avisos.filter((a) => a.canal === cliente).map((a) => ({ tipo: a.tipo, txt: a.txt })) }, null, 1));
} else {
  const ent = texto.startsWith('#') ? { id: texto.slice(1) } : { texto };
  const accion = TO.recibir(ent, undefined, cliente);
  const r = TO.chatDe(cliente).at(-1);
  console.log('ASISTENTE:\n' + r.txt);
  if (r.botones?.length) console.log('\nBOTONES: ' + r.botones.map(([id, t]) => `[#${id}] ${t}`).join('  ·  '));
  if (accion) console.log('\n(En la web se abriría: ' + JSON.stringify(accion) + ')');
}
fs.writeFileSync(fich, JSON.stringify(almacen));
