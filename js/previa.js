/* Previa animada de la web y del bot de cada plantilla (plantillas.html, sección #web).
   Un navegador con la web de ejemplo del oficio y un móvil con el WhatsApp del bot reservando: el cursor pulsa «Pedir cita»,
   el cliente escribe, el bot ofrece huecos, el cliente elige y la cita llega al panel. Todo con datos de demostración
   (los mismos negocios inventados que salen en los vídeos). Se sincroniza con la tira de oficios de arriba (evento
   «plantilla») y tiene sus propios botones. Solo se anima mientras se ve; con movimiento reducido o en pausa enseña el final. */
(() => {
  const escena = $('pvEscena'); if (!escena) return;
  const sitio = $('pvSitio'), vista = $('pvVista'), chat = $('pvChat'), escribe = $('pvEscribe'), toast = $('pvToast'),
    cursor = $('pvCursor'), fab = $('pvFab'), botones = $('pvOficios'), pausa = $('pvPausa'), real = $('pvReal');

  // ---------- los datos de cada web de ejemplo ----------
  // s: servicios [icono, nombre, detalle, dato]; c: conversación [quién, texto, opciones]; e = índice de la opción que elige
  const P = {
    gym: { marca: 'Atalaya Fitness', dominio: 'atalayafitness', lema: 'Entrena a tu ritmo. Reserva tu clase en un mensaje.', sub: 'Sala, clases colectivas y entrenador. Te apuntas, pagas y reservas por WhatsApp, a cualquier hora.', cta: 'Apúntate por WhatsApp', horario: 'Hoy de 7:00 a 22:30',
      s: [['h04-02', 'Sala de musculación', 'Acceso libre en todo el horario', 'Cuota mensual'], ['h04-05', 'Clases colectivas', 'Spinning, pilates y funcional', '45 min'], ['h04-09', 'Entrenamiento personal', 'Un plan hecho para ti', '60 min']],
      c: [['c', '¿Quedan plazas en pilates el martes?'], ['b', 'El *martes* hay *Pilates* a estas horas:', ['11:00 · 9 plazas', '20:00 · 2 plazas']], ['c', '20:00 · 2 plazas'], ['b', 'Hecho ✅ Tienes plaza en *Pilates*, el martes a las 20:00. Si no puedes venir, avísame y se la paso a la lista de espera.']],
      e: 1, aviso: 'Pilates mar. 20:00 · queda 1 plaza', srv: 1, real: 'https://impactwere.com/oficios-web/gimnasio/' },
    auto: { marca: 'Autoescuela Rotonda', dominio: 'autoescuelarotonda', lema: 'Tu carné, sin esperas ni llamadas.', sub: 'Prácticas con tu profesor, teórico y exámenes. Lo reservas y lo consultas por WhatsApp.', cta: 'Reserva tu práctica', horario: 'Oficina hoy de 10:00 a 13:30 y de 16:30 a 20:30',
      s: [['h05-01', 'Clases prácticas', 'Con tu profesor y en tu zona', '45 min'], ['h05-16', 'Teórico y test', 'Clases y test para el examen', 'Online'], ['h03-06', 'Bonos de prácticas', 'Saldo al día en el chat', 'Bono']],
      c: [['c', 'Hola, quiero una práctica el jueves con Marta'], ['b', 'Marta tiene libre el *jueves*:', ['9:15', '12:00', '17:30']], ['c', '17:30'], ['b', 'Reservada ✅ Práctica con *Marta*, jueves a las 17:30. Te quedan 7 prácticas en tu bono.']],
      e: 2, aviso: 'Práctica · jueves 17:30 · Marta', srv: 0, real: 'https://impactwere.com/autoescuela-web/' },
    rest: { marca: 'Casa Encina', dominio: 'casaencina', lema: 'Cocina de siempre. Tu mesa, en un mensaje.', sub: 'Reserva para comer o cenar por WhatsApp. Dinos si hay alergias y cocina lo tiene apuntado.', cta: 'Reserva tu mesa', horario: 'Hoy comidas de 13:30 a 15:00',
      s: [['h06-13', 'Comidas', 'Menú del día y carta', '13:30 a 15:00'], ['h06-14', 'Cenas', 'Carta y platos para compartir', 'Vie. y sáb.'], ['h06-12', 'Alergias', 'Anotadas para cocina', 'Siempre']],
      c: [['c', 'Mesa para 4 el sábado a comer, uno es celíaco'], ['b', 'El *sábado* a comer tengo mesa para 4 a estas horas:', ['13:30', '14:00', '15:00']], ['c', '14:00'], ['b', 'Mesa reservada ✅ Sábado a las 14:00, 4 personas. Cocina tiene apuntado que uno es *celíaco*.']],
      e: 1, aviso: 'Mesa 4 pax · sáb. 14:00 · celíaco', srv: 0, real: 'https://impactwere.com/oficios-web/restaurante/' },
    pelu: { marca: 'Peluquería Malva', dominio: 'peluqueriamalva', lema: 'Tu corte, cuando a ti te venga bien.', sub: 'Pide cita por WhatsApp con quien tú quieras. Te damos huecos reales según lo que dura cada servicio.', cta: 'Pide cita', horario: 'Hoy de 9:30 a 14:00 y de 16:30 a 20:00',
      s: [['h07-01', 'Corte de mujer', 'Lavar, cortar y peinar', '45 min'], ['h07-02', 'Corte de hombre', 'Corte y peinado', '30 min'], ['h07-03', 'Corte y barba', 'Corte con arreglo de barba', '45 min']],
      c: [['c', 'Hola, ¿tienes hueco mañana para corte y barba?'], ['b', 'Mañana para *corte y barba* (45 min) tengo:', ['10:15', '12:30', '17:45']], ['c', '17:45'], ['b', '¡Listo! ✅ Mañana a las 17:45, *corte y barba*. Si te surge algo, me escribes y lo cambiamos.']],
      e: 2, aviso: 'Corte y barba · mañana 17:45', srv: 2, real: 'https://impactwere.com/oficios-web/peluqueria/' },
    este: { marca: 'Centro de Estética Lirio', dominio: 'esteticalirio', lema: 'Date un respiro. Reserva tu tratamiento.', sub: 'Cada tratamiento con su duración real y con la profesional que elijas. Por WhatsApp, cuando quieras.', cta: 'Reserva tu cita', horario: 'Hoy de 10:00 a 14:00 y de 16:00 a 20:30',
      s: [['h09-01', 'Limpieza facial', 'Limpieza profunda e hidratación', '60 min'], ['h09-02', 'Manicura semipermanente', 'Limado, cutículas y color', '45 min'], ['h01-10', 'Depilación con cera', 'Por zonas', 'Desde 15 min']],
      c: [['c', 'Quiero una limpieza facial el viernes'], ['b', 'El *viernes* para limpieza facial (60 min) tengo:', ['11:00', '16:00', '18:30']], ['c', '16:00'], ['b', 'Reservado ✅ Limpieza facial el viernes a las 16:00. Te lo recuerdo el día antes.']],
      e: 1, aviso: 'Limpieza facial · vie. 16:00', srv: 0, real: 'https://impactwere.com/oficios-web/estetica/' },
    fisio: { marca: 'Fisioterapia Henares', dominio: 'fisiohenares', lema: 'Vuelve a moverte sin dolor.', sub: 'Valoración, sesiones y osteopatía con el fisio que elijas. Pide cita por WhatsApp sin esperar al teléfono.', cta: 'Pide tu valoración', horario: 'Hoy de 8:30 a 14:00 y de 16:00 a 21:00',
      s: [['h09-03', 'Primera valoración', 'Exploración y primer tratamiento', '60 min'], ['h09-04', 'Sesión de fisioterapia', 'Tratamiento manual', '45 min'], ['h02-01', 'Punción seca', 'Para puntos gatillo', '30 min']],
      c: [['c', 'Me duele la espalda, ¿tenéis cita esta semana?'], ['b', 'Para una *primera valoración* (60 min) tengo:', ['Mié 9:30', 'Jue 17:00', 'Vie 12:00']], ['c', 'Jue 17:00'], ['b', 'Hecho ✅ Valoración el jueves a las 17:00. Si el dolor va a más antes, llámanos y te vemos antes.']],
      e: 1, aviso: 'Primera valoración · jue. 17:00', srv: 0, real: 'https://impactwere.com/oficios-web/fisioterapia/' },
    dental: { marca: 'Clínica Dental Sonrisa Alcarria', dominio: 'sonrisaalcarria', lema: 'Tu sonrisa, en buenas manos.', sub: 'Revisiones, limpiezas y ortodoncia. Pide cita con tu doctor por WhatsApp y te la recordamos.', cta: 'Pide cita', horario: 'Hoy de 9:30 a 14:00 y de 16:00 a 20:30',
      s: [['h09-05', 'Revisión y diagnóstico', 'Con radiografía si hace falta', '30 min'], ['h09-06', 'Limpieza dental', 'Higiene y pulido', '45 min'], ['h02-01', 'Primera visita de ortodoncia', 'Estudio y presupuesto', '45 min']],
      c: [['c', 'Hola, quería pedir una limpieza'], ['b', 'Para *limpieza dental* (45 min) tengo:', ['Lun 10:00', 'Mar 16:30', 'Mié 19:00']], ['c', 'Mar 16:30'], ['b', 'Cita confirmada ✅ Limpieza el martes a las 16:30. Te mando un recordatorio la víspera.']],
      e: 1, aviso: 'Limpieza · mar. 16:30', srv: 1, real: 'https://impactwere.com/dental-web/' },
    vet: { marca: 'Clínica Veterinaria Huellas', dominio: 'vethuellas', lema: 'Cuidamos de quien más quieres.', sub: 'Consultas, vacunas y peluquería canina. Pide cita por WhatsApp; las urgencias van directas al teléfono de guardia.', cta: 'Pide cita', horario: 'Hoy de 10:00 a 14:00 y de 17:00 a 20:30',
      s: [['h09-07', 'Consulta general', 'Perros, gatos y exóticos', '30 min'], ['h09-08', 'Vacunación', 'Con su cartilla al día', '15 min'], ['h02-14', 'Peluquería canina', 'Baño, corte y uñas', '60 min']],
      c: [['c', 'A mi perra le toca la vacuna, ¿cuándo podéis?'], ['b', 'Para *vacunación* (15 min) tengo:', ['Hoy 18:15', 'Mañana 11:00', 'Mañana 19:30']], ['c', 'Mañana 11:00'], ['b', 'Apuntado ✅ Vacuna mañana a las 11:00. Trae la cartilla y te avisamos cuando toque la siguiente.']],
      e: 1, aviso: 'Vacunación · mañana 11:00', srv: 1, real: 'https://impactwere.com/oficios-web/veterinaria/' },
    clin: { marca: 'Centro de Salud Integral Alcarria', dominio: 'saludalcarria', lema: 'Especialistas cerca de ti.', sub: 'Podología, psicología, nutrición y logopedia, cada uno con su agenda. Sin datos clínicos por el chat.', cta: 'Pide cita', horario: 'Hoy de 9:00 a 14:00 y de 16:00 a 20:00',
      s: [['h09-09', 'Podología', 'Quiropodia y estudio de la pisada', '30 min'], ['h02-13', 'Psicología', 'Sesión presencial u online', '50 min'], ['h09-10', 'Nutrición', 'Primera consulta y revisiones', '45 min']],
      c: [['c', 'Quería una primera consulta de nutrición'], ['b', 'Para *nutrición* (45 min) tengo:', ['Lun 9:30', 'Mar 17:00', 'Jue 12:00']], ['c', 'Mar 17:00'], ['b', 'Cita confirmada ✅ Nutrición el martes a las 17:00. Lo demás lo hablas en consulta, no por aquí.']],
      e: 1, aviso: 'Nutrición · mar. 17:00', srv: 2, real: 'https://impactwere.com/oficios-web/clinica/' },
    acad: { marca: 'Academia Alcázar Idiomas', dominio: 'alcazaridiomas', lema: 'Aprende idiomas en grupos de verdad.', sub: 'Prueba de nivel gratis, grupos por horario y preparación de exámenes oficiales. Pregunta por WhatsApp.', cta: 'Haz la prueba de nivel', horario: 'Hoy de 10:00 a 13:00 y de 16:00 a 21:30',
      s: [['h09-11', 'Prueba de nivel', 'Escrita y oral, para saber tu grupo', '30 min'], ['h09-12', 'Clase de prueba', 'Entra en un grupo un día', '60 min'], ['h03-13', 'Exámenes oficiales', 'Preparación por niveles', 'Curso']],
      c: [['c', 'Hola, quiero apuntar a mi hijo a inglés'], ['b', 'Primero, una *prueba de nivel* (30 min, gratis). Tengo:', ['Lun 17:00', 'Mié 18:00', 'Vie 16:30']], ['c', 'Mié 18:00'], ['b', 'Apuntado ✅ Prueba de nivel el miércoles a las 18:00. Después te digo qué grupo le encaja.']],
      e: 1, aviso: 'Prueba de nivel · mié. 18:00', srv: 0, real: 'https://impactwere.com/oficios-web/academia/' },
    opt: { marca: 'Óptica Mirada Clara', dominio: 'miradaclara', lema: 'Mira bien, vive mejor.', sub: 'Graduación con optometrista, lentillas y audición. Pide cita por WhatsApp y pregunta por tus gafas.', cta: 'Pide cita', horario: 'Hoy de 10:00 a 14:00 y de 17:00 a 20:30',
      s: [['h09-14', 'Revisión de la vista', 'Graduación completa', '30 min'], ['h09-13', 'Adaptación de lentillas', 'Prueba y seguimiento', '45 min'], ['h01-10', 'Revisión auditiva', 'Prueba de audición', '30 min']],
      c: [['c', 'Veo borroso de lejos, ¿me podéis graduar?'], ['b', 'Para *revisión de la vista* (30 min) tengo:', ['Hoy 18:00', 'Mañana 10:30', 'Mañana 19:00']], ['c', 'Mañana 10:30'], ['b', 'Hecho ✅ Revisión mañana a las 10:30 con el optometrista. Si usas gafas, tráelas.']],
      e: 1, aviso: 'Revisión de la vista · mañana 10:30', srv: 0, real: 'https://impactwere.com/oficios-web/optica/' },
    taller: { marca: 'Talleres Motor Henares', dominio: 'motorhenares', lema: 'Tu coche a punto, sin llamar.', sub: 'Revisiones, pre-ITV, neumáticos y frenos. Pide cita y pregunta por tu coche por WhatsApp.', cta: 'Pide cita', horario: 'Hoy de 8:00 a 14:00 y de 15:30 a 19:00',
      s: [['h09-15', 'Revisión y mantenimiento', 'Según el libro del fabricante', '2 h'], ['h09-16', 'Pre-ITV', 'Para ir a la ITV tranquilo', '45 min'], ['h02-08', 'Frenos y neumáticos', 'Revisión y cambio', '1 h']],
      c: [['c', 'Hola, tengo que pasar la ITV, ¿me hacéis la pre-ITV?'], ['b', 'Para *pre-ITV* (45 min) puedes traerlo:', ['Lun 8:30', 'Mar 11:00', 'Mié 16:00']], ['c', 'Mar 11:00'], ['b', 'Cita confirmada ✅ Pre-ITV el martes a las 11:00. Te escribimos cuando el coche esté listo.']],
      e: 1, aviso: 'Pre-ITV · mar. 11:00', srv: 1, real: 'https://impactwere.com/oficios-web/taller/' },
    escuela: { marca: 'Escuela Infantil Pequeñines', dominio: 'pequenines', lema: 'Donde crecen felices.', sub: 'Ven a conocer la escuela. Reserva tu visita por WhatsApp y pregunta por plazas, cuotas y ayudas.', cta: 'Reserva tu visita', horario: 'Visitas hoy de 10:00 a 12:30 y de 15:30 a 17:00',
      s: [['h09-17', 'Visita a la escuela', 'Con la directora, por las aulas', '45 min'], ['h03-01', 'Matrícula', 'Plazas, cuotas y ayudas', '30 min'], ['h02-14', 'Aulas de 0 a 3 años', 'Plazas por edad', 'Curso']],
      c: [['c', 'Hola, nos gustaría ver la escuela para el año que viene'], ['b', 'Para una *visita* (45 min) tengo:', ['Mar 10:30', 'Mié 16:00', 'Jue 11:15']], ['c', 'Mié 16:00'], ['b', '¡Os esperamos! ✅ Visita el miércoles a las 16:00 con la directora.']],
      e: 1, aviso: 'Visita · mié. 16:00', srv: 0, real: 'https://impactwere.com/oficios-web/escuela-infantil/' },
  };

  // ---------- las capturas de las webs de ejemplo (js/previa-webs.js, generado por previa-capturas.mjs) ----------
  const WEBS = window.PV_WEBS || {};
  const estrecho = matchMedia('(max-width: 720px)');
  function captura(k) {
    const nombre = PLANTILLAS[k].video, w = WEBS[nombre]; if (!w) return null;
    const v = estrecho.matches && w.m ? 'm' : 'e'; if (!w[v]) return null;
    return { ...w[v], src: `previa/${nombre}-${v}.webp` };
  }

  // ---------- pintar ----------
  const ESPERA = 'Esperando a que alguien escriba…';
  let actual = 'gym', turno = 0, activa = false, pausada = false;
  const fmtT = (s) => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');

  botones.innerHTML = ORDEN.map((k) => `<button type="button" class="pv-of" data-k="${k}" aria-pressed="${k === actual}" style="--k:var(${PLANTILLAS[k].color})">${ic(PLANTILLAS[k].icono)}${PLANTILLAS[k].nombre}</button>`).join('');

  function pinta(k) {
    const p = P[k], pl = PLANTILLAS[k];
    escena.style.setProperty('--k', `var(${pl.color})`);
    escena.setAttribute('aria-label', `Maqueta animada con datos de demostración: la web de ${p.marca} y una cita reservada por WhatsApp con su asistente`);
    // la dirección de verdad de la web de ejemplo (no un dominio inventado, que podría ser de otro negocio)
    $('pvDominio').textContent = p.real ? p.real.split('//')[1].split('/').filter(Boolean).join('/') : `${p.dominio} · maqueta de ejemplo`;
    const cap = captura(k);
    sitio.classList.toggle('pv-real-web', Boolean(cap));
    if (cap) {
      // la web de ejemplo de verdad: una captura larga que se desplaza, con el botón de pedir cita y los servicios localizados
      const c = cap.cta || [8, 18, 22, 2.4];
      sitio.innerHTML = `<img class="pv-captura" src="${cap.src}" width="${cap.w}" height="${cap.h}" alt="" decoding="async">
        <span class="pv-cta-real" id="pvCta" style="left:${c[0]}%;top:${c[1]}%;width:${c[2]}%;height:${c[3]}%"></span>
        <span class="pv-ancla" id="pvSrv" style="top:${cap.srv}%"></span>`;
    } else sitio.innerHTML = `
      <div class="pv-nav"><span class="pv-logo">${ic(pl.icono)}</span><b>${esc(p.marca)}</b><span class="pv-links"><span>Servicios</span><span>Horario</span><span>Dónde estamos</span></span><span class="pv-btn pv-cta-nav">${esc(p.cta)}</span></div>
      <div class="pv-hero">
        <div class="pv-hero-t"><span class="pv-tag">${ic('h01-04')}Guadalajara · cita por WhatsApp</span><h3>${esc(p.lema)}</h3><p>${esc(p.sub)}</p>
          <span class="pv-btns"><span class="pv-btn pv-wa" id="pvCta">${ic('h01-02')}${esc(p.cta)}</span><span class="pv-btn pv-sec">Ver servicios</span></span></div>
        <div class="pv-hero-v"><span class="pv-orbe"></span>${ic(pl.icono, 'pv-gran')}<span class="pv-flota pv-f1">${ic('h01-10')}${esc(p.horario)}</span><span class="pv-flota pv-f2">${ic('h01-03')}Respuesta al momento</span></div>
      </div>
      <div class="pv-srv" id="pvSrv"><span class="pv-tit">Servicios</span><div class="pv-cards">${p.s.map(([i, n, d, m], j) => `<span class="pv-card${j === p.srv ? ' pv-elegida' : ''}">${ic(i)}<b>${esc(n)}</b><small>${esc(d)}</small><em>${esc(m)}</em></span>`).join('')}</div></div>
      <div class="pv-franja"><span>${ic('h01-10')}<b>Horario</b>${esc(p.horario)}</span><span>${ic('h02-12')}<b>Dónde estamos</b>Dirección de ejemplo · Guadalajara</span></div>
      <div class="pv-pie"><b>${esc(p.marca)}</b><span>Web de demostración hecha por ImpactWere</span></div>`;
    $('pvChatNombre').textContent = p.marca;
    $('pvAvatar').innerHTML = ic(pl.icono);
    $('pvAvisoTxt').textContent = p.aviso;
    real.hidden = !p.real; if (p.real) real.href = p.real;
    $('pvQuiero').href = `contacto.html?negocio=${encodeURIComponent(pl.nombre)}`;
    botones.querySelectorAll('.pv-of').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
    const b = botones.querySelector(`[data-k="${k}"]`); // solo se mueve la fila, nunca la página
    if (b) botones.scrollTo({ left: b.offsetLeft - (botones.clientWidth - b.offsetWidth) / 2, behavior: reducido ? 'auto' : 'smooth' });
  }

  function burbuja(quien, texto, opciones, elegida) {
    const d = document.createElement('div');
    d.className = `pv-msg pv-${quien}`;
    d.innerHTML = `<span>${fmtT(texto)}</span><small>${quien === 'c' ? '10:42 ✓✓' : '10:42'}</small>`;
    if (opciones) d.insertAdjacentHTML('beforeend', `<span class="pv-ops">${opciones.map((o, i) => `<span class="pv-op${i === elegida ? ' pv-si' : ''}">${esc(o)}</span>`).join('')}</span>`);
    chat.appendChild(d);
    chat.scrollTop = chat.scrollHeight;
    return d;
  }

  const desplaza = (y) => { sitio.style.transform = `translateY(${-Math.max(0, y)}px)`; };
  const hasta = (el) => Math.min(el.offsetTop - 12, sitio.scrollHeight - vista.clientHeight);
  function mueveCursor(el) {
    const r = el.getBoundingClientRect(), v = vista.getBoundingClientRect();
    cursor.style.transform = `translate(${r.left - v.left + r.width * 0.55}px,${r.top - v.top + r.height * 0.55}px)`;
  }

  // estado final, sin animación (movimiento reducido o pausa)
  function final() {
    const p = P[actual];
    chat.innerHTML = '';
    p.c.forEach(([q, t, o]) => burbuja(q, t, o, o ? p.e : undefined));
    escribe.textContent = ESPERA; escribe.classList.remove('pv-tecleando');
    toast.classList.add('pv-ve'); fab.classList.remove('pv-pulsa'); cursor.classList.remove('pv-ve');
    desplaza(0);
    sitio.querySelector('.pv-elegida')?.classList.add('pv-luz');
  }

  // ---------- la animación (un «turno» por vuelta: si cambia el oficio o se pausa, la vuelta en curso se abandona) ----------
  async function vuelta() {
    const mio = ++turno, sigue = () => mio === turno && activa && !pausada;
    const p = P[actual];
    const e = async (ms) => { await espera(ms); if (!sigue()) throw 0; };
    try {
      chat.innerHTML = ''; toast.classList.remove('pv-ve'); escribe.textContent = ESPERA; escribe.classList.remove('pv-tecleando');
      sitio.querySelectorAll('.pv-luz').forEach((x) => x.classList.remove('pv-luz')); sitio.classList.remove('pv-paseo');
      desplaza(0); cursor.classList.add('pv-ve'); cursor.style.transform = `translate(${vista.clientWidth * 0.62}px,${vista.clientHeight * 0.9}px)`;
      await e(900);
      const cta = $('pvCta'); mueveCursor(cta); await e(900);
      cta.classList.add('pv-pulsado'); cursor.classList.add('pv-clic'); await e(350);
      cta.classList.remove('pv-pulsado'); cursor.classList.remove('pv-clic'); fab.classList.add('pv-pulsa');
      // el cliente escribe en el móvil
      const [, t1] = p.c[0];
      escribe.classList.add('pv-tecleando');
      for (let i = 1; i <= t1.length; i += 2) { escribe.textContent = t1.slice(0, i); await e(38); }
      escribe.textContent = t1; await e(300);
      escribe.textContent = ''; escribe.classList.remove('pv-tecleando'); burbuja('c', t1);
      // mientras, la web baja hasta los servicios
      desplaza(hasta($('pvSrv'))); cursor.classList.remove('pv-ve');
      await e(700);
      const pensando = burbuja('b', '…'); pensando.classList.add('pv-pensando'); await e(1100);
      pensando.remove(); burbuja('b', p.c[1][1], p.c[1][2]);
      sitio.querySelector('.pv-elegida')?.classList.add('pv-luz');
      await e(1500);
      const ops = chat.querySelectorAll('.pv-op'); ops[p.e]?.classList.add('pv-si'); await e(500);
      burbuja('c', p.c[2][1]); await e(700);
      const p2 = burbuja('b', '…'); p2.classList.add('pv-pensando'); await e(1100);
      p2.remove(); burbuja('b', p.c[3][1]); await e(600);
      toast.classList.add('pv-ve'); fab.classList.remove('pv-pulsa');
      if (sitio.classList.contains('pv-real-web')) {
        // con la web de verdad, un paseo despacio por el resto de la página
        await e(1700);
        const fin = sitio.scrollHeight - vista.clientHeight, paso = vista.clientHeight * 0.85;
        sitio.classList.add('pv-paseo');
        for (let y = hasta($('pvSrv')) + paso; y < fin + paso; y += paso) { desplaza(Math.min(y, fin)); await e(2300); if (y >= fin) break; }
        sitio.classList.remove('pv-paseo');
      } else await e(4200);
      desplaza(0); await e(900);
      vuelta();
    } catch { /* vuelta abandonada */ }
  }

  function arranca() {
    if (reducido || pausada || !activa) { turno++; final(); return; }
    vuelta();
  }

  function elige(k) {
    if (!P[k] || k === actual && sitio.childElementCount) return;
    actual = k; turno++; pinta(k);
    requestAnimationFrame(arranca);
  }

  // ---------- controles ----------
  botones.addEventListener('click', (ev) => {
    const b = ev.target.closest('.pv-of'); if (!b) return;
    if (typeof window.eligePlantilla === 'function') window.eligePlantilla(b.dataset.k); else elige(b.dataset.k);
  });
  document.addEventListener('plantilla', (ev) => elige(ev.detail));
  pausa.addEventListener('click', () => {
    pausada = !pausada;
    pausa.setAttribute('aria-pressed', String(pausada));
    pausa.querySelector('b').textContent = pausada ? 'Seguir la animación' : 'Pausar la animación';
    escena.classList.toggle('pv-quieta', pausada);
    arranca();
  });
  if (reducido) pausa.hidden = true;

  // solo se anima mientras se ve y la pestaña está delante
  const mira = () => { const antes = activa; activa = escena.dataset.visible === '1' && !document.hidden; if (activa && !antes) arranca(); if (!activa) turno++; };
  new IntersectionObserver(([x]) => { escena.dataset.visible = x.isIntersecting ? '1' : '0'; mira(); }, { threshold: 0.25 }).observe(escena);
  document.addEventListener('visibilitychange', mira);

  estrecho.addEventListener('change', () => { turno++; pinta(actual); requestAnimationFrame(arranca); });
  pinta(actual); final();
})();
