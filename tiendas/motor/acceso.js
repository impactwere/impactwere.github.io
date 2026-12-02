/* Acceso al panel: inicio de sesión del equipo o entrada como invitado (solo mirar).
   Simulado en el navegador: en la versión real lo comprueba el servidor y la contraseña nunca se guarda aquí. */
(() => {
  const C = window.TIENDA;
  const CLAVE = `acceso-panel-${C.id}`;
  const leer = () => { try { return JSON.parse(sessionStorage.getItem(CLAVE) || localStorage.getItem(CLAVE)); } catch { return null; } };
  let ses = leer();
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nombreDe = (correo) => { const n = correo.split('@')[0].split(/[._-]/)[0]; return n.charAt(0).toUpperCase() + n.slice(1); };
  const logo = C.logo ? `<img src="${esc(C.logo)}" alt="">` : esc(C.marcaCorta || C.nombre);

  // ---------------------------------------------------------------- pantalla de acceso
  function pantalla() {
    const d = document.createElement('div'); d.id = 'acceso'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'accTit');
    d.innerHTML = `<div class="acc-caja">
      <div class="acc-logo">${logo}</div>
      <h1 id="accTit">Panel de ${esc(C.nombre)}</h1>
      <p class="acc-sub">Entra para gestionar pedidos, productos, stock y la atención por WhatsApp.</p>
      <form id="fAcceso" novalidate>
        <label class="campo">Correo<input name="correo" type="email" autocomplete="username" inputmode="email" placeholder="tu@correo.com" required></label>
        <label class="campo">Contraseña<span class="con-ver"><input name="clave" type="password" autocomplete="current-password" required><button type="button" class="ver-clave" aria-label="Mostrar la contraseña" aria-pressed="false">Ver</button></span></label>
        <div class="acc-fila"><label class="recuerda"><input type="checkbox" name="recordar"><span>Recordarme en este equipo</span></label><button type="button" class="enl-acc" data-acc="olvido">¿Has olvidado la contraseña?</button></div>
        <p class="acc-msg" id="accMsg" role="alert" hidden></p>
        <button class="p acc-entrar" type="submit">Entrar</button>
      </form>
      <div class="acc-o"><span>o</span></div>
      <button class="acc-invitado" data-acc="invitado">Continuar como invitado</button>
      <p class="acc-nota">Como invitado puedes ver el panel, pero no cambiar nada.</p>
    </div>`;
    document.body.append(d); document.body.classList.add('con-acceso');
    const f = d.querySelector('#fAcceso'); setTimeout(() => f.correo.focus(), 50);
    const msg = (t, tipo = 'error') => { const m = d.querySelector('#accMsg'); m.textContent = t; m.className = `acc-msg ${tipo}`; m.hidden = !t; };
    d.addEventListener('input', () => msg(''));
    d.querySelector('.ver-clave').addEventListener('click', (e) => { const b = e.currentTarget; const v = f.clave.type === 'password'; f.clave.type = v ? 'text' : 'password'; b.textContent = v ? 'Ocultar' : 'Ver'; b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', v ? 'Ocultar la contraseña' : 'Mostrar la contraseña'); });
    d.addEventListener('click', (e) => {
      const a = e.target.closest('[data-acc]')?.dataset.acc; if (!a) return;
      if (a === 'invitado') entra({ nombre: 'Invitado', rol: 'invitado' }, false);
      if (a === 'olvido') { const c = f.correo.value.trim(); if (!/^\S+@\S+\.\S+$/.test(c)) { msg('Escribe tu correo y te mandamos un enlace para crear una contraseña nueva.'); f.correo.focus(); } else msg(`Te hemos enviado un enlace a ${c} para cambiar la contraseña.`, 'ok'); }
    });
    f.addEventListener('submit', (e) => {
      e.preventDefault(); const correo = f.correo.value.trim(); const clave = f.clave.value;
      if (!correo && !clave) { msg('Escribe tu correo y tu contraseña.'); f.correo.focus(); return; }
      if (!/^\S+@\S+\.\S+$/.test(correo)) { msg('Ese correo no parece válido. Revísalo.'); f.correo.focus(); return; }
      if (clave.length < 4) { msg('Escribe tu contraseña.'); f.clave.focus(); return; }
      const b = f.querySelector('.acc-entrar'); b.disabled = true; b.textContent = 'Entrando…';
      setTimeout(() => entra({ nombre: nombreDe(correo), correo, rol: 'admin' }, f.recordar.checked), 650);
    });
  }
  function entra(s, recordar) {
    ses = s; const txt = JSON.stringify(s);
    sessionStorage.setItem(CLAVE, txt); if (recordar) localStorage.setItem(CLAVE, txt); else localStorage.removeItem(CLAVE);
    const d = document.getElementById('acceso'); d.classList.add('sale'); setTimeout(() => { d.remove(); document.body.classList.remove('con-acceso'); }, 220);
    pintaUsuario();
    if (s.rol === 'admin') aviso(`Hola, ${s.nombre}. Ya puedes gestionar la tienda.`);
  }
  function sale() { sessionStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE); ses = null; pintaUsuario(); pantalla(); }

  // ---------------------------------------------------------------- quién está dentro (en la cabecera)
  function pintaUsuario() {
    const barra = document.querySelector('.barra'); if (!barra) return;
    let u = document.getElementById('usuario'); if (!u) { u = document.createElement('div'); u.id = 'usuario'; barra.querySelector('.hueco')?.after(u); }
    if (!ses) { u.innerHTML = ''; return; }
    const inv = ses.rol === 'invitado';
    u.innerHTML = `<span class="u-av ${inv ? 'inv' : ''}" aria-hidden="true">${esc(ses.nombre.charAt(0))}</span><span class="u-txt"><b>${esc(ses.nombre)}</b><small>${inv ? 'Solo lectura' : 'Administrador'}</small></span>
      <button data-acc-salir>${inv ? 'Iniciar sesión' : 'Salir'}</button>`;
    document.body.classList.toggle('invitado', inv);
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-acc-salir]')) sale(); });

  // ---------------------------------------------------------------- invitado: puede mirar, no cambiar
  const CAMBIA = '[data-adm]:not([data-adm="rebajas"]):not([data-adm="mas"]):not([data-adm="cerrar"]), [data-a="estado"], [data-a="llega"], [data-a="mas"], [data-a="menos"], [data-a="hecho"], [data-a="reiniciar"], [data-rapida]';
  function pideAcceso() {
    let p = document.getElementById('pideAcceso');
    if (!p) { p = document.createElement('div'); p.id = 'pideAcceso'; p.setAttribute('role', 'alert'); document.body.append(p); }
    p.innerHTML = '<span>Estás como invitado: para cambiar algo, inicia sesión.</span><button data-acc-salir>Iniciar sesión</button><button class="x" aria-label="Cerrar">✕</button>';
    p.classList.add('ver'); clearTimeout(pideAcceso.t); pideAcceso.t = setTimeout(() => p.classList.remove('ver'), 5000);
    p.querySelector('.x').onclick = () => p.classList.remove('ver');
  }
  const bloquea = (e) => { if (ses?.rol !== 'invitado') return false; e.preventDefault(); e.stopImmediatePropagation(); pideAcceso(); return true; };
  document.addEventListener('click', (e) => { if (e.target.closest(CAMBIA)) bloquea(e); }, true);
  document.addEventListener('submit', (e) => { if (['fResp', 'fRebaja', 'fProd'].includes(e.target.id)) bloquea(e); }, true);
  function aviso(t) { const el = document.getElementById('toast'); if (!el) return; el.textContent = t; el.classList.add('ver'); setTimeout(() => el.classList.remove('ver'), 3500); }

  const arranca = () => { pintaUsuario(); if (!ses) pantalla(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arranca); else arranca();
})();
