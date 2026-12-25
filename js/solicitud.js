/* Borrador local. Compartir con una aplicación y enviar son decisiones de la persona. */
(() => {
  const form = $('formSol'); if (!form) return;
  const pasos = [...form.querySelectorAll('.paso')];
  const hilo = $('hiloC');
  let i = 0;

  // sugerencias para el tipo de negocio (se puede escribir cualquier cosa)
  const SUGERENCIAS = [...ORDEN.map((k) => PLANTILLAS[k].nombre), 'Tienda de ropa', 'Tienda de alimentación', 'Perfumería', 'Tienda de suplementos', 'Bar o cafetería', 'Inmobiliaria', 'Hotel o casa rural', 'Centro deportivo', 'Despacho o asesoría'];
  $('negocios').innerHTML = SUGERENCIAS.map((s) => `<option value="${esc(s)}">`).join('');
  // desde la portada el nombre llega tras la almohadilla (#contacto?negocio=…), que no sale del navegador; se lee y se deja el ancla limpia
  const [ancla, datos] = location.hash.split('?'); if (datos) location.replace(ancla);
  const trae = new URLSearchParams(datos || location.search), pide = trae.get('negocio'); if (pide) $('fNegocio').value = pide.slice(0, 80);
  // y desde «Monta tu web» (Servicios), las piezas elegidas: se marcan sus servicios y se escriben en el mensaje, que se puede cambiar
  const PIEZAS = { reservas: ['reservas'], tienda: ['tienda online', 'Tienda online'], cuentas: ['cuentas de cliente'], asistente: ['asistente que contesta', 'Asistente de WhatsApp'], panel: ['panel del equipo', 'App o panel de gestión'] };
  const piezas = (trae.get('monta') || '').split(',').filter((x) => Object.hasOwn(PIEZAS, x)).map((x) => PIEZAS[x]);
  if (piezas.length) {
    for (const s of ['Página web', ...piezas.map((x) => x[1])]) { const c = form.querySelector(`[name=servicios][value="${s}"]`); if (c) c.checked = true; }
    $('fMensaje').value = `Quiero una web con ${new Intl.ListFormat('es').format(piezas.map((x) => x[0]))}.`;
  }

  // lo que sale del formulario se limpia aquí aunque alguien quite el maxlength o escriba HTML: sin < > ni caracteres de
  // control, y como mucho el largo de su campo (lo que no tiene maxlength, 200)
  const limpio = (n, v) => { const c = form.elements[n]; const max = (c && c.maxLength > 0 && c.maxLength) || (c && c[0] && c[0].maxLength > 0 && c[0].maxLength) || 200;
    return String(v || '').replace(/[<>]/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '').trim().slice(0, max); };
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
  function descartaVista() {
    $('resultado').hidden = true;
    $('mensaje').textContent = '';
    $('abrirWa').removeAttribute('href');
    $('abrirCorreo').removeAttribute('href');
    $('formNota').textContent = '';
  }
  function pinta(conEscribiendo) {
    descartaVista();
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

  // Solo se conserva un borrador si lo pide el visitante. No se guardan las vistas previas.
  const CLAVE = 'iw-solicitud';
  const recordar = $('guardarBorrador');
  const olvida = () => { try { sessionStorage.removeItem(CLAVE); } catch { /* sin permiso */ } };
  const guarda = () => {
    if (!recordar.checked) { olvida(); return; }
    try { const d = { paso: i, solicitado: true }; new FormData(form).forEach((v, k) => { if (k[0] !== '_') (d[k] = d[k] || []).push(String(v).slice(0, 800)); }); sessionStorage.setItem(CLAVE, JSON.stringify(d)); } catch { recordar.checked = false; olvida(); $('formNota').textContent = 'Este navegador no permite guardar el borrador. Puedes continuar aquí.'; }
  };
  try {
    const d = JSON.parse(sessionStorage.getItem(CLAVE) || 'null');
    if (d && !d.solicitado) olvida();
    if (d && d.solicitado === true) {
      recordar.checked = true;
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
  form.addEventListener('input', (e) => { if (e.target !== recordar) descartaVista(); const p = e.target.closest('.paso'); if (p) { const err = p.querySelector('.error'); if (err && !err.hidden) valida(p); } guarda(); });

  // ---------- preparar sin enviar ----------
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    for (let n = 0; n < pasos.length; n++) if (!valida(pasos[n])) { i = n; pinta(false); return; }
    if (val('_honey')) return; // un robot ha rellenado el campo invisible
    const nombre = val('nombre'), negocio = val('negocio'), donde = val('donde'), contacto = val('contacto'), pref = val('preferencia'), msj = val('mensaje');
    const servicios = new FormData(form).getAll('servicios').map((s) => limpio('servicios', s)).join(', ') || 'lo vemos juntos';
    const texto = `Hola, soy ${nombre}. Tengo ${/^(un|una|el|la|mi)\s/i.test(negocio) ? negocio : `un negocio: ${negocio}`}${donde ? ` (${donde})` : ''}. Me interesa: ${servicios}.${msj ? ` ${msj}` : ''} Mi contacto: ${contacto} (prefiero ${pref === 'Llamada' ? 'que me llaméis' : pref.toLowerCase()}).`;
    $('mensaje').textContent = texto;
    $('abrirWa').href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
    $('abrirCorreo').href = 'mailto:impactwere@gmail.com?subject=Solicitud%20de%20demo&body=' + encodeURIComponent(texto);
    $('resultado').hidden = false;
    $('resultado').focus({ preventScroll: true });
    $('resultado').scrollIntoView({ block: 'center', behavior: reducido ? 'auto' : 'smooth' });
    robot('saluda');
  });
  $('borrarBorrador').addEventListener('click', () => {
    form.reset(); recordar.checked = false; olvida();
    form.querySelectorAll('[aria-invalid]').forEach(c => c.removeAttribute('aria-invalid'));
    form.querySelectorAll('.error').forEach(c => { c.hidden = true; });
    i = 0; pinta(false); $('fNombre').focus();
    $('formNota').textContent = 'Se ha borrado el borrador de esta pestaña.';
  });
  $('copiar').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('mensaje').textContent); $('formNota').textContent = 'Mensaje copiado.'; }
    catch { const r = document.createRange(); r.selectNodeContents($('mensaje')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); $('formNota').textContent = 'Texto seleccionado: cópialo con Ctrl+C.'; }
  });
  form.hidden = false;
})();
