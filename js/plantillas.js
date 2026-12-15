/* Plantillas (plantillas.html). Una sola barra arriba elige el negocio y todo se adapta a él:
   - la escena: el portátil en 3D enseña su web (js/objeto3d.js, data-fija), el móvil su versión de móvil, y el fondo se tiñe con su color,
     una foto desenfocada de su web y sus iconos flotando;
   - la ficha: qué resuelve, la web y el panel de ejemplo y el enlace para pedirla;
   - el vídeo de su plantilla (en las tiendas, que no tienen vídeo, sus cuatro ejemplos);
   - la guía: el nombre del negocio en el título.
   Enlaces: plantillas.html#taller, #veterinaria… (el nombre del vídeo o la clave), #tiendas o #tienda-moda.
   Miniaturas de la barra de avance: video/miniaturas/<vídeo>.jpg, una cada 3 s en mosaico de 10 columnas de 192×108 (ver README). */
(() => {
  const barra = $('plBarra'); if (!barra) return;
  const main = $('principal'), escena = $('plEscena'), info = $('plInfo'), portatil = $('plPortatil'), movil = $('plMovil'), foto = $('plFoto'), iconos = $('plIconos');
  const v = $('plVideo'), panel = $('plPanel'), visor = $('plVisor'), tiendasEl = $('tiendas');
  const EXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const FLECHA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---------- los negocios: los 13 oficios (PLANTILLAS, en js/comun.js) y las 4 tiendas de ejemplo ----------
  const PUNTOS_TIENDA = [['h03-10', 'Catálogo con buscador y categorías'], ['h03-03', 'Carrito y pago de prueba: no se cobra nada'], ['h01-02', 'Un asistente que recomienda y resuelve dudas'], ['h02-04', 'Panel de gestión con pedidos y stock']];
  const TIENDA = (clave, ruta, nombre, tipo, color, orbita) => ({ nombre, tipo, color, icono: 'h03-11', tienda: true, ruta, clave,
    quien: `Tienda online · ${nombre.toLowerCase()}`, palabra: 'tu tienda', web: `tiendas/${ruta}/`, panelUrl: `tiendas/${ruta}/gestion/`, pantalla: `ejemplos/${ruta}.jpg`,
    movil: `previa/tienda-${ruta}-m.webp`, fondo: `ejemplos/pantallas/fondo-${ruta}.jpg`, orbita, puntos: PUNTOS_TIENDA });
  const N = {};
  for (const k of ORDEN) {
    const p = PLANTILLAS[k];
    N[k] = { ...p, clave: p.video, panelUrl: `${p.web}panel/`, pantalla: `ejemplos/pantallas/${p.video}.jpg`, movil: `previa/${p.video}-m.webp`, fondo: `ejemplos/pantallas/fondo-${p.video}.jpg` };
  }
  const TIENDAS = {
    suple: TIENDA('tienda-suplementos', 'suplementos', 'Suplementos', 'Forja Nutrición', '--t-suple', ['h03-11', 'h04-01', 'h03-10', 'h03-09', 'h03-03', 'h04-05', 'h03-06', 'h03-15']),
    moda: TIENDA('tienda-moda', 'moda', 'Moda', 'Lona & Hilo', '--t-moda', ['h03-11', 'h03-07', 'h03-10', 'h03-08', 'h03-03', 'h03-09', 'h03-06', 'h03-15']),
    perfu: TIENDA('tienda-perfumeria', 'perfumeria', 'Perfumería', 'Ámbar y Lirio', '--t-perfu', ['h03-11', 'h03-08', 'h03-07', 'h03-10', 'h03-03', 'h08-06', 'h03-06', 'h03-15']),
    alim: TIENDA('tienda-alimentacion', 'alimentacion', 'Alimentación', 'La Despensa de Olmo', '--t-alim', ['h03-11', 'h03-10', 'h06-12', 'h03-07', 'h03-03', 'h06-14', 'h03-06', 'h03-09']),
  };
  Object.assign(N, TIENDAS);
  // avisos del panel de ejemplo de la guía, por negocio: [icono, qué es, quién y qué, botón, lo que pasa al pulsarlo] (personas y datos inventados)
  const T = (k, l) => l.map(([i, a, b, c, d]) => [N[k].color, i, a, b, c, d]);
  const AVISOS = {
    gym: [['h03-01', 'Pago por confirmar', 'Lucía · cuota de diciembre · dice que hizo el Bizum', 'Confirmar pago', 'Lucía recibe: «Pago confirmado ✅ ¡Gracias!»'], ['h01-11', 'Se ha liberado una plaza', 'Pilates del jueves 19:00 · 2 en lista de espera', 'Avisar a la siguiente', 'Aviso enviado a la primera de la lista'], ['h02-15', 'Clase que no se da', 'Spinning del sábado · el monitor no puede', 'Avisar a los 8 apuntados', '8 avisos enviados; la clase ya no se ofrece'], ['h01-02', 'Quiere darse de baja', 'Marcos · pregunta cómo dejar la cuota', 'Contestar', 'Le contestas tú desde aquí, por el mismo chat']],
    auto: [['h01-11', 'Práctica anulada', 'Jueves 10:00 con Javier · queda el hueco libre', 'Ofrecer el hueco', 'Ofrecido a quien esperaba con Javier'], ['h03-01', 'Bono por confirmar', 'Irene · bono de 10 prácticas · transferencia', 'Confirmar pago', 'Irene recibe su saldo actualizado'], ['h01-16', 'Pregunta que el bot no supo', '«¿puedo examinarme con mi coche?» · 3 veces esta semana', 'Enseñar respuesta', 'Hecho: la próxima vez contesta él solo'], ['h01-02', 'Quiere hablar con la oficina', 'Pablo · duda con la documentación de la DGT', 'Contestar', 'Le contestas desde aquí y le llega por el mismo chat']],
    rest: [['h01-02', 'Alergia en una reserva', 'Nuria · mesa para 4 el viernes · celíaca', 'Pasar a cocina', 'Cocina lo tiene apuntado en la reserva'], ['h01-11', 'Se ha liberado una mesa', 'Sábado 21:30 para 2 · 3 en lista de espera', 'Avisar al siguiente', 'Aviso enviado al primero de la lista'], ['h01-16', 'Pregunta que el bot no supo', '«¿se puede venir con perro a la terraza?»', 'Enseñar respuesta', 'Hecho: la próxima vez contesta él solo'], ['h02-15', 'Grupo grande', 'Comida de empresa · 14 personas · 20 de diciembre', 'Contestar', 'Le contestas tú: los grupos los lleva una persona']],
    pelu: [['h01-11', 'Se ha liberado un hueco', 'Jueves 16:30 con Sara · 2 en lista de espera', 'Avisar a la siguiente', 'Aviso enviado a la primera de la lista'], ['h01-02', 'Quiere hablar con alguien', 'Elena · quiere un cambio de color grande', 'Contestar', 'Le contestas desde aquí y le llega por el mismo chat'], ['h02-15', 'Cita que se cambia', 'Raúl · pasa su corte del martes al miércoles', 'Aceptar', 'Raúl recibe su cita nueva confirmada'], ['h01-16', 'Pregunta que el bot no supo', '«¿hacéis recogidos para bodas a domicilio?»', 'Enseñar respuesta', 'Hecho: la próxima vez contesta él solo']],
    este: [['h01-02', 'Duda de salud', 'Laura · embarazada, pregunta por un tratamiento', 'Contestar', 'Le contestas tú: lo de salud lo lleva una persona'], ['h03-01', 'Bono por confirmar', 'Ana · bono de 5 sesiones · Bizum', 'Confirmar pago', 'Ana recibe: «Bono activado ✅»'], ['h01-11', 'Se ha liberado un hueco', 'Viernes 12:00 · limpieza facial con Marta', 'Ofrecer el hueco', 'Ofrecido a quien lo esperaba'], ['h01-16', 'Pregunta que el bot no supo', '«¿el láser vale para piel morena?»', 'Enseñar respuesta', 'Hecho: la próxima vez contesta él solo']],
    fisio: [['h01-02', 'Dolor fuerte', 'Jorge · se ha caído y no puede apoyar el pie', 'Llamarle', 'Le llamas tú: lo urgente nunca lo lleva el bot'], ['h02-15', 'Recordatorios de mañana', '9 sesiones · listos para enviar', 'Aprobar y enviar', '9 recordatorios enviados'], ['h03-01', 'Mutua por comprobar', 'Carmen · pregunta si cubre su seguro', 'Contestar', 'Le contestas desde aquí y le llega por el mismo chat'], ['h01-11', 'Sesión anulada', 'Martes 18:00 con Alberto · hueco libre', 'Ofrecer el hueco', 'Ofrecido a quien esperaba con Alberto']],
    dental: [['h01-02', 'Dolor o diente roto', 'Sergio · se le ha partido una muela', 'Darle cita hoy', 'Sergio tiene hueco de urgencia a las 17:00'], ['h03-01', 'Duda de financiación', 'Pilar · presupuesto de ortodoncia', 'Contestar', 'Le contestas tú con su presupuesto delante'], ['h02-15', 'Revisiones pendientes', '12 pacientes · toca revisión de 6 meses', 'Avisar a los 12', '12 avisos enviados para pedir cita'], ['h01-11', 'Cita anulada', 'Lunes 9:30 · limpieza con la higienista', 'Ofrecer el hueco', 'Ofrecido a quien esperaba esa semana']],
    vet: [['h01-02', 'Urgencia', 'Toby · ha comido chocolate', 'Pasar a guardia', 'Le das el teléfono de guardia al momento'], ['h02-15', 'Vacunas que tocan', '7 mascotas · vacuna anual este mes', 'Avisar a los dueños', '7 avisos enviados para pedir cita'], ['h01-11', 'Cita anulada', 'Miércoles 11:00 · peluquería canina', 'Ofrecer el hueco', 'Ofrecido a quien lo esperaba'], ['h01-16', 'Pregunta que el bot no supo', '«¿atendéis hurones?»', 'Enseñar respuesta', 'Hecho: la próxima vez contesta él solo']],
    clin: [['h01-02', 'Algo delicado', 'Un paciente pide hablar con su especialista', 'Contestar', 'Le contestas tú: lo delicado lo lleva una persona'], ['h02-15', 'Sesión online', 'Jueves 19:00 · pide hacerla por vídeo', 'Aceptar', 'Recibe el enlace de la videollamada'], ['h01-11', 'Cita anulada', 'Martes 10:00 con la psicóloga · hueco libre', 'Ofrecer el hueco', 'Ofrecido a quien esperaba'], ['h03-01', 'Pago por confirmar', 'Sesión del lunes · transferencia', 'Confirmar pago', 'Recibe: «Pago confirmado ✅»']],
    acad: [['h02-15', 'Prueba de nivel', 'Andrea · inglés B2 · quiere hacerla el sábado', 'Darle hora', 'Andrea recibe su prueba confirmada'], ['h01-02', 'Baja de un alumno', 'Familia de Hugo · pregunta por la devolución', 'Pasar a secretaría', 'Secretaría lo lleva con el historial delante'], ['h01-11', 'Plaza libre en un grupo', 'Matemáticas 2.º ESO · martes y jueves', 'Avisar a la lista', 'Aviso enviado a quien esperaba plaza'], ['h01-16', 'Pregunta que el bot no supo', '«¿preparáis el examen de Cambridge C1?»', 'Enseñar respuesta', 'Hecho: la próxima vez contesta él solo']],
    opt: [['h01-02', '¿Están mis gafas?', 'Rosa · encargó progresivas hace 8 días', 'Contestar', 'Le contestas tú: sus gafas llegan el jueves'], ['h02-15', 'Revisión de vista', 'Manuel · pide graduarse el sábado', 'Darle hora', 'Manuel recibe su cita con el optometrista'], ['h01-11', 'Cita anulada', 'Viernes 17:30 · adaptación de lentillas', 'Ofrecer el hueco', 'Ofrecido a quien lo esperaba'], ['h01-16', 'Pregunta que el bot no supo', '«¿tenéis gafas de natación graduadas?»', 'Enseñar respuesta', 'Hecho: la próxima vez contesta él solo']],
    taller: [['h01-02', '¿Está mi coche?', 'Óscar · dejó el coche ayer para la revisión', 'Contestar', 'Le contestas tú: lo tiene listo a las 13:00'], ['h03-01', 'Presupuesto por aprobar', 'Seat Ibiza · pastillas y discos delanteros', 'Enviar presupuesto', 'El cliente lo recibe y lo acepta por el chat'], ['h01-11', 'Cita anulada', 'Martes 8:00 · cambio de aceite', 'Ofrecer el hueco', 'Ofrecido a quien lo esperaba'], ['h01-16', 'Pregunta que el bot no supo', '«¿me dejáis coche de sustitución?»', 'Enseñar respuesta', 'Hecho: la próxima vez contesta él solo']],
    escuela: [['h01-02', 'Ausencia', 'Familia de Lola · hoy no viene, tiene fiebre', 'Apuntar', 'Apuntado en el aula de Lola'], ['h02-15', 'Visita a la escuela', 'Familia de Leo · quiere verla el viernes', 'Darle hora', 'La familia recibe su visita confirmada'], ['h03-01', 'Duda del cheque guardería', 'Familia de Nora · pregunta cómo pedirlo', 'Contestar', 'Le contestas tú desde aquí'], ['h01-11', 'Plaza libre', 'Aula de 1 a 2 años · 1 plaza desde enero', 'Avisar a la lista', 'Aviso enviado a la primera familia de la lista']],
  };
  const AVISOS_TIENDA = [['h03-11', 'Pedido nuevo', 'Pedido de prueba · 2 artículos · pago simulado', 'Preparar', 'El cliente recibe: «Tu pedido está en camino»'], ['h03-10', 'Queda poco stock', 'Un artículo con 2 unidades', 'Reponer', 'Apuntado para el próximo pedido al proveedor'], ['h01-02', 'Duda de una clienta', '¿Qué talla o tamaño le va mejor?', 'Contestar', 'Le contestas desde aquí y le llega por el mismo chat'], ['h03-01', 'Devolución pedida', 'Pedido de prueba · quiere cambiarlo', 'Aceptar', 'El cliente recibe cómo devolverlo']];
  for (const k of ORDEN) N[k].tareas = T(k, AVISOS[k]);
  for (const k of Object.keys(TIENDAS)) N[k].tareas = T(k, AVISOS_TIENDA);
  const LISTA = [...ORDEN, ...Object.keys(TIENDAS)];
  const t2s = (t) => { t = Math.max(0, Math.floor(t || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const color = (n) => css(n.color) || '#A07BE0';

  // ---------- la barra ----------
  const boton = (k) => { const n = N[k]; return `<button type="button" class="pl-of" role="tab" id="pl-${k}" data-k="${k}" aria-controls="plEscena" aria-selected="false" tabindex="-1" style="--k:var(${n.color})">${ic(n.icono)}${esc(n.nombre)}</button>`; };
  barra.innerHTML = ORDEN.map(boton).join('') + '<span class="pl-sep" aria-hidden="true">Tiendas online</span>' + Object.keys(TIENDAS).map(boton).join('');
  const botones = [...barra.querySelectorAll('.pl-of')];
  const caja = $('plBarraCaja'), ant = $('plAnt'), sig = $('plSig');
  const bordes = () => { const max = barra.scrollWidth - barra.clientWidth - 2; ant.hidden = barra.scrollLeft <= 2; sig.hidden = barra.scrollLeft >= max; };
  ant.addEventListener('click', () => barra.scrollBy({ left: -barra.clientWidth * 0.7 })); sig.addEventListener('click', () => barra.scrollBy({ left: barra.clientWidth * 0.7 }));
  barra.addEventListener('scroll', bordes, { passive: true }); addEventListener('resize', bordes);

  // el portátil: una pantalla por negocio, en el mismo orden que la barra
  portatil.dataset.pantallas = LISTA.map((k) => `${N[k].pantalla}|${N[k].nombre}`).join(';');

  // ---------- elegir ----------
  let actual = null, reloj = 0;
  function pintaIconos(n) {
    // ocho iconos del negocio repartidos por el fondo, a distinta profundidad, que flotan despacio
    const SITIOS = [[6, 18, 46, .5], [16, 72, 30, .35, 1], [30, 8, 26, .3, 1], [47, 86, 22, .28, 1], [64, 12, 34, .4], [78, 64, 54, .5], [90, 26, 28, .32, 1], [94, 84, 38, .4]];
    iconos.innerHTML = SITIOS.map(([x, y, t, o, lejos], i) => `<i class="ic${lejos ? ' lejos' : ''}" style="--i:url(/iconos/${n.orbita[i % n.orbita.length]}.png);left:${x}%;top:${y}%;font-size:${t}px;--o:${o};--d:${8 + (i % 4) * 2.5}s;--r:${-i * 1.3}s;--dx:${(i % 2 ? -1 : 1) * (8 + i * 2)}px;--dy:${-14 - (i % 3) * 8}px;animation-delay:${i * 40}ms,${-i * 1.3}s"></i>`).join('');
  }
  function pintaInfo(n, k) {
    escena.setAttribute('aria-labelledby', `pl-${k}`);
    info.innerHTML = `<span class="pl-quien">${esc(n.quien)}</span>
      <h2 class="pl-nombre">${ic(n.icono)}${n.tienda ? esc(n.tipo) : esc(n.nombre)}</h2>
      <ul class="pl-puntos">${n.puntos.map(([i, x]) => `<li>${ic(i)}${esc(x)}</li>`).join('')}</ul>
      <div class="pl-botones"><a class="boton p" href="${n.web}" target="_blank" rel="noopener">${n.tienda ? 'Abrir la tienda' : 'Abrir la web de ejemplo'}${EXT}</a><a class="boton s" href="${n.panelUrl}" target="_blank" rel="noopener">Ver su panel${EXT}</a></div>
      <a class="pl-quiero" href="nosotros.html?negocio=${encodeURIComponent(n.tienda ? `Tienda online (${n.nombre.toLowerCase()})` : n.nombre)}#contacto">La quiero para mi negocio${FLECHA}</a>
      <p class="pl-nota">Negocio y datos de demostración${n.tienda ? '' : ` · vídeo de ${n.dur} más abajo`}.</p>`;
  }
  function pintaVideo(n) {
    const sinVideo = !!n.tienda;
    visor.hidden = sinVideo; tiendasEl.hidden = !sinVideo;
    $('plVidNombre').textContent = sinVideo ? 'una tienda online' : `${/^(clínica|academia|autoescuela|peluquería|óptica|escuela)/i.test(n.nombre) ? 'una' : 'un'} ${n.nombre.toLowerCase()}`;
    $('plVidTxt').textContent = sinVideo ? 'Las cuatro tiendas de ejemplo, abiertas: añade al carrito, paga de prueba y mira el pedido en su panel. Nada se cobra.'
      : `En el vídeo: ${n.que}. Grabación de pantalla con datos de demostración (${n.dur}).`;
    tiendasEl.querySelectorAll('.pl-tienda').forEach((li) => li.classList.toggle('elegida', li.querySelector('a').getAttribute('href') === n.web));
    const avisos = { tareas: n.tareas, nombre: `Panel · ${n.tienda ? n.tipo : n.nombre}` };
    if (window.iwPanel) window.iwPanel(avisos); else window.iwPanelPendiente = avisos;
    $('plGuiaNombre').textContent = n.palabra === 'tu tienda' ? 'tu tienda' : `tu ${n.palabra}`;
    if (sinVideo) { v.pause(); return; }
    $('plSello').innerHTML = `${ic(n.icono)}${esc(n.nombre)} · ${n.dur}`;
    $('plPlayTxt').textContent = `Ver el vídeo de ${n.nombre.toLowerCase()}`;
    v.setAttribute('aria-label', `Vídeo de la plantilla de ${n.nombre.toLowerCase()}, ${n.dur}`);
    $('tPreviaImg').style.backgroundImage = `url(video/miniaturas/${n.video}.jpg)`;
    if (v.getAttribute('src') === `video/${n.video}.mp4` || v.dataset.memoria === `video/${n.video}.mp4`) return;
    v.pause(); panel.classList.remove('suena', 'en-marcha'); $('plAviso').hidden = true;
    panel.classList.add('cambia');
    setTimeout(() => { delete v.dataset.memoria; v.poster = `video/${n.video}.jpg`; v.src = `video/${n.video}.mp4`; v.load(); panel.classList.remove('cambia'); pintaTiempo(); }, 220);
  }
  function elige(k, { foco = false, marca = true } = {}) {
    if (!N[k] || k === actual) return; actual = k;
    const n = N[k], c = color(n);
    botones.forEach((b) => { const si = b.dataset.k === k; b.setAttribute('aria-selected', String(si)); b.tabIndex = si ? 0 : -1; if (si && foco) b.focus(); });
    const b = barra.querySelector(`[data-k="${k}"]`);   // solo se mueve la barra, nunca la página
    if (b) barra.scrollTo({ left: b.offsetLeft - (barra.clientWidth - b.offsetWidth) / 2, behavior: reducido ? 'auto' : 'smooth' });
    main.style.setProperty('--kc', c);
    $('plantillas').style.setProperty('--k', `var(${n.color})`); panel.style.setProperty('--k', `var(${n.color})`);
    // fondo y móvil: se funden al cambiar
    clearTimeout(reloj); foto.classList.add('cambia'); movil.classList.add('cambia');
    reloj = setTimeout(() => {
      foto.style.backgroundImage = `url(${n.fondo})`; foto.classList.remove('cambia');
      const fin = () => movil.classList.remove('cambia');
      movil.onload = fin; movil.onerror = fin; movil.src = n.movil; if (movil.complete) fin();
    }, reducido ? 0 : 200);
    pintaIconos(n); pintaInfo(n, k); pintaVideo(n);
    if (portatil.obj3d) { portatil.obj3d.pantalla(LISTA.indexOf(k)); portatil.obj3d.luz(c); }
    if (marca) history.replaceState(null, '', `#${n.clave}`);
    colorActivo?.(ORDEN.includes(k) ? k : 'gym');
  }
  portatil.addEventListener('obj3d:listo', () => { if (actual) { portatil.obj3d.pantalla(LISTA.indexOf(actual)); portatil.obj3d.luz(color(N[actual])); } });
  barra.addEventListener('click', (e) => { const b = e.target.closest('.pl-of'); if (b) elige(b.dataset.k); });
  barra.addEventListener('keydown', (e) => {
    const paso = { ArrowRight: 1, ArrowLeft: -1, Home: -99, End: 99 }[e.key]; if (!paso) return; e.preventDefault();
    const i = LISTA.indexOf(actual), j = Math.abs(paso) === 99 ? (paso < 0 ? 0 : LISTA.length - 1) : (i + paso + LISTA.length) % LISTA.length;
    elige(LISTA[j], { foco: true });
  });

  // ---------- el vídeo: mandos propios ----------
  /* El iPhone pide los vídeos por trozos; si el alojamiento no los da así, se descarga entero y se reproduce desde memoria. */
  let memoria = null;
  async function desdeMemoria() {
    if (v.dataset.memoria === v.getAttribute('src')) return;
    const aviso = $('plAviso'); aviso.textContent = 'Cargando el vídeo…'; aviso.hidden = false;
    try {
      const r = await fetch(v.getAttribute('src')); if (!r.ok) throw 0;
      const b = await r.blob(); if (memoria) URL.revokeObjectURL(memoria);
      memoria = URL.createObjectURL(b.type ? b : new Blob([b], { type: 'video/mp4' }));
      const original = v.getAttribute('src'); v.src = memoria; v.dataset.memoria = original;
      aviso.textContent = 'Listo: pulsa ▶ para verlo.'; await v.play().catch(() => {}); if (!v.paused) aviso.hidden = true;
    } catch { aviso.textContent = 'Este visor no deja reproducir el vídeo. Abre el enlace en Safari o Chrome (no dentro de WhatsApp o Instagram).'; }
  }
  const play = () => { panel.classList.add('suena'); v.play().catch((e) => { if (e && e.name !== 'NotAllowedError' && e.name !== 'AbortError') desdeMemoria(); }); };
  const alterna = () => (v.paused ? play() : v.pause());
  $('plPlay').addEventListener('click', play);
  $('mPlay').addEventListener('click', alterna);
  v.addEventListener('click', alterna);
  v.addEventListener('error', () => { if (panel.classList.contains('suena') && !v.src.startsWith('blob:')) desdeMemoria(); });
  v.addEventListener('play', () => { panel.classList.add('suena', 'en-marcha'); $('mPlay').setAttribute('aria-label', 'Pausar'); });
  v.addEventListener('pause', () => { panel.classList.remove('en-marcha'); $('mPlay').setAttribute('aria-label', 'Reproducir'); });
  v.addEventListener('ended', () => { panel.classList.remove('suena'); });
  v.addEventListener('playing', () => { $('plAviso').hidden = true; });
  // en cuanto el ratón se acerca al vídeo, empieza a cargarlo: al pulsar ya arranca sin esperar
  panel.addEventListener('pointerenter', () => { if (v.preload !== 'auto') v.preload = 'auto'; }, { passive: true });
  $('mSon').addEventListener('click', () => { v.muted = !v.muted; panel.classList.toggle('mudo', v.muted); $('mSon').setAttribute('aria-label', v.muted ? 'Poner el sonido' : 'Quitar el sonido'); });
  $('mGrande').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (panel.requestFullscreen) panel.requestFullscreen().catch(() => {});
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  });
  panel.addEventListener('keydown', (e) => { if (e.key === ' ' && e.target === panel) { e.preventDefault(); alterna(); } });

  // barra de avance con vista previa
  const PASO = 3, COLS = 10, linea = $('lineaT');
  function pintaTiempo() {
    const d = v.duration || 0, t = v.currentTime || 0;
    $('tHecho').style.transform = `scaleX(${d ? t / d : 0})`; $('tCabezal').style.left = `${d ? t / d * 100 : 0}%`;
    $('tTiempo').textContent = `${t2s(t)} / ${t2s(d)}`;
    linea.setAttribute('aria-valuenow', d ? Math.round(t / d * 100) : 0); linea.setAttribute('aria-valuetext', t2s(t));
    if (v.buffered.length && d) $('tCargado').style.transform = `scaleX(${v.buffered.end(v.buffered.length - 1) / d})`;
  }
  ['timeupdate', 'loadedmetadata', 'progress', 'durationchange'].forEach((ev) => v.addEventListener(ev, pintaTiempo));
  const fraccion = (e) => { const r = linea.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  function previa(e) {
    const f = fraccion(e), d = v.duration || 0; if (!d) return;
    const t = f * d, i = Math.min(Math.floor(t / PASO), Math.ceil(d / PASO) - 1);
    const pv = $('tPrevia'); pv.style.left = `${f * 100}%`; pv.classList.add('visible');
    $('tPreviaImg').style.backgroundPosition = `${-(i % COLS) * 192}px ${-Math.floor(i / COLS) * 108}px`;
    $('tPreviaT').textContent = t2s(t);
  }
  let arrastra = false;
  linea.addEventListener('pointermove', (e) => { previa(e); if (arrastra && v.duration) v.currentTime = fraccion(e) * v.duration; });
  linea.addEventListener('pointerleave', () => { if (!arrastra) $('tPrevia').classList.remove('visible'); });
  linea.addEventListener('pointerdown', (e) => { if (!v.duration) { play(); return; } arrastra = true; linea.setPointerCapture(e.pointerId); v.currentTime = fraccion(e) * v.duration; panel.classList.add('suena'); });
  linea.addEventListener('pointerup', () => { arrastra = false; $('tPrevia').classList.remove('visible'); });
  linea.addEventListener('keydown', (e) => {
    const paso = { ArrowRight: 5, ArrowLeft: -5, PageUp: 30, PageDown: -30 }[e.key]; if (paso === undefined || !v.duration) return;
    e.preventDefault(); v.currentTime = Math.min(v.duration, Math.max(0, v.currentTime + paso));
  });
  const VEL = [1, 1.5, 2];
  $('mVel').addEventListener('click', () => {
    const n = VEL[(VEL.indexOf(v.playbackRate) + 1) % VEL.length] || 1; v.playbackRate = n;
    $('mVel').textContent = `${String(n).replace('.', ',')}×`; $('mVel').setAttribute('aria-label', `Velocidad: ${n === 1 ? 'normal' : `${n} veces`}`);
  });
  v.addEventListener('loadstart', () => { v.playbackRate = 1; $('mVel').textContent = '1×'; });

  // ---------- arranque: el negocio del enlace (#taller, #tienda-moda, #tiendas…) o el gimnasio ----------
  function delEnlace() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === 'tiendas') { elige('suple', { marca: false }); return true; }
    const k = LISTA.find((x) => x === h || N[x].clave === h || N[x].video === h); if (!k) return false;
    elige(k, { marca: false }); return true;
  }
  if (!delEnlace()) elige('gym', { marca: false });
  bordes(); pintaTiempo();
  addEventListener('hashchange', delEnlace);
})();
