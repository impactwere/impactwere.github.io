/* Plantillas (plantillas.html). Diecinueve locales en fila, los de la calle: se pasea por ellos con el dedo, las flechas o el desplegable
   y el del centro es el elegido. Todo lo de abajo se adapta a él:
   - la web entera (una captura y, si se puede, un paseo grabado) y, delante, la portada del móvil. Con el teléfono de pie, en su lugar,
     tres pantallas que se pasan con el dedo (.pantallas). Las dos flechas (.pl-otro) pasan a otro negocio sin subir a la calle;
   - la ficha: qué resuelve, la web y el panel de ejemplo y el enlace para pedirla;
   - el vídeo de su plantilla (una cita en los oficios y una compra en las tiendas) y los avisos del panel de la guía.
   Los locales los escribe construir.py (<!-- calle:fila -->), en el orden de LISTA.
   Enlaces: plantillas.html#taller, #veterinaria… (el nombre del vídeo o la clave), #tienda-moda o #tiendas (la primera).
   Miniaturas de la barra de avance: video/miniaturas/<vídeo>.jpg, una cada 3 s en mosaico de 10 columnas de 192×108 (ver README). */
(() => {
  const fila = $('plFila'); if (!fila) return;
  const info = $('plInfo'), mas = $('plMas'), foto = $('plWeb'), paseo = $('plPasea'), movil = $('plMovil'), cristal = $('plCristal'), sel = $('plSel');
  const v = $('plVideo'), panel = $('plPanel');

  // ---------- los negocios: los 15 oficios (PLANTILLAS, en js/comun.js) y las 4 tiendas de ejemplo ----------
  const MARCA = { gym: 'Atalaya', auto: 'Rotonda', rest: 'Casa Encina', pelu: 'Malva', este: 'Lirio', fisio: 'Henares', dental: 'Sonrisa Alcarria', vet: 'Huellas', clin: 'Alcarria', acad: 'Alcázar', opt: 'Mirada Clara', taller: 'Motor Henares', escuela: 'Pequeñines', inmo: 'Portal 9', ases: 'Matriz' };
  const PUNTOS_TIENDA = ['Catálogo con buscador y categorías', 'Carrito y pago de prueba: no se cobra nada', 'Un asistente que recomienda y resuelve dudas', 'Panel de gestión con pedidos y stock'];
  const TIENDA = (ruta, nombre, marca, color) => ({ nombre, marca, color, tienda: true, clave: `tienda-${ruta}`, video: `tienda-${ruta}`, que: 'el escaparate, una compra pagada desde el móvil y el pedido en su panel, con el stock ya descontado', quien: 'Vende por la web y por WhatsApp del mismo almacén', palabra: 'tu tienda',
    web: `tiendas/${ruta}/`, panelUrl: `tiendas/${ruta}/gestion/`, captura: `previa/tienda-${ruta}`, puntos: PUNTOS_TIENDA });
  const N = {};
  for (const k of OFICIOS) { const p = PLANTILLAS[k]; N[k] = { ...p, marca: MARCA[k], clave: p.video, panelUrl: `${p.web}panel/`, captura: `previa/${p.video}`, puntos: p.puntos.map(([, x]) => x) }; }
  const TIENDAS = {
    suplementos: TIENDA('suplementos', 'Tienda de suplementos', 'Forja Nutrición', '--t-suple'),
    moda: TIENDA('moda', 'Tienda de moda', 'Lona & Hilo', '--t-moda'),
    perfumeria: TIENDA('perfumeria', 'Perfumería', 'Ámbar y Lirio', '--t-perfu'),
    alimentacion: TIENDA('alimentacion', 'Tienda de alimentación', 'La Despensa de Olmo', '--t-alim'),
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
    inmo: [['h01-02', 'Quiere hacer una oferta', 'Teresa · vio el ático del Olmo y ofrece 182.000 €', 'Llamarle', 'La llamas tú: el precio lo habla una persona'], ['h02-15', 'Visita nueva', 'Andrés · casa del Molino · sábado a las 11:00', 'Confirmar', 'Andrés recibe la dirección y la hora'], ['h01-11', 'Visita anulada', 'Jueves 18:00 · piso del Río · hueco libre', 'Ofrecer el hueco', 'Ofrecido a quien quería verlo'], ['h01-16', 'Pregunta que el bot no supo', '«¿el garaje va incluido?» · 2 veces esta semana', 'Enseñar respuesta', 'Desde ahora lo contesta el bot']],
    ases: [['h01-02', 'Carta de Hacienda', 'Rubén · le ha llegado un requerimiento', 'Llamarle', 'Le llamas tú: su caso lo ve una persona'], ['h02-15', 'Consulta nueva', 'Sonia · quiere darse de alta de autónoma', 'Darle hora', 'Sonia recibe su cita y qué papeles traer'], ['h01-11', 'Cita anulada', 'Martes 10:00 · declaración de la renta', 'Ofrecer el hueco', 'Ofrecido a quien esperaba cita'], ['h01-16', 'Pregunta que el bot no supo', '«¿lleváis comunidades de vecinos?» · 2 veces esta semana', 'Enseñar respuesta', 'Desde ahora lo contesta el bot']],
  };
  const AVISOS_TIENDA = {
    suplementos: [['h03-11', 'Pedido nuevo', 'Marcos · Isolate Zero y creatina · pagado con Bizum', 'Preparar', 'Marcos recibe: «Estamos preparando tu pedido»'], ['h03-10', 'Queda poco stock', 'Barritas, caja de 12 · quedan 2', 'Reponer', 'Apuntado para el próximo pedido al proveedor'], ['h01-02', 'Duda de salud', 'Irene · toma medicación y pregunta por la cafeína', 'Contestar', 'Le contestas tú: lo de salud lo lleva una persona'], ['h03-01', 'Cambio pedido', 'Raúl · quiere chocolate en vez de vainilla', 'Aceptar', 'Raúl recibe cómo hacer el cambio']],
    moda: [['h03-11', 'Pedido nuevo', 'Elena · camiseta verde, talla M · recoge en la tienda', 'Preparar', 'Elena recibe: «Ya puedes pasar a recogerlo»'], ['h03-10', 'Queda poco stock', 'Sudadera teja, talla M · quedan 2', 'Reponer', 'Apuntado para el próximo pedido al proveedor'], ['h01-02', 'Duda de talla', 'Nuria · mide 1,70 y duda entre la M y la L', 'Contestar', 'Le contestas desde aquí y le llega por el mismo chat'], ['h03-01', 'Cambio pedido', 'Pablo · pantalón chino, de la 42 a la 44', 'Aceptar', 'Pablo recibe cómo hacer el cambio']],
    perfumeria: [['h03-11', 'Pedido nuevo', 'Laura · Rosa de Damasco, para regalo · pagado con tarjeta', 'Preparar', 'Laura recibe: «Estamos envolviendo tu pedido»'], ['h03-10', 'Queda poco stock', 'Neroli de Sevilla, 50 ml · quedan 2', 'Reponer', 'Apuntado para el próximo pedido al proveedor'], ['h01-02', 'Alergia en una consulta', 'Carmen · alérgica a la lavanda, duda entre dos perfumes', 'Contestar', 'Le contestas tú: lo de salud lo lleva una persona'], ['h01-07', 'Han llegado las muestras', 'Estuche de seis · 3 clientas lo esperaban', 'Avisar a las 3', '3 avisos enviados']],
    alimentacion: [['h03-11', 'Pedido nuevo', 'Jorge · lote Picoteo y miel · envío refrigerado', 'Preparar', 'Jorge recibe: «Estamos preparando tu pedido»'], ['h03-10', 'Queda poco stock', 'Queso de cabra con pimentón · quedan 3', 'Reponer', 'Apuntado para el próximo pedido al proveedor'], ['h01-02', 'Alergia en una consulta', 'Marta · celíaca, pregunta por los embutidos', 'Contestar', 'Le contestas tú: lo de salud lo lleva una persona'], ['h02-15', 'Pedido grande', '12 lotes para una empresa · pide factura', 'Contestar', 'Le contestas desde aquí y le llega por el mismo chat']],
  };
  for (const k of OFICIOS) N[k].tareas = T(k, AVISOS[k]);
  for (const k of Object.keys(TIENDAS)) N[k].tareas = T(k, AVISOS_TIENDA[k]);
  const LISTA = [...OFICIOS, ...Object.keys(TIENDAS)];
  const t2s = (t) => { t = Math.max(0, Math.floor(t || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const una = (n) => `${/^(clínica|academia|autoescuela|peluquería|perfumería|óptica|escuela|tienda|inmobiliaria|asesoría|estética|fisioterapia|veterinaria)/i.test(n.nombre) ? 'una' : 'un'} ${n.nombre.toLowerCase()}`;

  // ---------- la fila: 19 locales y, a los lados, tres repetidos para que la calle no se acabe ----------
  const REP = 3, locales = [...fila.children], pone = (g, ks) => `<optgroup label="${g}">${ks.map((k) => `<option value="${k}">${esc(N[k].nombre)}</option>`).join('')}</optgroup>`;
  sel.innerHTML = pone('Plantillas', OFICIOS) + pone('Tiendas online', Object.keys(TIENDAS));
  let actual = null, reloj = 0;
  const centro = (i) => locales[i].offsetLeft - (fila.clientWidth - locales[i].offsetWidth) / 2;
  const delCentro = () => Math.round((fila.scrollLeft + fila.clientWidth / 2) / locales[0].offsetWidth - .5);
  // a qué local se va: si el viaje se corta a medias (en Safari, al bajar la página mientras la calle corre), se acaba de golpe en vez de quedarse en el vecino
  let destino = null;
  const lleva = (i, salto) => { destino = i; fila.scrollTo({ left: centro(i), behavior: salto || reducido ? 'instant' : 'smooth' }); };
  for (const ev of ['pointerdown', 'touchstart', 'wheel']) fila.addEventListener(ev, () => { destino = null; }, { passive: true });
  // al pararse en uno de los repetidos se pasa, sin que se note, a su gemelo: la calle da la vuelta
  function parado() {
    let i = delCentro(); if (destino !== null && i !== destino) { lleva(destino, true); return; }
    destino = null; if (i < REP || i >= REP + LISTA.length) { i += i < REP ? LISTA.length : -LISTA.length; lleva(i, true); }
    elige(LISTA[i - REP], { mueve: false });
  }
  fila.addEventListener('scroll', () => { clearTimeout(reloj); reloj = setTimeout(parado, 140); }, { passive: true });
  const pasa = (d) => { const i = delCentro() + d; if (locales[i]) lleva(i); };
  $('plAnt').addEventListener('click', () => pasa(-1)); $('plSig').addEventListener('click', () => pasa(1));
  addEventListener('resize', () => { if (actual) lleva(LISTA.indexOf(actual) + REP, true); });

  // ---------- elegir ----------
  const baja = () => $('escaparate').scrollIntoView({ behavior: reducido ? 'auto' : 'smooth' });
  const al = (k, d) => LISTA[(LISTA.indexOf(k) + d + LISTA.length) % LISTA.length];
  const PANTALLAS = [['m1', 'La portada'], ['m2', 'Otra pantalla'], ['m3', 'Y otra más']];
  const flecha = (k, d) => `<button type="button" data-paso="${d}" aria-label="Ver ${esc(N[al(k, d)].nombre.toLowerCase())}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'm14.5 5-7 7 7 7' : 'm9.5 5 7 7-7 7'}" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  function pintaFicha(n, k) {
    $('escaparate').setAttribute('aria-labelledby', `pl-${k}`);
    info.innerHTML = `<h2>${esc(n.marca)}, ${n.tienda ? 'una tienda' : esc(una(n))} de ejemplo</h2>
      <div class="b-acc"><a class="boton p" href="${n.web}" target="_blank" rel="noopener">${n.tienda ? 'Abrir la tienda' : 'Abrir su web'}</a><a class="c-ir" href="${n.panelUrl}" target="_blank" rel="noopener">Ver su panel</a></div>
      <div class="pantallas">${PANTALLAS.map(([m, que]) => `<a href="${n.web}" target="_blank" rel="noopener"><img src="${n.captura}-${m}.webp" alt="${que} de la web de ${esc(n.marca)} en el móvil" width="780" height="1386" loading="lazy" decoding="async"></a>`).join('')}</div>
      <div class="pl-otro">${flecha(k, -1)}<p><b>${esc(n.nombre)}</b>${LISTA.indexOf(k) + 1} de ${LISTA.length}</p>${flecha(k, 1)}</div>`;
    mas.innerHTML = `<h3>Qué resuelve</h3><ul>${n.puntos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="b-nota"><a class="c-ir" href="nosotros.html?negocio=${encodeURIComponent(n.tienda ? `Tienda online (${n.nombre.toLowerCase()})` : n.nombre)}#contacto">La quiero para mi negocio</a><span>El negocio y sus datos son inventados.</span></p>`;
  }
  // el paseo grabado por la web se pide cuando el escaparate está a la vista; mientras, y si no se puede, queda la captura
  let aLaVista = false;
  const pasea = () => {
    if (!actual || !aLaVista || reducido || navigator.connection?.saveData || innerWidth < 700 || ritmo.nivel > 1) { paseo.pause(); return; }
    const src = `${N[actual].captura}.mp4`; if (paseo.getAttribute('src') !== src) { paseo.classList.remove('puesto'); paseo.src = src; }
    paseo.play().catch(() => {});
  };
  paseo.addEventListener('playing', () => paseo.classList.add('puesto'));
  new IntersectionObserver((es) => { aLaVista = es[0].isIntersecting; pasea(); }, { threshold: .35 }).observe($('plVitrina'));
  function cambiaFoto(im, src) { im.classList.add('cambia'); const fin = () => im.classList.remove('cambia'); im.onload = fin; im.onerror = fin; im.src = src; if (im.complete) fin(); }
  // con el móvil de pie se enseña el vertical; si se gira sin estar viéndolo, se cambia
  const dePie = matchMedia('(max-width: 720px) and (orientation: portrait)');
  dePie.addEventListener('change', () => { if (v.paused && actual) pintaVideo(N[actual]); });
  function pintaVideo(n) {
    for (const e of document.querySelectorAll('#guia [data-para]')) e.hidden = (e.dataset.para === 'tienda') !== !!n.tienda;   // en una tienda no hay citas ni huecos: hay pedidos y stock
    const avisos = { tareas: n.tareas, nombre: `Panel · ${n.marca}` };
    if (window.iwPanel) window.iwPanel(avisos); else window.iwPanelPendiente = avisos;
    $('plGuiaNombre').textContent = n.tienda ? 'tu tienda' : `tu ${n.palabra}`;
    $('plVidNombre').textContent = una(n);
    $('plVidTxt').textContent = `${n.que[0].toUpperCase()}${n.que.slice(1)}. Grabado en esta misma plantilla.`;
    $('plPlayTxt').textContent = 'Ver el vídeo';
    $('plPlay').setAttribute('aria-label', `Ver el vídeo de ${n.nombre.toLowerCase()}`);
    v.setAttribute('aria-label', `Vídeo de la plantilla de ${n.nombre.toLowerCase()}`);
    $('tPreviaImg').style.backgroundImage = `url(video/miniaturas/${n.video}.jpg)`;
    const cual = `video/${n.video}${dePie.matches ? '-m' : ''}`;
    if (v.getAttribute('src') === `${cual}.mp4` || v.dataset.memoria === `${cual}.mp4`) return;
    v.pause(); panel.classList.remove('suena', 'en-marcha'); $('plAviso').hidden = true;
    panel.classList.add('cambia');
    setTimeout(() => { delete v.dataset.memoria; v.poster = `${cual}.jpg`; v.src = `${cual}.mp4`; v.load(); panel.classList.remove('cambia'); pintaTiempo(); }, 220);
  }
  function elige(k, { foco = false, marca = true, mueve = true, salto = false } = {}) {
    if (!N[k]) return;
    if (mueve) lleva(LISTA.indexOf(k) + REP, salto);
    if (k === actual) return; actual = k;
    const n = N[k]; sel.value = k;
    for (const b of fila.querySelectorAll('[role="tab"]')) { const si = b.dataset.k === k; b.setAttribute('aria-selected', String(si)); b.tabIndex = si ? 0 : -1; if (si && foco) b.focus({ preventScroll: true }); }
    cristal.href = n.web; cristal.setAttribute('aria-label', `Abrir la web de ejemplo de ${n.marca} en otra pestaña`);
    paseo.classList.remove('puesto'); cambiaFoto(foto, `${n.captura}.webp`); cambiaFoto(movil, `${n.captura}-m1.webp`); pasea();
    pintaFicha(n, k); pintaVideo(n);
    if (marca) history.replaceState(null, '', `#${n.clave}`);
  }
  sel.addEventListener('change', () => elige(sel.value));
  // de un negocio a otro sin moverse del sitio: el botón se queda debajo del dedo aunque el título nuevo tenga más líneas, y la portada del siguiente ya está pedida
  info.addEventListener('click', (e) => {
    const b = e.target.closest('[data-paso]'); if (!b) return;
    const d = +b.dataset.paso, antes = b.getBoundingClientRect().top; elige(al(actual, d), { salto: true });
    const nuevo = info.querySelector(`[data-paso="${d}"]`); nuevo.focus({ preventScroll: true }); scrollBy({ top: nuevo.getBoundingClientRect().top - antes, behavior: 'instant' });
    if (!navigator.connection?.saveData) new Image().src = `${N[al(actual, d)].captura}-m1.webp`;
  });
  $('plEntra').addEventListener('click', (e) => { e.preventDefault(); baja(); });
  fila.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; elige(b.dataset.k); baja(); });
  fila.addEventListener('keydown', (e) => {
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
  function delEnlace(salto) {
    const h = delAncla();
    const k = h === 'tiendas' ? 'suplementos' : LISTA.find((x) => x === h || N[x].clave === h || N[x].video === h); if (!k) return false;
    elige(k, { marca: false, salto }); return true;
  }
  if (delEnlace(true)) setTimeout(() => $('escaparate').scrollIntoView({ behavior: 'instant' }), 0);   // quien trae un enlace a un local, entra en él
  else elige('gym', { marca: false, salto: true });
  pintaTiempo();
  addEventListener('hashchange', () => { if (delEnlace()) baja(); });
})();
