/* Acceso al panel: inicio de sesión del equipo o entrada como invitado (solo mirar), con las protecciones del
   panel real: mensaje de error que no dice si la cuenta existe, comprobación anti-bots tras varios fallos,
   bloqueo temporal tras 5 intentos y registro de accesos (pestaña «Seguridad»).
   Simulado en el navegador: en la versión real lo comprueba el servidor y la contraseña nunca se guarda aquí.
   En esta demostración entra cualquier correo con una contraseña fuerte (10 caracteres o más, con letras y números); otra cuenta como fallo. */
(() => {
  const C = window.TIENDA;
  const SIN = C.sinLogin && !/[?&]acceso=1\b/.test(location.search); // portal sin contraseña: quien entra es del equipo
  const CLAVE = `acceso-panel-${C.id}`; const INT = `acceso-intentos-${C.id}`; const LOG = `accesos-${C.id}`;
  const MAX = 5; const CAPTCHA_DESDE = 3; const BLOQUEO = 5 * 60e3;
  const leer = (k, s = localStorage) => { try { return JSON.parse(s.getItem(k)); } catch { return null; } };
  let ses = SIN ? { nombre: 'Equipo', rol: 'admin' } : (leer(CLAVE, sessionStorage) || leer(CLAVE));
  // Sesión viva: mientras alguien usa el portal se apunta la hora en el equipo. Una pestaña nueva la continúa si hace menos de 20 minutos;
  // si no (se cerró el navegador y se vuelve más tarde), la sesión del servidor se cierra de verdad y hay que entrar otra vez.
  const KVIVA = `${CLAVE}-viva`; const VIVA_MAX = 20 * 60e3; const marcaViva = () => { try { if (ses && !SIN) localStorage.setItem(KVIVA, JSON.stringify({ ses, ts: Date.now() })); } catch { /* nada */ } };
  if (!ses && !SIN) { const v = leer(KVIVA); if (v?.ses && Date.now() - v.ts < VIVA_MAX) { ses = v.ses; try { sessionStorage.setItem(CLAVE, JSON.stringify(ses)); } catch { /* nada */ } } }
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nombreDe = (correo) => { const n = correo.split('@')[0].split(/[._-]/)[0]; return n.charAt(0).toUpperCase() + n.slice(1); };
  const logo = C.logo ? `<img src="${esc(C.logo)}" alt="">` : esc(C.marcaCorta || C.nombre);
  const fuerte = (c) => c.length >= 10 && /[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(c) && /\d/.test(c); // política: 10+ caracteres, letras y números
  const intentos = () => leer(INT) || { fallos: 0, hasta: 0 };
  const guardaInt = (x) => localStorage.setItem(INT, JSON.stringify(x));
  const dispositivo = () => { const u = navigator.userAgent; return `${/Mobile|Android|iPhone/.test(u) ? 'Móvil' : 'Ordenador'} · ${/Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'Navegador'}`; };
  function registra(correo, resultado) {
    if (!['ok', 'fallo', 'bloqueado', 'invitado', 'copia-restaura'].includes(resultado)) window.TO?.cuentaLog?.(`Portal: ${(RES[resultado] || [resultado])[0].toLowerCase()}`, { correo, disp: dispositivo() }); /* con servidor, lo que hace el portal queda en el servidor; las entradas las apunta él */
    if (window.TO?.servidor?.().api) { localStorage.removeItem(LOG); return; } /* con servidor, los accesos están en el servidor: en este equipo no se queda la lista de correos de quien entra */
    const l = leer(LOG) || semillaLog(); l.unshift({ ts: Date.now(), correo, resultado, disp: dispositivo() }); localStorage.setItem(LOG, JSON.stringify(l.slice(0, 40)));
  }
  // con servidor, «Accesos al panel» sale de lo que apunta el servidor (todas las personas y equipos), nunca de ejemplos
  function accesosServidor() {
    return (window.TO.E().mov || []).filter((m) => /^Portal:/.test(m.txt || '')).sort((a, b) => b.ts - a.ts).map((m) => ({ ts: m.ts, correo: m.correo || m.quien || '—', disp: m.disp || '', resultado: /fallido/.test(m.txt) ? 'fallo' : /bloquead/i.test(m.txt) ? 'bloqueado' : /invitado/.test(m.txt) ? 'invitado' : /^Portal: entra/.test(m.txt) ? 'ok' : m.txt.replace(/^Portal:\s*/, '').replace(/^./, (c) => c.toUpperCase()) }));
  }
  function semillaLog() { // accesos de ejemplo de los últimos días
    const h = Date.now(); const d = 864e5; const c = C.email || 'gestion@tienda.example'; // «.example» no puede ser de nadie
    return [{ ts: h - 3 * 36e5, correo: c, resultado: 'ok', disp: 'Ordenador · Chrome' }, { ts: h - d - 2 * 36e5, correo: c, resultado: 'ok', disp: 'Móvil · Safari' },
      { ts: h - d - 5 * 36e5, correo: 'admin@admin.com', resultado: 'bloqueado', disp: 'Bot automático · bloqueado por exceso de intentos' }, { ts: h - 2 * d, correo: c, resultado: 'fallo', disp: 'Móvil · Safari' }, { ts: h - 2 * d + 6e4, correo: c, resultado: 'ok', disp: 'Móvil · Safari' }];
  }

  // ---------------------------------------------------------------- pantalla de acceso
  let reloj = null;
  function pantalla() {
    const SRV = !!window.TO?.servidor?.().api; // con servidor: la contraseña del portal la comprueba el servidor (AJ7_GESTOR_CLAVE)
    const d = document.createElement('div'); d.id = 'acceso'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'accTit');
    d.innerHTML = `<div class="acc-caja">
      <div class="acc-logo">${logo}</div>
      <h1 id="accTit">Panel de ${esc(C.nombre)}</h1>
      <p class="acc-sub">Entra para gestionar pedidos, productos, stock${C.contactoWhatsapp ? ' y las consultas del asistente' : ' y la atención por WhatsApp'}. Entrar tiene dos pasos: tu correo y tu contraseña, y después un código que te llega por correo.</p>
      <form id="fAcceso" novalidate>
        <label class="campo">${SRV ? 'Tu correo' : 'Correo'}<input name="correo" type="email" autocomplete="username" inputmode="email" placeholder="tu@correo.com" required></label>
        <label class="campo">Contraseña<span class="con-ver"><input name="clave" type="password" autocomplete="current-password" placeholder="${SRV ? 'Tu contraseña del portal' : '10+ caracteres, letras y números'}" required><button type="button" class="ver-clave" aria-label="Mostrar la contraseña" aria-pressed="false">Ver</button></span></label>
        <input class="trampa" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="acc-fila"><label class="recuerda"><input type="checkbox" name="recordar"><span>Recordarme en este equipo</span></label><button type="button" class="enl-acc" data-acc="olvido">¿Has olvidado la contraseña?</button></div>
        <div class="captcha-c" id="accCaptcha" hidden><button type="button" class="captcha" role="checkbox" aria-checked="false" data-acc="captcha"><i></i><span>Confirmo que soy una persona</span></button><small>Protección anti-bots</small></div>
        <p class="acc-msg" id="accMsg" role="alert" hidden></p>
        <button class="p acc-entrar" type="submit">Entrar</button>
      </form>
      <div class="acc-inv"${SRV ? ' hidden' : ''}><div class="acc-o"><span>o</span></div>
      <button class="acc-invitado" data-acc="invitado">Continuar como invitado</button>
      <p class="acc-nota">${SRV ? 'Modo de prueba: como invitado entras con acceso completo. Con la tienda en marcha, cada persona entrará con su usuario y contraseña.' : 'Como invitado puedes ver el panel, pero no cambiar nada.'}</p></div>
      <p class="acc-seg">🔒 Conexión cifrada · acceso protegido contra intentos automáticos</p>
    </div>`;
    document.body.append(d); document.body.classList.add('con-acceso');
    if (SRV) Promise.all([window.TO.modoPrueba(), window.TO.dosPasos()]).then(([si, dos]) => { if (si && !dos) d.querySelector('.acc-inv').hidden = false; }); // con dos pasos no hay invitado // el botón de invitado solo existe en el servidor de pruebas
    const f = d.querySelector('#fAcceso'); setTimeout(() => f.correo.focus(), 50);
    const msg = (t, tipo = 'error') => { const m = d.querySelector('#accMsg'); if (!m) return; m.textContent = t; m.className = `acc-msg ${tipo}`; m.hidden = !t; };
    const capt = d.querySelector('#accCaptcha'); let verificado = false;
    const pideCaptcha = () => { capt.hidden = SRV || intentos().fallos < CAPTCHA_DESDE; }; // con servidor, la protección real la hace él (freno de intentos y Cloudflare si está configurado)
    function bloqueado() {
      const x = intentos(); const btn = f.querySelector('.acc-entrar'); clearInterval(reloj);
      if (x.hasta <= Date.now()) { btn.disabled = false; btn.textContent = 'Entrar'; return false; }
      const pinta = () => { const r = x.hasta - Date.now(); if (r <= 0) { clearInterval(reloj); guardaInt({ fallos: 0, hasta: 0 }); btn.disabled = false; btn.textContent = 'Entrar'; msg(''); pideCaptcha(); return; }
        const m = Math.floor(r / 6e4); const s = String(Math.floor((r % 6e4) / 1e3)).padStart(2, '0'); btn.disabled = true; btn.textContent = `Bloqueado · ${m}:${s}`;
        msg(`Demasiados intentos fallidos. Por seguridad, el acceso queda bloqueado unos minutos. Si no has sido tú, avisa al equipo.`); };
      pinta(); reloj = setInterval(pinta, 1000); return true;
    }
    d.addEventListener('input', () => { if (intentos().hasta <= Date.now()) msg(''); });
    d.querySelector('.ver-clave').addEventListener('click', (e) => { const b = e.currentTarget; const v = f.clave.type === 'password'; f.clave.type = v ? 'text' : 'password'; b.textContent = v ? 'Ocultar' : 'Ver'; b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', v ? 'Ocultar la contraseña' : 'Mostrar la contraseña'); });
    d.addEventListener('click', (e) => {
      const el = e.target.closest('[data-acc]'); const a = el?.dataset.acc; if (!a) return;
      if (a === 'invitado' && SRV) { (async () => { const r = await window.TO.gestorServidor('', true); if (!r.ok) { msg(r.msg || 'El acceso como invitado no está disponible en este servidor.'); return; } registra('—', 'invitado (prueba)'); entra({ nombre: 'Invitado (prueba)', rol: 'admin' }, false); })(); return; }
      if (a === 'invitado') { registra('—', 'invitado'); entra({ nombre: 'Invitado', rol: 'invitado' }, false); }
      if (a === 'olvido' && SRV) { msg('La contraseña de cada cuenta del portal la guarda quien administra la tienda. Pídesela a él; si hay que cambiarla, se cambia en el servidor.', 'ok'); return; }
      if (a === 'olvido') { const c = f.correo.value.trim(); if (!/^\S+@\S+\.\S+$/.test(c)) { msg('Escribe tu correo y te mandamos un enlace para crear una contraseña nueva.'); f.correo.focus(); } else msg('Si ese correo tiene cuenta, le llegará un enlace para cambiar la contraseña.', 'ok'); }
      if (a === 'captcha' && !verificado) { el.classList.add('comprueba'); el.querySelector('span').textContent = 'Comprobando…'; setTimeout(() => { verificado = true; el.classList.remove('comprueba'); el.classList.add('hecho'); el.setAttribute('aria-checked', 'true'); el.querySelector('span').textContent = 'Verificado'; msg(''); }, 900); }
    });
    f.addEventListener('submit', (e) => {
      e.preventDefault(); if (bloqueado()) return;
      if (f.web.value) return; // campo trampa: solo lo rellenan los bots
      const correo = f.correo.value.trim(); const clave = f.clave.value;
      if (!correo && !clave) { msg('Escribe tu correo y tu contraseña.'); f.correo.focus(); return; }
      if (!/^\S+@\S+\.\S+$/.test(correo)) { msg('Ese correo no parece válido. Revísalo.'); f.correo.focus(); return; }
      if (!clave) { msg('Escribe tu contraseña.'); f.clave.focus(); return; }
      if (!capt.hidden && !verificado) { msg('Antes de seguir, confirma que eres una persona.'); capt.querySelector('button').focus(); return; }
      const b = f.querySelector('.acc-entrar'); b.disabled = true; b.textContent = 'Entrando…';
      setTimeout(async () => {
        if (SRV) { const r = await window.TO.portalServidor({ correo, clave }); if (r.ok && r.paso2) { pasoCodigo(r, correo, clave, f.recordar.checked); return; } if (!r.ok) { b.disabled = false; b.textContent = 'Entrar'; f.clave.value = ''; registra(correo, 'fallo'); msg(r.msg || 'Contraseña incorrecta.'); return; } } // con servidor decide él (y frena los intentos)
        if (!SRV && fuerte(clave)) { guardaInt({ fallos: 0, hasta: 0 }); pasoCodigo({ demo: String(Math.floor(Math.random() * 1e6)).padStart(6, '0'), enviadoA: correo.replace(/^(.).*?(@.*)$/, '$1•••$2'), minutos: 10 }, correo, clave, f.recordar.checked); return; }
        if (SRV) { guardaInt({ fallos: 0, hasta: 0 }); registra(correo, 'ok'); entra({ nombre: nombreDe(correo), correo, rol: 'admin' }, f.recordar.checked); return; }
        const x = intentos(); x.fallos++; b.disabled = false; b.textContent = 'Entrar';
        if (x.fallos >= MAX) { x.hasta = Date.now() + BLOQUEO; guardaInt(x); registra(correo, 'bloqueado'); bloqueado(); return; }
        guardaInt(x); registra(correo, 'fallo'); f.clave.value = ''; f.clave.focus(); verificado = false;
        const cb = capt.querySelector('button'); cb.classList.remove('hecho'); cb.setAttribute('aria-checked', 'false'); cb.querySelector('span').textContent = 'Confirmo que soy una persona';
        pideCaptcha(); const quedan = MAX - x.fallos;
        msg(`Correo o contraseña incorrectos.${quedan <= 3 ? ` Te ${quedan === 1 ? 'queda 1 intento' : `quedan ${quedan} intentos`} antes de un bloqueo temporal.` : ''}`);
      }, 650);
    });
    // segundo paso (con servidor): el código de 6 cifras que llega por correo
    function pasoCodigo(reto, correo, clave, recordar) {
      const caja = d.querySelector('.acc-caja'); let r0 = reto; let fallosDemo = 0; const nuevoDemo = () => String(Math.floor(Math.random() * 1e6)).padStart(6, '0');
      caja.innerHTML = `<div class="acc-logo">${logo}</div>
        <h1 id="accTit">Introduce el código</h1>
        <p class="acc-sub">Te hemos enviado un código de 6 cifras a <b>${esc(r0.enviadoA || 'tu correo')}</b>. Caduca en ${r0.minutos || 10} minutos y solo sirve una vez.</p>
        ${r0.demo ? `<p class="acc-demo" id="accDemo">Demostración: aquí no se envían correos. Tu código es <b>${r0.demo}</b>.</p>` : ''}
        <form id="fCodigo" novalidate>
          <label class="campo">Código de verificación<input name="codigo" class="acc-cod" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" placeholder="······" aria-describedby="accMsg2" required></label>
          <p class="acc-msg" id="accMsg2" role="alert" hidden></p>
          <button class="p acc-entrar" type="submit">Comprobar y entrar</button>
        </form>
        <div class="acc-fila acc-fila2"><button type="button" class="enl-acc" data-cod="otro">Enviarme otro código</button><button type="button" class="enl-acc" data-cod="volver">Volver</button></div>
        <p class="acc-ayuda">¿No ves el correo? Mira en la carpeta de spam o pide otro código.</p>
        <p class="acc-seg">🔒 Sin este código no entra nadie, aunque tenga tu contraseña</p>`;
      const f2 = caja.querySelector('#fCodigo'); const m2 = (t, tipo = 'error') => { const m = caja.querySelector('#accMsg2'); m.textContent = t; m.className = `acc-msg ${tipo}`; m.hidden = !t; }; setTimeout(() => f2.codigo.focus(), 50);
      f2.codigo.addEventListener('input', () => { f2.codigo.value = f2.codigo.value.replace(/\D/g, '').slice(0, 6); m2(''); if (f2.codigo.value.length === 6) f2.requestSubmit(); });
      caja.addEventListener('click', async (e) => { const a = e.target.closest('[data-cod]')?.dataset.cod; if (!a) return;
        if (a === 'volver') { d.remove(); document.body.classList.remove('con-acceso'); pantalla(); return; }
        if (r0.demo) { r0.demo = nuevoDemo(); caja.querySelector('#accDemo b').textContent = r0.demo; f2.codigo.value = ''; f2.codigo.focus(); m2('Código nuevo generado. El anterior ya no vale.', 'ok'); return; }
        const b = e.target.closest('button'); b.disabled = true; const r = await window.TO.portalServidor({ correo, clave, anterior: r0.paso2 }); b.disabled = false;
        if (r.paso2) { r0 = r; f2.codigo.value = ''; f2.codigo.focus(); m2(`Te hemos enviado un código nuevo a ${r.enviadoA}. El anterior ya no vale.`, 'ok'); } else m2(r.msg || 'No se ha podido enviar otro código.'); });
      f2.addEventListener('submit', async (e) => { e.preventDefault(); const cod = f2.codigo.value.trim(); if (!/^\d{6}$/.test(cod)) { m2('Escribe las 6 cifras del código.'); f2.codigo.focus(); return; }
        const b = f2.querySelector('.acc-entrar'); if (b.disabled) return; b.disabled = true; b.textContent = 'Comprobando…';
        const r = r0.demo ? (cod === r0.demo ? { ok: true, rol: /impactwere/i.test(correo) ? 'revisor' : 'admin' } : { ok: false, msg: ++fallosDemo >= 5 ? '' : `Código incorrecto. Te quedan ${5 - fallosDemo} ${5 - fallosDemo === 1 ? 'intento' : 'intentos'}.` }) : await window.TO.portalServidor({ paso2: r0.paso2, codigo: cod }); b.disabled = false; b.textContent = 'Comprobar y entrar';
        if (r0.demo && fallosDemo >= 5) { d.remove(); document.body.classList.remove('con-acceso'); pantalla(); return; }
        if (!r.ok || !r.rol) { f2.codigo.value = ''; f2.codigo.focus(); registra(correo, 'código incorrecto'); m2(r.msg || 'Código incorrecto.'); return; }
        guardaInt({ fallos: 0, hasta: 0 }); registra(correo, r.rol === 'revisor' ? 'ok (revisión)' : 'ok'); entra({ nombre: r.rol === 'revisor' ? 'Revisión' : nombreDe(correo), correo, rol: r.rol === 'revisor' ? 'revisor' : 'admin' }, recordar); });
    }
    pideCaptcha(); bloqueado();
  }
  function entra(s, recordar) {
    clearInterval(reloj); ses = s; const txt = JSON.stringify(s); marcaViva();
    sessionStorage.setItem(CLAVE, txt); if (recordar) localStorage.setItem(CLAVE, txt); else localStorage.removeItem(CLAVE);
    const d = document.getElementById('acceso'); d.classList.add('sale'); setTimeout(() => { d.remove(); document.body.classList.remove('con-acceso'); }, 220);
    pintaUsuario(); window.SEGURIDAD?.repinta?.();
    if (s.rol === 'admin') aviso(`Hola, ${s.nombre}. Ya puedes gestionar la tienda.`);
    if (s.rol === 'revisor') aviso('Modo revisión: solo lectura. Los datos personales de los clientes están ocultos.');
  }
  function sale() { window.TO?.salirServidor?.(); sessionStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE); localStorage.removeItem(KVIVA); ses = null; pintaUsuario(); pantalla(); }

  // ---------------------------------------------------------------- quién está dentro (en la cabecera)
  function pintaUsuario() {
    const barra = document.querySelector('.barra'); if (!barra) return;
    let u = document.getElementById('usuario'); if (!u) { u = document.createElement('div'); u.id = 'usuario'; barra.querySelector('.hueco')?.after(u); }
    if (!ses) { u.innerHTML = ''; return; }
    const inv = ses.rol === 'invitado'; const rev = ses.rol === 'revisor';
    u.innerHTML = `<span class="u-av ${inv ? 'inv' : ''}" aria-hidden="true">${esc(ses.nombre.charAt(0))}</span><span class="u-txt"><b>${esc(ses.nombre)}</b><small>${inv || rev ? 'Solo lectura' : SIN ? 'Acceso completo' : 'Administrador'}</small></span>
      ${SIN ? '' : `<button data-acc-salir>${inv ? 'Iniciar sesión' : 'Salir'}</button>`}`;
    document.body.classList.toggle('invitado', inv || rev); document.body.classList.toggle('revision', rev); if (rev) apagaCampos(); else document.querySelectorAll('[data-rev]').forEach((c) => { c.disabled = false; c.removeAttribute('title'); delete c.dataset.rev; });
    { let c = document.getElementById('cintaRev'); if (rev && !c) { c = document.createElement('div'); c.id = 'cintaRev'; c.setAttribute('role', 'status'); c.innerHTML = '<b>Modo revisión</b><span>Solo lectura · los datos personales de los clientes no se muestran</span>'; document.querySelector('.barra')?.after(c); } else if (!rev && c) c.remove(); }
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-acc-salir]')) sale(); });

  // ---------------------------------------------------------------- invitado: puede mirar, no cambiar
  const CAMBIA = '[data-adm]:not([data-adm="rebajas"]):not([data-adm="cupones"]):not([data-adm="cup-nuevo"]):not([data-adm="mas"]):not([data-adm="cerrar"]):not([data-adm="limpia-busca"]), [data-a="estado"], [data-a="llega"], [data-a="mas"], [data-a="menos"], [data-a="hecho"], [data-a="reiniciar"], [data-rapida], [data-a^="fid-"], [data-a="baja-ofertas"], [data-a^="csv-"], [data-a^="bol-copia"], [data-copia], [data-rgpd], [data-plan-e], [data-nota-plan], input[type="file"]';
  function pideAcceso() {
    let p = document.getElementById('pideAcceso');
    if (!p) { p = document.createElement('div'); p.id = 'pideAcceso'; p.setAttribute('role', 'alert'); document.body.append(p); }
    p.innerHTML = ses?.rol === 'revisor' ? '<span>Modo revisión: esta cuenta es de solo lectura y no puede cambiar nada.</span><button class="x" aria-label="Cerrar">✕</button>' : '<span>Estás como invitado: para cambiar algo, inicia sesión.</span><button data-acc-salir>Iniciar sesión</button><button class="x" aria-label="Cerrar">✕</button>';
    p.classList.add('ver'); clearTimeout(pideAcceso.t); pideAcceso.t = setTimeout(() => p.classList.remove('ver'), 5000);
    p.querySelector('.x').onclick = () => p.classList.remove('ver');
  }
  const bloquea = (e) => { if (!['invitado', 'revisor'].includes(ses?.rol)) return false; e.preventDefault(); e.stopImmediatePropagation(); pideAcceso(); return true; };
  document.addEventListener('click', (e) => { if (e.target.closest(CAMBIA)) bloquea(e); }, true);
  document.addEventListener('submit', (e) => { if (['fResp', 'fRebaja', 'fProd', 'fCuponAdm'].includes(e.target.id) || e.target.closest?.('.fid-b, .bol-b')) bloquea(e); }, true);
  document.addEventListener('change', (e) => { const i = e.target.closest?.('[data-uds], .fid-b input, .fid-b select, [data-k]'); if (i && bloquea(e) && 'defaultValue' in i && i.type !== 'checkbox') i.value = i.defaultValue; }, true);
  // cuenta de revisión: los campos que cambian algo salen desactivados (los buscadores y filtros siguen funcionando)
  const LIBRES = '[type="search"], .sel-c, [placeholder^="Buscar"], [data-flog], [id^="q"]'; let tApaga = 0;
  function apagaCampos() { tApaga = 0; if (ses?.rol !== 'revisor') return; document.querySelectorAll('#cont input, #cont select, #cont textarea, dialog input, dialog select, dialog textarea').forEach((c) => { if (c.disabled || c.matches(LIBRES) || c.closest('#acceso')) return; c.disabled = true; c.dataset.rev = '1'; c.title = 'Solo lectura'; });
    document.querySelectorAll(CAMBIA).forEach((c) => { if (c.dataset.rev || c.closest('#acceso') || !('disabled' in c)) return; c.disabled = true; c.dataset.rev = '1'; c.title = 'Solo lectura: esta cuenta no puede cambiar nada'; c.setAttribute('aria-disabled', 'true'); }); }
  new MutationObserver(() => { if (ses?.rol === 'revisor' && !tApaga) tApaga = requestAnimationFrame(apagaCampos); }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('change', (e) => { if (e.target.id !== 'cpArchivo') return; const n = e.target.closest('.arch')?.querySelector('.arch-n'); if (n) n.textContent = e.target.files?.[0]?.name || 'Ningún archivo elegido'; });
  function aviso(t) { const el = document.getElementById('toast'); if (!el) return; el.textContent = t; el.classList.add('ver'); setTimeout(() => el.classList.remove('ver'), 3500); }

  // ---------------------------------------------------------------- derechos de los clientes (RGPD)
  let qRgpd = '';
  const normT = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');
  // todo lo que la tienda sabe de una persona, esté donde esté: cuenta, pedidos, planes, avisos de stock, devoluciones y chats
  const solTel = (x) => String(x || '').replace(/\D/g, '').replace(/^(00)?34(?=\d{9}$)/, '');
  function clientes(q) {
    const T = window.TO; if (!T || normT(q).length < 3) return [];
    const k = normT(q); const E = T.E(); const fichas = [];
    const pon = (tipo, x, c) => { if (!c || c.bloqueado) return; fichas.push({ tipo, x, nombre: c.nombre || '', tel: solTel(c.tel || c.datos?.tel), correos: [c.email, c.correo, ...(c.alias || []), c.datos?.email].filter(Boolean).map((m) => String(m).toLowerCase()), dir: c.dir || c.datos?.dir || '', canal: c.canal || '' }); };
    for (const x of E.clientes || []) pon('cuentas', x, x); for (const x of E.pedidos || []) pon('pedidos', x, x.cliente); for (const x of E.planes || []) pon('planes', x, x.cliente);
    for (const x of E.espera || []) pon('espera', x, x); for (const x of E.desistimientos || []) if (x.correo) pon('desistimientos', x, x);
    const grupos = []; const visto = new Set();
    for (const f of fichas) {
      if (visto.has(f) || ![f.nombre, f.tel, ...f.correos].some((v) => normT(v).includes(k))) continue;
      const g = { cuentas: [], pedidos: [], planes: [], espera: [], desistimientos: [], tels: new Set(), correos: new Set(), canales: new Set(), cliente: { nombre: f.nombre, tel: '', email: '', dir: '' } };
      for (let crece = true; crece;) { // junta lo que comparte correo o teléfono (o, si no hay ninguno, el mismo nombre)
        crece = false;
        for (const o of fichas) { if (visto.has(o)) continue; const suyo = o === f || (o.tel && g.tels.has(o.tel)) || o.correos.some((m) => g.correos.has(m)) || (!o.tel && !o.correos.length && !f.tel && !f.correos.length && normT(o.nombre) === normT(f.nombre)); if (!suyo) continue;
          visto.add(o); crece = true; g[o.tipo].push(o.x); if (o.tel) g.tels.add(o.tel); o.correos.forEach((m) => g.correos.add(m)); if (o.canal && !['web', 'app'].includes(o.canal)) g.canales.add(o.canal); g.cliente.dir ||= o.dir; }
      }
      g.cliente.tel = [...g.tels].join(' · '); g.cliente.email = [...g.correos].join(' · ');
      for (const canal of Object.keys(E.chats || {})) if (g.tels.has(solTel(canal)) && solTel(canal).length === 9) g.canales.add(canal);
      grupos.push(g);
    }
    return grupos;
  }
  const enMarcha = (g) => g.pedidos.filter((p) => !['entregado', 'anulado'].includes(p.estado)).length;
  const nombraSuyo = (g, t) => { const s = String(t || '').toLowerCase(); return [...g.correos].some((m) => s.includes(m)) || [...g.tels].some((n) => n && s.replace(/[\s.-]/g, '').includes(n)); };
  function exporta(g) {
    const T = window.TO; const E = T.E(); const c = g.cliente; const f = (ts) => (ts ? new Date(ts).toISOString() : null); const prod = (id) => T.prodCfg(id)?.nombre || id;
    const datos = { responsable: C.nombre, generado: new Date().toISOString(), cliente: { nombre: c.nombre, telefono: c.tel || null, correo: c.email || null, direccion: c.dir || null },
      cuentas: g.cuentas.map(({ clave, idc, ...x }) => x), // la contraseña no sale nunca, ni protegida
      pedidos: g.pedidos.map((p) => ({ pedido: p.id, fecha: f(p.ts), datos_de_entrega: { nombre: p.cliente.nombre, telefono: p.cliente.tel || null, correo: p.cliente.email || null, direccion: p.cliente.dir || null }, productos: p.lineas.map((l) => ({ producto: prod(l.id), unidades: l.cant, precio: l.precio })), envio: p.envio, gastos: p.gastos, total: p.total, pago: p.pago, estado: p.estado, seguimiento: p.seguimiento || null })),
      planes: g.planes.map((p) => ({ plan: p.nombre, pedido: p.pedido, fecha: f(p.ts), estado: p.estado, apuntes: p.notas || null })),
      avisos_de_stock: g.espera.map((e) => ({ producto: prod(e.producto), fecha: f(e.ts) })),
      desistimientos: g.desistimientos.map((x) => ({ referencia: x.ref, fecha: f(x.ts), pedido: x.pedido, productos: x.productos, correo: x.correo })),
      conversaciones: [...g.canales].flatMap((k) => (E.chats?.[k] || []).map((m) => ({ fecha: f(m.ts), de: m.dir === 'in' ? 'cliente' : 'tienda', texto: m.txt }))),
      actividad: (E.mov || []).filter((m) => nombraSuyo(g, m.txt)).map((m) => ({ fecha: f(m.ts), que: m.txt })) };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }));
    a.download = `datos-${normT(c.nombre).slice(0, 20) || 'cliente'}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    registra(ses?.correo || ses?.nombre || '—', 'rgpd-exporta'); aviso(`Datos de ${c.nombre || 'este cliente'} descargados para enviárselos.`);
  }
  function bloqueaDatos(g) {
    const T = window.TO; const E = T.E(); const nombre = g.cliente.nombre || 'este cliente';
    const tapa = (t) => { let s = String(t || ''); for (const v of [...g.correos, ...g.tels].filter(Boolean)) s = s.split(v).join('(borrado)'); return s; };
    E.mov = (E.mov || []).map((m) => (nombraSuyo(g, m.txt) ? { ...m, txt: tapa(m.txt) } : m));
    for (const p of g.pedidos) { p.cliente = { nombre: p.cliente.nombre, bloqueado: true, canal: p.cliente.canal }; delete p.notas; } // se borra el contacto; nombre e importes quedan bloqueados para la contabilidad
    for (const p of g.planes) { p.cliente = { nombre: p.cliente.nombre, bloqueado: true }; delete p.notas; delete p.respuestas; }
    for (const x of g.desistimientos) for (const k of ['correo', 'direccion', 'productos']) delete x[k]; // queda la referencia, la fecha y el pedido: es la prueba de que se atendió
    E.clientes = (E.clientes || []).filter((x) => !g.cuentas.includes(x)); E.espera = (E.espera || []).filter((x) => !g.espera.includes(x));
    E.avisos = (E.avisos || []).filter((a) => !nombraSuyo(g, a.txt) && !(a.canal && g.canales.has(a.canal)));
    for (const k of g.canales) { delete E.chats?.[k]; delete E.sesion?.[k]; }
    E.mov.unshift({ ts: Date.now(), txt: `Datos de un cliente borrados a petición suya (RGPD): ${g.pedidos.length} pedidos con el contacto eliminado` });
    registra(ses?.correo || ses?.nombre || '—', 'rgpd-borra'); T.cambio(); aviso(`Datos de ${nombre} borrados. Sus pedidos quedan sin datos de contacto, solo para la contabilidad.`);
  }
  function bloqueRgpd() {
    const l = clientes(qRgpd);
    return `<div class="bloque"><h3>Derechos de los clientes <span class="sec">tienes un mes para responder</span></h3>
      <p class="intro">Si un cliente pide sus datos o que los borréis, búscalo aquí. «Descargar» genera el archivo para enviárselo; «Borrar» elimina su cuenta, sus conversaciones, sus avisos y los apuntes de sus planes, y quita su teléfono, correo y dirección de todos sus pedidos (los importes se conservan bloqueados porque Hacienda obliga a guardar la facturación).</p>
      <input class="buscar" id="qRgpd" placeholder="Nombre, teléfono o correo del cliente" value="${esc(qRgpd)}" aria-label="Buscar cliente" autocomplete="off">
      ${qRgpd.trim().length < 3 ? '' : l.length ? `<div class="tabla" style="margin-top:10px"><table><thead><tr><th>Cliente</th><th class="n">Pedidos</th><th></th></tr></thead><tbody>${l.slice(0, 10).map((g, i) => `<tr><td><b>${esc(g.cliente.nombre || 'Sin nombre')}</b><small>${g.cuentas.length ? 'Con cuenta · ' : ''}${esc([g.cliente.tel, g.cliente.email].filter(Boolean).join(' · '))}</small></td><td class="n">${g.pedidos.length}</td><td class="acc"><button data-rgpd="exporta" data-i="${i}">Descargar sus datos</button><button data-rgpd="borra" data-i="${i}">Borrar sus datos</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="vacio" style="margin-top:10px">No hay ningún cliente con esos datos.</p>'}</div>`;
  }
  document.addEventListener('input', (e) => { if (e.target.id !== 'qRgpd') return; qRgpd = e.target.value; window.SEGURIDAD.repinta(); const i = document.getElementById('qRgpd'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rgpd]'); if (!b) return;
    if (ses?.rol !== 'admin') { e.preventDefault(); pideAcceso(); return; }
    const g = clientes(qRgpd)[Number(b.dataset.i)]; if (!g) return;
    if (b.dataset.rgpd === 'exporta') exporta(g);
    else if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = enMarcha(g) ? `¿Seguro? Tiene ${enMarcha(g)} pedido${enMarcha(g) > 1 ? 's' : ''} sin entregar y te quedas sin su dirección` : '¿Seguro? No se puede deshacer'; }
    else bloqueaDatos(g);
  });

  // ---------------------------------------------------------------- copias de seguridad cifradas (AES-256-GCM con clave derivada de una contraseña, PBKDF2)
  const DATOS = `tienda-${C.id}-v4`; const ULT = `ultima-copia-${C.id}`;
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
  const deB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  async function llave(clave, sal) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 250000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  async function cifra(clave) {
    const sal = crypto.getRandomValues(new Uint8Array(16)); const iv = crypto.getRandomValues(new Uint8Array(12));
    const datos = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await llave(clave, sal), new TextEncoder().encode(localStorage.getItem(DATOS) || '{}')));
    return { formato: 'tienda-copia', v: 1, tienda: C.id, fecha: new Date().toISOString(), sal: b64(sal), iv: b64(iv), datos: b64(datos) };
  }
  async function descifra(copia, clave) {
    if (!['tienda-copia', 'impactwere-copia'].includes(copia?.formato)) throw new Error('Ese archivo no es una copia de seguridad de la tienda.');
    if (copia.tienda !== C.id) throw new Error('Esa copia es de otra tienda.');
    let txt; try { txt = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(copia.iv) }, await llave(clave, deB64(copia.sal)), deB64(copia.datos))); } catch { throw new Error('No se puede abrir: la contraseña no es la de esa copia o el archivo está dañado.'); }
    const d = JSON.parse(txt); if (d.v !== 4 || !Array.isArray(d.pedidos)) throw new Error('La copia se abre pero no tiene el formato de la tienda.');
    return { d, txt };
  }
  const resumen = (d, fecha) => `Copia válida del ${new Date(fecha).toLocaleString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}: ${d.pedidos.length} pedidos, ${Object.keys(d.productos || {}).length} productos con stock, ${Object.values(d.chats || {}).reduce((t, l) => t + l.length, 0)} mensajes.`;
  let copiaLeida = null; let ultimoMsg = null; // el mensaje se conserva aunque el panel se refresque solo
  function bloqueCopias() {
    const u = Number(localStorage.getItem(ULT)) || 0; const dias = u ? Math.floor((Date.now() - u) / 864e5) : null;
    return `<div class="bloque" id="copias"><h3>Copias de seguridad <span class="sec">cifradas con contraseña</span></h3>
      <p class="intro">Descarga una copia de todos los datos (pedidos, productos, stock, cupones y chats) cifrada: sin la contraseña no se puede abrir. Guárdala fuera del ordenador de la tienda (por ejemplo, en el Drive de la empresa) y comprueba de vez en cuando que se puede restaurar.</p>
      <ol class="cop-pasos"><li>Escribe una contraseña para la copia y <b>apúntala</b> en un sitio seguro.</li><li>Pulsa <b>«Descargar copia cifrada»</b>: se guarda un archivo en Descargas.</li><li>Sube ese archivo al <b>Drive</b> o cópialo a un USB (fuera del ordenador de la tienda).</li><li>Una vez al mes, abajo en <b>«Comprobar que una copia se abre bien»</b>, elige el archivo y pon la contraseña.</li></ol>
      <p class="${dias == null || dias > 7 ? 'seg-alerta' : 'seg-bien'}">${u ? `Última copia descargada: ${fecha(u)}${dias > 7 ? ` (hace ${dias} días: toca hacer otra)` : ''}.` : 'Aún no se ha descargado ninguna copia desde este equipo.'}</p>
      <div class="copias-f"><label class="campo">Pon una contraseña a la copia <small>(apúntala: sin ella no se puede abrir)</small><input id="cpClave" type="password" autocomplete="new-password" placeholder="10+ caracteres, letras y números"></label><button class="p" data-copia="baja">Descargar copia cifrada</button></div>
      <div class="copias-f"><label class="campo">Comprobar que una copia se abre bien<span class="arch"><input id="cpArchivo" type="file" accept=".json,application/json"><span class="arch-b">Elegir archivo</span><span class="arch-n">Ningún archivo elegido</span></span></label><label class="campo">La contraseña que le pusiste<input id="cpClave2" type="password" autocomplete="off"></label><button data-copia="prueba">Comprobar</button>${copiaLeida ? '<button class="peligro" data-copia="restaura">Restaurar esta copia</button>' : ''}</div>
      <p id="cpMsg" class="cp-msg ${ultimoMsg ? (ultimoMsg.bien ? 'bien' : 'mal') : ''}" role="status" aria-live="polite">${ultimoMsg ? esc(ultimoMsg.t) : ''}</p></div>`;
  }
  const cpMsg = (t, bien) => { ultimoMsg = { t, bien: !!bien }; const m = document.getElementById('cpMsg'); if (m) { m.textContent = t; m.className = `cp-msg ${bien ? 'bien' : 'mal'}`; } };
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copia]'); if (!b) return;
    if (ses?.rol !== 'admin') return;
    const accion = b.dataset.copia;
    try {
      if (accion === 'baja') {
        const clave = document.getElementById('cpClave').value;
        if (!fuerte(clave)) { cpMsg('Pon una contraseña fuerte para la copia: 10 caracteres o más, con letras y números. Apúntala en un sitio seguro: sin ella la copia no se puede abrir.'); return; }
        b.disabled = true; b.textContent = 'Cifrando…';
        const copia = await cifra(clave); const blob = new Blob([JSON.stringify(copia)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `copia-${C.id}-${copia.fecha.slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        localStorage.setItem(ULT, String(Date.now())); registra(ses.correo || ses.nombre, 'copia-baja'); window.SEGURIDAD.ultimaCopia = copia;
        window.TO?.cambio?.(); cpMsg('Copia descargada y cifrada. Guárdala fuera de este ordenador.', true);
      } else if (accion === 'prueba') {
        const f = document.getElementById('cpArchivo').files?.[0]; const clave = document.getElementById('cpClave2').value;
        if (!f) { cpMsg('Elige el archivo de la copia.'); return; }
        const copia = JSON.parse(await f.text()); const { d, txt } = await descifra(copia, clave);
        copiaLeida = { txt, fecha: copia.fecha }; registra(ses.correo || ses.nombre, 'copia-prueba');
        const m = resumen(d, copia.fecha) + ' Se puede restaurar.';
        window.TO?.cambio?.(); setTimeout(() => cpMsg(m, true), 50);
      } else if (accion === 'restaura' && copiaLeida) {
        if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Sustituye los datos actuales'; return; }
        b.disabled = true; b.textContent = 'Restaurando…'; const rs = window.TO?.restauraServidor ? await window.TO.restauraServidor(copiaLeida.txt, copiaLeida.fecha) : { ok: true }; if (!rs.ok) { b.disabled = false; delete b.dataset.seguro; b.textContent = 'Restaurar esta copia'; cpMsg(rs.msg); return; }
        localStorage.setItem(DATOS, copiaLeida.txt); registra(ses.correo || ses.nombre, 'copia-restaura'); copiaLeida = null; location.reload();
      }
    } catch (err) { cpMsg(err.message || 'No se ha podido completar.'); b.disabled = false; if (accion === 'baja') b.textContent = 'Descargar copia cifrada'; }
  });
  // ---------------------------------------------------------------- pestaña «Seguridad»
  const RES = { ok: ['Correcto', 'ok'], fallo: ['Contraseña incorrecta', 'mal'], bloqueado: ['Bloqueado', 'mal'], invitado: ['Invitado', 'neutro'], 'rgpd-exporta': ['Descargó datos de un cliente', 'neutro'], 'copia-baja': ['Descargó una copia de seguridad', 'neutro'], 'copia-prueba': ['Comprobó una copia de seguridad', 'neutro'], 'copia-restaura': ['Restauró una copia de seguridad', 'mal'], 'Sesión cerrada por inactividad': ['Sesión cerrada por inactividad', 'neutro'], 'rgpd-borra': ['Borró datos de un cliente', 'neutro'] };
  const fecha = (ts) => new Date(ts).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  function vista() {
    const l = window.TO?.servidor?.().api ? accesosServidor() : (leer(LOG) || semillaLog()); const x = intentos();
    const tarj = [
      ['Pagos con tarjeta fuera de la web', 'El cliente escribe la tarjeta en la página segura de su banco, no en la tienda: aquí nunca se ve ni se guarda ningún número de tarjeta.'],
      ['Freno a quien abusa de la tienda', 'La tienda limita cuántos pedidos, cuentas y cambios puede hacer un mismo visitante, rechaza lo que llega mal formado y frena a quien prueba contraseñas.'],
      ['Cada cliente ve solo lo suyo', 'Cada cliente ve solo su carrito, sus pedidos y su cuenta. Los datos de los demás solo se ven desde este portal, con contraseña.'],
      ['Precios y stock comprobados', 'Cada pedido se revisa con el catálogo (precio, cupón, regalo, envío y total) antes de aceptarlo, y el stock se descuenta por orden de llegada: no se vende de más aunque compren muchos a la vez.'],
      ['Acceso al panel en dos pasos', `Para entrar hacen falta la contraseña y un código de un solo uso que llega por correo: sin el código nadie entra, aunque sepa la contraseña. Contraseñas fuertes (10+ caracteres, letras y números). Máximo ${MAX} intentos; a partir del ${CAPTCHA_DESDE}.º se pide comprobar que es una persona y después se bloquea ${BLOQUEO / 6e4} minutos. La sesión se cierra sola tras 20 minutos sin uso.`],
      ['Límite de intentos en compras y códigos', 'La compra, el boletín y los códigos de descuento tienen límite de intentos: nadie puede probar cupones a lo loco.'],
      ['Datos de clientes cuidados', 'Las contraseñas de los clientes no se pueden leer, ni siquiera nosotros. Si alguien escribe una tarjeta o un DNI en el chat, se guarda tapado. Solo el equipo con cuenta ve los datos y queda apuntado quién entra. La web va siempre por conexión segura.'],
      ['Copias de seguridad', 'Copias de todos los datos protegidas con contraseña, que se descargan y se comprueban aquí abajo. Sin la contraseña nadie puede abrirlas.'],
      ['Pedidos comprobados', 'Cada pedido lleva un número único y una marca de control: el portal avisa si falta un número, si hay uno repetido o si alguien ha cambiado un pedido por fuera.'],
    ];
    return `<p class="intro">Cómo está protegida la tienda. Lo de abajo es el registro de quién ha intentado entrar al panel.</p>
      <div class="seg-g">${tarj.map(([t, p]) => `<div class="seg-c"><span class="seg-ok" aria-hidden="true">✓</span><div><b>${t}</b><p>${p}</p></div></div>`).join('')}</div>
      ${x.hasta > Date.now() ? '<p class="seg-alerta">Hay un bloqueo activo en el acceso por demasiados intentos fallidos.</p>' : ''}
      ${ses?.rol === 'admin' ? bloqueCopias() : ''}
      ${ses?.rol === 'admin' ? bloqueRgpd() : '<div class="bloque"><h3>Derechos de los clientes (RGPD)</h3><p class="intro">Solo el equipo con cuenta puede buscar, descargar o borrar los datos de un cliente.</p></div>'}
      <div class="bloque" ${SIN ? 'hidden' : ''}><h3>Accesos al panel <span class="sec">últimos intentos</span></h3>
      <div class="tabla"><table><thead><tr><th>Cuándo</th><th>Cuenta</th><th>Resultado</th><th>Dispositivo</th></tr></thead><tbody>
      ${l.slice(0, 20).map((a) => { const [t, c] = RES[a.resultado] || [a.resultado, 'neutro']; return `<tr><td>${fecha(a.ts)}</td><td>${esc(a.correo)}</td><td><span class="pill seg-${c}">${t}</span></td><td><small>${esc(a.disp)}</small></td></tr>`; }).join('')}
      </tbody></table></div></div>`;
  }
  window.SEGURIDAD = { vista, repinta() {}, cifra, descifra, fuerte };
  // sesión cerrada sola tras 20 minutos sin tocar nada (si alguien deja el ordenador abierto en la tienda)
  { const INACT = 20 * 60e3; let ultimo = Date.now(); let tViva = 0; const toca = () => { ultimo = Date.now(); if (ultimo - tViva > 15e3) { tViva = ultimo; marcaViva(); } };
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => document.addEventListener(ev, toca, { passive: true }));
    setInterval(() => { if (!SIN && ses && !leer(CLAVE)?.recordar && Date.now() - ultimo > INACT) { registra(ses.correo || ses.nombre, 'Sesión cerrada por inactividad'); sale(); const m = document.getElementById('accMsg'); if (m) { m.hidden = false; m.textContent = 'Por seguridad se ha cerrado la sesión tras 20 minutos sin uso. Vuelve a entrar.'; } } }, 30e3); }
  // con servidor: si la sesión deja de valer (contraseña del portal cambiada, pase caducado) se vuelve a pedir, y detrás no queda ningún dato a la vista
  window.TO?.alCaducar?.(() => {
    const pide = () => { ses = null; for (const k of [CLAVE, KVIVA]) localStorage.removeItem(k); sessionStorage.removeItem(CLAVE); pintaUsuario(); if (!document.getElementById('acceso')) pantalla(); const m = document.getElementById('accMsg'); if (m) { m.hidden = false; m.textContent = 'Tu sesión se ha cerrado. Vuelve a entrar.'; } };
    if (SIN) window.TO.gestorServidor('').then((r) => { if (!r.ok) pide(); }); else if (ses) pide(); // el portal sin contraseña (pruebas) vuelve a entrar solo
  });
  window.ACCESO = { invitado: () => ['invitado', 'revisor'].includes(ses?.rol), revisor: () => ses?.rol === 'revisor' };

  const arranca = () => {
    pintaUsuario(); if (!ses && !SIN) { pantalla(); if (window.TO?.servidor?.().api && window.TO.servidor().sesion) window.TO.salirServidor(); } else marcaViva(); // sin sesión en esta pestaña ni reciente en el equipo: se cierra también la del servidor (no quedan datos detrás de la pantalla de entrada)
    // con servidor, el portal necesita su sesión para ver pedidos y clientes. Sin contraseña solo vale en el mismo ordenador del servidor (pruebas);
    // si el servidor pide la contraseña del equipo, se enseña el acceso aunque el portal sea «sin login».
    const T = window.TO; if (T?.servidor?.().api && !T.servidor().sesion && (SIN || ses)) T.gestorServidor('').then((r) => { if (!r.ok) { ses = null; sessionStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE); pantalla(); } });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arranca); else arranca();
})();
