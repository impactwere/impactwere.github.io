// Iconos silueta de los sectores nuevos (hoja 9): dibujados en SVG aquí y pasados a PNG blanco con fondo transparente,
// igual que los de iconos.mjs, para que la web los tiña con el color de cada plantilla.
//   node iconos-sectores.mjs        (usa el Chrome que encuentra Plantillas/_Base de los bots de citas/scripts/navegador.js)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const { buscarChrome, puppeteer: cargar } = await import(pathToFileURL(path.join(AQUI, '..', '..', 'Plantillas', '_Base de los bots de citas', 'scripts', 'navegador.js')).href);

// viewBox 0 0 24 24, relleno sólido
export const ICONOS = {
  // estética: esmalte de uñas, flor de loto
  'h09-01': '<rect x="9" y="2" width="6" height="7" rx="1.2"/><path d="M7 10.5h10a1.5 1.5 0 0 1 1.5 1.5v8a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-8A1.5 1.5 0 0 1 7 10.5z"/>',
  'h09-02': '<path d="M12 3c2 2.2 3 4.6 3 7.2 0 2.2-1.1 4.2-3 5.8-1.9-1.6-3-3.6-3-5.8C9 7.6 10 5.2 12 3z"/><path d="M2.5 9.5c3.2.2 5.9 1.6 7.6 4.3.6 1 1 2 1.2 3-3.5.4-6.6-.8-8-3.6-.6-1.2-.9-2.4-.8-3.7z"/><path d="M21.5 9.5c.1 1.3-.2 2.5-.8 3.7-1.4 2.8-4.5 4-8 3.6.2-1 .6-2 1.2-3 1.7-2.7 4.4-4.1 7.6-4.3z"/><path d="M4 19h16v2H4z"/>',
  // fisioterapia: columna vertebral, hueso
  'h09-03': '<rect x="8" y="2" width="8" height="3.2" rx="1.4"/><rect x="7.4" y="6.2" width="9.2" height="3.2" rx="1.4"/><rect x="7" y="10.4" width="10" height="3.2" rx="1.4"/><rect x="7.4" y="14.6" width="9.2" height="3.2" rx="1.4"/><path d="M9 18.8h6l-1.4 3.2h-3.2z"/>',
  'h09-04': '<path d="M6.2 3.3a2.6 2.6 0 0 1 3.9 3.3l7.3 7.3a2.6 2.6 0 1 1 3.3 3.9 2.6 2.6 0 1 1-3.9 3.3 2.6 2.6 0 0 1-.3-3.6L9.2 10.2a2.6 2.6 0 0 1-3.6-.3 2.6 2.6 0 1 1-3.3-3.9 2.6 2.6 0 1 1 3.9-2.7z"/>',
  // dental: diente, cepillo
  'h09-05': '<path d="M7.5 2.5c1.6 0 2.9.8 4.5.8s2.9-.8 4.5-.8C19.4 2.5 21 5 21 8c0 2.6-1 4.3-1.6 6.5-.6 2.4-.9 7-3 7-1.9 0-1.9-4.5-4.4-4.5S9.5 21.5 7.6 21.5c-2.1 0-2.4-4.6-3-7C4 12.3 3 10.6 3 8c0-3 1.6-5.5 4.5-5.5z"/>',
  'h09-06': '<path d="M19.6 2.6a1.4 1.4 0 0 1 2 2L9.3 16.9l-2-2z"/><path d="M6.3 15.3l2.4 2.4-2.9 2.9a2.4 2.4 0 0 1-3.4 0 2.4 2.4 0 0 1 0-3.4z"/><path d="M14 4.5l1.5 1.5-1.4 1.4-1.5-1.5zM11.6 6.9l1.5 1.5-1.4 1.4-1.5-1.5zM9.2 9.3l1.5 1.5-1.4 1.4-1.5-1.5z"/>',
  // veterinaria: huella, gato
  'h09-07': '<ellipse cx="12" cy="16" rx="5" ry="4.3"/><ellipse cx="5" cy="10.5" rx="2.2" ry="2.8"/><ellipse cx="19" cy="10.5" rx="2.2" ry="2.8"/><ellipse cx="9" cy="5.6" rx="2.2" ry="2.9"/><ellipse cx="15" cy="5.6" rx="2.2" ry="2.9"/>',
  'h09-08': '<path d="M4 3l5 4.2c1-.3 2-.4 3-.4s2 .1 3 .4L20 3l.6 8.2c.9 1.3 1.4 2.8 1.4 4.3C22 19.6 17.5 22 12 22S2 19.6 2 15.5c0-1.5.5-3 1.4-4.3z"/>',
  // clínica: cruz sanitaria, latido
  'h09-09': '<path d="M9 2.5h6v6.5h6.5v6H15v6.5H9V15H2.5V9H9z"/>',
  'h09-10': '<path d="M12 21.3 3.6 13A5.6 5.6 0 0 1 12 5.6 5.6 5.6 0 0 1 20.4 13z"/><path d="M2 12.2h5l1.6-3 2.6 6 2-4.2 1.2 1.2H22v1.8h-8.4l-.6-.6-2 4.2-2.6-6-.6 1.4H2z" fill="#fff"/>',
  // academia: birrete, libro abierto
  'h09-11': '<path d="M12 3 1 8.5 12 14l9-4.5V16h2V8.5z"/><path d="M5.5 12.5V17c0 1.9 2.9 3.5 6.5 3.5s6.5-1.6 6.5-3.5v-4.5L12 15.8z"/>',
  'h09-12': '<path d="M2 4.5c3.6-.6 6.8.1 9 1.9v14c-2.2-1.6-5.4-2.2-9-1.6z"/><path d="M22 4.5c-3.6-.6-6.8.1-9 1.9v14c2.2-1.6 5.4-2.2 9-1.6z"/>',
  // óptica: gafas, ojo
  'h09-13': '<path d="M6.5 9.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM17.5 9.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" fill-rule="evenodd"/><path d="M10 12.6c1.2-.9 2.8-.9 4 0v1.8c-1.2-.9-2.8-.9-4 0zM1.6 12.2 4 6.5l1.6.6-2.3 5.6zM22.4 12.2 20 6.5l-1.6.6 2.3 5.6z"/>',
  'h09-14': '<path d="M12 5c5 0 8.8 3.6 10.5 7-1.7 3.4-5.5 7-10.5 7S3.2 15.4 1.5 12C3.2 8.6 7 5 12 5zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" fill-rule="evenodd"/><circle cx="12" cy="12" r="2"/>',
  // taller: llave inglesa, coche
  'h09-15': '<path d="M15.5 2a6.5 6.5 0 0 0-6.1 8.7l-7 7a2.1 2.1 0 0 0 0 3l.9.9a2.1 2.1 0 0 0 3 0l7-7A6.5 6.5 0 0 0 22 8.5l-3.7 3.7-3.6-.9-.9-3.6L17.5 4a6.5 6.5 0 0 0-2-2z"/>',
  'h09-16': '<path d="M5.6 6.2A2.5 2.5 0 0 1 8 4.5h8a2.5 2.5 0 0 1 2.4 1.7L20 11a2 2 0 0 1 2 2v4.5a1 1 0 0 1-1 1h-1.5v1.5a1.5 1.5 0 0 1-3 0v-1.5h-9v1.5a1.5 1.5 0 0 1-3 0v-1.5H3a1 1 0 0 1-1-1V13a2 2 0 0 1 2-2zM8 6.5l-1.3 4h10.6L16 6.5zM6 13.2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zm12 0a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z" fill-rule="evenodd"/>',
  // escuela infantil: osito, cubos de juguete
  'h09-17': '<circle cx="5.5" cy="5.5" r="3"/><circle cx="18.5" cy="5.5" r="3"/><circle cx="12" cy="11" r="7"/><ellipse cx="12" cy="20" rx="6" ry="3.5"/>',
  'h09-18': '<rect x="2" y="12" width="9.5" height="9.5" rx="1.5"/><rect x="12.5" y="12" width="9.5" height="9.5" rx="1.5"/><rect x="7.2" y="2" width="9.5" height="9.5" rx="1.5" transform="rotate(8 12 6.7)"/>',
};

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const nav = await cargar().launch({ executablePath: buscarChrome(), headless: true });
  const p = await nav.newPage();
  await p.setViewport({ width: 128, height: 128 });
  for (const [n, d] of Object.entries(ICONOS)) {
    // blanco sobre transparente; los recortes internos (fill="#fff" en el dibujo) se vacían con una máscara
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 30 30" width="128" height="128"><defs><mask id="m"><rect x="-3" y="-3" width="30" height="30" fill="#000"/><g fill="#fff">${d.replace(/fill="#fff"/g, 'fill="#000"')}</g></mask></defs><rect x="-3" y="-3" width="30" height="30" fill="#fff" mask="url(#m)"/></svg>`;
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await p.screenshot({ path: path.join(AQUI, 'iconos', `${n}.png`), omitBackground: true, clip: { x: 0, y: 0, width: 128, height: 128 } });
  }
  await nav.close();
  // lista.json: añade los nuevos con su tema
  const lp = path.join(AQUI, 'iconos', 'lista.json');
  const lista = JSON.parse(fs.readFileSync(lp, 'utf8')).filter((x) => !x.f.startsWith('h09-'));
  for (const n of Object.keys(ICONOS)) lista.push({ f: `${n}.png`, t: 'sectores' });
  fs.writeFileSync(lp, JSON.stringify(lista));
  console.log(`${Object.keys(ICONOS).length} iconos en iconos/h09-*.png`);
}
