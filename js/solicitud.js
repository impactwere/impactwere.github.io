/* Solicitud del servicio (nosotros.html#contacto) como una conversación: una pregunta cada vez, las respuestas quedan
   como mensajes y se pueden corregir tocándolas. Sin JavaScript se ve como un formulario normal.
   Llega a impactwere@gmail.com por FormSubmit (gratis, sin cuenta); si falla, se ofrece WhatsApp, correo o copiar. */
(() => {
  const form = $('formSol'); if (!form) return;
  const DESTINO = 'https://formsubmit.co/ajax/impactwere@gmail.com';
  const pasos = [...form.querySelectorAll('.paso')];
  const hilo = $('hiloC');
  let i = 0;

  // sugerencias para el tipo de negocio (se puede escribir cualquier cosa)
  const SUGERENCIAS = [...ORDEN.map((k) => PLANTILLAS[k].nombre), 'Tienda de ropa', 'Tienda de alimentación', 'Perfumería', 'Tienda de suplementos', 'Bar o cafetería', 'Inmobiliaria', 'Hotel o casa rural', 'Centro deportivo', 'Despacho o asesoría'];
  $('negocios').innerHTML = SUGERENCIAS.map((s) => `<option value="${esc(s)}">`).join('');
  const pide = new URLSearchParams(location.search).get('negocio'); if (pide) $('fNegocio').value = pide.slice(0, 80);

  // lo que sale del formulario se limpia aquí aunque alguien quite el maxlength o escriba HTML: sin < > ni caracteres de
  // control, y como mucho el largo de su campo (lo que no tiene maxlength, 200)
  const limpio = (n, v) => { const c = form.elements[n]; const max = (c && c.maxLength > 0 && c.maxLength) || (c && c[0] && c[0].maxLength > 0 && c[0].maxLength) || 200;
    return String(v || '').replace(/[<>]/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g, '').trim().slice(0, max); };
  const val = (n) => limpio(n, new FormData(form).get(n));
  const nombre1 = () => val('nombre').split(/\s+/)[0] || '';
  const contactoBueno = (c) => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(c) || c.replace(/\D/g, '').length >= 9;

  function valida(p) {
    const n = p.dataset.p; let bien = true;
    if (n === 'nombre') bien = !!val('nombre');
    if (n === 'negocio') bien = !!val('negocio');
    if (n === 'contacto') bien = contactoBueno(val('contacto'));
    const err = p.querySelector('.error'); if (err) err.hidden = bien;
    if (!bien) requestAnimationFrame(() => { form.scrollTop = form.scrollHeight; });
    if (!bien) { const c = p.querySelector('input:not([type=radio]):not([type=checkbox])'); c?.focus(); c?.setAttribute('aria-invalid', 'true'); }
    else p.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
    return bien;
  }
  function respuesta(p) {
    switch (p.dataset.p) {
      case 'nombre': return val('nombre');
      case 'negocio': return val('negocio');
      case 'servicios': { const s = new FormData(form).getAll('servicios'); return s.length ? s.join(' · ') : 'Lo vemos juntos'; }
      case 'donde': return val('donde') || 'Prefiero contároslo luego';
      case 'contacto': return `${val('contacto')} · ${val('preferencia') === 'Llamada' ? 'mejor llamadme' : `mejor por ${val('preferencia').toLowerCase()}`}`;
      case 'mensaje': return val('mensaje') || 'Nada más, gracias';
      default: return '';
    }
  }
  const pregunta = (p) => p.querySelector('legend').textContent.replace('…', nombre1());

  const historia = (n) => pasos.slice(0, n).map((p, k) => `<div class="msg ella">${esc(pregunta(p))}</div><button type="button" class="msg yo" data-vuelve="${k}" aria-label="Cambiar tu respuesta: ${esc(respuesta(p))}">${esc(respuesta(p))}<small>Cambiar</small></button>`).join('');
  function pinta(conEscribiendo) {
    form.querySelectorAll('[data-nombre]').forEach((s) => { s.textContent = nombre1() || '…'; });
    hilo.innerHTML = historia(i);
    pasos.forEach((p, n) => p.classList.toggle('activo', n === i));
    const actual = pasos[i];
    if (conEscribiendo && !reducido) {
      actual.classList.add('espera'); hilo.insertAdjacentHTML('beforeend', '<div class="msg ella escribe" aria-hidden="true"><i></i><i></i><i></i></div>');
      setTimeout(() => { hilo.querySelector('.escribe')?.remove(); actual.classList.remove('espera'); enfoca(); }, 520);
    } else enfoca();
    $('charla').style.setProperty('--avance', (i / (pasos.length - 1)).toFixed(3));
    $('pasoN').textContent = `${Math.min(i + 1, pasos.length)} de ${pasos.length}`;
  }
  function enfoca() {
    const c = pasos[i].querySelector('input:not([type=radio]):not([type=checkbox]):not(.miel),textarea') || pasos[i].querySelector('input,button');
    if (document.activeElement !== c && form.dataset.empezado) c?.focus({ preventScroll: true });
    hilo.scrollTop = hilo.scrollHeight;
    form.scrollTop = form.scrollHeight;
  }
  // el robot 3D que asoma sobre la conversación da un salto con cada respuesta y saluda al enviar
  const robot = (que) => { const r = document.querySelector('.charla-robot'); if (r && r.obj3d) r.obj3d[que](); };
  function avanza() {
    if (!valida(pasos[i])) return;
    form.dataset.empezado = '1';
    if (i < pasos.length - 1) { i++; pinta(true); robot('impulso'); }
    guarda();
  }

  // lo ya contestado se guarda en esta pestaña (no sale del navegador): si se recarga o se vuelve atrás no se pierde; se borra al enviar
  const CLAVE = 'iw-solicitud';
  const guarda = () => {
    try { const d = { paso: i }; new FormData(form).forEach((v, k) => { if (k[0] !== '_') (d[k] = d[k] || []).push(String(v).slice(0, 600)); }); sessionStorage.setItem(CLAVE, JSON.stringify(d)); } catch { /* sin almacenamiento: no pasa nada */ }
  };
  try {
    const d = JSON.parse(sessionStorage.getItem(CLAVE) || 'null');
    if (d) {
      for (const c of form.elements) {
        if (!c.name || c.name[0] === '_' || !Array.isArray(d[c.name])) continue;
        if (c.type === 'checkbox' || c.type === 'radio') c.checked = d[c.name].includes(c.value);
        else if (!c.value) c.value = d[c.name][0];
      }
      const bueno = (p) => (p.dataset.p === 'nombre' ? !!val('nombre') : p.dataset.p === 'negocio' ? !!val('negocio') : p.dataset.p === 'contacto' ? contactoBueno(val('contacto')) : true);
      const hasta = Math.min(Number(d.paso) || 0, pasos.length - 1);
      while (i < hasta && bueno(pasos[i])) i++;
    }
  } catch { /* guardado ilegible: se empieza de cero */ }

  form.classList.add('chat');
  pinta(false);
  form.addEventListener('click', (e) => {
    if (e.target.closest('.sig, .sig-l')) { e.preventDefault(); avanza(); return; }
    const v = e.target.closest('[data-vuelve]'); if (v) { i = Number(v.dataset.vuelve); form.dataset.empezado = '1'; pinta(false); guarda(); }
  });
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input:not([type=checkbox]):not([type=radio])') && !pasos[i].contains(form.querySelector('[type=submit]'))) { e.preventDefault(); avanza(); }
  });
  form.addEventListener('input', (e) => { const p = e.target.closest('.paso'); if (p) { const err = p.querySelector('.error'); if (err && !err.hidden) valida(p); } guarda(); });

  // ---------- enviar ----------
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    for (let n = 0; n < pasos.length; n++) if (!valida(pasos[n])) { i = n; pinta(false); return; }
    if (val('_honey')) return; // un robot ha rellenado el campo invisible
    const nombre = val('nombre'), negocio = val('negocio'), donde = val('donde'), contacto = val('contacto'), pref = val('preferencia'), msj = val('mensaje');
    const servicios = new FormData(form).getAll('servicios').map((s) => limpio('servicios', s)).join(', ') || 'lo vemos juntos';
    const texto = `Hola, soy ${nombre}. Tengo ${/^(un|una|el|la|mi)\s/i.test(negocio) ? negocio : `un negocio: ${negocio}`}${donde ? ` (${donde})` : ''}. Me interesa: ${servicios}.${msj ? ` ${msj}` : ''} Mi contacto: ${contacto} (prefiero ${pref === 'Llamada' ? 'que me llaméis' : pref.toLowerCase()}).`;
    $('mensaje').textContent = texto;
    const boton = $('fEnviar'); boton.disabled = true; $('formNota').textContent = 'Enviando… puede tardar unos segundos.';
    try {
      const r = await fetch(DESTINO, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ _subject: `Solicitud web: ${nombre} · ${negocio}${donde ? ` · ${donde}` : ''}`, _template: 'table', _captcha: 'false',
          Nombre: nombre, 'Tipo de negocio': negocio, 'Negocio y pueblo': donde || '—', 'Le interesa': servicios, Contacto: contacto, 'Prefiere': pref, Mensaje: msj || '—', Resumen: texto }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || String(d.success) !== 'true') throw new Error(d.message || r.status);
      hilo.innerHTML = historia(pasos.length).replace(/<small>Cambiar<\/small>/g, '').replace(/data-vuelve="\d+"/g, 'disabled');
      pasos.forEach((p) => p.classList.remove('activo'));
      hilo.insertAdjacentHTML('beforeend', `<div class="msg ella recibido" role="status" tabindex="-1">¡Recibido, ${esc(nombre.split(' ')[0])}! Te contestamos en menos de 24 h laborables${pref === 'Llamada' ? ' con una llamada' : pref === 'WhatsApp' ? ' por WhatsApp' : ' por correo'}. Si tienes prisa, llámanos al <a href="tel:+34699416366">${CONFIG.telefono}</a>.</div>`);
      $('formNota').textContent = ''; $('pasoN').textContent = 'Enviada'; robot('saluda'); $('charla').classList.add('enviada'); $('charla').style.setProperty('--avance', 1);
      hilo.scrollTop = hilo.scrollHeight; campo.destello();
      try { sessionStorage.removeItem(CLAVE); } catch { /* da igual */ }
      // que el «recibido» quede a la vista (en el móvil caía debajo de la barra) y lo lea un lector de pantalla
      const fin = hilo.querySelector('.recibido'); fin.scrollIntoView({ block: 'nearest', behavior: reducido ? 'auto' : 'smooth' }); fin.focus({ preventScroll: true });
    } catch {
      // plan B: que lo mande por WhatsApp o correo, o lo copie
      $('resultado').hidden = false;
      $('abrirWa').href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
      $('abrirCorreo').href = `mailto:impactwere@gmail.com?subject=${encodeURIComponent('Solicitud de ' + nombre)}&body=${encodeURIComponent(texto)}`;
      $('formNota').textContent = 'No hemos podido enviarlo ahora. Mándanoslo por WhatsApp o por correo con los botones, o cópialo.';
    } finally { boton.disabled = false; }
  });
  $('copiar').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('mensaje').textContent); $('formNota').textContent = 'Mensaje copiado.'; }
    catch { const r = document.createRange(); r.selectNodeContents($('mensaje')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); $('formNota').textContent = 'Texto seleccionado: cópialo con Ctrl+C.'; }
  });
})();
