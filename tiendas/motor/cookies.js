/* Aviso de cookies (Aceptar, Rechazar y Configurar al mismo nivel, como pide la AEPD), carga del mapa de Google
   solo con consentimiento, y formulario de desistimiento de las páginas legales. */
(() => {
  const id = document.currentScript?.dataset.id || location.pathname.split('/').filter(Boolean).slice(0, -1).join('-') || 'tienda';
  const CLAVE = `cookies-${id}`;
  const leer = () => { try { const v = JSON.parse(localStorage.getItem(CLAVE)); return v && Date.now() - v.ts < 365 * 864e5 ? v : null; } catch { return null; } };
  let elec = leer();
  const guarda = (mapas) => { elec = { mapas, ts: Date.now(), aviso: 1 }; /* aviso: versión del texto que se ha aceptado o rechazado */ localStorage.setItem(CLAVE, JSON.stringify(elec)); aplica(); quitaAviso(); };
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
  // formulario de desistimiento: con servidor se envía de verdad y llega el acuse por correo; sin servidor (web de prueba),
  // se abre el correo de la persona con el texto ya escrito. Nunca se dice «recibido» si no ha llegado (revisión 18-12-2026).
  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'fDesist') return; e.preventDefault(); const f = e.target; const err = document.getElementById('desErr'); const ok = document.getElementById('desOk');
    if (f.web.value) return;
    const falta = !f.nombre.value.trim() ? 'tu nombre' : !f.pedido.value.trim() ? 'el número de pedido' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo.value.trim()) ? 'un correo válido' : '';
    if (falta) { err.textContent = `Falta ${falta}.`; err.hidden = false; return; }
    err.hidden = true; const btn = f.querySelector('.lg-btn'); const t = (x) => String(x).replace(/[<>&"]/g, '');
    const datos = { nombre: f.nombre.value.trim(), pedido: f.pedido.value.trim(), correo: f.correo.value.trim(), productos: f.productos.value.trim() };
    const API = window.TIENDA_API;
    if (API) {
      btn.disabled = true; btn.textContent = 'Enviando…';
      try {
        const r = await fetch(`${API}/desistir`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) }); const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'no se ha podido enviar');
        const justif = `JUSTIFICANTE DE DESISTIMIENTO\n${f.querySelector('.lg-a')?.textContent || ''}\n\nReferencia: ${d.ref}\nRecibido: ${d.fecha}\nPedido: ${datos.pedido}\nNombre: ${datos.nombre}\nCorreo: ${datos.correo}\nQué devuelve: ${datos.productos || 'todo el pedido'}\n\nEsta persona ha comunicado que desiste del contrato de compra de ese pedido.\n`;
        ok.innerHTML = `<b>Hemos recibido tu desistimiento</b> del pedido ${t(datos.pedido)} el ${t(d.fecha)} (referencia <b>${t(d.ref)}</b>). ${d.acuse === false ? 'Hoy ya te hemos mandado varios acuses a ese correo, así que este no sale: descarga aquí el justificante.' : `Te hemos mandado el acuse de recibo a <b>${t(datos.correo)}</b>. Si no te llega en unos minutos, mira en spam o escríbenos.`} Ahora comprobamos el pedido y te escribimos con lo que toca hacer. Si todo cuadra, te devolvemos lo pagado en 14 días como mucho. <a href="${URL.createObjectURL(new Blob([justif], { type: 'text/plain;charset=utf-8' }))}" download="desistimiento-${t(d.ref)}.txt">Descargar el justificante</a>`;
        ok.hidden = false; btn.textContent = 'Desistimiento enviado'; ok.scrollIntoView({ block: 'center' }); return;
      } catch (x) { btn.disabled = false; btn.textContent = 'Confirmar desistimiento'; err.textContent = `No se ha podido enviar (${x.message}). Inténtalo otra vez o mándalo por correo con el enlace de abajo.`; err.hidden = false; }
    }
    const para = ((f.querySelector('.lg-a')?.textContent || '').match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [''])[0];
    const cuerpo = `${f.querySelector('.lg-a')?.textContent || ''}\n\nPor la presente le comunico que desisto del contrato de compra del pedido ${datos.pedido}.\nQué devuelvo: ${datos.productos || 'todo el pedido'}\nNombre: ${datos.nombre}\nCorreo: ${datos.correo}\nFecha: ${new Date().toLocaleDateString('es-ES')}`;
    const enlace = `mailto:${para}?subject=${encodeURIComponent(`Desistimiento del pedido ${datos.pedido}`)}&body=${encodeURIComponent(cuerpo)}`;
    ok.innerHTML = `${API ? '' : 'Esta web todavía no envía el formulario por sí sola. '}<a href="${enlace}"><b>Abrir mi correo con el desistimiento ya escrito</b></a> y envíalo a <b>${t(para)}</b>. Guarda el correo enviado: es tu comprobante.`;
    ok.hidden = false; if (!API) location.href = enlace;
  });
  // el formulario llega con lo que ya se sabe: el pedido (enlace de «Mis pedidos») y el nombre y el correo de la cuenta de este navegador
  function rellenaDesist() { const f = document.getElementById('fDesist'); if (!f) return; const p = new URLSearchParams(location.search).get('pedido'); if (p && /^[A-Z]{1,5}-\d{1,9}$/.test(p)) f.pedido.value = p; try { const cu = JSON.parse(localStorage.getItem(`cuenta-${id}`)); if (cu?.email) { f.nombre.value ||= cu.nombre || ''; f.correo.value ||= cu.email; } } catch { /* sin cuenta */ } }
  const arranca = () => { aplica(); aviso(); rellenaDesist(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arranca); else arranca();
})();
