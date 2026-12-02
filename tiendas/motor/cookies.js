/* Aviso de cookies (Aceptar, Rechazar y Configurar al mismo nivel, como pide la AEPD), carga del mapa de Google
   solo con consentimiento, y formulario de desistimiento de las páginas legales. */
(() => {
  const id = document.currentScript?.dataset.id || location.pathname.split('/').filter(Boolean).slice(0, -1).join('-') || 'tienda';
  const CLAVE = `cookies-${id}`;
  const leer = () => { try { const v = JSON.parse(localStorage.getItem(CLAVE)); return v && Date.now() - v.ts < 365 * 864e5 ? v : null; } catch { return null; } };
  let elec = leer();
  const guarda = (mapas) => { elec = { mapas, ts: Date.now() }; localStorage.setItem(CLAVE, JSON.stringify(elec)); aplica(); quitaAviso(); };
  function aplica() {
    document.querySelectorAll('iframe[data-src]').forEach((f) => {
      const caja = f.closest('.mapa');
      if (elec?.mapas) { if (!f.src) f.src = f.dataset.src; f.hidden = false; caja?.querySelector('.mapa-aviso')?.remove(); }
      else if (caja && !caja.querySelector('.mapa-aviso')) { f.hidden = true; caja.insertAdjacentHTML('beforeend', '<div class="mapa-aviso"><p>El mapa lo muestra Google, que usa sus propias cookies.</p><button type="button" data-cookies-mapa>Ver el mapa</button></div>'); }
    });
  }
  function quitaAviso() { document.getElementById('avisoCookies')?.remove(); document.getElementById('cfgCookies')?.close(); }
  function aviso() {
    if (elec || document.getElementById('avisoCookies')) return;
    const d = document.createElement('div'); d.id = 'avisoCookies'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Aviso de cookies');
    d.innerHTML = `<p><b>Cookies</b> Usamos solo las imprescindibles para que la tienda funcione (carrito y seguridad). Si aceptas, también las de Google para mostrar el mapa de la tienda. <a href="${legal('cookies.html')}">Más información</a></p>
      <div class="ck-bt"><button data-cookies="rechazar">Rechazar opcionales</button><button data-cookies-config>Configurar</button><button data-cookies="aceptar">Aceptar todas</button></div>`;
    document.body.append(d);
  }
  function config() {
    let dl = document.getElementById('cfgCookies');
    if (!dl) { dl = document.createElement('dialog'); dl.id = 'cfgCookies'; document.body.append(dl); }
    dl.innerHTML = `<form method="dialog" class="ck-cfg"><h2>Configurar cookies</h2>
      <label class="ck-op"><input type="checkbox" checked disabled><span><b>Imprescindibles</b>Carrito, sesión, tu elección sobre cookies y seguridad frente a bots. Siempre activas.</span></label>
      <label class="ck-op"><input type="checkbox" name="mapas" ${elec?.mapas ? 'checked' : ''}><span><b>Mapa de Google</b>Para ver dónde está la tienda. Google puede usar sus cookies.</span></label>
      <div class="ck-bt"><button value="cancelar" formnovalidate>Cancelar</button><button value="guardar" class="ck-p">Guardar mi elección</button></div></form>`;
    dl.querySelector('form').addEventListener('submit', (e) => { if (e.submitter?.value === 'guardar') guarda(dl.querySelector('[name=mapas]').checked); });
    dl.showModal();
  }
  const legal = (pag) => (location.pathname.match(/(aviso-legal|privacidad|cookies|condiciones|desistimiento)\.html$/) ? pag : pag);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cookies],[data-cookies-config],[data-cookies-mapa]'); if (!b) return;
    if (b.dataset.cookies === 'aceptar') guarda(true);
    else if (b.dataset.cookies === 'rechazar') guarda(false);
    else if (b.hasAttribute('data-cookies-config')) config();
    else if (b.hasAttribute('data-cookies-mapa')) guarda(true);
  });
  // formulario de desistimiento
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'fDesist') return; e.preventDefault(); const f = e.target; const err = document.getElementById('desErr');
    if (f.web.value) return;
    const falta = !f.productos.value.trim() ? 'qué productos devuelves' : !f.pedido.value.trim() ? 'el número de pedido' : !f.fecha.value ? 'cuándo lo recibiste' : !f.nombre.value.trim() ? 'tu nombre' : !/^\S+@\S+\.\S+$/.test(f.correo.value) ? 'un correo válido' : !f.priv.checked ? 'marcar la casilla de privacidad' : '';
    if (falta) { err.textContent = `Falta ${falta}.`; err.hidden = false; return; }
    const dias = Math.floor((Date.now() - new Date(`${f.fecha.value}T00:00:00`).getTime()) / 864e5);
    err.hidden = true; const ok = document.getElementById('desOk');
    ok.innerHTML = dias > 14 ? `Lo hemos recibido. Ojo: han pasado ${dias} días desde la entrega y el plazo legal es de 14; el equipo revisará tu caso y te escribirá a <b>${f.correo.value.replace(/[<>&"]/g, '')}</b>.` : `Recibido: desistimiento del pedido <b>${f.pedido.value.replace(/[<>&"]/g, '')}</b>. Te enviamos a <b>${f.correo.value.replace(/[<>&"]/g, '')}</b> el acuse de recibo y cómo devolver el producto.`;
    ok.hidden = false; f.querySelector('.lg-btn').disabled = true;
  });
  const arranca = () => { aplica(); aviso(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arranca); else arranca();
})();
