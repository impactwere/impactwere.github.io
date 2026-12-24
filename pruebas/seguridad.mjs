// Comprobaciones de seguridad de la web (sin navegador y sin dependencias).
//   node pruebas/seguridad.mjs                      solo el código de esta carpeta
//   node pruebas/seguridad.mjs https://impactwere.com   además, la web publicada
// Mira: que cada página lleve la política de seguridad (CSP) y la protección contra marcos ajenos; que ningún script,
// hoja de estilos o importmap venga de un servidor que no sea el nuestro (las letras también van en fonts/); que no haya claves en
// ningún archivo del repositorio; que lo interno (.md, .py, .mjs…) esté en el exclude de _config.yml para no publicarse;
// y, con una dirección, que lo interno dé 404, que las páginas y security.txt respondan y que http lleve a https.
// Sale con código 1 si hay fallos.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const URL_WEB = (process.argv[2] || '').replace(/\/$/, '');
const fallos = []; const mal = (m) => fallos.push(m);
const HOSTS_PERMITIDOS = /^$/;   // ninguno: ni Google Fonts (enviaba la IP del visitante a Google; ahora van en fonts/)

// ---------- 1. páginas: CSP, marcos y recursos de fuera ----------
const paginas = [...fs.readdirSync(RAIZ).filter((f) => f.endsWith('.html')), ...fs.readdirSync(RAIZ).map((d) => `${d}/index.html`).filter((f) => { const x = path.join(RAIZ, f); return fs.existsSync(x) && fs.readFileSync(x, 'utf8').includes('<base href="/">'); })];   // también las de carpeta que comparten cabeza (tiendas/)
for (const f of paginas) {
  const h = fs.readFileSync(path.join(RAIZ, f), 'utf8');
  if (/http-equiv="refresh"/i.test(h) && h.length < 3000) continue;           // contacto.html: solo redirige
  if (!/http-equiv="Content-Security-Policy"/i.test(h)) mal(`${f}: sin la política de seguridad (CSP) de partes/cabeza.html`);
  if (/@@[A-Z]+@@/.test(h)) mal(`${f}: tiene un dato sin rellenar (@@…@@)`);
  { // CSP estricta (diciembre de 2026): solo guiones de esta web y los escritos en la página con su huella al día
    const csp = (h.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/i) || [])[1] || '';
    if (csp && !/default-src 'self'/.test(csp)) mal(`${f}: la CSP no limita por defecto a esta web (default-src 'self'): ejecuta python construir.py`);
    if (/script-src[^;]*'unsafe-(inline|eval)'/.test(csp)) mal(`${f}: la CSP deja ejecutar guiones sueltos ('unsafe-inline' o 'unsafe-eval')`);
    if (/script-src/.test(csp)) for (const m of h.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (/type="application\/(ld\+)?json"/.test(m[1])) continue;
      const huella = `'sha256-${crypto.createHash('sha256').update(m[2].replace(/\r\n/g, '\n'), 'utf8').digest('base64')}'`;
      if (!csp.includes(huella)) { mal(`${f}: un guion de la página no está en la CSP (se ha cambiado a mano): ejecuta python construir.py`); break; }
    }
  }
  if (!h.includes('window.top===window.self')) mal(`${f}: sin la protección contra marcos ajenos de partes/cabeza.html`);
  for (const m of h.matchAll(/<script\b[^>]*\bsrc="(https?:[^"]+)"/gi)) if (!HOSTS_PERMITIDOS.test(m[1])) mal(`${f}: script de fuera: ${m[1]}`);
  for (const m of h.matchAll(/<link\b[^>]*rel="(?:stylesheet|modulepreload|preload)"[^>]*href="(https?:[^"]+)"/gi)) if (!HOSTS_PERMITIDOS.test(m[1])) mal(`${f}: recurso de fuera: ${m[1]}`);
  for (const m of h.matchAll(/<script type="importmap">([\s\S]*?)<\/script>/gi)) if (/https?:\/\//.test(m[1])) mal(`${f}: el importmap carga de fuera (usa vendor/)`);
}

