// Objetivos, perfiles y salud (simulación Haiku 2): presupuesto con €, L-carnitina, gainer para definir, sabor de los batidos,
// cuánto tarda en notarse, medicación, menores, celiaquía + lactosa, pack, creatina vegana.
//   node tiendas/prueba-objetivos.cjs
const { execFileSync } = require('child_process'); const path = require('path');
const di = (c, m) => execFileSync('node', [path.join(__dirname, 'simular.cjs'), 'propuestas/aj7', c, m], { encoding: 'utf8' });
let n = 0, mal = 0; const caso = (c, m, re, t) => { const r = di(c, m); n++; const ok = re.test(r); if (!ok) { mal++; console.log(`✗ ${t}\n   «${m}» →\n${r.slice(0, 300)}`); } else console.log(`✓ ${t}`); };
execFileSync('node', [path.join(__dirname, 'simular.cjs'), 'propuestas/aj7', '--reiniciar']);
caso('o1', 'tengo unos 30 €, que me compro para empezar', /Para empezar con 30 €[\s\S]*Creapure/, 'presupuesto con € para empezar');
caso('o2', 'quiero perder grasa, la L-carnitina funciona?', /L-carnitina\* ayuda poco/, 'L-carnitina: respuesta sincera');
caso('o2', 'y para definir, meto gainer?', /Para definir \*no\*/, 'gainer para definir: no');
caso('o3', 'no me gusta el sabor de los batidos, hay alternativa?', /barritas proteicas/, 'alternativas a los batidos (no devoluciones)');
caso('o4', 'quiero tonificar, cuanto tarda en notarse?', /creatina\* se nota en fuerza/, 'cuánto tarda en notarse (no el envío)');
caso('o5', 'tomo metformina, puedo tomar la proteina?', /lo primero es tu médico/, 'medicación por su nombre → médico');
caso('o6', 'tengo 16 años', /A menores no les recomendamos/, 'menor detectado');
caso('o6', 'y algun quemador para bajar peso?', /No 🙅 A menores \*nunca\*/, 'menor: no a quemadores');
caso('o6', 'mis padres tienen que saberlo?', /tus padres lo sepan/, 'menor: que lo sepan sus padres');
caso('o7', 'soy celiaco', /Con alergias y celiaquía/, 'celiaquía');
caso('o7', 'la whey isolate tiene lactosa?', /aislados\* \(isolate\) llevan muy poca/, 'tras celiaquía, la lactosa se explica');
caso('o8', 'cuanto cuesta el pack y que incluye', /Pack Definición\* cuesta \*90 €\*/, 'pack: precio y contenido');
caso('o9', 'la creatina es vegana?', /apta para veganos/, 'creatina vegana');
console.log(`${n} comprobaciones · ${mal} mal`);
