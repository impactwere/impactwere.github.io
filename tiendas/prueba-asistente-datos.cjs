// El asistente con la información nutricional y las dudas frecuentes (5-12-2026): calidad-precio, más proteína, menos azúcar,
// cafeína, cacito, raciones, calorías; dudas de creatina, proteína, aminos, omega 3, magnesio…; listas que marcan todos los
// productos en la tienda; y que nunca promete llamadas ni pasa al equipo cuando no entiende.
//   node tiendas/prueba-asistente-datos.cjs
const { execFileSync } = require('child_process'); const path = require('path');
const sim = path.join(__dirname, 'simular.cjs'); const di = (c, m) => execFileSync('node', [sim, 'propuestas/aj7', c, m], { encoding: 'utf8' });
execFileSync('node', [sim, 'propuestas/aj7', '--reiniciar']);
let n = 0, mal = 0;
const caso = (c, m, si, no, t) => { const r = di(c, m); n++; const ok = si.test(r) && (!no || !no.test(r)); if (!ok) { mal++; console.log(`✗ ${t || m}\n   ${r.replace(/\n/g, '\n   ').slice(0, 360)}\n`); } else console.log(`✓ ${t || m}`); };
const LLAMA = /te llaman|te llamamos|déjame un teléfono|dejas un teléfono|persona del equipo|m_humano/;
caso('d1', 'cual es la mejor proteina relacion cantidad/precio', /por cada 100 g de proteína[\s\S]*"marca":\["p/, LLAMA, 'calidad-precio: € por 100 g de proteína y marca todas en la tienda');
caso('d2', 'que proteina sale mas barata por kilo', /por cada 100 g de proteína/, LLAMA, 'más barata por kilo («kilos» tras el corrector)');
caso('d3', 'tienes alguna proteina que sea sin lactosa?', /"marca":\["p157"/, /m_humano/, 'sin lactosa: lleva a la primera y marca todas, sin «hablar con nosotros»');
caso('d4', 'que proteina tiene mas proteina', /94 g\* de proteína por 100 g/, LLAMA, 'la que más proteína lleva');
caso('d4b', 'y teneis mas proteinas vegetales?', /Vegan|vegan/, /Las que más proteína llevan/, '«más proteínas vegetales» no es «la que más proteína tiene»');
caso('d5', 'que proteina tiene menos azucar', /menos azúcar[\s\S]*0,2 g/, LLAMA, 'la de menos azúcar');
caso('d6', 'que pre entreno tiene mas cafeina', /296 mg/, /450 mg/, 'más cafeína (solo cafeína, no la mezcla de energía)');
caso('d7', 'que gainer tiene mas calorias', /380 kcal/, LLAMA, 'el gainer con más calorías');
caso('d8', 'cuanto es un cacito de la whey matrix', /1 cacito = 30 g/, null, 'cuánto pesa el cacito');
caso('d9', 'cuantas calorias tiene la iso de american nutrition', /109 kcal/, null, 'calorías de un producto');
caso('d10', 'cuantas raciones trae el iso american nutrition', /66 raciones/, null, 'raciones del envase');
caso('d11', 'que es lo mas vendido', /Lo que más se lleva[\s\S]*Premium Isolate/, null, 'lo más vendido (destacados)');
caso('d12', 'que creatinas teneis', /Creatinas/); caso('d12', 'pero cual es la mejor para mi', /monohidrato[\s\S]*Creapure/, LLAMA, '«¿cuál es la mejor?» tras una lista de creatinas');
caso('d13', 'cuando tomo la creatina antes o despues de entrenar', /todos los días/, /Rego/, 'cuándo tomar la creatina');
caso('d14', 'la creatina hace caer el pelo', /No hay pruebas/, null, 'creatina y pelo');
caso('d15', 'cuanta proteina necesito al dia', /1,6–2,2 g/, null, 'proteína al día sin peso');
caso('d16', 'que es la caseina', /se digiere despacio/i, null, 'qué es la caseína');
caso('d17', 'por que pica la beta alanina', /hormigueo/, null, 'por qué pica');
caso('d18', 'para que sirve el omega 3', /corazón/, null, 'omega 3');
caso('d19', 'puedo mezclar proteina y creatina', /se pueden mezclar/, null, 'mezclar proteína y creatina');
caso('d20', 'puedo tomar pre entreno por la noche', /sin cafeína/, null, 'pre por la noche');
caso('d21', 'que proteina es mejor para mujeres', /la misma para hombres y mujeres/, null, 'proteína para mujeres');
caso('d22', 'busco algo para entrenar con mi perro en marte', /No he entendido bien[\s\S]*di_/, LLAMA, 'si no entiende: lo dice y propone mensajes, sin pasar al equipo');
caso('d23', '¿Tenéis precio por cantidad? soy entrenador', /packs/, LLAMA, 'precio por cantidad sin prometer llamadas');
caso('d24', 'tienes pre entreno sin cafeina', /Quantum/, LLAMA, 'pre sin cafeína sin «te atiende una persona»');
console.log(`${n} comprobaciones · ${mal} mal`); process.exit(mal ? 1 : 0);
