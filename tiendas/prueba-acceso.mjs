// Prueba del acceso al panel: pantalla de inicio de sesión, errores, entrar como invitado (solo mirar),
// iniciar sesión, mantener la sesión al recargar y salir.
//   CHROME=<chrome> node tiendas/prueba-acceso.mjs http://localhost:8766/propuestas/aj7 [carpeta de capturas]
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(path.join(execSync('npm root -g').toString().trim(), 'hyperframes', 'package.json'));
const puppeteer = require('puppeteer-core');
const [base, salida] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0, n = 0; const ok = (c, t) => { n++; if (!c) mal++; console.log(`${c ? '✓' : '✗'} ${t}`); };
const p = await b.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message)); await p.setViewport({ width: 1366, height: 860 });
await p.goto(`${base}/panel.html?acceso=1`, { waitUntil: 'networkidle2' }); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload({ waitUntil: 'networkidle2' }); await espera(500);
const foto = async (nom) => { if (salida) await p.screenshot({ path: path.join(salida, `acc-${nom}.png`) }); };
const clic = (sel) => p.$eval(sel, (e) => e.click());
const texto = (sel) => p.$eval(sel, (e) => e.innerText).catch(() => '');

ok(await p.$('#acceso'), 'al abrir el panel sale la pantalla de acceso');
ok(await p.evaluate(() => document.activeElement?.name === 'correo'), 'el cursor empieza en el correo');
await foto('1-pantalla');
await clic('#fAcceso .acc-entrar'); await espera(150);
ok(/correo y tu contraseña/.test(await texto('#accMsg')), 'sin datos dice qué falta');
await p.type('#fAcceso [name=correo]', 'chechu'); await p.type('#fAcceso [name=clave]', 'abcd1234'); await clic('#fAcceso .acc-entrar'); await espera(150);
ok(/no parece válido/.test(await texto('#accMsg')), 'un correo mal escrito se avisa');
await clic('.ver-clave'); ok(await p.$eval('#fAcceso [name=clave]', (e) => e.type) === 'text', '«Ver» enseña la contraseña'); await clic('.ver-clave');
await clic('[data-acc="olvido"]'); await espera(100);
ok(/no parece válido|Escribe tu correo/.test(await texto('#accMsg')) || /enlace/.test(await texto('#accMsg')), '«¿Has olvidado la contraseña?» responde');

// contraseña mal, anti-bots y bloqueo
const vacia = async (sel) => p.$eval(sel, (e) => { e.value = ''; });
await vacia('#fAcceso [name=correo]'); await vacia('#fAcceso [name=clave]');
await p.type('#fAcceso [name=correo]', 'chechu@aj7fitness.com');
for (let i = 1; i <= 2; i++) { await vacia('#fAcceso [name=clave]'); await p.type('#fAcceso [name=clave]', 'mal'); await clic('#fAcceso .acc-entrar'); await espera(900); }
ok(/Correo o contraseña incorrectos/.test(await texto('#accMsg')), 'contraseña mal: dice «Correo o contraseña incorrectos» (sin desvelar si la cuenta existe)');
ok(await p.$eval('#accCaptcha', (e) => e.hidden && getComputedStyle(e).display === 'none'), 'con 2 fallos todavía no pide la comprobación anti-bots (ni se ve)');
await vacia('#fAcceso [name=clave]'); await p.type('#fAcceso [name=clave]', 'mal'); await clic('#fAcceso .acc-entrar'); await espera(900);
ok(await p.$eval('#accCaptcha', (e) => !e.hidden && getComputedStyle(e).display !== 'none'), 'al 3.er fallo pide confirmar que es una persona');
ok(/quedan 2 intentos/.test(await texto('#accMsg')), 'avisa de cuántos intentos quedan');
await p.type('#fAcceso [name=clave]', 'mal'); await clic('#fAcceso .acc-entrar'); await espera(300);
ok(/confirma que eres una persona/.test(await texto('#accMsg')), 'sin la comprobación no deja intentarlo');
await foto('1b-captcha');
await clic('#accCaptcha .captcha'); await espera(1100);
ok(await p.$eval('#accCaptcha .captcha', (e) => e.getAttribute('aria-checked') === 'true'), 'la comprobación anti-bots se marca como verificada');
await clic('#fAcceso .acc-entrar'); await espera(900);
await clic('#accCaptcha .captcha'); await espera(1100);
await vacia('#fAcceso [name=clave]'); await p.type('#fAcceso [name=clave]', 'mal'); await clic('#fAcceso .acc-entrar'); await espera(900);
ok(/Bloqueado/.test(await texto('#fAcceso .acc-entrar')) && await p.$eval('#fAcceso .acc-entrar', (e) => e.disabled), 'al 5.º fallo el acceso queda bloqueado con cuenta atrás');
await foto('1c-bloqueo');
await p.reload({ waitUntil: 'networkidle2' }); await espera(400);
ok(/Bloqueado/.test(await texto('#fAcceso .acc-entrar')), 'recargar la página no quita el bloqueo');
await p.evaluate(() => localStorage.removeItem('acceso-intentos-aj7')); await p.reload({ waitUntil: 'networkidle2' }); await espera(400);