// ---------- 2. scripts propios: nada importado de otro servidor ----------
const listaGit = execSync('git ls-files', { cwd: RAIZ, encoding: 'utf8' }).split('\n').filter(Boolean);
for (const f of listaGit.filter((x) => /^(js|tiendas\/motor)\/.*\.js$/.test(x))) {
  const s = fs.readFileSync(path.join(RAIZ, f), 'utf8');
  if (/\bimport\s*(?:[\w{}*\s,]+from\s*)?\(?\s*['"]https?:\/\//.test(s)) mal(`${f}: importa código de otro servidor`);
}

// ---------- 2b. ninguna página (tampoco tiendas ni propuestas) carga letras de Google ----------
for (const f of listaGit.filter((x) => /\.(html|css|py)$/.test(x))) {
  const s = fs.readFileSync(path.join(RAIZ, f), 'utf8');
  if (/fonts\.googleapis\.com\/css|fonts\.gstatic\.com\/s\/|rel="preconnect" href="https:\/\/fonts\./.test(s)) mal(`${f}: carga letras de Google Fonts (sírvelas desde fonts/)`);
}

// ---------- 3. claves en el repositorio ----------
const CLAVES = /(sk-ant-[A-Za-z0-9_-]{10,}|sk_live_[A-Za-z0-9]{10,}|rk_live_|whsec_[A-Za-z0-9]{10,}|AIza[0-9A-Za-z_-]{30,}|gh[pousr]_[A-Za-z0-9]{30,}|EAA[A-Za-z0-9]{40,}|AKIA[0-9A-Z]{16}|SG\.[A-Za-z0-9_-]{20,}\.|-----BEGIN [A-Z ]*PRIVATE KEY)/;
for (const f of listaGit.filter((x) => /\.(js|mjs|cjs|html|json|md|py|txt|yml|yaml|env|sh|css)$/.test(x) && !/^vendor\/|\.min\.js$|^pruebas\/seguridad\.mjs$/.test(x))) {   // esta prueba lleva los patrones dentro
  let s; try { s = fs.readFileSync(path.join(RAIZ, f), 'utf8'); } catch { continue; }
  const m = s.match(CLAVES); if (m) mal(`${f}: parece una clave (${m[0].slice(0, 12)}…)`);
}
if (listaGit.some((x) => /(^|\/)\.env($|\.)/.test(x))) mal('hay un .env en el repositorio');

// ---------- 4. lo interno no se publica ----------
const cfg = fs.existsSync(path.join(RAIZ, '_config.yml')) ? fs.readFileSync(path.join(RAIZ, '_config.yml'), 'utf8') : '';
const excluidos = [...cfg.matchAll(/^ {2}- (.+)$/gm)].map((m) => m[1].trim());
for (const f of listaGit.filter((x) => /\.(md|py|mjs|cjs|sh)$/.test(x) && !/^(js|vendor|tiendas\/motor)\//.test(x))) {
  if (!excluidos.some((e) => f === e || f.startsWith(e.replace(/\/?$/, '/')))) mal(`${f}: es interno y se publicaría (añádelo al exclude de _config.yml)`);
}
if (!fs.existsSync(path.join(RAIZ, '.well-known', 'security.txt'))) mal('falta .well-known/security.txt');
else {
  const cad = (fs.readFileSync(path.join(RAIZ, '.well-known', 'security.txt'), 'utf8').match(/^Expires:\s*(\S+)/m) || [])[1];
  if (!cad || new Date(cad) < new Date(Date.now() + 30 * 864e5)) mal('security.txt caduca en menos de 30 días: pon una fecha nueva en Expires');
}

// ---------- 5. la web publicada ----------
if (URL_WEB) {
  const pide = async (u, opc = {}) => { try { return await fetch(u, { redirect: 'manual', ...opc }); } catch (e) { return { status: 0, error: e.message, text: async () => '' }; } };
  for (const f of ['CLAUDE.md', 'README.md', 'construir.py', 'pruebas/revisar.mjs', 'partes/cabeza.html', '.git/config']) {
    const r = await pide(`${URL_WEB}/${f}`); if (r.status !== 404) mal(`${URL_WEB}/${f}: responde ${r.status} (debería dar 404)`);
  }
  for (const f of ['', 'nosotros.html', 'servicios.html']) {
    const r = await pide(`${URL_WEB}/${f}`); const h = await r.text();
    if (r.status !== 200) mal(`${URL_WEB}/${f}: responde ${r.status}`);
    else if (!/Content-Security-Policy/.test(h)) mal(`${URL_WEB}/${f}: publicada sin CSP`);
  }
  const st = await pide(`${URL_WEB}/.well-known/security.txt`); if (st.status !== 200) mal(`${URL_WEB}/.well-known/security.txt: responde ${st.status}`);
  if (URL_WEB.startsWith('https://')) {
    const r = await pide(URL_WEB.replace('https://', 'http://') + '/');
    if (!(r.status >= 300 && r.status < 400 && /^https:/.test(r.headers.get('location') || ''))) mal('http:// no redirige a https://');
  }
}

console.log(fallos.length ? fallos.map((m) => `✗ ${m}`).join('\n') : 'Sin fallos de seguridad.');
console.log(`\n${paginas.length} páginas · ${listaGit.length} archivos revisados${URL_WEB ? ` · web: ${URL_WEB}` : ''} · ${fallos.length} fallos`);
process.exit(fallos.length ? 1 : 0);
