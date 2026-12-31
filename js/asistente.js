/* Muelle de contacto (abajo a la derecha): WhatsApp con su diálogo y el asistente de la web.
   El asistente es automático y contesta solo con lo que dice esta web (reglas de abajo, sin servidor ni IA externa).
   Lo que no sabe lo pasa a una persona: WhatsApp con la pregunta ya escrita, teléfono o formulario.
   Sin JavaScript quedan el teléfono y el enlace directo a WhatsApp. */
(() => {
  const muelle = document.getElementById('muelle'); if (!muelle) return;
  const TEL = '34699416366', TEL_VISTO = '699 41 63 66';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wa = (texto) => `https://wa.me/${TEL}?text=${encodeURIComponent(texto)}`;
  const limpia = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const ICO_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>';
  const ICO_ENVIA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 11.300 20 4l-5.800 17-3.200-7.300z" fill="currentColor"/></svg>';
  const ICO_WA = muelle.querySelector('.mu-wa svg').outerHTML;

  // ---------- lo que sabe el asistente (todo sale de las páginas de esta web) ----------
  const A = {
    demo: ['Pedir la demo gratuita', 'nosotros.html#contacto'], contratar: ['Cómo se contrata', 'nosotros.html#pasos'], plantillas: ['Ver las plantillas', 'plantillas.html'],
    servicios: ['Ver los servicios', 'servicios.html'], ejemplos: ['Abrir los ejemplos', 'plantillas.html'], seguridad: ['Ver la seguridad', 'seguridad.html'],
    mant: ['Qué incluye el mantenimiento', 'mantenimiento.html'], nosotros: ['Quiénes somos', 'nosotros.html'], panel: ['Probar el panel', 'plantillas.html#panel'],
    app: ['Probar la app', 'app-para-tu-negocio.html'], rescate: ['Cómo rescatamos una web', 'rescate-de-webs.html'], insta: ['Ver el asistente de Instagram', 'asistente-whatsapp.html#instagram'],
    irse: ['Qué te llevas si te vas', 'nosotros.html#si-te-vas'], bonos: ['Pedirlo en la demo', 'nosotros.html#contacto?monta=bonos'], tarea: ['Contar qué tarea es', 'nosotros.html#contacto?monta=automatiza'],
    nightwere: ['Conocer NightWere', 'nightwere.html'], seo: ['Qué hacemos con el SEO', 'mantenimiento.html#seo'],
    tel: [`Llamar al ${TEL_VISTO}`, `tel:+${TEL}`],
  };
  const OFICIOS = [
    [/gimnasio|gym|crossfit|pilates|yoga/, 'gimnasios'], [/autoescuela/, 'autoescuelas'], [/restaurante|bar\b|cafeteria|hamburgues|pizzeria|kebab/, 'restaurantes'],
    [/peluquer|barber/, 'peluquerías'], [/estetica|unas|depilacion/, 'centros de estética'], [/fisio/, 'fisioterapia'], [/dentista|dental/, 'clínicas dentales'],
    [/veterinari/, 'veterinarias'], [/academia|clases particulares/, 'academias'], [/optica/, 'ópticas'], [/taller|mecanic/, 'talleres'],
    [/guarderia|escuela infantil/, 'escuelas infantiles'], [/clinica|psicolog|podolog|nutricion|logoped/, 'clínicas'],
  ];
  const SABE = [
    [/\b(eres|hablo con) (un |una )?(robot|bot|persona|humano|maquina|ia)\b|inteligencia artificial/,
      'Soy un asistente automático: contesto con lo que hay en esta web. Si prefieres hablar con una persona del equipo, escríbenos por WhatsApp o llámanos.', ['wa', 'tel']],
    [/\bnight ?were?\b|\binformes?\b|\bronda\b/,
      'NightWere es nuestra revisión de cada noche: repasa la seguridad y la calidad de tu web con una lista de 480 pruebas (pasan las que le tocan) y por la mañana tienes el informe con lo que ha mirado, lo que ha fallado y cómo se ha arreglado.\n\nRevisa y avisa; los fallos los arregla una persona del equipo. Es opcional y se añade a la cuota de mantenimiento: en tu presupuesto verás cuánto suma.', ['nightwere', 'mant', 'wa']],
    [/persona|humano|alguien del equipo|hablar con (vosotros|alguien|un)|llamar|llamada|telefono|numero|contact|correo|email|whatsapp vuestro/,
      `Claro. Hablas siempre con quien lo construye:\n• WhatsApp o teléfono: ${TEL_VISTO}\n• Correo: impactwere@gmail.com\nPrimera respuesta en 24 h laborables como máximo.`, ['wa', 'tel', ['Ver los contactos', 'nosotros.html#contacto']]],
    [/comision/,
      'No cobramos comisión por reserva ni por pedido. Aparte de la cuota solo pagas lo que cobran otros: la pasarela de pago y los mensajes de WhatsApp. Te decimos cuánto es antes de empezar.', ['contratar']],
    [/(si|cuando) (me voy|dejo de pagar|lo dejo|os dejo)|me voy|irme|me la llevo|llev(o|ar|arme|armela) (la|mi) (web|pagina|tienda)|llevarmela|de quien es|es mi[ao]\b|codigo de la web|codigo fuente|\bdominio\b/,
      'La web y su código son tuyos desde el primer pago, y tus datos también: te los llevas aunque dejes la cuota.\n\nEl dominio y el servidor van en la cuota y están a nuestro nombre. Si los quieres, pasas a pagarlos tú y los ponemos a tu nombre; si no, se quedan con nosotros. Un dominio que ya tenías sigue siendo tuyo.', ['irse']],
    [/rescat|(web|pagina|tienda)( \w+){0,4} (vieja|antigua|anticuada|lenta|fea|desfasada|horrible|mala)|(renovar|rehacer|redisen\w+|modernizar|actualizar)( \w+){0,2} (web|pagina|tienda)|ya tengo (una )?(web|pagina)/,
      'Sí, la rescatamos: te hacemos una nueva y guardamos lo que ya funciona, como tu dominio, los textos que valen y los enlaces que tienes en Google. La vieja sigue abierta hasta que das el visto bueno.\n\nVes cómo quedaría antes de pagar nada.', ['rescate', 'wa']],
    [/instagram|\binsta\b|mensajes? directos?|\bdms?\b/,
      'Sí, el mismo asistente puede contestar en tu Instagram: mensajes directos y respuestas a tus historias, con los mismos precios y la misma agenda que en WhatsApp. Hace falta una cuenta profesional de Instagram, que es gratis.', ['insta', 'demo']],
    [/tarjetas? regalo|\bbonos?\b|suscripci|cuotas? de (socio|cliente)|cheque regalo|membres/,
      'Montamos bonos de sesiones que se descuentan en cada visita, cuotas mensuales que se cobran solas (si tu banco lo permite) y tarjetas regalo con su código, que se compran en tu web.', ['bonos', 'wa']],
    [/automatiz|tarea repetitiva|a mano (cada|todos)|copi\w+ y peg|excel|hoja de calculo/,
      'Hacemos automatizaciones a medida: recordatorios, resúmenes del día por correo o datos que pasan solos de un programa a otro. Cuéntanos qué tarea repetís y te decimos si se puede y si compensa.', ['tarea', 'wa']],
    [/precio|cuanto (cuesta|vale|cobra|sale|es|seria|costaria)|tarifa|presupuesto|coste|cuesta|caro|barato|economic|cuota|dinero|euros|€/,
      'El precio es negociable: depende de lo que necesite tu negocio y lo ajustamos contigo.\n\nPrimero te montamos una <b>demo gratuita y sin compromiso</b> con tus datos. Con ella delante te pasamos el presupuesto por escrito: un pago de alta por el montaje y una cuota fija al mes.', ['demo', 'contratar', 'wa']],
    [/demo|prueba|probar|ensen|ver como queda|gratis|gratuita|compromiso/,
      'La demo es <b>gratuita y sin compromiso</b>: montamos tu asistente, tu web o tu tienda con tus horarios, precios y productos y te lo enseñamos funcionando. Si no te convence, no pagas nada.', ['demo', 'wa']],
    [/como (se )?(contrat|empiez|funciona el proceso|trabajais)|pasos|proceso|empezar|contratar/,
      'Son cuatro pasos:\n1. Nos cuentas tu negocio.\n2. Demo gratuita con tus datos.\n3. Presupuesto y acuerdo por escrito.\n4. Montaje, con 15 días de garantía, y cuota mensual de mantenimiento.', ['contratar', 'demo']],
    [/permanencia|de baja|dejarlo|dejar|cancelar el servicio|garantia|contrato|me arrepiento/,
      'No hay permanencia larga: es mes a mes y se deja avisando con 30 días. El montaje tiene 15 días de garantía y, si lo dejas, la web, su código y tus datos son tuyos. El dominio y el servidor te los puedes quedar pagándolos tú.', ['irse', 'contratar']],
    [/cuanto (tarda|tiempo)|plazo|cuando (estaria|lo tendria)|tardais|rapido/,
      'El plazo depende de lo que haya que montar y con qué haya que conectarlo, así que no te doy una fecha a ciegas. Con la demo delante te decimos el plazo junto al presupuesto.', ['demo', 'wa']],
    [/pago|pagar|se paga|factura|bizum|tarjeta|domicilia|cobro/,
      'Se paga un alta por el montaje y una cuota fija al mes; los dos importes se acuerdan antes de empezar y cada pago lleva su factura. Si quieres, la cuota se cobra sola el día que acordemos.\n\nEn tu tienda o tu asistente, tus clientes pagan con tarjeta, Bizum o transferencia en la pasarela de tu banco.', ['contratar']],
    [/\bseo\b|posiciona|(salir|aparecer|encuentr\w*|buscar\w*) en google|ficha de google|google maps|search console|buscadores/,
      'El SEO técnico va dentro del mantenimiento. Cada mes revisamos títulos, descripciones, enlaces rotos, velocidad y qué ve Google de tu web, y corregimos lo que falle. También tenemos al día tu ficha de Google: horario, datos y fotos.\n\nNo incluye artículos ni anuncios, y nadie puede prometerte el primer puesto.', ['seo', 'demo']],
    [/mantenimiento|soporte|si (se cae|falla|deja de funcionar)|averia|copias|vigilancia|alojamiento|hosting/,
      'El mantenimiento mensual incluye vigilancia cada hora con aviso si algo falla, arreglos y actualizaciones de seguridad, tus cambios pequeños, dominio, servidor, copias de seguridad, un repaso de SEO cada mes y tu ficha de Google al día. Primera respuesta en 24 h laborables, antes si fallan la tienda o los pagos.\n\nSi además quieres que tu web se revise cada noche, se añade NightWere.', ['mant', 'nightwere']],
    [/segur|datos|rgpd|proteccion|privacidad|hack|robo|legal|cookies/,
      'Cada proyecto lleva siete medidas de seguridad. Entre ellas: el pago va en la pasarela del banco, panel con llave, WhatsApp oficial de Meta, RGPD con encargo del tratamiento por escrito, copia diaria con servidores en Europa y formularios contra robots. Antes de entregarlo, lo intentamos romper.', ['seguridad']],
    [/tienda|vender|carrito|ecommerce|catalogo|pedidos|stock|envio/,
      'La tienda online lleva catálogo, carrito y pago en la pasarela de tu banco (tarjeta, Bizum o transferencia), envío o recogida, cupones, rebajas y lotes. Los pedidos de la web y los de WhatsApp caen en el mismo sitio y el stock se descuenta solo.\n\nHay cuatro tiendas de ejemplo abiertas para probar.', ['ejemplos', 'demo']],
    [/panel|gestion|agenda|estadisticas|mi equipo|empleados/,
      'El panel es para tu equipo, en el ordenador o el móvil: lo de hoy, la agenda, los pedidos y cada conversación. Un usuario por persona con sus permisos, registro de quién hizo qué y un usuario de solo lectura para invitados.', ['panel']],
    [/\bapps?\b|aplicacion|android|iphone|ios/,
      'Tu web se puede instalar en el móvil como una app, en Android y en iPhone, sin pasar por Google Play ni por la App Store. Se abre a pantalla completa y siempre está al día.\n\nSi necesitas algo que una web no puede hacer, también programamos apps para Android.', ['app', 'demo']],
    [/pagina web|\bweb\b|sitio|google|seo|dominio|landing/,
      'Te hacemos una web rápida y clara en el móvil, con tus datos bien puestos para Google: con carta, citas, tarifas o zona de clientes, según tu negocio. Lleva botón a tu WhatsApp, formulario sin spam y, si quieres, un asistente dentro de la página.\n\nHay webs de ejemplo abiertas para probar.', ['ejemplos', 'demo']],
    [/whatsapp|bot|asistente|chatbot|reserva|citas|contesta/,
      'El asistente de WhatsApp va en el WhatsApp oficial de tu negocio: reserva citas, clases y plazas con huecos reales, cobra por Bizum con código y contesta las dudas de siempre. Lo que necesita criterio se lo pasa a tu equipo, y se puede pausar cuando quieras.\n\nHay 15 plantillas, una por oficio, grabadas funcionando.', ['plantillas', 'demo']],
    [/plantilla|sector|oficio|ejemplo|video|tipo de negocio/,
      'Hay 15 plantillas de asistente de WhatsApp, una por oficio: gimnasio, autoescuela, restaurante, peluquería, estética, fisioterapia, clínica dental, clínica, veterinaria, academia, óptica, taller, escuela infantil, inmobiliaria y asesoría. Cada una tiene su vídeo de un minuto.', ['plantillas', 'ejemplos']],
    [/que (haceis|ofreceis|servicios|vendeis)|servicios|a que os dedicais|en que me podeis ayudar|ayuda/,
      'Hacemos diez cosas, sueltas o juntas:\n• Página web\n• Rescate de webs antiguas\n• Tu web como app del móvil\n• Tienda online\n• Asistente de WhatsApp\n• Asistente para Instagram\n• Bonos, cuotas y tarjetas regalo\n• Panel de gestión\n• Automatizaciones a medida\n• Mantenimiento mensual\nSi las juntas, comparten pedidos, clientes y stock.', ['servicios', 'demo']],
    [/quien(es)? sois|sobre vosotros|empresa|equipo|de donde|donde estais/,
      'Somos ImpactWere, un equipo pequeño: hablas siempre con quien lo construye, sin centralitas. Lo hacemos contigo, no te damos un programa y adiós.', ['nosotros', 'wa']],
    [/horario|cuando (atendeis|respondeis|abris)|a que hora/,
      'Atendemos por correo o WhatsApp en horario laboral. La primera respuesta llega en 24 h laborables como máximo.', ['wa', 'tel']],
    [/tengo (un|una|unos|unas)|mi negocio|mi empresa|mi local|soy (autonomo|dueno|duena)|para negocios como/,
      'Cuéntame un poco más o, mejor, lo vemos con tu negocio: según cómo trabajes te encaja un asistente de WhatsApp, una web, una tienda online o varias cosas juntas. Te lo enseñamos funcionando con tus datos en una demo gratuita y sin compromiso.', ['demo', 'servicios', 'wa']],
    [/gracias|genial|perfecto|vale\b|ok\b|estupendo/, '¡A ti! Si quieres verlo con tu negocio, la demo es gratuita y sin compromiso.', ['demo']],
    [/adios|hasta luego|chao|nos vemos/, '¡Hasta luego! Aquí estaré si te surge otra duda.', []],
    [/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|que tal)\b/,
      '¡Hola! Pregúntame por los servicios, los precios, la demo gratuita o el mantenimiento.', []],
  ];
  function responde(texto) {
    const t = limpia(texto);
    const of = OFICIOS.find(([re]) => re.test(t));
    const regla = SABE.find(([re]) => re.test(t));
    if (regla && !(of && /whatsapp|bot|asistente|reserva|citas|plantilla|sector|oficio|pagina web|\bweb\b/.test(regla[0].source) && !/precio|cuesta|tarifa/.test(t)))
      return { t: regla[1], acc: regla[2] };
    if (of) return { t: `Sí, trabajamos con ${of[1]}: hay una plantilla de asistente de WhatsApp para ese oficio, con su vídeo de un minuto. Te la adaptamos con tus horarios, servicios y precios, y la ves funcionando en una demo gratuita y sin compromiso.`, acc: ['plantillas', 'demo'] };
    return { t: 'Eso prefiero que te lo conteste una persona del equipo, para no decirte algo que no sea exacto. Te dejo la pregunta escrita en WhatsApp:', acc: [['Enviar mi pregunta por WhatsApp', wa(`Hola, tengo una duda: ${texto.slice(0, 300)}`), 'wa'], 'tel'] };
  }

  // ---------- el panel (uno solo: en modo asistente o en modo WhatsApp) ----------
  const btnAs = document.getElementById('muAs'), btnWa = document.getElementById('muWa');
  const panel = document.createElement('section'); panel.className = 'mu-panel'; panel.id = 'muPanel'; panel.hidden = true; panel.setAttribute('role', 'dialog');
  muelle.after(panel); btnAs.hidden = false; btnAs.setAttribute('aria-controls', 'muPanel');
  let modo = null, vuelve = null;
  let charla = []; try { charla = JSON.parse(sessionStorage.getItem('iw-charla') || '[]'); } catch { charla = []; }
  const guarda = () => { try { sessionStorage.setItem('iw-charla', JSON.stringify(charla.slice(-40))); } catch { /* sin almacenamiento: no pasa nada */ } };

  function cabeza(titulo, linea) {
    return `<header class="mu-cab"><img src="marca/logo-circular-132.webp" alt="" width="40" height="40"><div><b id="muTit">${titulo}</b><small>${linea}</small></div><button type="button" class="mu-x" id="muX" aria-label="Cerrar">${ICO_X}</button></header>`;
  }
  function accion(a) {
    if (a === 'wa') a = ['Escribir por WhatsApp', wa('Hola, me interesa lo que hacéis en ImpactWere para mi negocio.'), 'wa'];
    else if (typeof a === 'string') a = A[a];
    const el = document.createElement('a'); el.textContent = a[0]; el.href = a[1]; if (a[2]) el.className = a[2];
    if (/^https:/.test(a[1])) { el.target = '_blank'; el.rel = 'noopener'; }
    return el;
  }
  function pinta(lista, m, animar) {
    const b = document.createElement('div'); b.className = `mu-m ${m.q}`;
    if (m.q === 'bot') b.innerHTML = m.t; else b.textContent = m.t;   // lo del bot es texto nuestro; lo del visitante, nunca como HTML
    if (!animar) b.style.animation = 'none';
    lista.append(b);
    if (m.acc && m.acc.length) { const f = document.createElement('div'); f.className = 'mu-acc'; if (!animar) f.style.animation = 'none'; m.acc.forEach((a) => f.append(accion(a))); lista.append(f); }
    lista.scrollTop = lista.scrollHeight;
  }

  function abreAsistente() {
    modo = 'as'; panel.className = 'mu-panel'; panel.setAttribute('aria-labelledby', 'muTit');
    panel.innerHTML = `${cabeza('Asistente de ImpactWere', 'Automático · contesta al momento')}
      <div class="mu-msgs" id="muMsgs" aria-live="polite"></div>
      <div class="mu-pie"><div class="mu-chips" id="muChips"></div>
        <form class="mu-form" id="muForm"><input id="muTxt" type="text" autocomplete="off" maxlength="300" placeholder="Escribe tu pregunta…" aria-label="Tu pregunta"><button class="mu-env" type="submit" aria-label="Enviar">${ICO_ENVIA}</button></form></div>`;
    const msgs = panel.querySelector('#muMsgs'), txt = panel.querySelector('#muTxt');
    if (!charla.length) charla.push({ q: 'bot', t: '¡Hola! 👋 Soy el asistente automático de ImpactWere. Pregúntame qué hacemos, cuánto cuesta o cómo es la demo gratuita.' });
    charla.forEach((m) => pinta(msgs, m, false));
    const chips = panel.querySelector('#muChips');
    for (const c of ['¿Cuánto cuesta?', '¿Cómo es la demo?', '¿Qué hacéis?', '¿Tenéis algo para mi oficio?', 'Hablar con una persona']) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = c;
      b.addEventListener('click', () => pregunta(c === '¿Tenéis algo para mi oficio?' ? '¿Para qué oficios tenéis plantilla?' : c)); chips.append(b);
    }
    let ocupado = false;
    function pregunta(q) {
      q = q.trim(); if (!q || ocupado) return;
      const yo = { q: 'yo', t: q }; charla.push(yo); pinta(msgs, yo, true);
      const r = responde(q), bot = { q: 'bot', t: r.t, acc: r.acc };
      const suelta = () => { charla.push(bot); guarda(); pinta(msgs, bot, true); ocupado = false; };
      if (quieto) return suelta();
      ocupado = true;
      const e = document.createElement('div'); e.className = 'mu-escribe'; e.innerHTML = '<i></i><i></i><i></i>'; msgs.append(e); msgs.scrollTop = msgs.scrollHeight;
      setTimeout(() => { e.remove(); suelta(); }, 520 + Math.min(600, r.t.length * 3));
    }
    panel.querySelector('#muForm').addEventListener('submit', (ev) => { ev.preventDefault(); const q = txt.value; txt.value = ''; pregunta(q); });
    muestra(btnAs, txt);
  }

  function abreWhatsApp() {
    modo = 'wa'; panel.className = 'mu-panel es-wa'; panel.setAttribute('aria-labelledby', 'muTit');
    const inicial = 'Hola, me interesa lo que hacéis en ImpactWere para mi negocio.';
    panel.innerHTML = `${cabeza('ImpactWere', 'Te contesta una persona del equipo')}
      <div class="mu-msgs"><div class="mu-m bot">¡Hola! 👋 Cuéntanos qué necesita tu negocio y seguimos por WhatsApp.\nRespondemos en horario laboral, en 24 h como máximo.</div></div>
      <div class="mu-pie"><div class="mu-chips" id="muChips"></div>
        <div class="mu-form"><textarea id="muTxt" rows="3" maxlength="500" aria-label="Tu mensaje de WhatsApp"></textarea></div>
        <a class="mu-ir" id="muIr" target="_blank" rel="noopener">${ICO_WA}Abrir WhatsApp</a>
        <p class="mu-nota">Se abre WhatsApp con tu mensaje listo para enviar al ${TEL_VISTO}.</p></div>`;
    const txt = panel.querySelector('#muTxt'), ir = panel.querySelector('#muIr');
    const pon = () => { ir.href = wa(txt.value.trim() || inicial); };
    txt.value = inicial; pon(); txt.addEventListener('input', pon);
    const chips = panel.querySelector('#muChips');
    for (const [c, m] of [['Quiero una demo gratuita', 'Hola, me gustaría ver una demo gratuita para mi negocio.'], ['Asistente de WhatsApp', 'Hola, me interesa un asistente de WhatsApp para mi negocio.'], ['Web o tienda online', 'Hola, me interesa una página web o una tienda online para mi negocio.'], ['Tengo una duda', 'Hola, tengo una duda: ']]) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = c;
      b.addEventListener('click', () => { txt.value = m; pon(); txt.focus(); txt.setSelectionRange(m.length, m.length); }); chips.append(b);
    }
    ir.addEventListener('click', () => setTimeout(cierra, 300));
    muestra(btnWa, txt);
  }

  function muestra(boton, foco) {
    vuelve = boton; panel.hidden = false; muelle.classList.add('abierto');
    btnAs.setAttribute('aria-expanded', modo === 'as'); btnAs.setAttribute('aria-label', modo === 'as' ? 'Cerrar el asistente' : 'Pregunta al asistente de ImpactWere');
    btnAs.classList.remove('nuevo'); try { sessionStorage.setItem('iw-muelle-visto', '1'); } catch { /* da igual */ }
    panel.querySelector('#muX').addEventListener('click', cierra);
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) foco.focus({ preventScroll: true });   // en el móvil no se abre el teclado sin pedirlo
  }
  function cierra() {
    if (panel.hidden) return;
    panel.hidden = true; panel.innerHTML = ''; modo = null; muelle.classList.remove('abierto');
    btnAs.setAttribute('aria-expanded', 'false'); btnAs.setAttribute('aria-label', 'Pregunta al asistente de ImpactWere');
    if (vuelve && panel.dataset.teclado) vuelve.focus(); delete panel.dataset.teclado;
  }
  btnAs.addEventListener('click', () => { if (modo === 'as') cierra(); else abreAsistente(); });
  btnWa.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (modo === 'wa') cierra(); else abreWhatsApp(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { panel.dataset.teclado = '1'; cierra(); } });
  document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !panel.contains(e.target) && !muelle.contains(e.target)) cierra(); });
  let visto = false; try { visto = !!sessionStorage.getItem('iw-muelle-visto'); } catch { /* da igual */ }
  if (!visto && !quieto) btnAs.classList.add('nuevo');
})();
