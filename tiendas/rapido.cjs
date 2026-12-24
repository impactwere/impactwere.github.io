// Acelera las baterías del asistente: cada pregunta de simular.cjs se contesta aquí mismo en vez de abrir otro Node (en Windows, hasta 3 s por pregunta).
// Se hace lo mismo que en un proceso nuevo: se vuelven a leer la tienda, el motor y la memoria del disco (tiendas/.sim).
//   node -r ./tiendas/rapido.cjs tiendas/prueba-asistente.cjs
const cp = require('child_process'), path = require('path'), sim = path.join(__dirname, 'simular.cjs'), motor = path.join(__dirname, 'motor', 'comun.js'), real = cp.execFileSync;
const FIN = Symbol('fin');
cp.execFileSync = (prog, args = [], op) => {
  if (!/^node(\.exe)?$/.test(path.basename(prog)) || path.resolve(args[0] || '') !== sim) return real(prog, args, op);
  const argv = process.argv, sale = process.exit, dice = console.log; let texto = '', codigo = 0;
  process.argv = [argv[0], sim, ...args.slice(1)]; process.exit = (c = 0) => { codigo = c; throw FIN; }; console.log = (...x) => { texto += `${x.join(' ')}\n`; };
  try { for (const f of [sim, motor]) delete require.cache[f]; for (const k of ['window', 'localStorage', 'document', 'addEventListener']) delete global[k]; require(sim); } catch (e) { if (e !== FIN) throw e; } finally { process.argv = argv; process.exit = sale; console.log = dice; }
  if (codigo) throw Object.assign(new Error(texto), { status: codigo });
  return op?.encoding ? texto : Buffer.from(texto);
};
