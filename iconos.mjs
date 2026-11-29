// Corta las hojas de iconos de ChatGPT (iconos/hojas/hoja-01.png … 4x4, negro sobre blanco) en siluetas
// blancas con fondo transparente de 160 px (iconos/h01-01.png …) y escribe iconos/lista.json para la web.
//   node iconos.mjs        (necesita ffmpeg)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const HOJAS = path.join(AQUI, 'iconos', 'hojas');
const OUT = path.join(AQUI, 'iconos');
// tema de cada hoja (el orden de PROMPT-ICONOS.md): la web tiñe cada icono con el color de su tema
const TEMAS = ['chat', 'panel', 'dinero', 'gym', 'auto', 'rest', 'pelu', 'formas'];
if (!fs.existsSync(HOJAS)) { console.log(`Crea ${HOJAS} y guarda ahí hoja-01.png, hoja-02.png…`); process.exit(1); }
const hojas = fs.readdirSync(HOJAS).filter((f) => /^hoja-\d+\.(png|jpe?g|webp)$/i.test(f)).sort();
if (!hojas.length) { console.log('No hay hojas (hoja-01.png…) en', HOJAS); process.exit(1); }
const lista = [];
for (const h of hojas) {
  const n = Number(h.match(/\d+/)[0]);
  const [w, alto] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path.join(HOJAS, h)]).toString().trim().split(',').map(Number);
  const cw = Math.floor(w / 4), ch = Math.floor(alto / 4);
  for (let i = 0; i < 16; i++) {
    const x = (i % 4) * cw, y = Math.floor(i / 4) * ch;
    const nombre = `h${String(n).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}.png`;
    // negro → opaco, blanco → transparente; el color se pone en la web
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(HOJAS, h), '-f', 'lavfi', '-i', 'color=c=white:s=160x160',
      '-filter_complex', `[0]crop=${cw}:${ch}:${x}:${y},scale=160:160,format=gray,negate,curves=all='0/0 0.25/0 0.75/1 1/1'[a];[1]format=rgba[b];[b][a]alphamerge`,
      '-frames:v', '1', path.join(OUT, nombre)]);
    lista.push({ f: nombre, t: TEMAS[n - 1] || 'formas' });
  }
  console.log(`${h}: 16 iconos`);
}
fs.writeFileSync(path.join(OUT, 'lista.json'), JSON.stringify(lista));
console.log(`${lista.length} iconos en ${OUT} · lista.json lista. Vuelve a publicar la web para que salgan.`);