// invitado
await clic('[data-acc="invitado"]'); await espera(400);
ok(!(await p.$('#acceso')), 'como invitado entra al panel');
ok(/Invitado/.test(await texto('#usuario')) && /Solo lectura/.test(await texto('#usuario')), 'la cabecera dice «Invitado · Solo lectura»');
await clic('[data-p="productos"]'); await espera(300);
const precio0 = await p.evaluate(() => TO.C.productos[0].precio);
await clic('.adm-t [data-adm="editar"]'); await espera(300);
ok(!(await p.$('dialog.editor[open]')), 'el invitado no puede abrir el editor');
ok(await p.$('#pideAcceso.ver'), 'y se le pide iniciar sesión');
await foto('2-invitado');
await clic('[data-adm="visible"]'); await espera(200);
ok(await p.evaluate(() => !TO.C.todos.some((x) => x.oculto)), 'ni ocultar productos');
await clic('[data-p="hoy"]'); await espera(200);
const est = await p.evaluate(() => TO.E().pedidos.filter((x) => x.estado === 'pagado').length);
if (await p.$('[data-a="estado"]')) { await clic('[data-a="estado"]'); await espera(200); }
ok(await p.evaluate(() => TO.E().pedidos.filter((x) => x.estado === 'pagado').length) === est, 'ni cambiar el estado de un pedido');
ok(await p.evaluate((v) => TO.C.productos[0].precio === v, precio0), 'no ha cambiado nada');

// iniciar sesión desde el invitado
await clic('#usuario [data-acc-salir]'); await espera(300);
ok(await p.$('#acceso'), '«Iniciar sesión» vuelve a la pantalla de acceso');
await p.type('#fAcceso [name=correo]', 'chechu@aj7fitness.com'); await p.type('#fAcceso [name=clave]', 'prueba-local-1');
await clic('#fAcceso .acc-entrar'); await espera(150);
ok(/Entrando/.test(await texto('#fAcceso .acc-entrar')), 'el botón dice «Entrando…» mientras tanto');
await espera(900);
// segundo paso: el código (en la demostración se enseña en pantalla)
ok(!!(await p.$('#fCodigo')) && !!(await p.$('#acceso')), 'con correo y contraseña buenos no entra todavía: pide el código');
const codDemo = await p.$eval('#accDemo b', (e) => e.textContent.trim());
await p.type('#fCodigo [name=codigo]', codDemo === '000000' ? '000001' : '000000'); await espera(400);
ok(!!(await p.$('#acceso')) && /incorrecto/i.test(await texto('#accMsg2')), 'con un código incorrecto no entra');
await p.evaluate(() => { document.querySelector('#fCodigo [name=codigo]').value = ''; }); await p.type('#fCodigo [name=codigo]', codDemo); await espera(900);
ok(!(await p.$('#acceso')), 'con correo, contraseña y código entra');
ok(/Chechu/.test(await texto('#usuario')) && /Administrador/.test(await texto('#usuario')), 'la cabecera dice «Chechu · Administrador»');
await clic('[data-p="seguridad"]'); await espera(300);
const seg = await texto('#cont');
ok(/Pagos con tarjeta fuera de la web/.test(seg) && /Acceso al panel en dos pasos/.test(seg) && /Freno a quien abusa de la tienda/.test(seg) && /Cada cliente ve solo lo suyo/.test(seg) && !/Todo el tráfico pasa por un cortafuegos/.test(seg), 'la pestaña «Seguridad» explica cómo está protegida la tienda');
ok(/Bloqueado/.test(seg) && /Contraseña incorrecta/.test(seg) && /Invitado/.test(seg) && /Correcto/.test(seg), 'y registra los accesos: correctos, fallidos, bloqueos e invitados');
await foto('4-seguridad');
await clic('[data-p="productos"]'); await p.waitForSelector('.adm-t [data-adm="editar"]', { timeout: 10000 }); await clic('.adm-t [data-adm="editar"]'); await p.waitForSelector('dialog.editor[open]', { timeout: 10000 }).catch(() => null); // sin tiempos fijos: con el ordenador cargado fallaba
ok(await p.$('dialog.editor[open]'), 'ya puede editar productos');
await foto('3-admin');
await clic('[data-adm="cerrar"]'); await espera(200);
await p.reload({ waitUntil: 'networkidle2' }); await espera(400);
ok(!(await p.$('#acceso')) && /Chechu/.test(await texto('#usuario')), 'al recargar sigue dentro');
await clic('#usuario [data-acc-salir]'); await espera(300);
ok(await p.$('#acceso'), '«Salir» cierra la sesión');
ok(!errores.length, `sin errores de JavaScript ${errores.join(' | ')}`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); /* a veces Chrome no contesta al cerrarse */
console.log(`${n} comprobaciones · ${mal} mal`);
process.exit(mal ? 1 : 0);
