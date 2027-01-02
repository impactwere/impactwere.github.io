/* La tienda: catálogo con filtros, ficha de producto, carrito, compra con pasarelas en modo prueba y el asistente. */
(() => {
  const TEXTO_OFERTAS = 'Quiero recibir ofertas y novedades por correo (opcional; te puedes dar de baja cuando quieras).';
  const { C, campoClave, esc, euro, fmt, hora, PAGOS, prodCfg, stock, estadoStock, crearPedido, recibir, alCambiar, imagen, norm, nombrePago, nombreEstado, nombreLinea, faltaElegir, porCobrar, cuandoPaga } = window.TO;
  const E = () => window.TO.E();
  const $ = (id) => document.getElementById(id);
  // imagen que falta: prueba la de repuesto (data-otra) sin onerror= en el HTML, que la CSP estricta bloquea
  document.addEventListener('error', (ev) => { const i = ev.target; if (i.tagName === 'IMG' && i.dataset.otra) { const o = i.dataset.otra; delete i.dataset.otra; i.src = i.src.replace('pedidos', o); } }, true);
  const ICO = {
    carro: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2.5l2.2 11h10.6L21 7H7"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    ok: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    wa: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 11.8a8.5 8.5 0 0 1-12.4 7.5L3.5 20.5l1.3-4.4A8.5 8.5 0 1 1 20.5 11.8z"/><path d="M8.5 10.5h7M8.5 14h4.5"/></svg>',
    lupa: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg>',
  };
  const F = { cat: '', objetivo: '', q: '', marca: '', orden: 'destacados', n: 20 };
  let carro = []; try { carro = JSON.parse(localStorage.getItem(`carro-${C.id}`)) || []; if (!Array.isArray(carro)) carro = []; carro = carro.filter((l) => l && typeof l === 'object'); } catch { carro = []; }
  const guardaCarro = () => { D.clave = ''; localStorage.setItem(`carro-${C.id}`, JSON.stringify(carro)); }; // otra bolsa, otra compra: la clave del intento anterior ya no vale
  // compra (3 pasos y pago)
  const D = { nombre: '', email: '', tel: '', dir: '', cp: '', ciudad: '', envio: 'mrw', pago: C.pagos[0], clave: '' };
  const KD = `compra-${C.id}`; const KP = `pago-${C.id}`; const DE_D = ['nombre', 'email', 'tel', 'dir', 'cp', 'ciudad', 'envio', 'pago'];
  try { const g = JSON.parse(sessionStorage.getItem(KD) || '{}'); for (const k of DE_D) if (typeof g?.[k] === 'string' && g[k]) D[k] = g[k]; if (!C.pagos.includes(D.pago)) D.pago = C.pagos[0]; if (!['mrw', 'tienda', 'servicio'].includes(D.envio)) D.envio = 'mrw'; } catch { /* nada */ }
  const guardaD = () => { try { sessionStorage.setItem(KD, JSON.stringify(Object.fromEntries(DE_D.map((k) => [k, D[k]])))); } catch { /* nada: si se recarga, habrá que escribirlos otra vez */ } };
  const olvidaD = () => { try { sessionStorage.removeItem(KD); } catch { /* nada */ } };
  // el menú puede agrupar categorías (p. ej. «Proteínas y gainers»): una entrada filtra todas las suyas
  const enCat = (p, id) => !id || p.cat === id || !!(C.menu || []).find((g) => g.id === id)?.cats.includes(p.cat);
  const subtotal = () => carro.reduce((t, l) => t + prodCfg(l.id).precio * l.cant, 0);
  let codigo = localStorage.getItem(`cupon-${C.id}`) || ''; let codMalo = null; // el último que no valió: se enseña el motivo, pero no se queda puesto
  const lineasCarro = () => carro.map((l) => ({ id: l.id, cant: l.cant, precio: prodCfg(l.id).precio }));
  const cuponAct = () => (codigo && window.TO.validarCupon ? window.TO.validarCupon(codigo, lineasCarro(), { email: D.email, tel: D.tel }) : null);
  if (codigo) window.TO.buscaCupon?.(codigo).then(() => pintaCarro()); // el código que quedó puesto se vuelve a comprobar al abrir
  const descuento = () => { const v = cuponAct(); return v?.ok ? v.descuento : 0; };
  const bloqueCupon = () => { if (!window.TO.validarCupon || !(C.cuponesEnTienda ?? window.TO.hayCupones())) return ''; const v = cuponAct();
    return `<details class="cupon-d"${codigo || codMalo || cuponAb ? ' open' : ''}${v?.ok ? ' data-puesto' : ''}><summary>¿Tienes un código de descuento?</summary><form class="cupon" id="fCupon"><label for="cuponCod" class="vh">Código de descuento</label><div><input id="cuponCod" value="${esc(codMalo?.cod || codigo)}" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Escribe tu código"><button class="btn sec">${codigo && v?.ok ? 'Cambiar' : 'Aplicar'}</button></div>${codigo ? `<p class="cupon-msg ${v?.ok ? 'ok tique' : 'mal'}" role="status"><span>${v?.ok ? `<b class="tq-cod">${esc(codigo)}</b> ${v.cupon?.pct ? `${v.cupon.pct} % menos` : ''}${/no se acumula/.test(v.msg) ? ' en lo que no está de oferta (no se acumula)' : ''}` : esc(v?.msg || '')}</span>${v?.ok ? ` <b class="tq-eur">−${euro(v.descuento)}</b>` : ''} <button type="button" class="enlace" data-quita-cupon>Quitar</button></p>` : ''}${codMalo ? `<p class="cupon-msg mal" role="status"><span>${esc(codMalo.msg)}</span></p>` : ''}</form></details>`; };
  let cuponAb = false; let puntosAb = false; document.addEventListener('toggle', (e) => { const c = e.target.classList; if (c?.contains('cupon-d')) cuponAb = e.target.open; if (c?.contains('puntos-d')) puntosAb = e.target.open; }, true); // lo que la persona ha abierto sigue abierto aunque la bolsa se repinte
  const VJ = window.TO.viaje || null; // dibujos y animaciones del pedido (viaje.js)
  const unidades = () => carro.reduce((t, l) => t + l.cant, 0);
  const IC = (n) => (C.icoBase ? `<i class="ico ic-${n}" style="--ico:url(${C.icoBase}${n}.png)" aria-hidden="true"></i>` : ''); // iconos de silueta (encargo 04), del color del texto
  const IL = (n, alt = '') => ((C.ilus || []).includes(n) && C.icoBase ? `<img class="cu-ilu" src="${C.icoBase.replace('/i/', '/guia/')}${n}.webp" alt="" loading="lazy">` : alt); // ilustraciones 3D (Blender) de los estados vacíos
  // lo que ha cambiado en la bolsa sin que la persona lo pidiera (se agotó mientras compraba, un código ya gastado) se queda escrito hasta que siga: con un
  // aviso de tres segundos había quien no sabía si había comprado o no (visto el 26-12-2026 con dos personas compitiendo por la última unidad)
  function avisaBolsa(t = '') { const b = $('carroAviso'); if (!b) { if (t) toast(t); return; } b.innerHTML = t ? `<p>${esc(t)}</p><button type="button" class="enlace" data-bolsa-vista>Entendido</button>` : ''; b.hidden = !t; }
  const toast = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('ver'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('ver'), 3200); };

  // ---------------------------------------------------------------- catálogo
  function lista(todasMarcas) {
    const base = C.productos.filter((p) => enCat(p, F.cat) && (todasMarcas || !F.marca || p.marca === F.marca) && (!F.objetivo || (p.objetivos || []).includes(F.objetivo)) && (!F.sabor || window.TO.tieneSabor(p, F.sabor)) && (!F.max || p.precio <= F.max) && (!F.min || p.precio >= F.min) && (!F.oferta || p.antes));
    const r = window.TO.buscaTienda(F.q, base); let l = r.l; F.qCorregida = r.q !== norm(F.q) ? r.q : ''; F.parecido = !!r.parecido; F.dieta = !!r.dieta;
    if (F.orden === 'precio' || (r.barato && F.orden === 'destacados')) l = [...l].sort((a, b) => a.precio - b.precio);
    else if (F.orden === 'precio-desc') l = [...l].sort((a, b) => b.precio - a.precio);
    else if (F.orden === 'ofertas') l = [...l].sort((a, b) => (b.antes ? 1 : 0) - (a.antes ? 1 : 0));
    else if (!r.ordenado) l = [...l].sort((a, b) => (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0));
    // los agotados, siempre al final (con cualquier orden; sort es estable y respeta el orden elegido)
    l = [...l].sort((a, b) => (stock(b.id) > 0 || b.servicio ? 1 : 0) - (stock(a.id) > 0 || a.servicio ? 1 : 0));
    return l;
  }
  function tarjeta(p) {
    const [c, tx] = estadoStock(p.id); const dto = p.antes ? Math.round((1 - p.precio / p.antes) * 100) : 0;
    return `<article class="prod ${c}" data-p="${esc(p.id)}">${C.cuentas ? botonFav(p.id) : ''}
      <button class="prod-img" data-ver="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}${dto ? `, −${dto} %` : p.nuevo ? ', Nuevo' : ''}">${imagen(p).replace(/role="img" aria-label="[^"]*"/, 'aria-hidden="true"')}${dto ? `<span class="sello oferta">−${dto} %</span>` : p.nuevo ? '<span class="sello">Nuevo</span>' : ''}</button>
      <div class="prod-txt">${p.marca ? `<span class="marca">${esc(p.marca)}</span>` : ''}<h3><button data-ver="${esc(p.id)}">${esc(p.nombre).replace(/ · /g, ' · ')}</button></h3>
        <div class="prod-pie"><span class="precio">${euro(p.precio)}${p.antes ? `<s>${euro(p.antes)}</s>` : ''}</span><span class="st ${c}">${tx}</span></div>
        <div class="prod-acc">${accion(p)}</div>
      </div></article>`;
  }
  // botón de la tarjeta: «Añadir» o, si ya está en el carrito, − unidades +
  const waServ = (p) => `https://wa.me/34${String(C.serviciosWhatsapp).replace(/\D/g, '').replace(/^34(?=\d{9}$)/, '')}?text=${encodeURIComponent(`Hola, Chechu 👋 Me interesa «${p.nombre}» (${euro(p.precio)}). ¿Me cuentas cómo funciona?`)}`;
  const btnServ = (p, cls = 'btn ancho') => `<a class="${cls} btn-wa" href="${waServ(p)}" target="_blank" rel="noopener" data-serv-wa="${esc(p.id)}">${ICO.wa.replace(/width="24" height="24"/, 'width="20" height="20"')}<span>Preguntar por WhatsApp</span></a>`;
  const etqAdd = (p, corto = false) => ((p.variantes?.opciones || []).length > 1 && !p.servicio ? `Elegir ${esc(p.variantes.nombre.toLowerCase())}` : corto ? 'Añadir' : 'Añadir al carrito'); // con tallas o sabores, primero se elige en su ficha
  const enCarro = (id) => carro.filter((l) => l.id === id).reduce((t, l) => t + l.cant, 0);
  function accion(p) {
    if (estadoStock(p.id)[0] === 'agotado') return C.cuentas ? botonAviso(p.id) : `<button class="btn sec ancho" data-avisa="${esc(p.id)}">Avísame cuando llegue</button>`;
    if (p.servicio && C.serviciosWhatsapp) return btnServ(p);
    const n = enCarro(p.id); if (!n || p.servicio) return `<button class="btn ancho" data-add="${esc(p.id)}">${p.servicio ? 'Contratar' : etqAdd(p)}</button>`;
    const max = stock(p.id);
    return `<div class="paso" role="group" aria-label="${esc(p.nombre)} en el carrito"><button data-paso-menos="${esc(p.id)}" aria-label="${n === 1 ? 'Quitar del carrito' : 'Una menos'}">${n === 1 ? '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>' : '−'}</button><output aria-live="polite"><b>${n}</b><small>en el carrito</small></output><button data-paso-mas="${esc(p.id)}" aria-label="Una más" ${n >= max ? 'disabled' : ''}>+</button></div>`;
  }
  function refrescaTarjetas() { document.querySelectorAll('.prod[data-p]').forEach((t) => { const p = prodCfg(t.dataset.p); const a = t.querySelector('.prod-acc'); if (p && a) { const h = accion(p); if (a.innerHTML !== h) { const foco = a.contains(document.activeElement) ? (document.activeElement.dataset.pasoMas ? 'mas' : document.activeElement.dataset.pasoMenos ? 'menos' : 'add') : ''; a.innerHTML = h; if (foco) (a.querySelector(foco === 'mas' ? '[data-paso-mas]' : foco === 'menos' ? '[data-paso-menos]' : 'button') || a.querySelector('button'))?.focus(); } } }); }
  function quitaUno(id) { const i = carro.map((l) => l.id).lastIndexOf(id); if (i < 0) return; carro[i].cant -= 1; if (carro[i].cant <= 0) carro.splice(i, 1); guardaCarro(); pintaCarro(); }
  function tarjetaServ(p, i) {
    const dto = p.antes ? Math.round((1 - p.precio / p.antes) * 100) : 0;
    return `<article class="serv" data-p="${esc(p.id)}" ${C.icoBase ? `style="--ico:url(${C.icoBase}${i % 2 ? 'sil-sentadilla' : 'sil-biceps'}.png)"` : ''}><span class="serv-deco" aria-hidden="true"></span>
      <div class="serv-cab"><span class="serv-n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${dto ? `<span class="sello oferta">−${dto} %</span>` : ''}</div>
      <span class="kicker">Plan personalizado</span><h3>${esc(p.nombre)}</h3><p>${esc(p.detalle || '')}</p>
      <ul>${(C.serviciosIncluye || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="serv-pie"><span class="precio grande">${euro(p.precio)}${p.antes ? `<s>${euro(p.antes)}</s>` : ''}</span>${C.serviciosWhatsapp ? btnServ(p, 'btn grande') : `<button class="btn grande" data-add="${esc(p.id)}">Contratar</button>`}</div></article>`;
  }
  const servMedida = () => `<article class="serv medida"><div class="serv-cab"><span class="serv-n" aria-hidden="true">+</span></div><span class="kicker">A tu medida</span><h3>¿Algo más concreto?</h3><p>Dieta, seguimiento semanal o preparación para competir: cuéntanos tu caso y te decimos cómo te podemos ayudar.</p><div class="serv-pie">${C.asesoriaWa ? `<a class="btn sec grande" href="${C.asesoriaWa}" target="_blank" rel="noopener">Hablar con el equipo por WhatsApp</a>` : '<button class="btn sec grande" data-abre-chat>Hablar con el equipo</button>'}</div></article>`;
  const servPasos = () => `<ol class="rut-pasos">${[['Eliges tu plan', 'Rutina de hombre, de mujer o algo a tu medida.'], [C.serviciosWhatsapp ? 'Hablas con Chechu' : 'Nos cuentas tu caso', `${C.serviciosWhatsapp ? 'Por WhatsApp: tu' : 'Tu'} nivel, tu objetivo y los días que puedes entrenar.`], ['Recibes tu rutina', 'Preparada para ti por el equipo de la tienda.']].map(([t, d], i) => `<li><span>${i + 1}</span><div><b>${t}</b><small>${d}</small></div></li>`).join('')}</ol>`;
  function pintaCatalogo() {
    const l = lista(); const cat = (C.menu || []).find((g) => g.id === F.cat && g.cats.length > 1) || C.categorias.find((c) => c.id === F.cat); const obj = (C.objetivos || []).find((o) => o.id === F.objetivo);
    if (PEST) { const g = (C.menu || []).find((x) => x.id === F.cat); const libre = F.q || F.marca; const ic = libre ? '' : obj ? obj.icono : g?.icono || cat?.icono || (F.cat ? '' : 'disco'); const ci = $('catIco'); if (ci) { ci.hidden = !ic || !C.icoBase; ci.style.setProperty('--ico', `url(${C.icoBase}${ic}.png)`); } const cd = $('catDesc'); if (cd) cd.textContent = libre ? '' : obj ? obj.resumen || '' : g?.descripcion || cat?.descripcion || ''; }
    lista(); $('tituloCat').textContent = F.q ? `${F.parecido ? 'Lo más parecido a' : 'Resultados para'} «${F.qCorregida || F.q}»` : F.marca ? F.marca : obj ? obj.nombre : cat ? cat.nombre : C.textos.todo;
    { const g = (C.menu || []).find((x) => x.id === F.cat); const extra = [F.marca && (g || cat) ? `de ${F.marca}` : '', F.saborTxt ? `sabor ${F.saborTxt}` : '', F.min && F.max ? `entre ${euro(F.min)} y ${euro(F.max)}` : F.max ? `hasta ${euro(F.max)}` : F.min ? `desde ${euro(F.min)}` : '', F.oferta ? 'en oferta' : ''].filter(Boolean); if (extra.length) $('tituloCat').textContent = `${F.marca && (g || cat) ? (g?.nombre || cat.nombre) : $('tituloCat').textContent} ${extra.join(' ')}`; }
    pintaMarcas();
    $('cuenta').textContent = `${l.length} ${l.length === 1 ? 'producto' : 'productos'}`;
    $('grid').innerHTML = l.length ? l.slice(0, F.n).map(tarjeta).join('') + (l.length > F.n ? `<div class="mas"><button class="btn sec grande" data-mas>Ver más productos (${l.length - F.n} más)</button></div>` : '') : `<div class="sin-res"><b>${F.q ? `No encontramos «${esc(F.q)}».` : 'No hay nada con ese filtro.'}</b><p>${F.dieta ? 'Por seguridad, las dietas y alergias se miran producto a producto: pregunta al asistente.' : 'Prueba con otra palabra o pregunta al asistente: te dice si lo tenemos o cuándo llega.'}</p>${F.q ? '<button class="btn" data-pregunta-busca>Preguntar al asistente</button> ' : ''}<button class="btn${F.q ? ' sec' : ''}" data-limpia>Ver todo el catálogo</button></div>`;
    { const serv = l.length > 0 && l.every((p) => p.servicio); $('grid').classList.toggle('servicios', serv); $('catalogo').classList.toggle('rut', serv); if (serv && C.fotoFondo) $('catalogo').style.setProperty('--foto', `url(${C.fotoFondo})`); const ord = $('orden')?.closest('label'); if (ord) ord.hidden = serv; if (serv) { $('grid').innerHTML = servPasos() + l.map(tarjetaServ).join('') + servMedida() + datosServ(); $('marcas').hidden = true; animaDatos(); } }
    marcaNav();
    document.querySelectorAll('[data-obj]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.obj === F.objetivo)));
  }
  function pintaMarcas() {
    const el = $('marcas'); if (!el) return;
    const { qCorregida, parecido, dieta } = F; const base = lista(true); Object.assign(F, { qCorregida, parecido, dieta }); // cuántos hay de cada marca en lo que se está viendo: con una búsqueda puesta decía «6» y al pulsar salían 0
    const n = {}; for (const p of base) if (p.marca) n[p.marca] = (n[p.marca] || 0) + 1;
    const l = Object.entries(n).filter(([, k]) => k >= 2).sort((a, b) => b[1] - a[1]).slice(0, 9);
    el.hidden = l.length < 2 && !F.marca;
    el.innerHTML = `<span>Marca</span><button data-marca="" aria-pressed="${!F.marca}">Todas</button>${l.map(([m, k]) => `<button data-marca="${esc(m)}" aria-pressed="${F.marca === m}">${esc(m)} <small>${k}</small></button>`).join('')}`;
  }
  // portada: categorías con foto y carruseles de ofertas y novedades
  // ---------------------------------------------------------------- fichas flotantes (tienda, Instagram, chat) encima de su botón
  let popAbierto = null; let popBoton = null;
  function ancla(el, btn, alIzq) {
    if (!el || !btn) return;
    const r = btn.getBoundingClientRect(); const w = el.offsetWidth;
    const x = Math.round(Math.min(Math.max(12, alIzq ? r.left : r.left + r.width / 2 - w / 2), innerWidth - w - 12));
    el.style.left = x + 'px'; el.style.right = 'auto'; el.style.bottom = Math.round(innerHeight - r.top + 12) + 'px';
    el.style.setProperty('--fx', Math.round(r.left + r.width / 2 - x) + 'px');
  }
  function cierraPop(foco) {
    if (!popAbierto) return; popAbierto.hidden = true; popBoton?.setAttribute('aria-expanded', 'false');
    if (foco) popBoton?.focus(); popAbierto = null; popBoton = null;
  }
  function abrePop(el, btn) {
    const mismo = popAbierto === el && popBoton === btn; cierraPop(false); if (mismo) return;
    abreChat(false); el.hidden = false; ancla(el, btn); btn.setAttribute('aria-expanded', 'true'); popAbierto = el; popBoton = btn;
    el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true });
  }
  const DIAS = { Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6, Su: 0 };
  function estadoTienda() {
    const tramos = (C.horarioLD || []).map((t) => { const m = t.match(/^(\w\w)(?:-(\w\w))? (\d\d):(\d\d)-(\d\d):(\d\d)$/); if (!m) return null; const a = DIAS[m[1]]; const b = DIAS[m[2] || m[1]]; const dias = []; for (let d = a; ; d = (d + 1) % 7) { dias.push(d); if (d === b) break; } return { dias, ini: +m[3] * 60 + +m[4], fin: +m[5] * 60 + +m[6], txt: `${m[3]}:${m[4]}`, txtFin: `${m[5]}:${m[6]}` }; }).filter(Boolean);
    if (!tramos.length) return null;
    const ahora = new Date(); const d = ahora.getDay(); const min = ahora.getHours() * 60 + ahora.getMinutes();
    const hoy = tramos.filter((t) => t.dias.includes(d)).sort((x, y) => x.ini - y.ini);
    const dentro = hoy.find((t) => min >= t.ini && min < t.fin);
    if (dentro) return { abierto: true, txt: `Abierto ahora · cierra a las ${dentro.txtFin}` };
    const luego = hoy.find((t) => t.ini > min);
    if (luego) return { abierto: false, txt: `Cerrado · abre hoy a las ${luego.txt}` };
    for (let k = 1; k <= 7; k++) { const dd = (d + k) % 7; const t = tramos.filter((x) => x.dias.includes(dd)).sort((x, y) => x.ini - y.ini)[0]; if (t) return { abierto: false, txt: `Cerrado · abre ${k === 1 ? 'mañana' : ['el domingo', 'el lunes', 'el martes', 'el miércoles', 'el jueves', 'el viernes', 'el sábado'][dd]} a las ${t.txt}` }; }
    return null;
  }
  function pintaIg(i) {
    const x = (C.instagram || [])[i]; const el = $('igPop'); if (!x || !el) return;
    const av = x.avatar === 'logo' ? (C.logo ? `<img src="${esc(C.logo)}" alt="" width="64" height="64">` : '') : `<img src="${esc(x.avatar)}" alt="" width="64" height="64">`;
    const IGI = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/></svg>';
    const WA = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z"/></svg>';
    el.classList.toggle('con-posts', (x.posts || []).length > 0);
    el.innerHTML = `<button class="pop-x" data-pop-cierra aria-label="Cerrar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <div class="ig-cab"><span class="ig-anillo">${av}</span><div><b id="igT">${esc(x.u)}</b><small>${esc(x.nombre)}</small></div></div>
      <ul class="ig-cifras">${(x.cifras || []).map(([n, t]) => `<li><b>${esc(n)}</b><span>${esc(t)}</span></li>`).join('')}</ul>
      <ul class="ig-bio">${(x.bio || []).map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
      ${(x.posts || []).length ? `<div class="ig-posts">${x.posts.map((p) => `<a href="https://www.instagram.com/${esc(x.u)}/" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="${esc(p)}" alt="" loading="lazy" width="120" height="160"></a>`).join('')}</div>` : ''}
      <div class="pop-acc"><a class="btn ig-ver" href="https://www.instagram.com/${esc(x.u)}/" target="_blank" rel="noopener">${IGI}Ver perfil en Instagram</a>${(x.enlaces || []).map(([tx, u]) => `<a class="btn wa-ver" href="${esc(u)}" target="_blank" rel="noopener">${WA}${esc(tx)}</a>`).join('')}</div>`;
  }
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-pop-cierra]')) return cierraPop(true);
    const ub = t.closest('#ubiBtn'); if (ub) { const est = estadoTienda(); const s = $('ubiEstado'); if (s) { s.textContent = est ? est.txt : ''; s.classList.toggle('abierto', !!est?.abierto); } return abrePop($('ubi'), ub); }
    const wb = t.closest('#waBtn'); if (wb) { const est = estadoTienda(); const s = $('waEstado'); if (s) { s.textContent = est ? (est.abierto ? 'Abierto ahora · os contestamos enseguida' : est.txt.replace('Cerrado · ', 'Cerrado ahora · respondemos cuando ')) : ''; s.classList.toggle('abierto', !!est?.abierto); } return abrePop($('waPop'), wb); }
    if (t.closest('#waIr')) cierraPop(false);
    const ib = t.closest('[data-ig]'); if (ib) { if (popBoton !== ib) pintaIg(Number(ib.dataset.ig)); return abrePop($('igPop'), ib); }
    const cp = t.closest('[data-copia-ig]'); if (cp) { navigator.clipboard?.writeText('@' + cp.dataset.copiaIg).then(() => toast(`Copiado: @${cp.dataset.copiaIg}`), () => toast(`@${cp.dataset.copiaIg}`)); return; }
    if (popAbierto && !popAbierto.contains(t) && !t.closest('#flot')) cierraPop(false);
  });
  addEventListener('resize', () => { if (popAbierto) ancla(popAbierto, popBoton); if ($('chat')?.classList.contains('abierto')) ancla($('chat'), $('chatBtn')); });
  // ---------------------------------------------------------------- calculadora de proteína (portada de las tiendas con marca)
  const OBJ_PROT = [['mantener', 'Mantenerme', 1.4], ['ganar', 'Ganar músculo', 1.8], ['definir', 'Definir', 2]];
  const EQUIV = [['pollo', 'Filetes de pollo', 'unos 20 g cada uno', 20], ['huevo', 'Huevos', 'unos 6 g cada uno', 6], ['batido', 'Batidos de proteína', 'un cacito de 30 g, unos 24 g', 24]];
  const calc = { peso: 75, obj: 'ganar', visto: false };
  function calcHtml() {
    const gProt = (C.menu || []).find((g) => g.cats.includes('proteinas'))?.id || 'proteinas';
    return `<section class="calc rev" id="calc" aria-labelledby="calcT"><div class="calc-izq">
      <span class="kicker">Calculadora</span><h2 class="sec-t" id="calcT">¿Cuánta proteína necesitas al día?</h2>
      <p>Pon tu peso y tu objetivo. Te decimos los gramos y a cuánta comida equivalen.</p>
      <label class="calc-peso" for="cPeso"><span>Tu peso</span><output id="cPesoV" for="cPeso">${calc.peso} kg</output></label>
      <input type="range" id="cPeso" min="40" max="140" step="1" value="${calc.peso}">
      <div class="calc-obj" role="radiogroup" aria-label="Tu objetivo">${OBJ_PROT.map(([id, t]) => `<button role="radio" data-cobj="${id}" aria-checked="${id === calc.obj}">${t}</button>`).join('')}</div>
      <p class="calc-nota">Orientativo para adultos sanos que entrenan (entre 1,4 y 2 g por kilo). Si tienes alguna enfermedad, sobre todo de riñón, consúltalo antes con tu médico.</p>
    </div><div class="calc-der">
      <div class="calc-num"><b id="cG">0</b><span>gramos de proteína al día</span><small id="cRat"></small></div>
      <p class="calc-sub">Para llegar solo con…</p>
      <ul class="calc-barras">${EQUIV.map(([id, t, d]) => `<li data-eq="${id}"><div class="cb-txt"><b>${t}</b><small>${d}</small></div><div class="cb-pista"><i></i></div><em>0</em></li>`).join('')}</ul>
      <button class="btn" data-cat="${esc(gProt)}">Ver proteínas</button>
    </div></section>`;
  }
  function pintaCalc(animar) {
    const el = $('calc'); if (!el) return;
    const k = OBJ_PROT.find((o) => o[0] === calc.obj)[2]; const g = Math.round(calc.peso * k);
    $('cPesoV').textContent = `${calc.peso} kg`; $('cRat').textContent = `${String(k).replace('.', ',')} g por kilo · ${OBJ_PROT.find((o) => o[0] === calc.obj)[1].toLowerCase()}`;
    el.querySelectorAll('[data-cobj]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.cobj === calc.obj)));
    const n = EQUIV.map((q) => Math.ceil(g / q[3])); const max = Math.max(...n);
    el.querySelectorAll('[data-eq]').forEach((li, i) => { li.querySelector('i').style.width = (calc.visto ? (n[i] / max) * 100 : 0) + '%'; li.querySelector('em').textContent = calc.visto ? n[i] : 0; });
    const out = $('cG'); const de = Number(out.textContent) || 0;
    if (!calc.visto) { out.textContent = '0'; return; }
    if (!animar || matchMedia('(prefers-reduced-motion: reduce)').matches) { out.textContent = g; return; }
    const t0 = performance.now(); cancelAnimationFrame(pintaCalc.raf);
    const paso = (t) => { const p = Math.min(1, (t - t0) / 600); out.textContent = Math.round(de + (g - de) * (1 - Math.pow(1 - p, 3))); if (p < 1) pintaCalc.raf = requestAnimationFrame(paso); };
    pintaCalc.raf = requestAnimationFrame(paso);
  }
  document.addEventListener('input', (e) => { if (e.target.id === 'cPeso') { calc.peso = Number(e.target.value); pintaCalc(false); } });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-cobj]'); if (b) { calc.obj = b.dataset.cobj; pintaCalc(true); } });
  // las secciones entran con un pequeño desplazamiento al aparecer en pantalla
  const vigia = 'IntersectionObserver' in window ? new IntersectionObserver((ls) => ls.forEach((x) => { if (!x.isIntersecting) return; x.target.classList.add('visto'); vigia.unobserve(x.target); if (x.target.id === 'calc' && !calc.visto) { calc.visto = true; pintaCalc(true); } }), { threshold: 0.18 }) : null;
  const observa = (raiz) => { if (!vigia) { raiz.querySelectorAll('.rev').forEach((x) => x.classList.add('visto')); calc.visto = true; pintaCalc(false); return; } raiz.querySelectorAll('.rev:not(.visto)').forEach((x) => vigia.observe(x)); };
  function pintaInicio() {
    const el = $('inicio'); if (!el) return;
    const tiles = C.categorias.map((c) => { const ps = C.productos.filter((p) => p.cat === c.id); const p = ps.find((x) => x.destacado) || ps.find((x) => stock(x.id) > 0) || ps[0]; return p ? `<button class="tile ${c.icono && C.icoBase ? 'con-ico' : ''}" data-cat="${esc(c.id)}">${c.icono && C.icoBase ? `<span class="tile-ico"><i class="ico" style="--ico:url(${C.icoBase}${c.icono}.png)"></i></span>` : `<span class="tile-img">${imagen(p)}</span>`}<b>${esc(c.nombre)}</b><small>${ps.length} ${ps.length === 1 ? 'producto' : 'productos'}</small></button>` : ''; }).join('');
    const carril = (titulo, l, extra = '') => (l.length >= 3 ? `<div class="carril rev"><div class="carril-cab"><h2>${titulo}</h2>${extra}</div><div class="carril-m"><button class="carril-fl ant" data-carril="-1" aria-label="Ver los anteriores" hidden>${ICO.flecha || '‹'}</button><div class="carril-f">${l.slice(0, 10).map(tarjeta).join('')}</div><button class="carril-fl sig" data-carril="1" aria-label="Ver más">${ICO.flecha || '›'}</button></div></div>` : '');
    const ofertas = C.productos.filter((p) => p.antes && stock(p.id) > 0).sort((x, y) => !!x.servicio - !!y.servicio); /* primero los productos; las rutinas en oferta, al final */
    const nuevos = C.productos.filter((p) => p.nuevo && stock(p.id) > 0);
    el.innerHTML = `<div class="env">${C.pestanas ? '' : `<h2 class="${C.marca ? 'sec-t' : 'sr'}">Categorías</h2><div class="tiles">${tiles}</div>`}${carril('Ofertas de la semana', ofertas, '<button class="enlace" data-ofertas>Ver todas las ofertas</button>')}${carril('Recién llegado', nuevos)}</div>`;
    observa(el);
  }
  function filtra(cambios, baja = true) { Object.assign(F, { n: 20, sabor: '', saborTxt: '', min: 0, max: 0, oferta: false }, cambios); if (PEST) vistaAct = 'catalogo'; pintaCatalogo(); if (PEST) ver('catalogo', true, baja); else if (baja) $('catalogo').scrollIntoView({ behavior: 'smooth', block: 'start' }); }

  // ---------------------------------------------------------------- ficha de producto
  const fotoVar = (p, v) => p.variantes?.fotos?.[v];
  const infoVar = (p, v) => p.variantes?.info?.[v] || '';
  const imagenVar = (p, v, grande) => { const f = fotoVar(p, v); return f ? `<img src="${esc(f)}" alt="${esc(p.nombre)} · ${esc(v)}" loading="lazy" decoding="async" width="250" height="250">` : imagen(p, grande); };
  const sinTilde = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const TONOS = [[/chocolate|choc|cacao|brownie|cookie|moka|cafe|capuchino|oreo|praline|nutella|avellana/, '#6b4226'], [/vainilla|nata|yogur|coco|leche|white|blanco|cheesecake|horchata/, '#efe2bf'], [/fresa|frutos rojos|cereza|frambuesa|sandia|red|berry|berries|tutti/, '#e0435a'], [/platano|banana|mango|pina|limon|lemon|maracuya|tropical|melon/, '#f2c230'], [/naranja|orange|melocoton|mandarina/, '#f28c28'], [/manzana|apple|lima|menta|kiwi|green|pistacho/, '#5fb548'], [/arandano|uva|mora|blue|grape|violeta/, '#5b4bb7'], [/caramelo|toffee|galleta|biscuit|dulce de leche|cacahuete|peanut|canela|cinnamon|tarta|cake/, '#c98a3c'], [/neutr|sin sabor|natural|unflavou?red/, '#cfd6dd']];
  const tono = (v) => (TONOS.find(([re]) => re.test(sinTilde(v))) || [0, 'var(--marca)'])[1];
  const slugS = (t) => String(t).normalize('NFKD').replace(/[^\x00-\x7f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  const icoSab = (v) => C.iconosSabor?.[slugS(v)] || '';
  const muestra = (v, cls) => { const i = icoSab(v); return i ? `<img class="${cls}-img" src="${esc(i)}" alt="" width="28" height="28" loading="lazy">` : `<i class="${cls}" style="--t:${tono(v)}"></i>`; };
  document.addEventListener('change', (e) => {
    const r = e.target.closest?.('.ficha input[name="var"]'); if (!r) return;
    const fi = r.closest('.ficha'); const p = prodCfg(fi.dataset.prod); const v = r.value; const f = fotoVar(p, v); const img = fi.querySelector('.ficha-img img');
    if (img) { if (f) { img.src = f; img.alt = `${p.nombre} · ${v}`; } else if (p.grande) { img.src = p.grande; img.alt = p.nombre; } }
    fi.querySelector('.f-vars.falta')?.classList.remove('falta'); fi.querySelectorAll('[data-var-txt]').forEach((x) => { x.textContent = v; }); { const vi = fi.querySelector('[data-var-info]'); if (vi) { vi.textContent = infoVar(p, v); vi.hidden = !vi.textContent; } }
    fi.querySelectorAll('[data-var-tono]').forEach((x) => { x.style.setProperty('--t', tono(v)); const im = x.querySelector('.f-sabor-ico'); const ic = icoSab(v); if (im) { im.hidden = !ic; if (ic) im.src = ic; x.classList.toggle('con-ico', !!ic); } });
    const ref = fi.querySelector('.f-ref'); if (ref) ref.hidden = !!f;
    const caja = fi.querySelector('.ficha-img'); caja.classList.remove('cambia'); void caja.offsetWidth; caja.classList.add('cambia');
  });
  // al pulsar la foto se abre a pantalla completa
  /* Información nutricional normalizada: ración, cacito, macros por 100 y por ración, activos por dosis y la fuente de cada dato */
  const numN = (v) => (v == null ? '—' : typeof v === 'string' ? esc(v) : Number(v).toLocaleString('es-ES', { maximumFractionDigits: v < 1 && v > 0 ? 3 : 2 }));
  const FILAS_N = [['Valor energético', 'kcal'], ['Grasas', 'grasas'], ['de las cuales saturadas', 'saturadas', 1], ['Hidratos de carbono', 'hidratos'], ['de los cuales azúcares', 'azucares', 1], ['Fibra alimentaria', 'fibra'], ['Proteínas', 'proteinas'], ['Sal', 'sal']];
  const celdaN = (t, k) => { if (!t) return '—'; if (k === 'kcal') return t.kcal == null && t.kj == null ? '—' : `${t.kj != null ? numN(t.kj) + ' kJ' : ''}${t.kj != null && t.kcal != null ? ' / ' : ''}${t.kcal != null ? numN(t.kcal) + ' kcal' : ''}`; return t[k] == null ? '—' : numN(t[k]) + ' g'; };
  const tablaNutri = (p) => {
    const n = window.TO.nutriDe(p); const et = p.etiqueta !== undefined ? p.etiqueta : C.etiquetas?.[p.id];
    const foto = et ? `<button class="f-nutri-et" data-nutri aria-label="Ver la foto de la etiqueta de ${esc(p.nombre)} en grande"><img src="${esc(et)}" alt="Etiqueta de ${esc(p.nombre)}" loading="lazy"><span>Ver la etiqueta original</span></button>` : '';
    if (!n) return et ? `<figure class="f-nutri"><figcaption><b>Información nutricional</b></figcaption>${foto}</figure>` : '';
    if (n.tipo === 'pack') return n.partes.map((id) => prodCfg(id)).filter(Boolean).map((q) => `<div class="fn-parte"><p class="fn-parte-t">Incluye: <b>${esc(q.nombre)}</b></p>${tablaNutri(q)}</div>`).join('');
    if (n.tipo === 'sin_dato') return `<figure class="f-nutri"><figcaption><b>Información nutricional</b></figcaption><p class="fn-vacio">Estamos pasando la tabla de este producto desde su etiqueta. Mientras tanto, pídenosla por el chat o consúltala en la tienda.</p>${foto}</figure>`;
    const rac = n.racion ? `<li><span>Ración</span><b>${esc(n.racion)}</b></li>` : '';
    const caz = n.cacito ? `<li><span>1 cacito</span><b>${numN(n.cacito)} ${esc(n.ud || 'g')}</b></li>` : '';
    const nr = n.raciones ? `<li><span>Raciones por envase</span><b>${numN(n.raciones)}</b></li>` : '';
    const hayRac = !!n.prac, hay100 = !!n.p100;
    const filas = FILAS_N.filter(([, k]) => (n.p100 && (n.p100[k] != null || (k === 'kcal' && n.p100.kj != null))) || (n.prac && (n.prac[k] != null || (k === 'kcal' && n.prac.kj != null))));
    const enc = n.tipo === 'dosis' ? (n.racion ? `Por ${esc(n.racion)}` : 'Por ración') : `Por ración${n.g ? ` (${numN(n.g)} ${esc(n.ud || 'g')})` : ''}`;
    const tabla = filas.length ? `<table class="fn-tabla"><caption class="vh">Macronutrientes de ${esc(p.nombre)}</caption><thead><tr><th scope="col"></th>${hay100 ? `<th scope="col">Por ${esc(n.base || '100 g')}</th>` : ''}${hayRac ? `<th scope="col">${enc}</th>` : ''}</tr></thead><tbody>${filas.map(([t, k, sub]) => `<tr${sub ? ' class="sub"' : ''}><th scope="row">${t}</th>${hay100 ? `<td>${celdaN(n.p100, k)}</td>` : ''}${hayRac ? `<td>${celdaN(n.prac, k)}</td>` : ''}</tr>`).join('')}</tbody></table>` : (n.tipo === 'macros' ? '<p class="fn-vacio">La marca no publica la tabla de energía y macronutrientes de este producto; mira la etiqueta del envase.</p>' : '');
    const act = (n.activos || []).length ? `<table class="fn-tabla fn-act"><caption class="vh">Composición por toma</caption><thead><tr><th scope="col">${n.tipo === 'dosis' ? `Composición · ${esc(n.racion || 'por toma')}` : 'Activos por ración'}</th><th scope="col">Cantidad</th><th scope="col">% VRN</th></tr></thead><tbody>${n.activos.map((a) => `<tr${/^·/.test(a.n) ? ' class="sub"' : ''}><th scope="row">${esc(a.n.replace(/^·\s*/, ''))}</th><td>${esc(a.c)}</td><td>${esc(a.vrn || '—')}</td></tr>`).join('')}</tbody></table>` : '';
    const fuente = { equipo: `datos de ${C.nombre}`, 'ficha AJ7': 'ficha del producto de AJ7', etiqueta: 'etiqueta del fabricante', 'web de la marca': 'web oficial de la marca', tienda: 'tienda online que publica la etiqueta' }[n.fuente] || n.fuente || '';
    const pie = `<p class="fn-pie">${n.sabor ? `Valores del sabor ${esc(n.sabor)}. ` : ''}${n.calculado ? 'La columna por ración está calculada a partir de los valores por 100. ' : ''}${n.nota ? esc(String(n.nota).replace(/\s*La columna por ración está calculada\./, '').replace(/[.]\s+/g, '.\n').split('\n').filter((f) => !/copiad|dos tiendas|otra tienda|tiendas? [(]/i.test(f)).join(' ')) + ' ' : ''}Fuente: ${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(fuente)}</a>` : esc(fuente)}. Ante cualquier duda, manda la etiqueta del envase.</p>`;
    return `<figure class="f-nutri"><figcaption><b>Información nutricional</b>${n.tipo === 'dosis' ? '<small>Lo que lleva cada toma</small>' : ''}</figcaption>${rac || caz || nr ? `<ul class="fn-racion">${rac}${caz}${nr}</ul>` : ''}${n.como ? `<p class="fn-como"><b>Cómo tomarlo:</b> ${esc(n.como)}</p>` : ''}${tabla}${act}${pie}${foto}</figure>`;
  };
  const abreLupa = (c) => { const img = c.querySelector('img'); if (!img) return; const d = document.createElement('div'); d.id = 'lupa'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Foto ampliada'); d.innerHTML = `<img src="${esc(img.currentSrc || img.src)}" alt="${esc(img.alt)}"><button class="cerrar" aria-label="Cerrar foto">${ICO.x}</button><p>${esc(img.alt)}</p>`; d.addEventListener('click', () => { d.remove(); c.focus(); }); document.body.append(d); d.querySelector('button').focus(); };
  // Zoom como Amazon: con ratón, una lupa sobre la foto y la ampliación encima de la columna de texto; en el móvil, toca para acercar donde tocas
  const ZOOM = 2.5; let zp = null;
  function zoomFuera() { if (!zp) return; zp.lente.remove(); zp.panel.remove(); zp = null; }
  function cajaFoto(img) { // lo que ocupa la foto de verdad dentro de su caja (object-fit: contain)
    const r = img.getBoundingClientRect(); const nw = img.naturalWidth || r.width; const nh = img.naturalHeight || r.height; const k = Math.min(r.width / nw, r.height / nh);
    const w = nw * k; const h = nh * k; return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h };
  }
  document.addEventListener('click', (e) => { const c = e.target.closest?.('[data-nutri]'); if (c) abreLupa(c); });
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const c = e.target.closest?.('.ficha-img[data-lupa]'); const img = c?.querySelector('img'); const fi = c?.closest('.ficha'); const tx = fi?.querySelector('.ficha-txt');
    if (!img || !tx || innerWidth < 900 || !img.complete) return zoomFuera();
    const f = cajaFoto(img); if (e.clientX < f.left || e.clientX > f.left + f.width || e.clientY < f.top || e.clientY > f.top + f.height) return zoomFuera();
    if (!zp) { const lente = document.createElement('span'); lente.className = 'zoom-lente'; lente.setAttribute('aria-hidden', 'true'); c.append(lente); const panel = document.createElement('div'); panel.className = 'zoom-panel'; panel.setAttribute('aria-hidden', 'true'); fi.append(panel); zp = { lente, panel }; }
    const fr = fi.getBoundingClientRect(); const tr = tx.getBoundingClientRect(); const cr = c.getBoundingClientRect();
    const W = tr.width; const H = cr.height;
    zp.panel.style.cssText = `left:${tr.left - fr.left}px;top:${cr.top - fr.top}px;width:${W}px;height:${H}px;background-image:url("${(img.currentSrc || img.src).replace(/"/g, '%22')}");background-size:${f.width * ZOOM}px ${f.height * ZOOM}px`;
    const lw = Math.min(f.width, W / ZOOM); const lh = Math.min(f.height, H / ZOOM);
    const lx = Math.max(0, Math.min(f.width - lw, e.clientX - f.left - lw / 2)); const ly = Math.max(0, Math.min(f.height - lh, e.clientY - f.top - lh / 2));
    zp.lente.style.cssText = `left:${f.left - cr.left + lx}px;top:${f.top - cr.top + ly}px;width:${lw}px;height:${lh}px`;
    zp.panel.style.backgroundPosition = `${(W - f.width * ZOOM) > 0 ? (W - f.width * ZOOM) / 2 : -lx * ZOOM}px ${(H - f.height * ZOOM) > 0 ? (H - f.height * ZOOM) / 2 : -ly * ZOOM}px`;
  });
  document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) zoomFuera(); });
  addEventListener('scroll', zoomFuera, true);
  document.addEventListener('click', (e) => {
    const c = e.target.closest?.('.ficha-img[data-lupa]'); if (!c || matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const r = c.getBoundingClientRect(); c.style.setProperty('--zx', `${((e.clientX - r.left) / r.width) * 100}%`); c.style.setProperty('--zy', `${((e.clientY - r.top) / r.height) * 100}%`); c.classList.toggle('zoom');
  });
  document.addEventListener('pointermove', (e) => { const c = e.target.closest?.('.ficha-img.zoom'); if (!c || e.pointerType === 'mouse') return; const r = c.getBoundingClientRect(); c.style.setProperty('--zx', `${((e.clientX - r.left) / r.width) * 100}%`); c.style.setProperty('--zy', `${((e.clientY - r.top) / r.height) * 100}%`); });
  document.addEventListener('keydown', (e) => { const l = document.getElementById('lupa'); if (l && e.key === 'Escape') { e.stopImmediatePropagation(); l.remove(); document.querySelector('.ficha-img[data-lupa]')?.focus(); return; } const c = e.target.closest?.('.ficha-img[data-lupa]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abreLupa(c); } }, true);
  function abreProducto(id) {
    zoomFuera();
    const p = prodCfg(id); if (!p) return;
    const [c, tx] = estadoStock(id); const s = stock(id); const cat = C.categorias.find((x) => x.id === p.cat);
    const ops = p.variantes?.todas || p.variantes?.opciones || []; const libres = p.variantes?.opciones || []; const pideVar = ops.length > 1 && /talla/i.test(p.variantes.nombre); /* la talla la elige la persona: con la S ya marcada, a quien no se fijaba le llegaba una S */ const o0 = pideVar ? '' : libres[0] || '';
    const conFoto = !!(p.grande || p.img || C.sinFoto);
    const pct = p.antes ? Math.round((1 - p.precio / p.antes) * 100) : 0;
    const vars = ops.length ? `<fieldset class="vars f-vars"><legend>${esc(p.variantes.nombre)}: <b data-var-txt>${esc(o0 || 'elige la tuya')}</b></legend>${ops.map((o) => { const hay = libres.includes(o); return `<label${hay ? '' : ' class="agot"'}><input type="radio" name="var" value="${esc(o)}" ${o === o0 ? 'checked' : ''}${hay ? '' : ' disabled'}><span>${/sabor/i.test(p.variantes.nombre) ? muestra(o, 'tono') : ''}${esc(o)}${hay ? '' : '<small>agotado</small>'}</span></label>`; }).join('')}${ops.some((o) => infoVar(p, o)) ? `<p class="f-var-info" data-var-info aria-live="polite"${infoVar(p, o0) ? '' : ' hidden'}>${esc(infoVar(p, o0))}</p>` : ''}</fieldset>` : '';
    const masInfo = [['Cómo se toma', p.uso], ['Ingredientes y alérgenos', p.ingredientes]].filter(([, x]) => x).map(([t, x]) => `<div class="f-info"><h3>${p.cat === 'ropa' && t === 'Cómo se toma' ? 'Cómo se usa' : p.cat === 'ropa' ? 'Composición' : t}</h3><p>${esc(x)}</p></div>`).join('');
    const salud = C.complementos && !['ropa', 'planes'].includes(p.cat) ? '<p class="aviso-salud">Complemento alimenticio. No sustituye una dieta variada y equilibrada ni un estilo de vida saludable. No superes la dosis diaria recomendada y mantenlo fuera del alcance de los niños. Si estás embarazada, das el pecho, tomas medicación o tienes una enfermedad, consulta antes con tu médico.</p>' : '';
    const ventajas = p.servicio ? (C.serviciosWhatsapp ? '<li><b>Sin compromiso</b><span>Pregunta y Chechu te cuenta cómo funciona</span></li>' : '<li><b>Empezamos en 24 h</b><span>Te escribimos para arrancar</span></li>') : `<li><b>Envío ${esc(C.envio.plazo)}</b><span>${esc(C.envio.empresa)}${C.envio.gratisDesde ? ` · gratis desde ${euro(C.envio.gratisDesde)}` : ''}</span></li>${C.tiendaFisica ? `<li><b>Recogida gratis</b><span>${esc(C.direccion)}</span></li>` : ''}`;
    const rel = C.productos.filter((x) => x.cat === p.cat && x.id !== id && stock(x.id) > 0).slice(0, 4);
    modal(`<div class="ficha f2" data-prod="${esc(p.id)}">
      <div class="f-media">
        <div class="ficha-img" ${conFoto ? `data-lupa tabindex="0" role="button" aria-label="Foto de ${esc(p.nombre)}: pulsa Intro para verla en grande"` : ''}>${ops.length ? imagenVar(p, o0, true) : imagen(p, true)}
          ${pct >= 5 ? `<span class="f-dto">−${pct} %</span>` : ''}${p.nuevo ? '<span class="f-nuevo">Nuevo</span>' : ''}
          ${ops.length && /sabor/i.test(p.variantes.nombre) ? `<span class="f-sabor ${icoSab(o0) ? 'con-ico' : ''}" data-var-tono style="--t:${tono(o0)}"><i></i><img class="f-sabor-ico" src="${esc(icoSab(o0))}" alt="" width="34" height="34" ${icoSab(o0) ? '' : 'hidden'}><span><small>${esc(p.variantes.nombre)}</small><b data-var-txt>${esc(o0)}</b></span></span>` : ''}

        </div>
        ${tablaNutri(p)}
        ${ops.length > 1 && !fotoVar(p, o0) ? `<p class="f-ref">${IC('info')} La foto es de referencia: te llega ${/a$/i.test(p.variantes.nombre) ? 'la' : 'el'} ${esc(p.variantes.nombre.toLowerCase())} que elijas${pideVar ? '' : `, <b data-var-txt>${esc(o0)}</b>`}.</p>` : ''}
      </div>
      <div class="ficha-txt"><span class="marca">${esc(p.marca || cat?.nombre || '')}</span><h2 id="mTit">${esc(p.nombre)}</h2>
        <div class="f-precio"><p class="precio grande">${euro(p.precio)}${p.antes ? `<s>${euro(p.antes)}</s>` : ''}</p>${p.antes ? `<span class="f-ahorro">Ahorras ${euro(p.antes - p.precio)}</span>` : ''}<p class="st ${c}">${tx}${c === 'bajo' ? ` · quedan ${s}` : ''}</p></div>
        ${vars}<p class="desc">${esc(p.detalle || cat?.descripcion || '')}</p>
        ${p.servicio && C.serviciosWhatsapp ? `<div class="compra serv-wa">${btnServ(p)}</div><p class="serv-nota">Los planes no se compran en la web: se hablan con Chechu por WhatsApp.</p>` : c === 'agotado' ? (C.cuentas ? `<div class="compra">${botonAviso(id)}${botonFav(p.id, 'en-ficha')}</div>` : `<button class="btn sec ancho" data-avisa="${esc(id)}">Avísame cuando llegue</button>`) : `<div class="compra"><div class="cant"><button data-q="-1" aria-label="Una menos">−</button><output id="qty">1</output><button data-q="1" aria-label="Una más">+</button></div><button class="btn ancho" data-add="${esc(id)}" data-desde-ficha>${p.servicio ? 'Contratar' : 'Añadir al carrito'}${ops.length ? `<small class="f-btn-var"> · <span data-var-txt>${esc(o0 || `elige ${p.variantes.nombre.toLowerCase()}`)}</span></small>` : ''}</button>${C.cuentas ? botonFav(p.id, 'en-ficha') : ''}</div>`}
        <ul class="f-ventajas">${ventajas}${p.servicio && C.serviciosWhatsapp ? '' : `<li><b>Pago seguro</b><span data-pagos-txt>${C.pagos.map((x) => PAGOS[x].replace(' (TPV Redsys)', '')).join(', ')}</span></li>`}</ul>
        ${masInfo}<button class="enlace" data-pregunta="${esc(id)}">¿Dudas? Pregunta al asistente por este producto</button>
        ${salud}</div></div>${rel.length >= 2 ? `<div class="rel"><h3>También te puede interesar</h3><div class="rel-f">${rel.map((x) => `<button data-ver="${esc(x.id)}"><span class="mini">${imagen(x)}</span><span><b>${esc(x.nombre)}</b><em>${euro(x.precio)}</em></span></button>`).join('')}</div></div>` : ''}`, 'mTit');
  }


  // ---------------------------------------------------------------- carrito
  // una línea vale si el producto sigue a la venta y, si tiene sabores o tallas, lleva uno que exista ahora mismo
  const lineaVale = (l) => { const p = C.productos.find((x) => x.id === l.id); const op = p?.variantes?.opciones || []; return !!p && (!op.length || op.includes(l.var)); };
  function anade(id, cant = 1, variante = '') {
    const p = prodCfg(id); if (p?.servicio && C.serviciosWhatsapp) { window.open(waServ(p), '_blank', 'noopener'); return false; } /* un plan no va al carrito: se habla por WhatsApp */
    const ops = p.servicio ? [] : p.variantes?.opciones || []; if (ops.length === 1) variante = ops[0]; const falta = p.servicio ? '' : faltaElegir({ id, var: variante });
    if (falta) { if (!ops.length) variante = ''; else { abreCarro(false); abreProducto(id); const q = $('qty'); if (q) q.textContent = Math.max(1, Math.min(20, cant)); toast(`Elige ${falta} y pulsa «Añadir al carrito».`); return false; } }
    const max = p.servicio ? 9 : stock(id);
    const l = carro.find((x) => x.id === id && (x.var || '') === variante);
    const ya = carro.filter((x) => x.id === id).reduce((t, x) => t + x.cant, 0);
    if (ya + cant > max) { toast(max ? `Solo quedan ${max} de ${p.nombre}` : `${p.nombre} está agotado`); return false; }
    if (l) l.cant += cant; else carro.push({ id, cant, var: variante });
    anade.ult = id + '|' + variante; avisaBolsa(); guardaCarro(); pintaCarro(); anade.ult = '';
    { const n = $('nCarro'); n.classList.remove('salto'); void n.offsetWidth; n.classList.add('salto'); } // la línea recién añadida se ilumina y el contador da un salto
    return true;
  }

  // ---------------------------------------------------------------- cuenta del cliente (correo o Google) y regalo en pedidos grandes
  const CU = C.cuentas || null; const KCU = `cuenta-${C.id}`; const KREG = `regalo-${C.id}`;
  let cuenta = null; try { cuenta = JSON.parse(localStorage.getItem(KCU)); if (typeof cuenta?.email !== 'string') cuenta = null; } catch { cuenta = null; }
  let regaloSel = localStorage.getItem(KREG) || '';
  const clientes = () => (window.TO.E().clientes ||= []);
  const hash = async (txt) => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); };
  const regalosDisp = () => (CU?.regalos || []).map(prodCfg).filter((p) => p && stock(p.id) > 0);
  const neto = () => subtotal() - descuento();
  const conRegalo = () => !!(CU && cuenta && carro.length && neto() >= CU.regaloDesde && regalosDisp().length);
  const regaloActual = () => { if (!conRegalo()) return null; const l = regalosDisp(); return l.find((p) => p.id === regaloSel) || l[0]; };
  // ---- programa de puntos: un premio por pedido, si llegan los puntos
  const KCJ = `canje-${C.id}`; let canjeSel = localStorage.getItem(KCJ) || '';
  const misPuntos = () => (cuenta && window.TO.FID?.() ? window.TO.puntosDe(cuenta.email) : null);
  const canjeActual = () => { const pt = misPuntos(); if (!pt || !canjeSel || !carro.length) return null; const it = window.TO.premios().find((x) => x.id === canjeSel); return it && pt.saldo >= it.puntos && (it.tipo !== 'producto' || stock(it.producto) > 0) ? it : null; };
  const dtoCanje = () => { const it = canjeActual(); return it?.tipo === 'descuento' ? Math.min(it.valor, Math.max(0, neto())) : 0; };
  // al salir, el formulario de compra tampoco recuerda a la persona anterior (se quedaban su teléfono y su dirección hasta recargar)
  const olvidaDatos = () => { Object.assign(D, { nombre: '', email: '', tel: '', dir: '', cp: '', ciudad: '' }); olvidaD(); try { localStorage.removeItem(KP); } catch { /* nada */ } };
  // El permiso de publicidad solo lo mueve la persona con su casilla. Antes lo reescribía cualquier guardado: quien se daba de baja en el móvil y luego
  // compraba en el ordenador, que aún tenía la copia de antes, quedaba apuntado otra vez sin haberlo pedido (visto el 26-12-2026)
  function ponPublicidad(si) {
    cuenta.marketing = si; const c = yoCli(); if (!c) return; const { baja, ...cs } = c.consentimiento || {}; c.marketing = si; if (!si) delete c.marketingPide;
    if (si && (!cs.ofertas || baja)) c.consentimiento = { ...cs, ofertas: Date.now(), texto: TEXTO_OFERTAS, via: 'web' }; else if (!si && cs.ofertas && !baja) c.consentimiento = { ...cs, baja: Date.now() };
  }
  // …y lo que se cambie en otro aparato (la dirección, el nombre, esa casilla) llega aquí: manda lo que tiene la tienda, no la copia de este navegador
  function traeCuenta() {
    const c = yoCli(); if (!c) return; const n = { ...cuenta, nombre: c.nombre || cuenta.nombre, marketing: !!(c.marketing || c.marketingPide), datos: c.datos || cuenta.datos || null };
    if (JSON.stringify(n) === JSON.stringify(cuenta)) return; const otro = n.nombre !== cuenta.nombre; cuenta = n; localStorage.setItem(KCU, JSON.stringify(cuenta)); if (otro) pintaCuenta();
  }
  function guardaCuenta() {
    if (cuenta) { localStorage.setItem(KCU, JSON.stringify(cuenta)); const c = yoCli(); if (c) Object.assign(c, { nombre: cuenta.nombre, via: cuenta.via, datos: cuenta.datos || c.datos || null, ultima: Date.now() }); window.TO.guardar(); }
    else { localStorage.removeItem(KCU); TO.salirServidor?.(); }
    pintaCuenta(); pintaCarro(); pintaFavs();
  }
  // La sesión ya no vale (se ha cambiado la contraseña en otro aparato, se ha borrado la cuenta o ha caducado): aquí tampoco queda nada de esa persona.
  // Antes el otro aparato seguía saludando por su nombre, con sus pedidos y su dirección, y «Guardar» no guardaba nada (visto el 26-12-2026)
  window.TO.alCaducar?.(() => {
    if (!cuenta) return; cuenta = null; localStorage.removeItem(KCU); olvidaDatos(); pintaCuenta(); pintaCarro(); pintaFavs(); refrescaTarjetas();
    const t = 'Tu sesión se ha cerrado en este aparato. Vuelve a entrar para ver tu cuenta.'; if (document.querySelector('.cuenta-m')) abreCuenta('entrar', t); else toast(t);
  });
  function pintaCuenta() {
    const b = $('cuentaBtn'); if (!b) return;
    b.querySelector('span').textContent = cuenta ? cuenta.nombre.split(' ')[0] : 'Entrar';
    b.classList.toggle('dentro', !!cuenta); b.setAttribute('aria-label', cuenta ? `Mi cuenta (${cuenta.nombre})` : 'Entrar o crear cuenta');
  }
  const G_ICO = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  // ---------------------------------------------------------------- favoritos, avisos de reposición por correo y perfil (con cuenta)
  let pendiente = null; // lo que el cliente quería hacer antes de entrar (marcar favorito, pedir aviso)
  const STAR = '<svg viewBox="0 0 24 24" width="18" height="18" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>';
  function yoCli() { return cuenta ? clientes().find((x) => x.email === cuenta.email) || null : null; }
  function esFav(id) { return !!yoCli()?.favoritos?.includes(id); }
  function tieneAviso(id) { return !!yoCli()?.avisos?.includes(id); }
  function botonAviso(id, peq) { const si = tieneAviso(id); return `<button class="btn sec ${peq ? '' : 'ancho'} ${si ? 'avisado' : ''}" data-avisa="${esc(id)}" aria-pressed="${si}">${si ? IC('ok') + ' Te avisaremos por correo' : peq ? 'Avísame' : 'Avísame cuando llegue'}</button>`; }
  function botonFav(id, clase = '') { const si = esFav(id); return `<button class="fav ${clase}" data-fav="${esc(id)}" aria-pressed="${si}" aria-label="${si ? 'Quitar de' : 'Guardar en'} favoritos" title="${si ? 'Quitar de' : 'Guardar en'} favoritos">${STAR}</button>`; }
  function pintaFavs() { document.querySelectorAll('[data-fav]').forEach((b) => { const si = esFav(b.dataset.fav); b.setAttribute('aria-pressed', si); const t = `${si ? 'Quitar de' : 'Guardar en'} favoritos`; b.setAttribute('aria-label', t); b.title = t; }); }
  function pideCuenta(txt, accion) { pendiente = accion; abreCarro(false); abreCuenta('entrar', txt); }
  function rePerfil() { const m = document.querySelector('.cuenta-m[data-perfil]'); if (m) perfil(m.dataset.perfil); }
  function toggleFav(id) {
    if (!cuenta) return pideCuenta('Entra o crea tu cuenta para guardar tus favoritos.', () => toggleFav(id));
    const c = yoCli(); const p = prodCfg(id); if (!c || !p) return; const l = (c.favoritos ||= []); const i = l.indexOf(id);
    if (i >= 0) l.splice(i, 1); else l.unshift(id);
    window.TO.guardar(); pintaFavs(); rePerfil(); toast(i >= 0 ? `Quitado de favoritos: ${p.nombre}` : `Guardado en favoritos: ${p.nombre}`);
  }
  function toggleAviso(id) {
    if (!cuenta) return pideCuenta('Entra o crea tu cuenta y te escribimos por correo en cuanto vuelva a haber stock.', () => toggleAviso(id));
    const c = yoCli(); const p = prodCfg(id); if (!c || !p) return; const l = (c.avisos ||= []); const S = window.TO.E(); const i = l.indexOf(id);
    if (i >= 0) { l.splice(i, 1); S.espera = S.espera.filter((e) => !(e.correo === cuenta.email && e.producto === id)); toast(`Ya no te avisaremos de ${p.nombre}.`); }
    else {
      if (stock(id) > 0) { toast(`${p.nombre} ya tiene stock: puedes pedirlo ahora.`); return; }
      l.unshift(id); if (!S.espera.some((e) => e.correo === cuenta.email && e.producto === id)) S.espera.push({ nombre: cuenta.nombre, correo: cuenta.email, producto: id, ts: Date.now(), via: 'correo' });
      toast(`Te escribiremos a ${cuenta.email} cuando vuelva ${p.nombre}.`);
    }
    window.TO.guardar(); refrescaTarjetas(); document.querySelectorAll('.ficha [data-avisa]').forEach((b) => { b.outerHTML = botonAviso(id); }); rePerfil();
  }
  // lo que el cliente lee de su pedido: solo «Pedido realizado» (lo pidió AJ7); los estados se llevan en el panel. Uno anulado sí se dice
  const textoPed = (p) => (p.estado === 'anulado' ? 'Pedido anulado' : p.desiste && !p.desiste.productos ? 'Has desistido' : 'Pedido realizado');
  const avisoAnulado = (p) => (p.estado === 'anulado' ? '<p class="cu-anul">Pedido anulado · si pagaste, el dinero vuelve a tu cuenta en unos días</p>' : '');
  // «Ver mi pedido», desde el correo: la dirección trae un pase firmado y el servidor devuelve ese pedido (sin datos personales)
  let pasePedido = '';
  async function abrePedido(tk, callado = false) {
    if (!callado) modal('<div class="gracias espera-b"><span class="gira" aria-hidden="true"></span><h2 id="mTit">Buscando tu pedido…</h2></div>', 'mTit');
    const r = await window.TO.pedidoDeEnlace(tk); const p = r.ped; if (callado && (!p || !document.querySelector('#modal .seg-p') || document.querySelector('#modal .seg-p').dataset.estado === p.estado)) return;
    const contacto = [C.telefono && `el ${esc(C.telefono)}`, C.email && esc(C.email)].filter(Boolean).join(' o ');
    if (!p) return modal(`<div class="gracias"><h2 id="mTit">No hemos podido abrir tu pedido</h2><p>${esc(r.msg)}</p>${contacto ? `<p class="nota">También puedes escribirnos: ${contacto}.</p>` : ''}<div class="acciones centro">${r.red ? `<button class="btn sec" data-pedido-tk="${esc(tk)}">Volver a intentarlo</button>` : ''}<button class="btn" data-cierra-modal>Ir a la tienda</button></div></div>`, 'mTit');
    pasePedido = tk; const vivo = p.estado !== 'anulado'; const sub = p.lineas.reduce((t, l) => t + l.precio * l.cant, 0); const dto = Math.max(0, Math.round((sub + p.gastos - p.total) * 100) / 100);
    modal(`<div class="gracias seg-p" data-estado="${esc(p.estado)}">${VJ && vivo && !p.servicio ? VJ.escena(p, 'pagado') : ''}<h2 id="mTit">${textoPed(p)}</h2><p class="num">${esc(p.id)}</p>
      <p class="nota">Pedido del ${new Date(p.ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })} · ${p.servicio ? 'plan personalizado' : p.envio === 'tienda' ? `recogida en ${esc(C.direccion)}` : `envío con ${esc(C.envio.empresa)}, ${esc(C.envio.plazo)}`}</p>${avisoAnulado(p)}
      ${p.seguimiento ? `<p class="cu-seg">${IC('seguimiento')} Seguimiento: <b>${esc(p.seguimiento)}</b></p>` : ''}
      <ul class="seg-l">${p.lineas.map((l) => { const q = prodCfg(l.id); const n = esc(window.TO.nombreDe(l.id)); return `<li>${q ? `<button class="mini" data-ver="${esc(q.id)}" aria-label="Ver ${n}">${imagenVar(q, l.var)}</button><button class="cu-pn" data-ver="${esc(q.id)}">${n}</button>` : `<span class="mini"></span><span>${n}</span>`}<small>${l.cant} ${l.cant === 1 ? 'unidad' : 'unidades'}${l.var ? ` · ${esc(l.var)}` : ''}</small><b>${l.regalo || !l.precio ? 'Gratis' : euro(l.precio * l.cant)}</b></li>`; }).join('')}</ul>
      <div class="seg-t">${dto ? `<div class="tot dto"><span>Descuentos</span><b>−${euro(dto)}</b></div>` : ''}${p.servicio ? '' : `<div class="tot"><span>${p.envio === 'tienda' ? 'Recogida en tienda' : 'Envío'}</span><b>${p.gastos ? euro(p.gastos) : 'Gratis'}</b></div>`}<div class="tot fin"><span>Total</span><b>${euro(p.total)}</b></div><p class="nota">${esc(String(p.pago === 'reembolso' && p.envio === 'tienda' ? 'Pago en la tienda' : PAGOS[p.pago] || p.pago).replace(' (TPV Redsys)', ''))}${p.pago === 'reembolso' && vivo && p.estado !== 'entregado' ? ` · lo pagas al ${p.envio === 'tienda' ? 'recogerlo' : 'recibirlo'}` : ''}</p></div>
      ${contacto ? `<p class="gr-ayuda">¿Dudas con tu pedido? Escríbenos: ${contacto}.</p>` : ''}
      <div class="acciones centro">${vivo ? `<a class="btn sec" href="desistimiento.html?pedido=${encodeURIComponent(p.id)}">Desistir del contrato aquí</a>` : ''}<button class="btn" data-cierra-modal>Ir a la tienda</button></div></div>`, 'mTit');
  }
  // con el pedido abierto, al volver a la pestaña se mira si ha avanzado
  document.addEventListener('visibilitychange', () => { if (!document.hidden && pasePedido && document.querySelector('#modal .seg-p')) abrePedido(pasePedido, true); });
  function perfil(tab = 'datos') {
    if (!cuenta) return abreCuenta('entrar');
    const c = yoCli() || {}; const S = window.TO.E(); const dt = cuenta.datos || c.datos || {};
    const mios = S.pedidos.filter((p) => (p.cliente?.email || '').toLowerCase() === cuenta.email).sort((a, b) => b.ts - a.ts);
    const vivos = mios.filter((p) => !['entregado', 'anulado'].includes(p.estado) && !p.desiste); const gastado = mios.filter((p) => p.estado !== 'anulado').reduce((t, p) => t + p.total, 0);
    const favs = (c.favoritos || []).map(prodCfg).filter(Boolean); const avs = (c.avisos || []).map(prodCfg).filter(Boolean); const lleg = (c.llegados || []).filter((x) => prodCfg(x.prod)).slice(0, 6);
    const vacio = (i, t, b = '') => `<div class="cu-vacio2"><span aria-hidden="true">${i}</span><p>${t}</p>${b}</div>`;
    const fecha = (ts) => new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
    const fila = (p, acc) => { const ag = stock(p.id) <= 0; return `<li class="cu-prod"><button class="mini" data-ver="${esc(p.id)}" aria-label="Ver ${esc(p.nombre)}">${imagen(p)}</button><div class="cu-pt"><button class="cu-pn" data-ver="${esc(p.id)}">${esc(p.nombre)}</button><span>${euro(p.precio)} · <em class="${ag ? 'ag' : 'ok'}">${ag ? 'Agotado' : 'En stock'}</em></span></div><div class="cu-pa">${acc(p, ag)}</div></li>`; };
    let cuerpo = '';
    if (tab === 'pedidos') cuerpo = mios.length ? `<ul class="cu-peds2">${mios.map((p) => `<li><div class="cu-ph"><b>Pedido ${esc(p.id)}</b><span>${fecha(p.ts)} · ${p.servicio ? 'plan personalizado' : p.envio === 'tienda' ? 'recogida en tienda' : 'envío a casa'}</span><em class="cu-e">${textoPed(p)}</em><b class="cu-tot">${euro(p.total)}</b></div>${VJ && !p.servicio && vivos.indexOf(p) >= 0 && vivos.indexOf(p) < 3 ? VJ.escena(p, 'pagado') : ''}${avisoAnulado(p)}<div class="cu-mins">${p.lineas.slice(0, 5).map((l) => { const q = prodCfg(l.id); return q ? `<button class="mini" data-ver="${esc(q.id)}" title="${esc(nombreLinea(l))}" aria-label="${esc(nombreLinea(l))}">${imagen(q)}${l.cant > 1 ? `<b>×${l.cant}</b>` : ''}${l.regalo ? '<b class="rg">' + IC('regalo') + '</b>' : ''}</button>` : ''; }).join('')}<p class="cu-lin">${p.lineas.map((l) => esc(nombreLinea(l))).join('<br>')}</p></div>${p.seguimiento ? `<p class="cu-seg">${IC('seguimiento')} Seguimiento: <b>${esc(p.seguimiento)}</b></p>` : ''}${p.desiste ? `<p class="cu-des si"><b>Desistimiento recibido el ${fecha(p.desiste.ts)}</b> (referencia ${esc(p.desiste.ref)})${p.estado === 'anulado' ? '.' : ': te escribimos por correo con lo que toca hacer.'}</p>` : p.estado === 'anulado' ? '' : `<p class="cu-des">¿Has cambiado de idea? Puedes anularlo o devolverlo hasta 14 días después de recibirlo. <a href="desistimiento.html?pedido=${encodeURIComponent(p.id)}">Desistir del contrato aquí</a></p>`}</li>`).join('')}</ul>` : vacio(IL('pedidos', IC('perfil-pedidos')), 'Todavía no has hecho ningún pedido con esta cuenta. Cuando lo hagas, aquí lo tendrás guardado.', '<button class="btn" data-cierra-modal>Ver productos</button>');
    else if (tab === 'favoritos') cuerpo = favs.length ? `<ul class="cu-lista">${favs.map((p) => fila(p, (q, ag) => `${ag ? botonAviso(q.id, true) : `<button class="btn" data-add="${esc(q.id)}">${etqAdd(q, true)}</button>`}${botonFav(q.id, 'en-lista')}`)).join('')}</ul>` : vacio(IL('favoritos', IC('perfil-favoritos')), 'Pulsa la estrella de cualquier producto y lo tendrás aquí a mano para la próxima compra.', '<button class="btn sec" data-cierra-modal>Explorar la tienda</button>');
    else if (tab === 'puntos' && misPuntos()) { const pt = misPuntos(); const F = window.TO.FID(); const sig = window.TO.premios().filter((x) => x.puntos > pt.saldo).sort((x, y) => x.puntos - y.puntos)[0]; cuerpo = `<div class="cu-card pts-cu"><div class="pts-hero"><span class="medalla">${IC('perfil-puntos')}</span><b><span data-cuenta="${pt.saldo}">${pt.saldo}</span><small>${pt.saldo === 1 ? 'punto' : 'puntos'}</small></b><p>${pt.pendientes ? `<b class="pts-esp">+${pt.pendientes} ${pt.pendientes === 1 ? 'punto' : 'puntos'} en camino: se ${pt.pendientes === 1 ? 'suma' : 'suman'} cuando pagues ${pt.enEspera === 1 ? 'ese pedido' : 'esos pedidos'}.</b> ` : ''}Cada compra suma ${F.porEuro === 1 ? '1 punto' : `${F.porEuro} puntos`} por euro (sin contar el envío). Se canjean en el carrito, al hacer un pedido: un premio por pedido.</p><div class="pts-sig">${sig ? `<span><b style="font-size:12px">Próximo premio: ${esc(sig.nombre)}</b><em style="font-style:normal">te faltan ${sig.puntos - pt.saldo}</em></span><div class="pts-barra"><i data-w="${Math.round(100 * pt.saldo / sig.puntos)}"></i></div>` : '<span><b style="font-size:12px">Ya puedes canjear cualquier premio</b></span><div class="pts-barra"><i data-w="100"></i></div>'}</div></div><h4>Tu camino de premios</h4><ul class="pts-prem camino">${window.TO.premios().slice().sort((a, b) => a.puntos - b.puntos).map((x, i, l) => { const de = i ? l[i - 1].puntos : 0; const ok = pt.saldo >= x.puntos; const hay = x.tipo !== 'producto' || stock(x.producto) > 0; const el = canjeSel === x.id; return `<li class="${ok ? 'si' : ''}" style="--k:${Math.max(0, Math.min(1, (pt.saldo - de) / (x.puntos - de || 1))).toFixed(3)};--i:${i}"><i class="hito" aria-hidden="true">${ok ? ICO.ok : IC('premio')}</i><div><b>${esc(x.nombre)}</b><span>${x.puntos} puntos${ok ? ' · ya puedes' : ` · te faltan ${x.puntos - pt.saldo}`}</span></div>${ok ? (hay ? `<button class="btn ${el ? '' : 'sec'}" data-canje="${esc(x.id)}" aria-pressed="${el}">${el ? 'Elegido' : 'Usar'}</button>` : '<span>Agotado</span>') : ''}</li>`; }).join('')}</ul>${pt.mov.length ? `<h4>Movimientos</h4><ul class="pts-mov">${pt.mov.slice(0, 12).map((m) => `<li><span>${fecha(m.ts)} · ${esc(m.txt)}</span><b class="${m.n > 0 ? 'mas' : 'menos'}">${m.n > 0 ? '+' : ''}${m.n}</b></li>`).join('')}</ul>` : '<p class="cu-nota">Aún no tienes movimientos: tu primera compra empieza a sumar.</p>'}</div>`; }
    else if (tab === 'avisos') cuerpo = `<p class="cu-nota">${IC('perfil-avisos')} Te escribimos a <b>${esc(cuenta.email)}</b> en cuanto vuelva a haber stock. Puedes quitar un aviso cuando quieras.</p>`
      + (lleg.length ? `<h3>Ya han llegado</h3><ul class="cu-lista">${lleg.map((x) => fila(prodCfg(x.prod), (q, ag) => `<small class="cu-ok">${IC('ok')} Avisado el ${fecha(x.ts)}</small>${ag ? '' : `<button class="btn" data-add="${esc(q.id)}">${etqAdd(q, true)}</button>`}`)).join('')}</ul>` : '')
      + (avs.length ? `<h3>Esperando reposición</h3><ul class="cu-lista">${avs.map((p) => fila(p, () => `<button class="btn sec" data-avisa="${esc(p.id)}">Quitar aviso</button>`)).join('')}</ul>` : (lleg.length ? '' : vacio(IL('avisos', IC('perfil-avisos')), 'Cuando un producto esté agotado, pulsa «Avísame cuando llegue» y te escribimos en cuanto vuelva.')));
    else cuerpo = `<form id="fPerfilCuenta" class="cu-card form" novalidate><div class="cu-card-t"><h3>Tu cuenta</h3><small>${cuenta.via === 'google' ? 'Entras con Google' : 'Entras con tu correo y contraseña'}${c.alta ? ` · desde ${fecha(c.alta)}` : ''}</small></div>
          <div class="cu-grid"><label>Tu nombre<input name="nombre" autocomplete="name" required value="${esc(cuenta.nombre || '')}"></label><label>Correo electrónico<input name="email" type="email" autocomplete="email" required value="${esc(cuenta.email)}"></label>
          ${cuenta.via === 'google' ? '' : '<label class="ancho cu-solo-correo" hidden>Contraseña actual (para cambiar el correo)' + campoClave('Contraseña actual', 'name="clave" autocomplete="current-password"') + '</label>'}</div>
          ${cuenta.via === 'google' ? '<p class="cu-mini">Si cambias el correo, entrarás a la tienda con el nuevo; tus pedidos, favoritos y avisos se quedan en tu cuenta.</p>' : ''}
          <p class="error" id="ePerfilCuenta" role="alert" hidden></p><div class="cu-card-acc"><span></span><button class="btn">Guardar cambios</button></div></form>
        ${cuenta.via === 'google' ? '' : `<form id="fPerfilClave" class="cu-card form" novalidate><div class="cu-card-t"><h3>Contraseña</h3><small>Mínimo 10 caracteres, con letras y números</small></div>
          <div class="cu-grid"><label class="ancho">Contraseña actual${campoClave('Contraseña actual', 'name="actual" autocomplete="current-password" required')}</label><label>Nueva contraseña${campoClave('Nueva contraseña', 'name="nueva" autocomplete="new-password" required minlength="10"')}</label><label>Repite la nueva${campoClave('Repite la nueva contraseña', 'name="repite" autocomplete="new-password" required minlength="10"')}</label></div>
          <p class="error" id="ePerfilClave" role="alert" hidden></p><div class="cu-card-acc"><span></span><button class="btn sec">Cambiar contraseña</button></div></form>`}
        <form id="fPerfilDatos" class="cu-card form" novalidate><div class="cu-card-t"><h3>Datos de envío</h3><small>Se rellenan solos al comprar</small></div>
          <div class="cu-grid"><label>Quién lo recibe<input name="nombre" autocomplete="name" value="${esc(dt.nombre || cuenta.nombre || '')}"></label><label>Teléfono<input name="tel" type="tel" autocomplete="tel" value="${esc(dt.tel || '')}"></label>
          <label class="ancho">Dirección<input name="dir" autocomplete="street-address" value="${esc(dt.dir || '')}"></label><label>Código postal<input name="cp" inputmode="numeric" autocomplete="postal-code" value="${esc(dt.cp || '')}"></label><label>Ciudad<input name="ciudad" autocomplete="address-level2" value="${esc(dt.ciudad || '')}"></label></div>
          <p class="error" id="ePerfilDatos" role="alert" hidden></p><div class="cu-card-acc"><span></span><button class="btn">Guardar dirección</button></div></form>
        <div class="cu-card"><div class="cu-card-t"><h3>Correos de la tienda</h3></div>
          <label class="cu-switch"><input type="checkbox" data-cu-marketing ${cuenta.marketing ? 'checked' : ''}><span class="sw" aria-hidden="true"></span><span><b>Ofertas y novedades</b><small>${c.marketingPide ? 'Falta confirmarlo: pulsa el botón del correo que te hemos mandado.' : 'Como mucho un par de correos al mes. Te das de baja cuando quieras.'}</small></span></label>
          <p class="cu-mini">Los avisos de reposición y los de tus pedidos te llegan siempre, aunque no aceptes ofertas.</p></div>
        <div class="cu-card cu-peligro"><div class="cu-card-t"><h3>Borrar la cuenta</h3></div>
          <div class="cu-card-acc"><span class="cu-mini">Si la borras, se borran tus favoritos, avisos y datos guardados.</span><button class="enlace peligro" data-cu-borra>Borrar mi cuenta</button></div></div>`;
    const tabs = [
      ['datos', 'Mis datos', dt.dir ? `${dt.ciudad || dt.dir}` : 'Dirección y correos', IC('perfil-datos'), 0],
      ['pedidos', 'Mis pedidos', vivos.length ? `${vivos.length} en curso` : mios.length ? `${mios.length} ${mios.length === 1 ? 'hecho' : 'hechos'}` : 'Aún ninguno', IC('perfil-pedidos'), vivos.length],
      ['favoritos', 'Favoritos', favs.length ? `${favs.length} ${favs.length === 1 ? 'guardado' : 'guardados'}` : 'Pulsa ★ en un producto', IC('perfil-favoritos'), 0],
      ['avisos', 'Avisos de stock', avs.length ? `${avs.length} esperando` : lleg.length ? 'Ya han llegado' : 'Ninguno activo', IC('perfil-avisos'), avs.length]];
    if (misPuntos()) tabs.push(['puntos', 'Mis puntos', misPuntos().saldo === 1 ? '1 punto' : `${misPuntos().saldo} puntos`, IC('perfil-puntos'), 0]);
    const icP = (k, emo) => (C.icoBase ? IC(k) : emo);
    for (const t of tabs) t[3] = icP(`perfil-${t[0]}`, t[3]);
    const ini = (cuenta.nombre || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
    const html = `<div class="cuenta-m perfil" data-perfil="${tab}">
      <aside class="cu-lado"><div class="cu-cab"><span class="cu-av" aria-hidden="true">${esc(ini)}</span><div><h2 id="mTit">Hola, ${esc(cuenta.nombre.split(' ')[0])}</h2><p class="cu-sub">${esc(cuenta.email)}</p></div></div>
        <nav class="cu-tabs" role="tablist" aria-label="Mi cuenta">${tabs.map(([k, t, sub, ic, n]) => `<button role="tab" aria-selected="${k === tab}" data-cu-tab="${k}"><i aria-hidden="true">${ic}</i><span class="cu-tt"><b>${t}</b><small>${esc(sub)}</small></span>${n ? `<span class="cu-n">${n}</span>` : ''}</button>`).join('')}</nav>
        <div class="cu-lado-pie"><button class="btn sec ancho" data-cierra-modal>${(C.iconosPerfil || []).includes('perfil-seguir') ? icP('perfil-seguir', '') : ''}Seguir comprando</button><button class="enlace" data-cu-sale>${(C.iconosPerfil || []).includes('perfil-salir') ? icP('perfil-salir', '') : ''}Cerrar sesión</button></div></aside>
      <section class="cu-cuerpo" role="tabpanel" aria-label="${esc(tabs.find((x) => x[0] === tab)[1])}"><h3 class="cu-tit">${esc(tabs.find((x) => x[0] === tab)[1])}</h3>${cuerpo}</section></div>`;
    const ya = document.querySelector('#modal.ver .cuenta-m.perfil');
    if (ya) { const sc = ya.querySelector('.cu-cuerpo'); ya.outerHTML = html; if (sc && ya.dataset.perfil === tab) document.querySelector('#modal .cu-cuerpo').scrollTop = sc.scrollTop; }
    else modal(html, 'mTit', true);
    document.querySelector(`[data-cu-tab="${tab}"]`)?.focus();
  }
  function abreCuenta(modo = 'entrar', aviso = '') {
    if (cuenta) { perfil(modo === 'crear' || modo === 'entrar' || !modo ? 'datos' : modo); return; }
    const crear = modo === 'crear';
    modal(`<div class="cuenta-m"><h2 id="mTit">${crear ? 'Crea tu cuenta' : 'Entra en tu cuenta'}</h2>
      ${aviso ? `<p class="cu-aviso">${esc(aviso)}</p>` : ''}
      <ul class="cu-ventajas"><li>${IC('regalo')}<span>Un <b>regalo</b> en los pedidos desde ${euro(CU?.regaloDesde || 50)}</span></li><li>${IC('cuenta')}<span>Tus datos guardados para comprar en un momento</span></li><li>${IC('perfil-pedidos')}<span>Tus pedidos, siempre a mano</span></li></ul>
      <form id="fCuenta" class="form" novalidate data-modo="${crear ? 'crear' : 'entrar'}">
        ${crear ? '<label>Nombre<input name="nombre" autocomplete="name" required></label>' : ''}
        <label>Correo<input name="email" type="email" autocomplete="email" required></label>
        <label>Contraseña${campoClave('Contraseña', `name="clave" autocomplete="${crear ? 'new-password' : 'current-password'}" required minlength="${crear ? 10 : 8}"`)}</label>
        ${crear ? '' : '<p class="cu-olv"><button class="enlace" type="button" data-cu-olvido>¿Olvidaste la contraseña?</button></p>'}
        ${crear ? '<p class="nota">Mínimo 10 caracteres, con letras y números.</p><label class="check"><input type="checkbox" name="marketing"><span>Quiero recibir ofertas y novedades por correo (opcional; te puedes dar de baja cuando quieras).</span></label><label class="check"><input type="checkbox" name="legal" required><span>He leído la <a href="privacidad.html" target="_blank" rel="noopener">política de privacidad</a>.</span></label>' : ''}
        <input class="trampa" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="error" id="eCuenta" role="alert" hidden></p>
        <button class="btn ancho grande">${crear ? 'Crear cuenta' : 'Entrar'}</button>
      </form>
      <p class="cu-cambia">${crear ? '¿Ya tienes cuenta? <button class="enlace" data-cu-modo="entrar">Entra</button>' : '¿Todavía no tienes cuenta? <button class="enlace" data-cu-modo="crear">Créala en un momento</button>'}</p>
      <div class="cu-o"><span>o</span></div>
      <button class="btn-google" data-cu-google>${G_ICO}<span>Continuar con Google</span></button>
      ${window.TIENDA_API ? '<p class="nota cu-demo">Tu contraseña se guarda cifrada: ni nosotros podemos leerla.</p>' : '<p class="nota cu-demo">Demostración: la cuenta se guarda en este navegador. En la tienda real se guarda en el servidor y la contraseña, cifrada.</p>'}</div>`, 'mTit');
    $('fCuenta')?.querySelector('input')?.focus();
  }
  /* «Continuar con Google»: con servidor y su ID de Google Cloud, botón oficial de Google; el servidor comprueba el token y abre la sesión.
     Sin servidor (una copia suelta de la web) queda el formulario de demostración. */
  let gid = CU?.googleClientId || ''; let gListo = null;
  const cargaGoogle = () => gListo || (gListo = new Promise((ok) => {
    if (window.google?.accounts?.id) return ok(true);
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => ok(!!window.google?.accounts?.id); s.onerror = () => { gListo = null; ok(false); }; document.head.append(s);
  }));
  async function alVolverDeGoogle(r) {
    const e = $('eGoogle'); const err = (t) => { if (e) { e.hidden = false; e.textContent = t; } else toast(t); };
    if (TO.servidor().api) {
      const x = await TO.googleServidor(r.credential); if (!x.ok) return err(x.msg);
      let pl = {}; try { pl = JSON.parse(decodeURIComponent(escape(atob(r.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))))); } catch { /* solo para el nombre */ }
      const cs = clientes().find((c) => c.email === String(pl.email || '').toLowerCase() || (c.alias || []).includes(String(pl.email || '').toLowerCase()));
      if (!cs) return err('No se ha podido abrir tu cuenta. Inténtalo de nuevo.');
      entraCon({ nombre: cs.nombre, email: cs.email, via: 'google' }); return;
    }
    err('El inicio con Google necesita la tienda conectada a su servidor.');
  }
  async function abreGoogle() {
    if (!gid && TO.servidor().api) gid = await TO.googleId();
    if (gid && await cargaGoogle()) {
      modal(`<div class="cuenta-m"><h2 id="mTit">${G_ICO} Continuar con Google</h2>
        <p class="cu-aviso">Elige tu cuenta de Google. La tienda solo recibe tu nombre y tu correo; no ve tu contraseña.</p>
        <div id="gBoton" class="g-boton"></div><p id="eGoogle" class="error" role="alert" hidden></p>
        <p class="cu-mini">Al continuar aceptas la <a href="privacidad.html" target="_blank" rel="noopener">política de privacidad</a>.</p></div>`, 'mTit');
      window.google.accounts.id.initialize({ client_id: gid, callback: alVolverDeGoogle, ux_mode: 'popup', context: 'signin', itp_support: true });
      window.google.accounts.id.renderButton($('gBoton'), { type: 'standard', theme: 'filled_black', size: 'large', text: 'continue_with', shape: 'pill', locale: 'es', width: 300 });
      return;
    }
    if (TO.servidor().api) { // tienda real y Google no carga (bloqueador, corte): se dice y se ofrece el correo; nunca el formulario de demostración
      modal(`<div class="cuenta-m"><h2 id="mTit">${G_ICO} Continuar con Google</h2>
        <p id="eGoogle" class="error" role="alert">No se ha podido abrir Google. Si usas un bloqueador de anuncios, desactívalo en esta página y vuelve a intentarlo.</p>
        <button class="btn ancho grande" data-cu-google>Volver a intentarlo</button><p class="cu-cambia">También puedes <button class="enlace" data-cu-modo="entrar">entrar con tu correo</button></p></div>`, 'mTit');
      return;
    }
    modal(`<div class="cuenta-m"><h2 id="mTit">${G_ICO} Continuar con Google</h2>
      <p class="cu-aviso">Esta copia de muestra no está conectada con Google: escribe un nombre y un correo para probarla. En la tienda publicada se abre la ventana oficial de Google, y la tienda solo recibe tu nombre y tu correo.</p>
      <form id="fGoogle" class="form"><label>Nombre<input name="nombre" required autocomplete="name"></label><label>Correo de Google<input name="email" type="email" required autocomplete="email"></label>
      <label class="check"><input type="checkbox" name="marketing"><span>Quiero recibir ofertas y novedades por correo (opcional).</span></label>
      <button class="btn ancho grande">Continuar</button></form></div>`, 'mTit');
  }
  function entraCon({ nombre, email, via, marketing, creada }) {
    email = String(email).trim().toLowerCase(); const l = clientes(); let c = l.find((x) => x.email === email || (x.alias || []).includes(email)); if (c) email = c.email;
    const nuevoCli = !c || !c.ultima; if (!c) { c = { email, nombre, via, alta: Date.now(), marketing: !!marketing, ...(marketing ? { consentimiento: { ofertas: Date.now(), texto: TEXTO_OFERTAS, via: 'alta' } } : {}) }; l.push(c); }
    cuenta = { email, nombre: c.nombre || nombre, via, marketing: c.marketing, datos: c.datos || null };
    window.TO.cuentaLog?.(`${nuevoCli ? 'Cuenta nueva' : 'Inicio de sesión'}: ${cuenta.nombre} (${cuenta.email}) · web · ${via === 'google' ? 'Google' : 'correo'}`);
    guardaCuenta(); cierraModal(); toast(`${creada ? 'Cuenta creada. ' : ''}Hola, ${cuenta.nombre.split(' ')[0]}. ${conRegalo() ? 'Ya puedes elegir tu regalo en el carrito.' : CU ? `Regalo en los pedidos desde ${euro(CU.regaloDesde)}.` : ''}`);
    if (pendiente) { const f = pendiente; pendiente = null; setTimeout(f, 60); return; }
    if (carro.length && $('carro').classList.contains('abierto') === false && conRegalo()) abreCarro();
  }
  async function guardaPerfilCuenta(f) {
    const v = Object.fromEntries(new FormData(f)); const e = $('ePerfilCuenta'); const err = (t) => { e.hidden = false; e.textContent = t; };
    const nombre = String(v.nombre || '').trim().replace(/\s+/g, ' '); const email = String(v.email || '').trim().toLowerCase();
    if (nombre.length < 2) return err('Escribe tu nombre.');
    if (!CORREO_OK.test(email)) return err('Escribe un correo válido.');
    let c = yoCli(); const antes = cuenta.email;
    if (email !== antes) {
      if (clientes().some((x) => x !== c && (x.email === email || (x.alias || []).includes(email)))) return err('Ese correo ya lo usa otra cuenta.');
      if (cuenta.via !== 'google') {
        const cc = f.querySelector('.cu-solo-correo'); if (cc?.hidden) { cc.hidden = false; cc.querySelector('input').focus(); return err('Para cambiar el correo, escribe tu contraseña actual.'); }
        const bien = c?.clave ? await claveBuena(c, antes, v.clave || '') : false; if (bien !== true) return err(bien?.msg || 'La contraseña no es correcta.');
        const h = await hash(`${email}:${v.clave}`); c = yoCli(); if (!c) return err('No se ha podido cambiar. Vuelve a entrar en tu cuenta e inténtalo de nuevo.'); /* tras esperar, la ficha de ahora: la de antes puede ser una copia vieja */
        c.clave = h;
      }
      if (c) { c.alias = [...new Set([...(c.alias || []), antes])].filter((x) => x !== email); c.email = email; }
      const S = window.TO.E();
      for (const x of S.pedidos) if ((x.cliente?.email || '').toLowerCase() === antes) x.cliente.email = email;
      for (const x of S.espera) if (x.correo === antes) x.correo = email;
      for (const x of S.planes || []) if (x.cliente?.email === antes) x.cliente.email = email;
      cuenta.email = email; window.TO.cuentaLog?.(`Cambio de correo: ${antes} → ${email} · web`);
    }
    const cambiaNombre = nombre !== cuenta.nombre; cuenta.nombre = nombre; if (c) c.nombre = nombre;
    if (cuenta.datos && (!cuenta.datos.nombre || cambiaNombre)) cuenta.datos.nombre = cuenta.datos.nombre || nombre;
    D.nombre = ''; D.email = ''; guardaCuenta();
    toast(email !== antes ? `Guardado. Ahora entras con ${email}.` : cambiaNombre ? `Listo, ${nombre.split(' ')[0]}.` : 'Sin cambios.'); perfil('datos');
  }
  // IVA desglosado: solo si la tienda tiene sus tipos por categoría (C.iva = { general, envio, <categoría>: tipo }), confirmados por su gestoría.
  // Los descuentos se reparten en proporción entre las líneas. Sin tipos configurados, solo «IVA incluido».
  function ivaTexto(sub, bruto, gastos) {
    const T = C.iva; if (!T || typeof T.general !== 'number') return 'IVA incluido.';
    const k = bruto > 0 ? sub / bruto : 1; const por = {};
    for (const l of carro) { const p = prodCfg(l.id); if (!p) continue; const t = typeof T[p.cat] === 'number' ? T[p.cat] : T.general; const imp = p.precio * l.cant * k; por[t] = (por[t] || 0) + imp - imp / (1 + t / 100); }
    if (gastos) { const t = typeof T.envio === 'number' ? T.envio : T.general; por[t] = (por[t] || 0) + gastos - gastos / (1 + t / 100); }
    const l = Object.entries(por).filter(([, v]) => v > 0.004).sort((a, b) => a[0] - b[0]);
    return l.length ? `Precios con IVA incluido. De este total, IVA: ${l.map(([t, v]) => `${String(t).replace('.', ',')} %: ${euro(v)}`).join(' · ')}.` : 'IVA incluido.';
  }
  // los datos del pedido (los mismos para la pasarela de demostración y para el pago real)
  function datosPedido(clave) { return { clave, origen: 'web', cliente: { nombre: D.nombre, tel: D.tel, email: D.email, dir: D.envio === 'tienda' ? 'Recoge en tienda' : D.envio === 'servicio' ? 'Plan personalizado (sin envío)' : `${D.dir}, ${D.cp} ${D.ciudad}`, canal: window.TO.canalWeb?.() || 'web' }, lineas: [...carro.map((l) => ({ id: l.id, cant: l.cant, precio: prodCfg(l.id).precio, var: l.var })), ...(regaloActual() ? [{ id: regaloActual().id, cant: 1, precio: 0, regalo: true }] : [])], envio: D.envio, pago: D.pago, cupon: descuento() ? codigo : null, canje: canjeActual()?.id || null, empiezaYa: D.empiezaYa }; }
  // vuelta del banco (?pago=ok|ko&clave=…): lo que vale es lo que diga el servidor (el banco se lo confirma a él), no la dirección de la página
  async function vueltaDelBanco() {
    const q = new URLSearchParams(location.search); const pg = q.get('pago'); if (!pg || !window.TIENDA_API) return; const clave = q.get('clave') || ''; const pp = !!q.get('token'); /* PayPal añade «token» al volver */ const quien = pp ? 'PayPal' : 'Tu banco';
    const firmado = Object.fromEntries(['Ds_SignatureVersion', 'Ds_MerchantParameters', 'Ds_Signature'].map((k) => [k, (q.get(k) || '').replace(/ /g, '+')])); history.replaceState(null, '', location.pathname + location.hash);
    const pend = leePago(); const igual = !pend || pend.clave !== clave || pend.carro === JSON.stringify(carro);
    modal(`<div class="gracias espera-b"><span class="gira" aria-hidden="true"></span><h2 id="mTit">Comprobando tu pago…</h2><p role="status">Estamos preguntando ${pp ? 'a PayPal' : 'al banco'}. Son unos segundos.</p></div>`, 'mTit');
    const r = await window.TO.trasElBanco(clave, firmado, pg !== 'ok');
    if (r.estado === 'hecho') return pedidoHecho(r.ped || { id: r.id, lineas: [], total: 0, cliente: { ...D }, envio: D.envio, pago: D.pago }, !igual);
    const contacto = [C.telefono && `el ${esc(C.telefono)}`, C.email && esc(C.email)].filter(Boolean).join(' o ');
    if ((pg === 'ok' && r.estado !== 'denegado') || r.estado === 'red') { // el banco dice que sí, pero su aviso aún no ha llegado (o no hay conexión)
      vigilaPago(); if (pg === 'ok') vaciaBolsa(); return modal(`<div class="gracias"><h2 id="mTit">${pg === 'ok' ? `${quien} está terminando de confirmar el pago` : 'No hay conexión con la tienda'}</h2><p>${pg === 'ok' ? `En cuanto lo haga te llega un correo${D.email ? ` a <b>${esc(D.email)}</b>` : ''} con tu número de pedido. No hace falta que pagues otra vez.` : 'Si has pagado, te llegará un correo con tu número de pedido. Si no, tu bolsa sigue aquí.'}</p>${contacto ? `<p class="nota">Si en unos minutos no te llega, escríbenos: ${contacto}.</p>` : ''}<div class="acciones centro"><button class="btn" data-cierra-modal>Entendido</button></div></div>`, 'mTit');
    }
    localStorage.removeItem(KP); if (igual && carro.length) D.clave = clave; // mismo intento de compra: si el primero acabara cobrándose, no habría dos pedidos
    modal(`<div class="gracias"><h2 id="mTit">El pago no se ha completado</h2><p>No se ha hecho ningún pedido${r.estado === 'denegado' && r.motivo ? `: ${esc(r.motivo)}` : ' ni se ha cobrado nada'}.${carro.length ? ' Tu bolsa sigue aquí.' : ''}</p><div class="acciones centro">${carro.length ? `<button class="btn sec" data-cierra-modal>Volver a la tienda</button><button class="btn" data-paso="${D.nombre && D.email ? 3 : 1}">Elegir cómo pagar</button>` : '<button class="btn" data-cierra-modal>Volver a la tienda</button>'}</div></div>`, 'mTit');
  }
  // Se cerró la página del banco, o se volvió atrás: el servidor sabe en qué quedó. Antes la bolsa seguía llena después de haber pagado, y era fácil pagarla dos veces
  const leePago = () => { try { const p = JSON.parse(localStorage.getItem(KP) || 'null'); if (p && typeof p.clave === 'string' && Date.now() - p.ts < 24 * 36e5) return p; if (p) localStorage.removeItem(KP); } catch { /* nada */ } return null; };
  async function pagoPendiente() {
    const p = leePago(); if (!p || !window.TIENDA_API) return ''; const r = await window.TO.trasElBanco(p.clave, {}, false, 0); const igual = p.carro === JSON.stringify(carro); if (leePago()?.clave !== p.clave) return ''; // otra pestaña ya lo ha contado
    if (r.estado === 'hecho') { pedidoHecho(r.ped || { id: r.id, lineas: [], total: 0, cliente: { ...D }, envio: D.envio, pago: D.pago }, !igual); return 'hecho'; }
    if (r.estado === 'abierto' || r.estado === 'red') { if (igual && carro.length && !D.clave) D.clave = p.clave; return r.estado; } // sigue a medias: si vuelve a comprar lo mismo, es el mismo intento y no dos pedidos
    localStorage.removeItem(KP); return r.estado;
  }
  let vigias = 0; async function vigilaPago() { clearTimeout(vigilaPago.t); if (!leePago()) return; const r = document.hidden ? 'abierto' : await pagoPendiente().catch(() => 'red'); if (['abierto', 'red'].includes(r) && ++vigias < 60) vigilaPago.t = setTimeout(vigilaPago, vigias < 24 ? 5000 : 30000); }
  addEventListener('pageshow', async (e) => { if (!e.persisted || !document.querySelector('#modal .espera-b')) return; comprando = false; const r = await pagoPendiente().catch(() => 'red'); if (r !== 'hecho' && document.querySelector('#modal .espera-b')) { if (carro.length) pasoCompra(3); else cierraModal(); vigias = 0; vigilaPago(); } }); // «atrás» desde el banco: la página vuelve tal como se dejó
  setTimeout(() => { if (new URLSearchParams(location.search).get('pago')) vueltaDelBanco(); else vigilaPago(); }, 0); // con la página ya montada
  // contraseñas de cliente: 10 caracteres, letras y números, y ninguna de las que se prueban primero (la misma regla que el servidor)
  const MAL_CLAVE = 'La contraseña necesita 10 caracteres o más, con letras y números, y no puede ser de las más usadas.';
  const claveFuerte = (c) => String(c).length >= 10 && /\p{L}/u.test(c) && /\d/.test(c) && !/^(contrase|password|qwerty|abcd?1234|123456|aj7fitness)/i.test(c);
  async function claveBuena(c, email, clave) { const s = await window.TO.claveServidor?.(email, clave); return s == null ? c.clave === await hash(`${email}:${clave}`) : s; }
  async function cambiaClave(f) {
    const v = Object.fromEntries(new FormData(f)); const e = $('ePerfilClave'); const err = (t) => { e.hidden = false; e.textContent = t; }; const c = yoCli();
    const bien = c?.clave ? await claveBuena(c, cuenta.email, v.actual || '') : false; if (bien !== true) return err(bien?.msg || 'La contraseña actual no es correcta.');
    if (!claveFuerte(v.nueva)) return err(MAL_CLAVE);
    if (v.nueva !== v.repite) return err('Las dos contraseñas nuevas no coinciden.');
    if (v.nueva === v.actual) return err('La nueva tiene que ser distinta de la actual.');
    const h = await hash(`${cuenta.email}:${v.nueva}`); const ya = yoCli(); if (!ya) return err('No se ha podido cambiar. Vuelve a entrar en tu cuenta e inténtalo de nuevo.'); /* la ficha se vuelve a coger: mientras se comprobaba la actual la tienda ha podido refrescarse, y se escribía en una copia que ya no valía */
    ya.clave = h; window.TO.cuentaLog?.(`Cambio de contraseña: ${cuenta.email} · web`); if (!(await window.TO.subidoTodo())) return err('No hay conexión con la tienda. Se guardará en cuanto vuelva; no cierres esta página.'); f.reset(); e.hidden = true; toast('Contraseña cambiada.');
  }
  function guardaDatos(f) {
    const v = Object.fromEntries(new FormData(f)); const e = $('ePerfilDatos');
    if (v.cp && !/^\d{5}$/.test(v.cp.trim())) { e.hidden = false; e.textContent = 'El código postal tiene 5 números.'; return; }
    if (v.tel && !/^[+\d][\d\s]{8,14}$/.test(v.tel.trim())) { e.hidden = false; e.textContent = 'Revisa el teléfono.'; return; }
    cuenta.datos = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, String(x).trim()])); Object.assign(D, { nombre: '', email: '' }); olvidaD(); guardaCuenta(); toast('Dirección guardada. La próxima compra irá más rápida.'); perfil('datos');
  }
  const CORREO_OK = /^[^\s@<>"'(),;:\[\]]+@[^\s@<>"'(),;:\[\]]+\.[a-z]{2,}$/i;
  let enviandoCuenta = false;
  async function enviaCuenta(f) {
    if (enviandoCuenta) return; enviandoCuenta = true; const b = f.querySelector('button.btn:not([type=button])'); const txt = b?.textContent; if (b) { b.disabled = true; b.textContent = 'Un momento…'; } // sellar la contraseña en el servidor tarda un par de segundos: que se note que está en ello
    try { return await enviaCuenta0(f); } finally { enviandoCuenta = false; if (b?.isConnected) { b.disabled = false; b.textContent = txt; } }
  }
  async function enviaCuenta0(f) {
    const v = Object.fromEntries(new FormData(f)); if (v.web) return; const err = (t) => { const e = $('eCuenta'); e.hidden = false; e.textContent = t; };
    const email = String(v.email || '').trim().toLowerCase(); const crear = f.dataset.modo === 'crear';
    if (crear && String(v.nombre || '').trim().length < 2) return err('Escribe tu nombre.');
    if (!CORREO_OK.test(email)) return err('Escribe un correo válido.');
    if (crear && !claveFuerte(v.clave)) return err(MAL_CLAVE);
    if (crear && !v.legal) { /* quien toca el texto abre la política y vuelve creyendo que la ha marcado: se le señala la casilla, como al pagar */ const ch = f.legal.closest('label'); ch.classList.add('falta'); f.legal.setAttribute('aria-invalid', 'true'); f.legal.addEventListener('change', () => { ch.classList.remove('falta'); f.legal.removeAttribute('aria-invalid'); $('eCuenta').hidden = true; }, { once: true }); f.legal.focus(); return err('Marca la casilla de la política de privacidad.'); }
    const k = `cu-int-${C.id}`; const it = JSON.parse(sessionStorage.getItem(k) || '{"n":0,"t":0}'); if (it.t > Date.now()) return err(`Demasiados intentos. Espera ${Math.ceil((it.t - Date.now()) / 1000)} segundos.`);
    if (!crear && TO.servidor().api) { // con servidor, la contraseña la comprueba él (aquí no están las cuentas de los demás)
      const r = await TO.entrarServidor(email, v.clave); if (!r.ok) { if (r.red) return err(r.msg); /* sin conexión no se ha probado ninguna contraseña */ it.n++; if (it.n >= 5) { it.t = Date.now() + 60e3; it.n = 0; } sessionStorage.setItem(k, JSON.stringify(it)); return err(r.msg); }
      const cs = clientes().find((x) => x.email === email || (x.alias || []).includes(email)); if (!cs) return err('No se ha podido abrir tu cuenta. Inténtalo de nuevo.');
      sessionStorage.removeItem(k); entraCon({ nombre: cs.nombre, email: cs.email, via: 'correo', creada: crear }); return;
    }
    const l = clientes(); const c = l.find((x) => x.email === email || (x.alias || []).includes(email)); const h = await hash(`${c && !crear ? c.email : email}:${v.clave}`);
    if (crear) { const ya = clientes().find((x) => x.email === email || (x.alias || []).includes(email)); /* se vuelve a mirar tras el await: nada de cuentas duplicadas */ if (ya) return err(ya.via === 'google' && !ya.clave ? 'Ya hay una cuenta con ese correo creada con Google: entra con «Continuar con Google».' : 'Ya hay una cuenta con ese correo. Entra con tu contraseña.'); clientes().push({ email, nombre: v.nombre.trim(), via: 'correo', alta: Date.now(), clave: h, marketing: !!v.marketing, ...(v.marketing ? { consentimiento: { ofertas: Date.now(), texto: TEXTO_OFERTAS, via: 'alta' } } : {}) }); window.TO.guardar(); if (TO.servidor().api) { const r = await TO.entrarServidor(email, v.clave); if (!r.ok) return err(/incorrect/.test(r.msg) ? 'Ya hay una cuenta con ese correo. Entra con tu contraseña.' : r.msg); } return entraCon({ nombre: v.nombre.trim(), email, via: 'correo', marketing: !!v.marketing, creada: true }); }
    if (!c || c.clave !== h) { it.n++; if (it.n >= 5) { it.t = Date.now() + 60e3; it.n = 0; } sessionStorage.setItem(k, JSON.stringify(it)); return err(c && !c.clave ? 'Esa cuenta se creó con Google: entra con «Continuar con Google».' : 'Correo o contraseña incorrectos.'); }
    sessionStorage.removeItem(k); entraCon({ nombre: c.nombre, email: c.email, via: 'correo', creada: crear });
  }
  // ¿olvidaste la contraseña?: con servidor llega un enlace por correo; sin él (demo), se explica a quién escribir
  document.addEventListener('click', async (ev) => { const b = ev.target.closest('[data-cu-olvido]'); if (!b) return; const f = $('fCuenta'); const e = $('eCuenta'); if (!f || !e) return;
    const email = String(f.email.value || '').trim().toLowerCase(); const di = (t, bien) => { e.hidden = false; e.textContent = t; e.classList.toggle('bien', !!bien); };
    if (!CORREO_OK.test(email)) { di('Escribe arriba tu correo y vuelve a pulsar «¿Olvidaste la contraseña?».'); f.email.focus(); return; }
    b.disabled = true; const r = await TO.olvidoServidor(email); b.disabled = false;
    if (r.sinServidor) return di(`Escríbenos a ${C.email || 'la tienda'} desde ese correo y te ayudamos a recuperar la cuenta.`, true);
    if (!r.ok) return di(r.msg);
    di(`Si hay una cuenta con ${email}, te acabamos de enviar un enlace para poner una contraseña nueva (vale 30 minutos). Mira también en spam.`, true); });
  function abreRestablecer(token) {
    modal(`<div class="cuenta-m"><h2 id="mTit">Pon una contraseña nueva</h2><form id="fRestablece" class="form" novalidate data-token="${esc(token)}">
      <label>Contraseña nueva${campoClave('Contraseña nueva', 'name="clave" autocomplete="new-password" required minlength="10"')}</label>
      <label>Repítela${campoClave('Repite la contraseña nueva', 'name="clave2" autocomplete="new-password" required minlength="10"')}</label>
      <p class="nota">Mínimo 10 caracteres, con letras y números.</p>
      <p class="error" id="eRestablece" role="alert" hidden></p>
      <button class="btn ancho grande">Guardar y entrar</button></form></div>`, 'Contraseña nueva');
    $('fRestablece')?.clave.focus();
  }
  async function restablece(f) {
    const v = Object.fromEntries(new FormData(f)); const err = (t) => { const e = $('eRestablece'); e.hidden = false; e.textContent = t; };
    if (!claveFuerte(v.clave)) return err(MAL_CLAVE);
    if (v.clave !== v.clave2) return err('Las dos contraseñas no coinciden.');
    const b = f.querySelector('.btn'); b.disabled = true; const r = await TO.restablecerServidor(f.dataset.token, v.clave); b.disabled = false; if (!r.ok) return err(r.msg);
    const cs = clientes().find((x) => x.email === r.email); history.replaceState(null, '', location.pathname + location.search);
    if (cs) { entraCon({ nombre: cs.nombre, email: cs.email, via: 'correo' }); toast('Contraseña cambiada. Ya estás dentro.'); } else { cierraModal?.(); toast('Contraseña cambiada. Ya puedes entrar con ella.'); }
  }
  /* el script de Google se carga solo al pulsar «Continuar con Google» (abreGoogle) */
  // La bolsa solo enseña lo que sirve ahora: el regalo cuando ya toca elegirlo y los puntos cuando llegan para un premio. Lo que falta para cada cosa
  // está en «Mi cuenta», no aquí (tantos avisos juntos no dejaban ver los productos)
  function bloquePuntos() {
    const F = window.TO.FID?.(); if (!F || !carro.length || !cuenta) return '';
    const pt = misPuntos(); const sel = canjeActual(); const l = window.TO.premios().filter((x) => pt.saldo >= x.puntos && (x.tipo !== 'producto' || stock(x.producto) > 0)); if (!l.length) return '';
    return `<details class="puntos-d"${puntosAb || sel ? ' open' : ''}><summary>${sel ? `Premio elegido: ${esc(sel.nombre)}` : `Usar mis ${pt.saldo} puntos`}</summary><div class="pts-l" role="radiogroup" aria-label="Canjear puntos">${l.map((x) => `<button type="button" role="radio" aria-checked="${sel?.id === x.id}" data-canje="${esc(x.id)}"><b>${esc(x.nombre)}</b><small>${x.puntos} puntos</small></button>`).join('')}</div></details>`;
  }
  function bloqueRegalo() {
    if (!CU || !carro.length || neto() < CU.regaloDesde) return ''; const l = regalosDisp(); if (!l.length) return '';
    if (!cuenta) return `<p class="regalo-n">Tu pedido lleva un regalo si entras en tu cuenta. <button class="enlace" data-cu-abre>Entrar</button></p>`;
    const sel = regaloActual(); const abre = bloqueRegalo.antes === false;
    return `<div class="regalo-b si${abre ? ' abre' : ''}"><div class="reg-t"><span class="reg-i">${VJ ? VJ.tapa : IC('regalo')}</span><b>Elige tu regalo</b><small>Gratis en los pedidos desde ${euro(CU.regaloDesde)}</small></div><div class="reg-l" role="radiogroup" aria-label="Elige tu regalo">${l.map((p) => `<button role="radio" aria-checked="${p.id === sel.id}" data-regalo="${esc(p.id)}"><span class="mini">${imagen(p)}</span><span>${esc(p.nombre.replace(/\s*[·(].*$/, ''))}</span></button>`).join('')}</div></div>`;
  }
  function pintaCarro() {
    queueMicrotask(refrescaTarjetas);
    carro = carro.filter((l) => prodCfg(l.id) && Number.isInteger(l.cant) && l.cant > 0);
    const n = unidades(); const sub = subtotal(); const paga = sub - descuento() - dtoCanje(); const falta = Math.max(0, C.envio.gratisDesde - paga); // como en el pago: tras el cupón y los puntos
    $('nCarro').textContent = n; $('nCarro').hidden = !n; { const nb = document.getElementById('nCarroB'); if (nb) { nb.textContent = n; nb.hidden = !n; } }
    $('carroCuerpo').innerHTML = carro.length ? `
      <div class="envio-barra"><p>${falta > 0 ? `Te faltan <b>${euro(falta)}</b> para el envío gratis` : '<b>Tienes el envío gratis</b>'}</p>${VJ ? VJ.ruta(Math.min(100, (paga / C.envio.gratisDesde) * 100)) : `<div class="barra"><i style="width:${Math.min(100, (paga / C.envio.gratisDesde) * 100)}%"></i></div>`}</div>
      ${(() => { if (falta <= 0) return ''; const s = C.productos.filter((p) => !p.servicio && stock(p.id) > 0 && p.precio >= falta && !carro.some((l) => l.id === p.id)).sort((a, b) => !!a.variantes - !!b.variantes || a.precio - b.precio)[0]; return s ? `<div class="sugiere"><span class="mini">${imagen(s)}</span><span>Añade <b>${esc(s.nombre)}</b> (${euro(s.precio)}) y el envío te sale gratis</span><button class="btn" data-add="${esc(s.id)}">${(s.variantes?.opciones || []).length > 1 ? 'Elegir' : 'Añadir'}</button></div>` : ''; })()}
      <ul class="lineas">${carro.map((l, i) => { const p = prodCfg(l.id); return `<li${anade.ult === l.id + '|' + l.var ? ' class="nueva"' : ''}><div class="mini">${imagenVar(p, l.var)}</div><div><b>${esc(p.nombre)}</b>${l.var ? `<small>${esc(l.var)}</small>` : ''}<div class="cant peq"><button data-c="${i}" data-d="-1" aria-label="Una menos">−</button><output>${l.cant}</output><button data-c="${i}" data-d="1" aria-label="Una más">+</button></div></div><div class="imp">${euro(p.precio * l.cant)}<button class="enlace" data-quita="${i}">Quitar</button></div></li>`; }).join('')}</ul>`
      : `<div class="carro-vacio">${C.icoBase ? `<img src="${esc(C.icoBase.replace('/i/', '/guia/'))}pedidos.webp" alt="" width="220" loading="lazy" data-otra="proteinas">` : ''}<b>Tu carrito está vacío</b><p>Añade algo del catálogo o pregunta al asistente qué te conviene.</p><button class="btn" data-cierra>Ver productos</button></div>`;
    if (carro.length) $('carroCuerpo').insertAdjacentHTML('beforeend', `<div class="carro-extra">${bloqueRegalo()}${bloquePuntos()}${bloqueCupon()}</div>`);
    const dto = descuento();
    $('carroPie').innerHTML = carro.length ? `${dto || canjeActual() ? `<div class="tot"><span>Subtotal</span><b>${euro(sub)}</b></div>` : ''}${dto ? `<div class="tot dto"><span>Descuento (${esc(codigo)})</span><b>−${euro(dto)}</b></div>` : ''}${canjeActual() ? `<div class="tot dto"><span>${IC('premio')} ${esc(canjeActual().nombre)}</span><b>${dtoCanje() ? `−${euro(dtoCanje())}` : 'Gratis'}</b></div>` : ''}<div class="tot env-l"><span>Envío${falta > 0 && C.tiendaFisica ? ' <small>gratis si lo recoges en la tienda</small>' : ''}</span><b>${falta <= 0 ? 'Gratis' : euro(C.envio.coste)}</b></div><div class="tot tot-c"><span>Total</span><b data-euros="${paga + (falta <= 0 ? 0 : C.envio.coste)}">${euro(paga + (falta <= 0 ? 0 : C.envio.coste))}</b></div><button class="btn ancho grande" data-comprar>Tramitar pedido</button>` : '';
    if ($('carro').classList.contains('abierto')) mueveCarro();
  }
  // lo que se mueve en la bolsa: el camión del envío, el total y la caja del regalo. Solo con la bolsa a la vista, para que se vea
  function mueveCarro() {
    if (!carro.length) { mueveCarro.t = 0; bloqueRegalo.antes = undefined; return; }
    VJ?.avanza($('carro')); bloqueRegalo.antes = !!regaloActual();
    const d = $('carroPie').querySelector('[data-euros]'); if (!d) return; const a = Number(d.dataset.euros), de = mueveCarro.t; mueveCarro.t = a;
    if (!de || de === a || !VJ || VJ.quieto()) return; const t0 = performance.now(); d.classList.add(a < de ? 'baja' : 'sube');
    const paso = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / 520)); d.textContent = euro(k < 1 ? de + (a - de) * (1 - (1 - k) ** 3) : a); if (k < 1 && d.isConnected) requestAnimationFrame(paso); }; requestAnimationFrame(paso);
  }
  const abreCarro = (si = true) => { $('carro').classList.toggle('abierto', si); $('velo').classList.toggle('ver', si); if (si) { $('carro').querySelector('button')?.focus(); mueveCarro(); } };

  // ---------------------------------------------------------------- compra (3 pasos y pasarela en modo prueba)
  // solo se ofrecen las formas de pago que la tienda tiene conectadas ahora mismo (lo dice el servidor); sin servidor, las de la demostración
  const cobros = window.TIENDA_API ? window.TO.cobros().then((r) => { if (!r) return r; if (r.pagos.length && r.pagos.length !== C.pagos.length) { C.pagos = r.pagos; if (!C.pagos.includes(D.pago)) D.pago = C.pagos[0]; document.querySelectorAll('[data-pagos-txt]').forEach((x) => { x.textContent = C.pagos.map((k) => PAGOS[k]).join(', '); }); if (document.getElementById('fPago')) pasoCompra(3); } return r; }) : null;
  // mientras el banco esté en pruebas, se dice antes de pedir los datos y al terminar: nadie debe creer que ha pagado o que le va a llegar algo
  let enPruebas = false; const avisoPruebas = () => `<p class="cu-aviso" data-pruebas ${enPruebas ? '' : 'hidden'}><b>Tienda en pruebas.</b> El pago no es real y el pedido no se envía. No escribas una tarjeta de verdad.</p>`;
  cobros?.then((r) => { if (r?.pruebas) { enPruebas = true; document.querySelectorAll('[data-pruebas]').forEach((x) => { x.hidden = false; }); } });
  const CORTE = (String(C.envio?.nota || '').match(/antes de las (\d{1,2}:\d{2})/) || [])[1] || ''; // hora hasta la que sale el mismo día, según lo que diga la tienda
  const icoOp = (k) => (C.iconosPago?.[k] && C.icoBase ? `<i class="ico op-i" style="--ico:url(${C.icoBase}${C.iconosPago[k]}.png)" aria-hidden="true"></i>` : '');
  const soloServ = () => carro.length > 0 && carro.every((l) => prodCfg(l.id)?.servicio);
  let resumenEnvio = () => {};
  let totalVisto = null; /* lo que dice el botón de pagar */ const totalAhora = () => { const s = subtotal() - descuento() - dtoCanje(); return s + (D.envio === 'tienda' || D.envio === 'servicio' || s >= C.envio.gratisDesde ? 0 : C.envio.coste); };
  let lineasVistas = 0; let extraVisto = ''; const extraAhora = () => [canjeActual()?.nombre, regaloActual()?.nombre].filter(Boolean).join('|'); /* el premio y el regalo que enseña el resumen */
  const resumenCompra = () => { const d = document.createElement('div'); d.innerHTML = pasoCompra('resumen') || ''; return d.firstElementChild || d; };
  function pasoCompra(n = 1) {
    if (!carro.length) return; avisaBolsa();
    if (soloServ()) { D.envio = 'servicio'; if (D.pago === 'reembolso') D.pago = C.pagos.find((k) => k !== 'reembolso') || D.pago; } else if (D.envio === 'servicio') D.envio = 'mrw';
    if (cuenta && n === 1 && !D.nombre && !D.email) Object.assign(D, cuenta.datos || {}, { nombre: cuenta.datos?.nombre || cuenta.nombre, email: cuenta.email }); // también lo que guardó la cuenta en otro aparato
    const bruto = subtotal(); const dto = descuento(); const cjx = canjeActual(); const dcj = dtoCanje(); const sub = bruto - dto - dcj; const gastos = D.envio === 'tienda' || D.envio === 'servicio' || sub >= C.envio.gratisDesde ? 0 : C.envio.coste; const total = sub + gastos;
    const quita = (k) => k === 'reembolso' && (D.envio === 'servicio' || window.TO.sinEfectivo(total, D.envio)); if (quita(D.pago)) D.pago = C.pagos.find((k) => !quita(k)) || D.pago;
    const pasos = `<ol class="pasos">${(soloServ() ? [[1, 'Datos'], [3, 'Pago']] : [[1, 'Datos'], [2, 'Envío'], [3, 'Pago']]).map(([k, t], i) => `<li class="${k === n ? 'act' : k < n ? 'hecho' : ''}"><span>${k < n ? ICO.ok : i + 1}</span>${t}</li>`).join('')}</ol>${VJ && !soloServ() ? VJ.paso(n) : ''}`;
    const rg = regaloActual(); const resumen = `<aside class="resumen"><h3>Tu pedido</h3><ul>${carro.map((l) => `<li><span>${l.cant} × ${esc(prodCfg(l.id).nombre)}${l.var ? ` <small class="res-var">${esc(l.var)}</small>` : ''}</span><b>${euro(prodCfg(l.id).precio * l.cant)}</b></li>`).join('')}${rg ? `<li class="reg"><span>${IC('regalo')} Regalo: ${esc(rg.nombre)}</span><b>Gratis</b></li>` : ''}</ul><div class="tot"><span>Subtotal</span><b>${euro(bruto)}</b></div>${dto ? `<div class="tot dto"><span>Descuento (${esc(codigo)})</span><b>−${euro(dto)}</b></div>` : ''}${cjx ? `<div class="tot dto"><span>${IC('puntos')} Puntos: ${esc(cjx.nombre)}</span><b>${dcj ? `−${euro(dcj)}` : 'Gratis'}</b></div>` : ''}<div class="tot" data-res="envio"><span>${D.envio === 'tienda' ? 'Recogida en tienda' : 'Envío'}</span><b>${gastos ? euro(gastos) : 'Gratis'}</b></div><div class="tot fin" data-res="total" aria-live="polite"><span>Total</span><b>${euro(total)}</b></div><p class="nota" data-res="iva">${ivaTexto(sub, bruto, gastos)}</p></aside>`; if (n === 'resumen') return resumen;
    // al elegir entre envío y recogida, el resumen cambia en el acto (antes, hasta el paso del pago parecía que se cobraba igual)
    resumenEnvio = (envio) => { const g = envio === 'tienda' || sub >= C.envio.gratisDesde ? 0 : C.envio.coste; const q = (k) => document.querySelector(`#modal [data-res="${k}"]`); if (!q('envio')) return; q('envio').innerHTML = `<span>${envio === 'tienda' ? 'Recogida en tienda' : 'Envío'}</span><b>${g ? euro(g) : 'Gratis'}</b>`; q('total').querySelector('b').textContent = euro(sub + g); q('iva').innerHTML = ivaTexto(sub, bruto, g); };
    let cuerpo = '';
    if (n === 1) cuerpo = `<form id="fDatos" class="form" novalidate><h2 id="mTit">Tus datos</h2>${avisoPruebas()}
      <label>Nombre y apellidos<input name="nombre" autocomplete="name" required maxlength="120" value="${esc(D.nombre)}"></label>
      <div class="dos dos-contacto"><label>Correo<input name="email" type="email" autocomplete="email" required maxlength="160" value="${esc(D.email)}"></label><label>Teléfono<input name="tel" type="tel" autocomplete="tel" required maxlength="30" value="${esc(D.tel)}"></label></div>
      ${soloServ() ? '<p class="nota serv-nota">' + IC('panel-planes') + ' Es un plan personalizado: no hay nada que enviar. Tras el pago, el equipo te escribe a este teléfono (WhatsApp) o correo para conocer tu nivel, tu objetivo y tus días, y preparar tu rutina contigo.</p>' : `${C.tiendaFisica ? `<label class="check"><input type="checkbox" name="recoge" ${D.envio === 'tienda' ? 'checked' : ''}><span>Lo recojo en la tienda, gratis <small>(${esc(C.direccion)})</small></span></label>` : ''}
      <div id="dirEnvio" ${C.tiendaFisica && D.envio === 'tienda' ? 'hidden' : ''}><label>Dirección<input name="dir" autocomplete="street-address" required maxlength="200" value="${esc(D.dir)}"></label>
      <div class="dos"><label>Código postal<input name="cp" inputmode="numeric" autocomplete="postal-code" required pattern="[0-9]{5}" maxlength="5" value="${esc(D.cp)}"></label><label>Población<input name="ciudad" autocomplete="address-level2" required maxlength="80" value="${esc(D.ciudad)}"></label></div></div>`}
      <input class="trampa" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">
      <p class="error" id="eDatos" role="alert" hidden></p>
      <div class="acciones">${window.TIENDA_API || C.propuesta ? '' : '<button type="button" class="enlace" data-ejemplo>Rellenar con datos de ejemplo</button>'}<button class="btn grande">Continuar</button></div></form>`;
    if (n === 2) cuerpo = `<form id="fEnvio" class="form"><h2 id="mTit">¿Cómo lo quieres recibir?</h2>
      <label class="opcion"><input type="radio" name="envio" value="mrw" ${D.envio === 'mrw' ? 'checked' : ''}>${icoOp('mrw')}<span><b>${esc(C.envio.empresa)} a domicilio · ${esc(C.envio.plazo)}</b><small>${esc(C.envio.nota)}</small></span><em>${sub >= C.envio.gratisDesde ? 'Gratis' : euro(C.envio.coste)}</em></label>
      ${C.tiendaFisica ? `<label class="opcion"><input type="radio" name="envio" value="tienda" ${D.envio === 'tienda' ? 'checked' : ''}>${icoOp('tienda')}<span><b>Recogida en tienda</b><small>${esc(C.direccion)}. ${C.contactoWhatsapp ? 'Verás cuándo está listo en el enlace de tu correo.' : 'Te avisamos por WhatsApp cuando esté listo.'}</small></span><em>Gratis</em></label>` : ''}
      <div class="acciones"><button type="button" class="enlace" data-paso="1">Volver</button><button class="btn grande">Continuar</button></div></form>`;
    if (n === 3) { totalVisto = total; extraVisto = extraAhora(); lineasVistas = carro.length; }
    if (n === 3) cuerpo = `<form id="fPago" class="form" novalidate><h2 id="mTit">Elige cómo pagar</h2>${avisoPruebas()}
      ${C.pagos.filter((k) => !quita(k)).map((k) => `<label class="opcion"><input type="radio" name="pago" value="${k}" ${D.pago === k ? 'checked' : ''}>${icoOp(k)}<span><b>${nombrePago({ pago: k, envio: D.envio })}</b><small>${k === 'reembolso' && D.envio === 'tienda' ? `Pagas al recogerlo, ${total >= 1000 ? 'con tarjeta (desde 1.000 € no se puede en efectivo)' : 'en efectivo o con tarjeta'}.` : { tarjeta: 'Visa, Mastercard… Pago en la pasarela segura del banco.', bizum: 'Lo confirmas en la app de tu banco, sin tarjeta.', movil: 'Con la tarjeta que ya tienes guardada en el móvil.', paypal: 'Con tu cuenta de PayPal.', reembolso: 'Pagas al repartidor cuando llega.', transferencia: 'El pedido sale al recibir el ingreso.' }[k]}</small></span></label>`).join('')}
      ${C.pagos.includes('reembolso') && window.TO.sinEfectivo(total, D.envio) && D.envio !== 'servicio' ? '<p class="nota">En pedidos de 1.000 € o más no hay contra reembolso: la ley no permite pagar esos importes en efectivo.</p>' : ''}
      <label class="check"><input type="checkbox" name="legal" required><span>He leído y acepto las <a href="condiciones.html" target="_blank" rel="noopener">condiciones de compra</a> (14 días para desistir, 3 años de garantía).</span></label>
      ${carro.some((l) => prodCfg(l.id)?.servicio) ? '<label class="check"><input type="checkbox" name="empiezaYa"><span>Quiero que empecéis mi plan antes de que pasen los 14 días para desistir, y sé que cuando me lo entreguéis completo ya no podré desistir de él. <small>Si no la marcas, lo empezamos al pasar esos 14 días.</small></span></label>' : ''}
      <p class="nota">Tienes 14 días para desistir: basta con pulsar «Desistir del contrato aquí», al pie de la página o en tu cuenta. Los productos con precinto no se devuelven si lo has abierto.</p>
      <p class="nota">Usamos tus datos solo para gestionar el pedido, el envío y la factura. Más información en la <a href="privacidad.html" target="_blank" rel="noopener">política de privacidad</a>.</p>
      <p class="error" id="ePago" role="alert" hidden></p>
      <div class="acciones"><button type="button" class="enlace" data-paso="2">Volver</button><button class="btn grande" id="btnPagar">${etqPagar(D.pago, total)}</button></div></form>`;
    modal(`<div class="compra-m">${pasos}<div class="compra-g">${cuerpo}${resumen}</div></div>`, 'mTit', true); VJ?.avanza($('modal'));
  }
  // lo escrito se recuerda mientras la página siga abierta: cerrar la compra sin querer y volver a entrar obligaba a escribirlo todo otra vez
  document.addEventListener('input', (e) => { const n = e.target.name; if (e.target.closest?.('#fDatos') && ['nombre', 'email', 'tel', 'dir', 'cp', 'ciudad'].includes(n)) D[n] = e.target.value; });
  // la dirección no se guarda en el navegador mientras se rellena: solo al ir al banco, para no pedirla otra vez a la vuelta (guardaD)
  function leeDatos(f) { const v = Object.fromEntries(new FormData(f)); const recoge = !soloServ() && !!v.recoge; for (const k of ['nombre', 'email', 'tel', 'dir', 'cp', 'ciudad']) if (typeof v[k] === 'string') D[k] = v[k].trim(); if (!soloServ()) D.envio = recoge ? 'tienda' : D.envio === 'tienda' ? 'mrw' : D.envio; return recoge; }
  function faltaDatos(f, recoge, antesDe = 'Falta ') {
    const mal = [['nombre', 'tu nombre', D.nombre.length > 1], ['email', 'un correo válido', CORREO_OK.test(D.email)], ['tel', 'un teléfono de 9 cifras', D.tel.replace(/\D/g, '').length >= 9], ...(soloServ() || recoge ? [] : [['dir', 'la dirección', !!D.dir], ['cp', 'un código postal de 5 cifras', /^\d{5}$/.test(D.cp)], ['ciudad', 'la población', !!D.ciudad]])].filter((x) => !x[2]); if (!mal.length) return false;
    const e = $('eDatos'); const txt = mal.map((x) => x[1]); e.hidden = false; e.textContent = `${antesDe}${txt.length > 1 ? `${txt.slice(0, -1).join(', ')} y ${txt.at(-1)}` : txt[0]}.`;
    for (const [k] of mal) { f[k].setAttribute('aria-invalid', 'true'); f[k].setAttribute('aria-describedby', 'eDatos'); } const c = f[mal[0][0]]; (c.closest('.dos') || c.closest('label'))?.after(e); c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'center', behavior: 'smooth' }); return true;
  }
  document.addEventListener('input', (e) => { const c = e.target.closest?.('#fDatos [aria-invalid]'); if (!c) return; c.removeAttribute('aria-invalid'); const er = document.getElementById('eDatos'); if (er && !document.querySelector('#fDatos [aria-invalid]')) er.hidden = true; });
  document.addEventListener('change', (e) => { const f = e.target.closest?.('#fDatos'); if (!f) return; const recoge = leeDatos(f); if (e.target.name !== 'recoge') return; $('dirEnvio').hidden = recoge; $('eDatos').hidden = true; f.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid')); $('modal').querySelector('.resumen')?.replaceWith(resumenCompra()); });
  // el botón final dice lo que va a pasar: con contra reembolso o transferencia no se paga ahora
  document.addEventListener('change', (e) => { const x = e.target.closest?.('#fEnvio [name=envio]'); if (x) resumenEnvio(x.value); });
  const etqPagar = (pago, total) => (pago === 'reembolso' ? `Comprar y pagar ${euro(total)} ${cuandoPaga(D)}` : pago === 'transferencia' ? `Comprar y pagar ${euro(total)} por transferencia` : pago === 'tienda' ? `Comprar y pagar ${euro(total)} en tienda` : `Pagar ${euro(total)}`) /* el botón dice por sí solo que hay obligación de pago (TJUE C-249/21) */;
  document.addEventListener('change', (e) => { const r = e.target.closest?.('#fPago [name=pago]'); const b = document.getElementById('btnPagar'); if (r && b) { const m = b.textContent.match(/[\d.,]+\s?€/); b.textContent = etqPagar(r.value, 0).replace(/[\d.,]+\s?€/, m ? m[0] : ''); } });
  function pasarela(total, hecho, falla) {
    const tel = D.tel || '600 111 222';
    const P = {
      tarjeta: `<div class="tpv"><div class="tpv-url">${IC('pago-seguro')}sis.redsys.es · página segura del banco</div><header><b>TPV Virtual</b><span>Redsys · entorno de pruebas</span></header><p class="imp-t">${euro(total)}</p><p class="com">${esc(C.nombre)}</p><label>Número de tarjeta<input value="4548 81•• •••• 0004" readonly></label><div class="dos"><label>Caducidad<input value="12/34" readonly></label><label>CVV<input value="•••" readonly></label></div><p class="nota">Estás en la página del banco: ${esc(C.nombre)} no ve ni guarda los datos de tu tarjeta. Tu banco te pedirá confirmarlo en su app.</p><button class="btn ancho grande" data-pagar>Pagar ${euro(total)}</button></div>`,
      bizum: `<div class="tpv bizum"><header><b>Bizum</b><span>entorno de pruebas</span></header><p class="imp-t">${euro(total)}</p><label>Tu móvil<input value="${esc(tel)}" readonly></label><p class="nota">Te llegaría un aviso a la app de tu banco para confirmar. En esta demo se confirma solo.</p><button class="btn ancho grande" data-pagar>Enviar aviso al banco</button></div>`,
      movil: `<div class="tpv movil"><header><b>Google Pay / Apple Pay</b><span>entorno de pruebas</span></header><p class="imp-t">${euro(total)}</p><p class="nota">Aquí el banco te enseña tu tarjeta guardada en el móvil y la confirmas con la huella, la cara o el código. En esta demo se aprueba solo.</p><button class="btn ancho grande" data-pagar>Pagar con el móvil</button></div>`,
      paypal: `<div class="tpv paypal"><header><b>PayPal</b><span>sandbox</span></header><p class="imp-t">${euro(total)}</p><p class="nota">Aquí se abriría PayPal para que entres con tu cuenta. En esta demo se aprueba solo.</p><button class="btn ancho grande" data-pagar>Pagar con PayPal</button></div>`,
    }[D.pago];
    if (!P) return hecho();
    modal(P, null, true); if (falla) { const b = document.createElement('button'); b.type = 'button'; b.className = 'enlace tpv-no'; b.textContent = 'Demo: probar una tarjeta sin saldo'; b.onclick = falla; document.querySelector('.tpv').append(b); }
    document.querySelector('[data-pagar]').onclick = (e) => { e.target.disabled = true; e.target.textContent = 'Autorizando con el banco…'; setTimeout(hecho, 1300); };
  }
  // antes de pagar: la bolsa no puede pedir más de lo que queda (el stock pudo bajar mientras tanto)
  function revisaStock(alPagar = false) {
    { const i = carro.findIndex((l) => prodCfg(l.id) && !prodCfg(l.id).servicio && faltaElegir(l)); if (i >= 0) { const [l] = carro.splice(i, 1); const p = prodCfg(l.id); guardaCarro(); pintaCarro(); cierraModal(); abreCarro(false); if ((p.variantes?.opciones || []).length) { anade(l.id, l.cant, ''); toast(`Falta elegir ${faltaElegir(l)} de ${p.nombre}. Elígelo y vuelve a añadirlo.`); } else { anade(l.id, l.cant, ''); return revisaStock(); } return false; } } // bolsas de antes, o el portal ha cambiado las opciones
    const cambios = []; const usado = {};
    carro = carro.filter((l) => { const p = prodCfg(l.id); if (!p || !(l.cant > 0)) return false; if (p.servicio) return true; const queda = stock(l.id) - (usado[l.id] || 0); if (queda <= 0) { cambios.push(`${p.nombre} se ha agotado`); return false; } if (l.cant > queda) { cambios.push(`de ${p.nombre} solo ${queda === 1 ? 'queda 1' : `quedan ${queda}`}`); l.cant = queda; } usado[l.id] = (usado[l.id] || 0) + l.cant; return true; });
    if (!cambios.length) return true;
    guardaCarro(); pintaCarro(); cierraModal(); abreCarro(); const t = cambios.join('; '); avisaBolsa(`${alPagar ? 'No se ha hecho el pedido ni se ha cobrado nada. ' : ''}${t.charAt(0).toUpperCase()}${t.slice(1)}.${alPagar && carro.length ? ' Hemos ajustado tu carrito: revísalo y, si te va bien, vuelve a tramitarlo.' : ''}`); return false;
  }
  let comprando = false;
  async function terminaCompra() {
    if (comprando || !revisaStock(true)) return;
    // el portal ha cambiado un precio (o ha caducado el código) con el cliente ya en este paso: no se cobra otra cantidad que la del botón (28-12-2026)
    if (!carro.length) { cierraModal(); pintaCarro(); abreCarro(); avisaBolsa('Lo que ibas a comprar ya no está disponible. No se ha hecho el pedido ni se ha cobrado nada.'); return; } // retirado de la venta con el cliente aquí
    { const menos = carro.length < lineasVistas; const t = totalAhora(); const cuesta = totalVisto != null && Math.abs(t - totalVisto) > 0.004; const ex = extraAhora(); if (cuesta || (totalVisto != null && ex !== extraVisto)) { const era = totalVisto; const tenia = extraVisto; pasoCompra(3); const x = $('ePago'); if (x) { x.hidden = false; x.classList.add('no-pago'); x.textContent = `${cuesta ? `${menos ? 'Algo de tu pedido ya no está disponible y lo hemos quitado' : 'El precio ha cambiado mientras comprabas'}: eran ${euro(era)} y ahora son ${euro(t)}.` : ''}${ex !== tenia ? `${cuesta ? ' ' : ''}${((a, b) => { const y = (l) => l.join(' y '); const se = a.filter((n) => !b.includes(n)); const nu = b.filter((n) => !a.includes(n)); return [se.length ? `Ya no puedes llevarte: ${y(se)}.` : '', nu.length ? `Ahora llevas: ${y(nu)}.` : ''].filter(Boolean).join(' '); })(tenia.split('|').filter(Boolean), ex.split('|').filter(Boolean))}` : ''} No se ha hecho el pedido ni se ha cobrado nada. Si te va bien, acepta las condiciones y vuelve a pulsar.`; $('mTit')?.after(x); requestAnimationFrame(() => requestAnimationFrame(() => $('mTit')?.scrollIntoView({ block: 'start' }))); } return; } }
    comprando = true; const b = $('btnPagar'); const txt = b?.textContent; if (b) { b.disabled = true; b.textContent = 'Un momento…'; }
    const sub = subtotal() - descuento() - dtoCanje(); const gastos = D.envio === 'tienda' || D.envio === 'servicio' || sub >= C.envio.gratisDesde ? 0 : C.envio.coste;
    if (!D.clave) D.clave = window.TO.claveNueva(); const datos = datosPedido(D.clave); // un pedido por compra aunque se pulse dos veces o se reintente
    const noVa = async (r) => { comprando = false; if (b?.isConnected) { b.disabled = false; b.textContent = txt; } if (r.revisa) {
      if (codigo) { await window.TO.buscaCupon(codigo); const v = cuponAct(); if (!v?.ok && !v?.espera) { codMalo = { cod: codigo, msg: v?.msg || 'Ese código ya no vale.' }; codigo = ''; localStorage.removeItem(`cupon-${C.id}`); } } // gastado mientras compraba: seguía puesto y cada intento volvía al carrito
      cierraModal(); pintaCarro(); pintaCatalogo(); if (revisaStock(true)) { abreCarro(); avisaBolsa(/no se ha cobrado|no se ha hecho/i.test(r.msg) ? r.msg : `No se ha hecho el pedido ni se ha cobrado nada. ${codMalo ? codMalo.msg : r.msg}`); } return; } if (!$('fPago')) pasoCompra(3); const e = $('ePago'); if (e) { e.hidden = false; e.textContent = r.msg; e.classList.add('no-pago'); $('mTit')?.after(e); requestAnimationFrame(() => requestAnimationFrame(() => $('mTit')?.scrollIntoView({ block: 'start' }))); /* arriba, junto a las formas de pago: al final del formulario no se veía en el móvil */ } else toast(r.msg); };
    try {
      const enBanco = window.TO.EN_LINEA.includes(D.pago); const cb = window.TIENDA_API ? await cobros : null;
      if (window.TIENDA_API && enBanco && cb?.real !== false) { // se paga en la página del banco: el pedido lo crea el servidor cuando el banco confirma el cobro
        guardaD(); const r = await window.TO.compraServidor('pago', datos, { vuelta: `${location.origin}${location.pathname}` }); if (!r.ok) return noVa(r); if (r.ped) return pedidoHecho(r.ped);
        try { localStorage.setItem(KP, JSON.stringify({ clave: D.clave, ts: Date.now(), carro: JSON.stringify(carro) })); } catch { /* nada: si cierra el banco, la bolsa seguirá llena */ }
        if (r.paypal) { // directo a PayPal, sin pasar por el banco
          if (!/^https:\/\/www\.(sandbox\.)?paypal\.com\//.test(r.url || '')) return noVa({ msg: 'No se ha podido abrir PayPal. No se ha cobrado nada: elige otra forma de pago.' });
          modal(`<div class="gracias espera-b"><span class="gira" aria-hidden="true"></span><h2 id="mTit">Te llevamos a PayPal…</h2><p>Vas a pagar ${euro(sub + gastos)} en la página de PayPal. Al terminar, vuelves aquí con tu número de pedido.</p></div>`, 'mTit'); location.assign(r.url); comprando = false; return;
        }
        modal(`<div class="gracias espera-b"><span class="gira" aria-hidden="true"></span><h2 id="mTit">Te llevamos al banco…</h2><p>Vas a pagar ${euro(sub + gastos)} en la página segura del banco (Redsys). Al terminar, vuelves aquí con tu número de pedido.</p></div>`, 'mTit');
        const f = document.createElement('form'); f.method = 'POST'; f.action = r.url; for (const [k, v] of Object.entries(r.campos || {})) { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.append(i); } document.body.append(f); f.submit(); comprando = false; return;
      }
      pasarela(sub + gastos, async () => {
        try { if (window.TIENDA_API) { const r = await window.TO.compraServidor('pedido', datos); return r.ok ? pedidoHecho(r.ped) : noVa(r); }
          const ped = crearPedido(datos); if (!ped) return noVa({ revisa: true, msg: window.TO.porQueNo(datos) || 'No se ha podido hacer el pedido: revisa tu bolsa.' }); pedidoHecho(ped); // stock agotado mientras pagaba: no se cobra ni se crea
        } finally { comprando = false; }
      }, window.TIENDA_API ? null : () => { comprando = false; window.TO.apuntaIntento(datos, 'no hay saldo suficiente (prueba)'); noVa({ msg: 'El banco no ha autorizado el pago: no hay saldo suficiente. No se ha hecho ningún pedido ni se ha cobrado nada. Puedes probar con otra tarjeta u otra forma de pago.' }); });
      if (enBanco) comprando = false; // la pasarela de demostración espera a que se pulse «Pagar»: si se cierra, se puede volver a empezar
    } catch { noVa({ msg: 'Algo ha fallado al hacer el pedido. Vuelve a intentarlo: si ya había entrado, no se repite.' }); }
  }
  // con las líneas del pedido, solo se quita lo comprado: lo que se añadió después (en otra pestaña, o al volver) sigue en la bolsa
  function vaciaBolsa(lineas) { if (lineas?.length) for (const l of lineas) { const i = l.regalo || l.canje ? -1 : carro.findIndex((x) => x.id === l.id && (x.var || '') === (l.var || '')); if (i >= 0 && (carro[i].cant -= l.cant) <= 0) carro.splice(i, 1); } else carro = []; D.envio = 'mrw'; D.pago = C.pagos[0]; D.empiezaYa = false; codMalo = null; olvidaD(); guardaCarro(); pintaCarro(); pintaCatalogo(); codigo = ''; localStorage.removeItem(`cupon-${C.id}`); canjeSel = ''; localStorage.removeItem(KCJ); }
  // el pedido ya existe y tiene su número definitivo
  function pedidoHecho(ped, soloLoComprado = false) {
    const cl = ped.cliente || {}; const nombre = String(cl.nombre || D.nombre || '').trim(); const email = cl.email || D.email; const alDom = !['tienda', 'servicio'].includes(ped.envio); comprando = false; localStorage.removeItem(KP); const dicho = window.TO.chatDe().some((m) => m.dir === 'out' && /^¡Gracias/.test(m.txt || '') && m.txt.includes(`*${ped.id}*`)); // al recargar la vuelta del banco no se dan las gracias otra vez
    if (cuenta) { const de = D.dir ? D : cuenta.datos || {}; /* recoger en tienda no borra la dirección guardada */ const datos = { nombre: D.nombre || nombre, tel: D.tel || cl.tel, dir: de.dir || '', cp: de.cp || '', ciudad: de.ciudad || '' }; if (D.nombre) cuenta.datos = datos; const c = clientes().find((x) => x.email === cuenta.email); if (c) { if (D.nombre) c.datos = datos; if (!dicho) c.pedidos = (c.pedidos || 0) + 1; } localStorage.setItem(KCU, JSON.stringify(cuenta)); }
    if (nombre) (window.TO.E().sesion[window.TO.canalWeb()] ||= {}).nombre = nombre; if (!dicho) window.TO.chatDe().push({ dir: 'out', ts: Date.now(), txt: `¡Gracias${nombre ? `, ${nombre.split(' ')[0]}` : ''}! 🙌 Hemos recibido tu pedido *${ped.id}*${ped.total ? ` (${euro(ped.total)})` : ''}.${ped.pago === 'transferencia' ? ' Sale en cuanto veamos la transferencia.' : ped.envio === 'servicio' ? ' Te escribimos para preparar tu plan.' : ''}` }); window.TO.cambio();
    if (!dicho) vaciaBolsa(soloLoComprado ? ped.lineas : null); // si otra pestaña ya lo contó, lo que haya ahora en la bolsa es de después
    const ganados = cuenta && window.TO.FID?.() ? Math.floor(Math.max(0, (ped.total || 0) - (ped.gastos || 0)) * (window.TO.FID().porEuro || 1))  /* igual que puntosDe(): el total ya lleva restado el canje */ : 0;
    const conViaje = VJ && ped.envio !== 'servicio' && ped.lineas?.length;
    modal(`<div class="gracias">${conViaje ? VJ.escena(ped, ped.pago === 'transferencia' ? 'pendiente' : 'hecho', { fotos: ped.lineas.map((l) => prodCfg(l.id)).filter(Boolean).slice(0, 4).map((p) => imagen(p)) }) : `<span class="check-g">${ICO.ok}</span>`}<h2 id="mTit">Pedido realizado</h2><p class="num">${esc(ped.id)}</p>${window.TIENDA_API ? avisoPruebas() : '<p class="cu-aviso">Tienda de muestra: no se cobra, no se envía nada y <b>no llega ningún correo</b>.</p>'}${ganados ? `<div class="pts-ganados" role="status"><span class="medalla">${IC('puntos')}</span><div><b>+<span data-cuenta="${ganados}">${ganados}</span></b><small>${ganados === 1 ? 'punto' : 'puntos'} ${ped.pago === 'transferencia' ? 'que sumas en cuanto recibamos tu transferencia' : porCobrar(ped) ? `que sumas ${cuandoPaga(ped)}` : `${ganados === 1 ? 'ganado' : 'ganados'} con este pedido`}</small></div></div>` : ''}
        <p>${ped.envio === 'servicio' ? (ped.pago === 'transferencia' ? 'Te mandamos por correo los datos para la transferencia. En cuanto la recibamos, el equipo te escribe para preparar tu plan.' : `¡Plan contratado! En menos de 24 h el equipo de ${esc(C.nombre)} te escribe ${cl.tel ? `al ${esc(cl.tel)} (WhatsApp) o ` : ''}a tu correo para conocerte y preparar tu rutina contigo.`) : ped.pago === 'transferencia' ? 'Te mandamos por correo los datos para la transferencia. El pedido sale al recibir el ingreso.' : ped.envio === 'tienda' ? (C.contactoWhatsapp ? `En el enlace de tu correo y en «Mis pedidos» verás cuándo está listo para recoger en ${esc(C.direccion)}.` : `Te avisamos por WhatsApp cuando esté listo para recoger en ${esc(C.direccion)}.`) : `${CORTE ? `Sale el mismo día si lo has pedido antes de las ${CORTE} en día laborable; si no, el siguiente. ` : ''}Llega en ${esc(C.envio.plazo)}.`}</p>
        ${ped.lineas?.length ? `<dl class="gr-res"><dt>Pedido</dt><dd>${ped.lineas.map((l) => esc(nombreLinea(l))).join('<br>')}</dd><dt>Total</dt><dd><b>${euro(ped.total)}</b>${porCobrar(ped) ? ` · lo pagas ${cuandoPaga(ped)}` : ped.pago === 'transferencia' ? ' · pendiente de la transferencia' : ''}</dd><dt>Pago</dt><dd>${esc(nombrePago(ped))}</dd>${ped.envio === 'servicio' ? '' : `<dt>Entrega</dt><dd>${alDom ? `${esc(C.envio.empresa)} ${esc(C.envio.plazo)}${cl.dir ? ` · ${esc(cl.dir)}` : ''}` : `Recogida en tienda · ${esc(C.direccion)}`}</dd>`}</dl>` : ''}
        <p class="nota">${window.TIENDA_API ? `${email ? `Te llegará la confirmación a <b>${esc(email)}</b>; si no la ves en unos minutos, mira en spam. ` : ''}${cuenta ? 'Lo tienes guardado en «Mi cuenta › Mis pedidos».' : 'Guarda el número de pedido: con él te decimos cómo va.'}` : 'El pedido ya aparece en el portal de la tienda, con el stock descontado.'}</p>
        ${C.whatsapp || C.telefono ? `<p class="gr-ayuda">¿Dudas con tu pedido? ${C.whatsapp ? `WhatsApp <b>${esc(C.whatsapp)}</b>` : ''}${C.whatsapp && C.telefono ? ' · ' : ''}${C.telefono ? `teléfono <b>${esc(C.telefono)}</b>` : ''}. Tienes 14 días para devolverlo.</p>` : ''}
        <div class="acciones centro">${window.TIENDA_API ? '' : `<a class="btn sec" href="${esc(C.panelUrl || 'panel.html')}" target="_blank" rel="noopener">Verlo en el portal (demo)</a>`}<button class="btn" data-cierra-modal>Seguir comprando</button></div></div>`, 'mTit');
    VJ?.estrena($('modal')); pintaChat(); $('chatBtn').classList.add('nuevo');
  }

  // ---------------------------------------------------------------- ventana modal
  let antes = null;
  // cifras que cuentan desde 0 y barras que se rellenan cuando aparecen (respeta «reducir movimiento»)
  function animaCifras(raiz) {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    raiz.querySelectorAll('[data-cuenta]').forEach((d) => { const n = Number(d.dataset.cuenta) || 0; delete d.dataset.cuenta; /* lo primero: escribir la cifra vuelve a llamar aquí, y con 0 puntos o sin animaciones no acababa nunca (la página se congelaba, visto el 26-12-2026) */ if (quieto || !n) { d.textContent = n; return; } const t0 = performance.now(), dur = Math.min(1400, 500 + n * 3);
      const paso = (t) => { const k = Math.min(1, (t - t0) / dur); d.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(paso); }; d.textContent = 0; requestAnimationFrame(paso); });
    raiz.querySelectorAll('.pts-barra i[data-w]').forEach((b) => { const w = b.dataset.w; delete b.dataset.w; requestAnimationFrame(() => requestAnimationFrame(() => { b.style.width = `${w}%`; })); });
  }
  new MutationObserver(() => animaCifras($('modal'))).observe($('modal'), { childList: true, subtree: true });
  function modal(html, titulo, fijo = false) {
    antes = antes || document.activeElement;
    $('modal').innerHTML = `<div class="modal-c ${fijo ? 'ancha' : ''}" role="dialog" aria-modal="true" ${titulo ? `aria-labelledby="${titulo}"` : ''}><button class="cerrar" data-cierra-modal aria-label="Cerrar">${ICO.x}</button>${html}</div>`;
    $('modal').classList.add('ver'); document.body.classList.add('sin-scroll');
    // el foco va al primer control, pero sin desplazar: la ventana se abre siempre desde arriba (antes bajaba hasta ese control)
    const ar = () => { $('modal').scrollTop = 0; const mc = $('modal').querySelector('.modal-c'); if (mc) mc.scrollTop = 0; };
    const mc0 = $('modal').querySelector('.modal-c'); if (mc0?.querySelector('.ficha,.seg-p')) { mc0.setAttribute('tabindex', '-1'); mc0.focus({ preventScroll: true }); } else $('modal').querySelector('input:not([readonly]),button:not(.cerrar)')?.focus({ preventScroll: true }); ar(); requestAnimationFrame(ar);
  }
  const cierraSiModal = () => { if ($('modal').classList.contains('ver')) cierraModal(); };
  function cierraModal() { $('modal').classList.remove('ver'); $('modal').innerHTML = ''; document.body.classList.remove('sin-scroll'); antes?.focus?.(); antes = null; }

  // ---------------------------------------------------------------- asistente
  function pintaChat() {
    { const sel = window.getSelection?.(); if (sel && !sel.isCollapsed && $('chatCuerpo')?.contains(sel.anchorNode)) { pintaChat.pend = 1; return; } } // con texto seleccionado no se redibuja: así se puede copiar
    const l = window.TO.chatDe();
    const html = l.length ? l.map((m, i) => `<div class="m ${m.dir}"><div class="b">${m.persona ? '<span class="quien">Una persona del equipo</span>' : ''}${fmt(m.txt)}<span class="h">${hora(m.ts)}</span></div>${m.botones?.length && i === l.length - 1 ? `<div class="bts">${m.botones.map(([id, t]) => `<button data-bot="${esc(id)}">${esc(t)}</button>`).join('')}</div>` : ''}</div>`).join('')
      : `<div class="m out"><div class="b">¡Hola! 👋 Soy el asistente automático de <b>${esc(C.nombre)}</b>. Te digo precios y stock, cómo va tu pedido o ${esc(C.bot.ayuda)}.</div></div><div class="chat-sug"><p>Prueba con una de estas:</p>${C.bot.sugerencias.map((s) => `<button data-sug="${esc(s)}"><span>${esc(s)}</span><i aria-hidden="true">›</i></button>`).join('')}</div>`;
    if (pintaChat.h === html) return; pintaChat.h = html; $('chatCuerpo').innerHTML = html;
    $('chatCuerpo').scrollTop = l.length ? 1e9 : 0; // el saludo se lee desde el principio
  }
  function accionChat(a) {
    if (!a) return;
    if (a.mira) enfoca(a.mira);
    if (a.carro?.id && prodCfg(a.carro.id)) anade(a.carro.id, Math.max(1, Math.min(99, Number(a.carro.cant) || 1)), a.carro.var || ''); /* «añádela al carrito» desde el chat */
    if (a.marca?.length) enfocaVarios(a.marca);
    if (a.miraCat) { const g = (C.menu || []).find((x) => x.cats.includes(a.miraCat))?.id || a.miraCat; filtra({ cat: g, objetivo: '', q: '', marca: '' }); }
    if (a.busca) { const f = a.busca; abreChat(false); filtra({ cat: (C.menu || []).find((x) => x.cats.includes(f.cat))?.id || f.cat || '', objetivo: '', q: '', marca: f.marca || '', sabor: f.sabor || '', saborTxt: f.saborTxt || '', min: f.min || 0, max: f.max || 0, oferta: !!f.oferta }); }
    if (a.miraObj) filtra({ objetivo: a.miraObj, cat: '', q: '', marca: '' });
    if (a.producto) { abreChat(false); enfoca(a.producto); setTimeout(() => abreProducto(a.producto), matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 750); }
    if (a.cat) { abreChat(false); filtra({ cat: (C.menu || []).find((x) => x.cats.includes(a.cat))?.id || a.cat, objetivo: '', q: '', marca: '' }); }
    if (a.objetivo) { abreChat(false); filtra({ objetivo: a.objetivo, cat: '', q: '' }); }
  }
  const dice = (ent, titulo) => { const a = recibir(ent, titulo); pintaChat(); pintaCatalogo(); if (a) setTimeout(() => accionChat(a), 650); };
  document.addEventListener('selectionchange', () => { if (pintaChat.pend && window.getSelection().isCollapsed) { pintaChat.pend = 0; pintaChat(); } });
  const abreChat = (si = true) => { if (si && $('flot')) ancla($('chat'), $('chatBtn')); $('chat').classList.toggle('abierto', si); $('chatBtn').classList.remove('nuevo'); $('chatBtn').setAttribute('aria-expanded', String(si)); if (si) { pintaChat(); $('chatTexto').focus(); } };

  // ---------------------------------------------------------------- eventos
  // varios productos (una lista del asistente): lleva al primero y los marca todos con el recuadro azul
  function enfocaVarios(ids) {
    const ps = ids.map(prodCfg).filter((p) => p && !p.oculto); if (!ps.length) return; if (ps.length === 1) return enfoca(ps[0].id);
    const grupo = (p) => (C.menu || []).find((x) => x.cats.includes(p.cat))?.id || p.cat; const g = new Set(ps.map(grupo));
    Object.assign(F, { cat: g.size === 1 ? [...g][0] : '', objetivo: '', q: '', marca: '', sabor: '', saborTxt: '', min: 0, max: 0, oferta: false, orden: 'destacados', n: 999 }); if ($('orden')) $('orden').value = 'destacados';
    if (PEST) vistaAct = 'catalogo'; pintaCatalogo(); if (PEST) ver('catalogo', true, false);
    requestAnimationFrame(() => { const ts = ps.map((p) => [...document.querySelectorAll('#grid [data-p]')].find((x) => x.dataset.p === p.id)).filter(Boolean); if (!ts.length) return;
      ts[0].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      document.querySelectorAll('#grid .resalta').forEach((x) => x.classList.remove('resalta')); ts.forEach((t) => { void t.offsetWidth; t.classList.add('resalta'); }); setTimeout(() => ts.forEach((t) => t.classList.remove('resalta')), 6000); });
  }
  // lleva la página hasta un producto y lo resalta (lo usa el asistente al hablar de él)
  function enfoca(id) {
    const p = prodCfg(id); if (!p || p.oculto) return;
    const g = (C.menu || []).find((x) => x.cats.includes(p.cat))?.id || p.cat;
    Object.assign(F, { cat: g, objetivo: '', q: '', marca: '', sabor: '', saborTxt: '', min: 0, max: 0, oferta: false, orden: 'destacados', n: 999 }); if ($('orden')) $('orden').value = 'destacados';
    if (PEST) vistaAct = 'catalogo'; pintaCatalogo(); if (PEST) ver('catalogo', true, false);
    requestAnimationFrame(() => { const t = [...document.querySelectorAll('#grid [data-p]')].find((x) => x.dataset.p === id); if (!t) return;
      t.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      t.classList.remove('resalta'); void t.offsetWidth; t.classList.add('resalta'); setTimeout(() => t.classList.remove('resalta'), 3200); });
  }
  // ---------------------------------------------------------------- botes en 3D (modelados y renderizados en Blender): al pasar el cursor, el bote se abre
  // C.botes3d = { id: { src, n, cols, px } }: una hoja de fotogramas por producto. Sin ella, la tarjeta sigue con su foto.
  // guía de suplementos: tres recomendados por fila (los más vendidos de la categoría con stock) y entrada de las siluetas al verlas
  function pintaGuia() {
    document.querySelectorAll('[data-recos]').forEach((d) => {
      let ps = C.productos.filter((p) => p.cat === d.dataset.recos && !p.servicio && stock(p.id) > 0);
      if (d.dataset.filtro) { const rx = new RegExp(d.dataset.filtro, 'i'); const f = ps.filter((p) => rx.test(p.nombre)); if (f.length) ps = f; } // solo los del tema de la fila (p. ej. omega 3)
      ps = ps.sort((a, b) => (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0)).slice(0, 3);
      if (!ps.length) { d.previousElementSibling?.remove(); d.remove(); return; }
      d.innerHTML = ps.map((p) => `<button class="gs-r" data-ver="${esc(p.id)}"><span class="gs-r-f">${imagen(p)}</span><b>${esc(p.nombre)}</b><em>${euro(p.precio)}</em></button>`).join('');
    });
    if (!('IntersectionObserver' in window)) return document.querySelectorAll('.gs').forEach((g) => g.classList.add('visto'));
    const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('visto'); io.unobserve(x.target); } }), { threshold: 0.25 });
    document.querySelectorAll('.gs').forEach((g) => io.observe(g));
  }
  function monta3d(raiz) {
    const B3 = C.botes3d || {}; const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    raiz.querySelectorAll('.hv[data-ver]').forEach((hv) => {
      const b = B3[hv.dataset.ver]; if (!b || hv.querySelector('.hv-3d')) return;
      const cv = document.createElement('canvas'); cv.className = 'hv-3d'; cv.setAttribute('aria-hidden', 'true'); hv.prepend(cv);
      const hoja = new Image(); let f = 0, meta = 0, raf = 0, t0 = 0; const conCursor = matchMedia('(hover:hover)').matches; const soloQuieta = (!conCursor || quieto) && !!b.quieta; // sin cursor no hay animación: basta el primer fotograma (unos 20 KB en vez de 300)
      const pinta = () => {
        const w = hv.clientWidth, h = hv.clientHeight; if (!w || !h) return; const dpr = Math.min(2, devicePixelRatio || 1);
        if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
        const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); const i = Math.round(f);
        const lado = Math.min(w * 1.12, h * 0.98) * dpr; /* el fotograma (cuadrado) centrado y algo por encima del pie con el precio */
        if (soloQuieta) x.drawImage(hoja, (cv.width - lado) / 2, cv.height * 0.44 - lado / 2, lado, lado); else x.drawImage(hoja, (i % b.cols) * b.px, Math.floor(i / b.cols) * b.px, b.px, b.px, (cv.width - lado) / 2, cv.height * 0.44 - lado / 2, lado, lado);
      };
      const paso = (t) => { const dt = Math.min(64, t - t0); t0 = t; const v = (b.n - 1) / 620 * dt; /* la apertura dura unos 0,6 s */
        f = meta > f ? Math.min(meta, f + v) : Math.max(meta, f - v); pinta(); raf = f === meta ? 0 : requestAnimationFrame(paso); };
      const va = (m) => { if (quieto || soloQuieta) return; meta = m; if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(paso); } };
      hoja.onload = () => { hv.classList.add('con-3d'); pinta(); new ResizeObserver(pinta).observe(hv);
        if (matchMedia('(hover:hover)').matches) { hv.addEventListener('pointerenter', () => va(b.n - 1)); hv.addEventListener('pointerleave', () => va(0)); }
        hv.addEventListener('focus', () => va(b.n - 1)); hv.addEventListener('blur', () => va(0)); };
      const carga = () => { if (!hoja.src) hoja.src = soloQuieta ? b.quieta : b.src; };
      // las de la pestaña visible del carrusel se piden ya; las demás, de una en una cuando la página ha terminado de cargar (no compiten con lo que se ve)
      if (!hv.closest('[inert]')) carga(); else { hv.addEventListener('pointerenter', carga, { once: true }); (monta3d.cola ||= []).push({ hoja, carga }); }
    });
  }
  // Los botes en 3D solo se animan arriba, en el carrusel de la portada; en el catálogo cada producto lleva su foto.
  // ---------------------------------------------------------------- pestañas: Inicio y una vista propia por categoría
  const PEST = !!C.pestanas;
  let vistaAct = 'inicio';
  function marcaNav() {
    const enCatalogo = !PEST || vistaAct === 'catalogo';
    document.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-current', String(enCatalogo && b.dataset.cat === F.cat && !F.objetivo && !F.q && !F.marca)));
    { const act = document.querySelector('.cats [aria-current="true"]'); const env = act?.parentElement; if (env && env.scrollWidth > env.clientWidth) env.scrollTo({ left: act.offsetLeft - (env.clientWidth - act.offsetWidth) / 2, behavior: 'smooth' }); } // en el móvil, la categoría activa siempre a la vista
    document.querySelectorAll('[data-inicio]').forEach((b) => b.setAttribute('aria-current', String(PEST && vistaAct === 'inicio')));
  }
  function ver(v, empuja = true, arriba = true) {
    if (!PEST) return;
    vistaAct = v; document.body.dataset.vista = v; marcaNav();
    if (empuja) { const h = v === 'inicio' ? '' : F.q ? `#q=${encodeURIComponent(F.q)}` : F.objetivo ? `#obj=${F.objetivo}` : F.marca ? `#marca=${encodeURIComponent(F.marca)}` : `#cat=${F.cat || 'todo'}`; if (location.hash !== h) history.pushState(null, '', h || location.pathname + location.search); }
    if (arriba) { scrollTo(0, 0); const m = document.querySelector('main'); m.classList.remove('entra-v'); void m.offsetWidth; m.classList.add('entra-v'); }
  }
  function aplicaHash() {
    const h = new URLSearchParams(location.hash.slice(1)); const cat = h.get('cat');
    const pid = h.get('p'); if (pid && prodCfg(pid)) { enfoca(pid); setTimeout(() => abreProducto(pid), 750); return; } // enlace a un producto (p. ej. desde WhatsApp)
    const enCat = cat || h.get('obj') || h.get('q') || h.get('marca') || h.get('sabor') || h.get('oferta') || h.get('max') || h.get('min');
    Object.assign(F, { n: 20, cat: cat && cat !== 'todo' ? cat : '', objetivo: h.get('obj') || '', q: h.get('q') || '', marca: h.get('marca') || '', sabor: norm(h.get('sabor') || ''), saborTxt: h.get('sabor') || '', min: Number(h.get('min')) || 0, max: Number(h.get('max')) || 0, oferta: h.get('oferta') === '1' });
    pintaCatalogo(); ver(enCat ? 'catalogo' : 'inicio', false);
  }
  // «Atrás» en el móvil: con un producto, la bolsa, la cuenta, el pago o el chat abiertos, cierra eso (o vuelve al paso anterior del pago). Antes sacaba de la
  // tienda (visto el 28-12-2026). Al abrir algo se añade una entrada al historial, «capa»; si se cerró con la X, esa entrada sobra y «atrás» la pasa de largo.
  const abierta = () => ($('modal').classList.contains('ver') ? 'modal' : $('chat')?.classList.contains('abierto') && innerWidth <= 760 ? 'chat' : $('carro').classList.contains('abierto') ? 'carro' : '');
  let enCapa = !!history.state?.capa; let dirCapa = location.href; const ponCapa = () => { if (abierta() && !history.state?.capa) { history.pushState({ capa: 1 }, ''); enCapa = true; dirCapa = location.href; } };
  for (const id of ['modal', 'carro', 'chat']) if ($(id)) new MutationObserver(ponCapa).observe($(id), { attributes: true, attributeFilter: ['class'] });
  addEventListener('popstate', (ev) => {
    const venia = enCapa; enCapa = !!history.state?.capa; if (enCapa) dirCapa = location.href; if (!venia || enCapa || location.href !== dirCapa) return; /* a otra dirección: es un enlace de la tienda, no «atrás» */ ev.stopImmediatePropagation(); const que = abierta(); if (!que) return history.back();
    const antesPaso = $('modal').querySelector('.compra-m .enlace[data-paso]'); if (que === 'modal' && antesPaso) antesPaso.click(); else if (que === 'modal') cierraModal(); else if (que === 'chat') abreChat(false); else abreCarro(false); ponCapa(); // si debajo queda otra cosa abierta, o el paso anterior, «atrás» sigue sirviendo
  });
  if (PEST) addEventListener('popstate', aplicaHash);

  // ---------------------------------------------------------------- portada: carrusel (más vendidos, pack, asesoramiento, ofertas)
  function montaCarrusel(el) {
    const hv = (p) => `<button class="hv" data-ver="${esc(p.id)}">${imagen(p, true)}<span class="hv-pie"><b>${esc(p.nombre)}</b><em>${euro(p.precio)}</em></span></button>`;
    const f2 = (n) => euro(n).replace(',00', '');
    const pack = C.productos.find((p) => /^(pack|lote)\b/i.test(p.nombre) && p.antes);
    const nuevos3 = C.productos.filter((p) => p.nuevo && !p.servicio && stock(p.id) > 0).slice(0, 3);
    const top = C.productos.filter((p) => p.destacado && !p.servicio && p !== pack).slice(0, 3);
    const serv = C.productos.filter((p) => p.servicio);
    const ofe = C.productos.filter((p) => p.antes && !p.servicio && p !== pack && stock(p.id) > 0).slice(0, 3);
    const ropa = C.productos.filter((p) => p.cat === 'ropa' && stock(p.id) > 0); const ropa3 = [...ropa.filter((p) => /camiseta/i.test(p.nombre)), ...ropa.filter((p) => !/camiseta/i.test(p.nombre))].slice(0, 3);
    const S = [];
    if (top.length >= 3) S.push({ k: 'Top ventas', t: 'Los más vendidos', c: 'Más vendidos', h: `<div class="abanico">${top.map(hv).join('')}</div>`, cta: '<button class="btn" data-cat="">Ver todo el catálogo</button>' });
    if (pack) S.push({ k: `Pack especial · −${Math.round((1 - pack.precio / pack.antes) * 100)} %`, t: pack.nombre.split(' · ')[0], c: 'Pack', h: `<div class="cs-dos"><button class="hv solo" data-ver="${esc(pack.id)}">${imagen(pack, true)}<span class="hv-pie"><b>${esc(pack.nombre.split(' · ')[1] || pack.nombre)}</b><em>${euro(pack.precio)}</em></span></button><div class="cs-txt"><ul class="barras">${(C.packBarras || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="cs-precio" data-precio-de="${esc(pack.id)}">${f2(pack.precio)}<s>${f2(pack.antes)}</s></p></div></div>`, cta: `<button class="btn" data-add="${esc(pack.id)}">Añadir el pack al carrito</button>` });
    if (serv.length) S.push({ k: 'Rutina a tu medida', t: '¿Necesitas asesoramiento personal?', c: 'Asesoramiento', h: `<div class="cs-dos"><span class="cs-sil" ${C.icoBase ? `style="--ico:url(${C.icoBase}sil-arrancada.png)"` : ''} aria-hidden="true"></span><div class="cs-txt"><ul class="cs-lista">${(C.serviciosIncluye || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="cs-precio"><small>desde</small> ${f2(Math.min(...serv.map((p) => p.precio)))}</p></div></div>`, cta: `<button class="btn" data-cat="${esc(serv[0].cat)}">Ver las rutinas</button>` });
    if (ofe.length >= 3) S.push({ k: 'Esta semana', t: 'Ofertas', c: 'Ofertas', h: `<div class="abanico">${ofe.map(hv).join('')}</div>`, cta: '<button class="btn" data-ofertas>Ver todas las ofertas</button>' });
    if (nuevos3.length >= 3) S.push({ k: 'Recién llegado', t: 'Novedades', c: 'Novedades', h: `<div class="abanico">${nuevos3.map(hv).join('')}</div>`, cta: '<button class="btn" data-cat="">Ver todo</button>' });
    if (ropa3.length >= 3) S.push({ k: 'Moda AJ7', t: 'Viste tu pasión, marca tu estilo', c: 'Ropa', h: `<div class="abanico">${ropa3.map(hv).join('')}</div>`, cta: '<button class="btn" data-cat="ropa">Ver ropa y accesorios</button>' });
    if ((C.marcasDest || []).length) S.push({ k: 'Marcas', t: 'Las marcas que mueven la tienda', c: 'Marcas', h: `<div class="cs-marcas">${C.marcasDest.map((m) => `<button data-marca="${esc(m)}"><b>${esc(m)}</b><small>${C.productos.filter((p) => p.marca === m).length} productos</small></button>`).join('')}</div>`, cta: '<button class="btn" data-cat="">Ver todo el catálogo</button>' });
    if (S.length < 2) return false;
    el.classList.add('car'); el.setAttribute('aria-roledescription', 'carrusel');
    el.innerHTML = `<div class="car-cab"><span class="kicker" id="carK"></span><h2 id="carT"></h2></div>
      <div class="car-esc">${S.map((s, i) => `<div class="car-s" data-i="${i}" ${i ? 'inert' : ''}>${s.h}</div>`).join('')}</div>
      <div class="car-cta" id="carCta"></div>
      <div class="car-nav"><div class="car-tabs" role="tablist" aria-label="Destacados">${S.map((s, i) => `<button role="tab" aria-selected="${!i}" data-car="${i}">${esc(s.c)}</button>`).join('')}</div></div>`;
    monta3d(el);
    { const sigue = () => { const x = (monta3d.cola || []).shift(); if (!x) return; if (x.hoja.src) return sigue(); x.hoja.addEventListener('load', () => setTimeout(sigue, 250), { once: true }); x.hoja.addEventListener('error', sigue, { once: true }); x.carga(); }; const arranca = () => setTimeout(sigue, 1200); if (document.readyState === 'complete') arranca(); else addEventListener('load', arranca, { once: true }); }
    if (!pintaGuia.hecho) { pintaGuia.hecho = true; pintaGuia(); }
    let act = 0; let reloj = null; let dentro = false;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const programa = () => { clearTimeout(reloj); if (!quieto && !dentro && !document.hidden) reloj = setTimeout(() => pon(act + 1), 7000); };
    const pon = (i) => {
      const fuera = (k) => el.querySelector(`.car-s[data-i="${k}"]`)?.hidden; act = (i + S.length) % S.length; for (let n = 0; n < S.length && fuera(act); n++) act = (act + 1) % S.length;
      el.querySelectorAll('.car-s').forEach((x, k) => { x.classList.toggle('act', k === act); x.toggleAttribute('inert', k !== act); });
      el.querySelectorAll('[data-car]').forEach((x, k) => { x.classList.toggle('act', k === act); x.setAttribute('aria-selected', String(k === act)); });
      const cab = el.querySelector('.car-cab'); cab.classList.remove('cambia'); void cab.offsetWidth; cab.classList.add('cambia');
      $('carK').textContent = S[act].k; $('carT').textContent = S[act].t; $('carCta').innerHTML = S[act].cta;
      programa();
    };
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-car]'); if (b) return pon(Number(b.dataset.car)); const f = e.target.closest('[data-car-paso]'); if (f) pon(act + Number(f.dataset.carPaso)); });
    for (const [ev, v] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) el.addEventListener(ev, () => { dentro = v; programa(); });
    document.addEventListener('visibilitychange', programa);
    pon(0); return true;
  }
  // gráficas de la pestaña de rutinas: nota real de las reseñas y un ejemplo de progresión
  function datosServ() {
    const r = C.resenas; if (!r) return '';
    const pts = [40, 42.500, 45, 47.500, 47.500, 50, 52.500, 55, 55, 57.500, 60, 62.500]; const X = (i) => 30 + i * 30; const Y = (v) => 150 - (v - 35) * 4.200;
    const linea = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v).toFixed(1)}`).join(' ');
    return `<section class="serv-datos" aria-label="Opiniones y progresión">
      <div class="sd sd-nota"><svg viewBox="0 0 120 120" width="150" height="150" aria-hidden="true"><circle cx="60" cy="60" r="52" class="sd-pista"/><circle cx="60" cy="60" r="52" class="sd-aro" pathLength="100" style="--hasta:${100 - (r.nota / 5) * 100}"/></svg>
        <div class="sd-num"><b data-cuenta="${r.nota}">0,0</b><span>de 5</span></div><p><b>${r.n} reseñas</b> en ${esc(r.fuente)}</p></div>
      <div class="sd sd-graf"><span class="kicker">Así avanza un plan · ejemplo de 12 semanas</span>
        <svg viewBox="-16 0 400 180" role="img" aria-label="Ejemplo de progresión: la carga de un ejercicio sube poco a poco durante 12 semanas"><g class="sd-ejes">${[40, 50, 60].map((v) => `<line x1="30" x2="370" y1="${Y(v)}" y2="${Y(v)}"/><text x="24" y="${Y(v) + 4}" text-anchor="end">${v} kg</text>`).join('')}${[0, 3, 7, 11].map((i) => `<text x="${X(i)}" y="172" text-anchor="middle">Sem. ${i + 1}</text>`).join('')}</g>
          <path class="sd-area" d="${linea} L${X(11)} 150 L${X(0)} 150 Z"/><path class="sd-linea" pathLength="100" d="${linea}"/>${pts.map((v, i) => `<circle class="sd-p" style="--i:${i}" cx="${X(i)}" cy="${Y(v).toFixed(1)}" r="3.500"/>`).join('')}</svg>
        <small>Ejemplo ilustrativo de cómo se sube la carga de un ejercicio, con semanas de consolidación. Cada plan se ajusta a la persona.</small></div>
      <div class="sd sd-lista"><span class="kicker">Lo que más destacan las reseñas</span><ul>${r.destacan.map((x, i) => `<li style="--i:${i}">${esc(x)}</li>`).join('')}</ul></div></section>`;
  }
  function animaDatos() {
    const s = document.querySelector('.serv-datos'); if (!s) return;
    const lanza = () => { s.classList.add('ver'); const b = s.querySelector('[data-cuenta]'); const fin = Number(b.dataset.cuenta); const t0 = performance.now(); const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const paso = (t) => { const k = quieto ? 1 : Math.min(1, (t - t0) / 1200); b.textContent = (fin * (1 - (1 - k) ** 3)).toFixed(1).replace('.', ','); if (k < 1) requestAnimationFrame(paso); }; requestAnimationFrame(paso); };
    if (!('IntersectionObserver' in window)) return lanza();
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); lanza(); } }, { threshold: 0.25 }); io.observe(s);
  }

  // filas de productos de la portada: flechas para deslizar (se esconden en los extremos)
  const ajustaFlechas = (f) => { const m = f.parentElement; if (!m?.classList.contains('carril-m')) return; const fin = f.scrollWidth - f.clientWidth; m.querySelector('.ant').hidden = f.scrollLeft < 8; m.querySelector('.sig').hidden = f.scrollLeft > fin - 8; };
  document.addEventListener('scroll', (ev) => { if (ev.target.classList?.contains('carril-f')) ajustaFlechas(ev.target); }, true);
  document.addEventListener('click', (ev) => { const b = ev.target.closest?.('[data-carril]'); if (!b) return; const f = b.parentElement.querySelector('.carril-f'); f.scrollBy({ left: Number(b.dataset.carril) * f.clientWidth * 0.8, behavior: 'smooth' }); });
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('button,a,[data-cierra-velo]'); if (!t) return;
    const d = t.dataset;
    if ('inicio' in d) { ev.preventDefault(); Object.assign(F, { n: 20, cat: '', objetivo: '', q: '', marca: '' }); $('busca').value = ''; pintaCatalogo(); ver('inicio'); }
    else if (d.cat !== undefined) { ev.preventDefault(); cierraSiModal(); filtra({ cat: d.cat, objetivo: '', q: '', marca: '' }); $('busca').value = ''; }
    else if (d.marca !== undefined) { cierraSiModal(); const dentro = !!t.closest('#marcas'); filtra(dentro ? { marca: d.marca } : { marca: d.marca, cat: '', objetivo: '', q: '' }, !dentro); if (!dentro) $('busca').value = ''; }
    else if ('ofertas' in d) { $('orden').value = 'ofertas'; filtra({ cat: '', objetivo: '', q: '', marca: '', orden: 'ofertas' }); }
    else if (d.obj !== undefined) filtra({ objetivo: F.objetivo === d.obj ? '' : d.obj, cat: '', q: '' });
    else if ('mas' in d) { F.n += 20; pintaCatalogo(); }
    else if ('preguntaBusca' in d) { const q = F.q; abreChat(true); setTimeout(() => dice({ texto: `¿Tenéis ${q}?` }), 300); }
    else if ('limpia' in d) { $('busca').value = ''; filtra({ cat: '', objetivo: '', q: '', marca: '' }); }
    else if (d.fav) toggleFav(d.fav);
    else if (d.cuTab) perfil(d.cuTab);
    else if (d.pedidoTk) abrePedido(d.pedidoTk);
    else if (d.ver) { abreProducto(d.ver); $('modal').scrollTop = 0; }
    else if (d.pasoMas) { const ult = [...carro].reverse().find((l) => l.id === d.pasoMas); if (anade(d.pasoMas, 1, ult?.var || '')) VJ?.vuela(t.closest('.prod')?.querySelector('img'), [document.getElementById('nCarroB')?.closest('button,a'), $('carroBtn')].find((x) => x?.offsetWidth)); }
    else if (d.pasoMenos) quitaUno(d.pasoMenos);
    else if (d.add && !('desdeFicha' in d) && (prodCfg(d.add)?.variantes?.opciones || []).length > 1) { if ($('carro').classList.contains('abierto')) abreCarro(false); abreProducto(d.add); $('modal').scrollTop = 0; } /* con sabores o tallas, primero se elige */
    else if (d.add) { const q = 'desdeFicha' in d ? Number($('qty').textContent) : 1; const v = document.querySelector('input[name="var"]:checked')?.value || ''; { const fv = 'desdeFicha' in d && !v ? document.querySelector('.f-vars') : null; if (fv) { fv.classList.add('falta'); fv.querySelector('input').focus({ preventScroll: true }); fv.scrollIntoView({ block: 'center', behavior: 'smooth' }); toast(`Elige ${window.TO.faltaElegir({ id: d.add })} para añadirlo.`); return; } } if (anade(d.add, q, 'desdeFicha' in d ? v : '')) { if ('desdeFicha' in d || t.closest('.cuenta-m')) cierraModal(); abreCarro(); } }
    else if (d.q) { const o = $('qty'); const p = prodCfg(t.closest('.ficha')?.dataset.prod); const tope = p?.servicio ? 9 : Math.min(20, Math.max(1, p ? stock(p.id) : 20)); const n = Number(o.textContent) + Number(d.q); if (n > tope) toast(tope < 20 ? `Solo ${tope === 1 ? 'queda 1' : `quedan ${tope}`}` : 'Como mucho 20 de una vez. Si necesitas más, escríbenos.'); o.textContent = Math.max(1, Math.min(tope, n)); }
    else if (d.avisa) { if (C.cuentas) toggleAviso(d.avisa); else { cierraModal(); abreChat(); dice({ id: `esp_${d.avisa}` }, `Avísame cuando llegue ${prodCfg(d.avisa).nombre}`); } }
    else if (d.pregunta) { cierraModal(); abreChat(); dice({ id: `pq_${d.pregunta}` }, `Dudas sobre ${prodCfg(d.pregunta).nombre}`); }
    else if (d.bot === 'm_whatsapp' && C.whatsapp) { const l = window.TO.chatDe().filter((m) => m.dir === 'in' && m.txt && !/hablar con|persona|whatsapp/i.test(m.txt)); const duda = l.at(-1)?.txt || ''; const txt = `Hola, vengo de la web de ${C.nombre}.${duda ? ` Tengo una duda: ${duda}` : ''}`; window.open(`https://wa.me/34${String(C.whatsapp).replace(/\D/g, '').replace(/^34(?=\d{9}$)/, '')}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener'); return; }
    else if (t.id === 'carroBtn') abreCarro();
    else if (t.id === 'cuentaBtn' || 'cuAbre' in d) { pendiente = null; abreCarro(false); abreCuenta(cuenta ? '' : 'entrar', 'cuAbre' in d && !cuenta ? 'Entra o crea tu cuenta para elegir tu regalo.' : ''); }
    else if (d.cuModo) abreCuenta(d.cuModo);
    else if ('cuGoogle' in d) abreGoogle();
    else if ('cuSale' in d) { if (cuenta) window.TO.cuentaLog?.(`Cierre de sesión: ${cuenta.email} · web`); pendiente = null; cuenta = null; olvidaDatos(); guardaCuenta(); cierraModal(); toast('Has cerrado sesión.'); }
    else if ('cuBorra' in d) { if (t.dataset.seguro) { const em = cuenta.email; const S = window.TO.E(); const yo = clientes().find((x) => x.email === em); const suyos = [em, ...(yo?.alias || [])]; S.clientes = clientes().filter((x) => x.email !== em); window.TO.cuentaLog?.(`Cuenta borrada: ${em} · web`); S.espera = S.espera.filter((x) => !suyos.includes(x.correo)); window.TO.guardar(); t.disabled = true; t.textContent = 'Borrando…';
      window.TO.subidoTodo().then((ok) => { /* no se dice «borrada» hasta que el servidor la ha quitado */ if (!ok) { if (yo && !clientes().includes(yo)) window.TO.E().clientes.push(yo); window.TO.guardar(); delete t.dataset.seguro; t.disabled = false; t.textContent = 'Borrar mi cuenta'; toast('No hay conexión con la tienda: tu cuenta no se ha borrado. Inténtalo de nuevo en un momento.'); return; } cuenta = null; olvidaDatos(); guardaCuenta(); cierraModal(); toast('Cuenta borrada. Tus pedidos se guardan solo lo que exige la ley.'); }); } else { t.dataset.seguro = '1'; t.textContent = 'Pulsa otra vez para borrarla para siempre'; } }
    else if (d.regalo) { regaloSel = d.regalo; localStorage.setItem(KREG, regaloSel); pintaCarro(); }
    else if (d.canje) { canjeSel = canjeSel === d.canje ? '' : d.canje; localStorage.setItem(KCJ, canjeSel); pintaCarro(); if (t.closest('.cuenta-m')) { perfil('puntos'); document.querySelector(`#modal [data-canje="${CSS.escape(d.canje)}"]`)?.focus({ preventScroll: true }); toast(!canjeSel ? 'Premio quitado de tu pedido.' : carro.length ? 'Premio puesto en tu carrito.' : 'Premio elegido: se aplica en cuanto añadas algo al carrito.'); } }
    else if ('cierra' in d || t.id === 'velo') { abreCarro(false); }
    else if (d.c !== undefined) { const l = carro[Number(d.c)]; const p = prodCfg(l.id); const n = l.cant + Number(d.d); if (n <= 0) carro.splice(Number(d.c), 1); else if (n > (p.servicio ? 9 : stock(l.id))) toast(`Solo quedan ${stock(l.id)}`); else l.cant = n; guardaCarro(); pintaCarro(); }
    else if (t.hasAttribute('data-bolsa-vista')) avisaBolsa();
    else if (t.hasAttribute('data-quita-cupon')) { codigo = ''; codMalo = null; localStorage.removeItem(`cupon-${C.id}`); pintaCarro(); }
    else if (d.quita !== undefined) { carro.splice(Number(d.quita), 1); guardaCarro(); pintaCarro(); }
    else if ('comprar' in d) { if (!revisaStock()) return; abreCarro(false); pasoCompra(1); }
    else if (d.paso) pasoCompra(Number(d.paso));
    else if ('ejemplo' in d) { Object.assign(D, { nombre: 'Laura Gómez Ruiz', email: 'laura@ejemplo.com', tel: '600 111 222', dir: 'Calle Mayor 14, 2.º B', cp: '19001', ciudad: 'Guadalajara' }); pasoCompra(1); }
    else if ('cierraModal' in d) cierraModal();
    else if ('abreChat' in d) { cierraPop(false); abreChat(true); $('chat').querySelector('input,textarea')?.focus(); }
    else if (t.id === 'chatBtn') { cierraPop(false); abreChat(!$('chat').classList.contains('abierto')); }
    else if (t.id === 'chatCierra') abreChat(false);
    else if (d.bot) dice({ id: d.bot }, t.textContent);
    else if (d.sug) dice({ texto: d.sug });
    else if ('abreChat' in d) { ev.preventDefault(); abreChat(); }
  });
  $('modal').addEventListener('mousedown', (e) => { if (e.target === $('modal')) cierraModal(); });
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (popAbierto) cierraPop(true); else if ($('modal').classList.contains('ver')) cierraModal(); else if ($('carro').classList.contains('abierto')) abreCarro(false); else abreChat(false); });
  document.addEventListener('submit', async (ev) => {
    ev.preventDefault(); const f = ev.target;
    if (f.id === 'fBoletin') { if (f.web?.value) return; if (f.consiente && !f.consiente.checked) { toast('Marca la casilla para aceptar recibir ofertas.'); return; } f.reset(); toast('Casi listo: te hemos enviado un correo para confirmar la suscripción.'); }
    if (f.id === 'fCupon') { const ic = JSON.parse(sessionStorage.getItem('cupon-intentos') || '{"n":0,"t":0}'); if (ic.t > Date.now()) { toast(`Demasiados códigos probados. Espera ${Math.ceil((ic.t - Date.now()) / 1000)} segundos.`); return; }
      const cod = $('cuponCod').value.trim().replace(/\s+/g, ''); const antes = codigo; if (cod) await window.TO.buscaCupon(cod); codigo = cod; codMalo = null; const v = cuponAct(); if (cod && !v?.ok && !v?.espera) { codMalo = { cod, msg: v?.msg || 'Ese código no vale.' }; codigo = antes !== cod ? antes : ''; if (codigo && !cuponAct()?.ok) codigo = ''; if (codigo) codMalo.msg += ` Sigue puesto ${codigo}.`; } if (codigo) localStorage.setItem(`cupon-${C.id}`, codigo); else localStorage.removeItem(`cupon-${C.id}`); pintaCarro(); if (cod) $('fCupon')?.classList.add(v?.ok ? 'estrena' : 'sacude'); if (cod && v?.ok) VJ?.papelillos($('carroPie'), { n: 26, y: 0.25, fuerza: 0.75 }); if (cod && !v?.ok) { ic.n++; if (ic.n >= 5) { ic.n = 0; ic.t = Date.now() + 60e3; } } else ic.n = 0; sessionStorage.setItem('cupon-intentos', JSON.stringify(ic)); if (!cod) toast('Código quitado.'); return; /* el tique, o el aviso en rojo, ya lo dicen al lado del campo */ }
    if (f.id === 'fPerfilDatos') { guardaDatos(f); return; }
    if (f.id === 'fPerfilCuenta') { guardaPerfilCuenta(f); return; }
    if (f.id === 'fPerfilClave') { cambiaClave(f); return; }
    if (f.id === 'fCuenta') { enviaCuenta(f); return; }
    if (f.id === 'fRestablece') { restablece(f); return; }
    if (f.id === 'fGoogle') { const v = Object.fromEntries(new FormData(f)); entraCon({ nombre: String(v.nombre).trim(), email: v.email, via: 'google', marketing: !!v.marketing }); return; }
    if (f.id === 'fBusca') { filtra({ q: $('busca').value.trim(), cat: '', objetivo: '' }); }
    if (f.id === 'fChat') { const t = $('chatTexto').value.trim(); if (!t) { toast('Escribe primero tu pregunta.'); $('chatTexto').focus(); return; } $('chatTexto').value = ''; dice({ texto: t }); }
    if (f.id === 'fDatos') { if (f.web?.value) return; const recoge = leeDatos(f); f.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid')); if (faltaDatos(f, recoge)) return; pasoCompra(soloServ() || recoge ? 3 : 2); }
    if (f.id === 'fEnvio') { D.envio = new FormData(f).get('envio') || D.envio; if (D.envio === 'mrw' && !(D.dir.trim() && /^\d{5}$/.test(D.cp) && D.ciudad.trim())) { pasoCompra(1); faltaDatos($('fDatos'), false, 'Para enviártelo a casa falta '); return; } pasoCompra(3); }
    if (f.id === 'fPago') { const v = new FormData(f); D.pago = v.get('pago') || D.pago; D.empiezaYa = !!v.get('empiezaYa'); if (!v.get('legal')) { const e = $('ePago'); e.hidden = false; e.textContent = 'Marca la casilla de condiciones para continuar.'; const ch = f.legal.closest('label'); ch.classList.add('falta'); f.legal.setAttribute('aria-invalid', 'true'); f.legal.addEventListener('change', () => { ch.classList.remove('falta'); f.legal.removeAttribute('aria-invalid'); e.hidden = true; }, { once: true }); ch.scrollIntoView({ block: 'center', behavior: 'smooth' }); f.legal.focus({ preventScroll: true }); return; } terminaCompra(); }
  });
  $('orden').addEventListener('change', (e) => filtra({ orden: e.target.value }, false));
  document.addEventListener('input', (e) => { if (e.target.name === 'email' && e.target.form?.id === 'fPerfilCuenta') { const cc = e.target.form.querySelector('.cu-solo-correo'); if (cc) cc.hidden = e.target.value.trim().toLowerCase() === cuenta?.email; } });
  document.addEventListener('change', (e) => { if (e.target.matches?.('[data-cu-marketing]') && cuenta) { ponPublicidad(e.target.checked); guardaCuenta(); toast(!cuenta.marketing ? 'Ya no te enviaremos ofertas.' : window.TO.servidor().api && !(yoCli()?.verif || []).includes(cuenta.email) ? `Te hemos mandado un correo a ${cuenta.email}: confírmalo ahí y te avisaremos de las ofertas.` : 'Te avisaremos de ofertas por correo.'); } });
  pintaCuenta();
  $('busca').addEventListener('input', (e) => { if (!e.target.value) filtra({ q: '' }, false); });
  function preciosFijos() { const f2 = (n) => euro(n).replace(',00', ''); document.querySelectorAll('[data-precio-de]').forEach((el) => { const p = prodCfg(el.dataset.precioDe); const caja = el.closest('[data-escap],.car-s,section'); /* .car-s: en el carrusel se quita solo esa diapositiva y su botón; ocultar el pack en el panel escondía la portada entera (31-12-2026) */ const fuera = !p || !!p.oculto; caja?.toggleAttribute('hidden', fuera); if (caja?.matches('.car-s')) { const c = caja.closest('.car'); c?.querySelector(`[data-car="${caja.dataset.i}"]`)?.toggleAttribute('hidden', fuera); if (fuera && caja.classList.contains('act')) c?.querySelector('[data-car]:not([hidden])')?.click(); } if (fuera) return; el.innerHTML = `${f2(p.precio)}${p.antes ? `<s>${f2(p.antes)}</s>` : ''}`; }); }
  let firmaCat = '';
  const firmaCatalogo = () => { const S = window.TO.E(); return JSON.stringify([C.productos.length, S.productos, S.cat || null]); };
  firmaCat = firmaCatalogo();
  // las categorías que crea el equipo en el panel salen detrás de las de siempre, en el menú de la tienda
  function menuPropio() { const env = document.querySelector('.cats .env'); if (!env) return; const l = (C.menu || []).filter((g) => g.propia && C.productos.some((p) => p.cat === g.id)); const f = l.map((g) => g.id + g.nombre).join('|'); if (env.dataset.propias === f) return; env.dataset.propias = f; env.querySelectorAll('[data-propia]').forEach((x) => x.remove()); for (const g of l) { const b = document.createElement('button'); b.dataset.cat = g.id; b.dataset.propia = ''; b.innerHTML = `<span>${esc(g.nombre)}</span>`; env.append(b); } }
  menuPropio();
  let firmaBolsa = ''; // precio y stock de lo que hay en la bolsa: si cambian en el portal, la bolsa se vuelve a pintar con lo nuevo
  alCambiar(() => { if (cuenta) traeCuenta(); const antes = carro.length; carro = carro.filter(lineaVale); if (carro.length !== antes) { guardaCarro(); pintaCarro(); toast('Hemos quitado de tu bolsa algo que ya no está disponible.'); } menuPropio();
    { const fb = carro.map((l) => `${l.id}:${prodCfg(l.id)?.precio}:${stock(l.id)}`).join('|'); if (fb !== firmaBolsa) { firmaBolsa = fb; if (carro.length) pintaCarro(); } } const fc = firmaCatalogo(); if (fc !== firmaCat) { firmaCat = fc; const y = scrollY; const sx = [...document.querySelectorAll('.carril,.carril-f,.cats .env')].map((x) => x.scrollLeft); preciosFijos(); pintaCatalogo(); pintaInicio(); [...document.querySelectorAll('.carril,.carril-f,.cats .env')].forEach((x, k) => { if (sx[k]) x.scrollLeft = sx[k]; }); if (Math.abs(scrollY - y) > 2) scrollTo(0, y); } else refrescaTarjetas(); if ($('chat').classList.contains('abierto')) pintaChat(); else if (window.TO.chatDe().at(-1)?.dir === 'out' && Date.now() - window.TO.chatDe().at(-1).ts < 2500) $('chatBtn').classList.add('nuevo'); });

  // ---------------------------------------------------------------- arranque
  $('carroBtn').insertAdjacentHTML('afterbegin', ICO.carro); $('chatBtn').insertAdjacentHTML('afterbegin', C.contactoWhatsapp ? '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M11 2.5l1.9 5.1 5.1 1.9-5.1 1.9L11 16.5l-1.9-5.1L4 9.5l5.1-1.9z"/><path d="M18.5 14l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" opacity=".8"/></svg>' : ICO.wa); if (C.contactoWhatsapp) document.documentElement.classList.add('asis');
  document.querySelector('#fBusca button').innerHTML = ICO.lupa;
  const visual = $('heroVisual'); if (visual && !visual.children.length) visual.innerHTML = C.productos.filter((p) => p.destacado).slice(0, 3).map((p) => `<button class="hv" data-ver="${esc(p.id)}">${imagen(p, true)}<span class="hv-pie"><b>${esc(p.nombre)}</b><em>${euro(p.precio)}</em></span></button>`).join('');
  if (visual?.classList.contains('escap')) {
    pintaGuia.hecho = true; pintaGuia(); /* los botones flotantes esperan a que pase el escaparate: tapaban un precio, y la portada ya tiene su botón para preguntar */
    if ('IntersectionObserver' in window) new IntersectionObserver(([x]) => document.body.classList.toggle('en-portada', x.isIntersecting || x.boundingClientRect.top > 0)).observe(visual.querySelector('.escap-p'));
  } else if (PEST && visual && montaCarrusel(visual)) preciosFijos();
  const h = new URLSearchParams(location.hash.slice(1)); if (h.get('cat')) F.cat = h.get('cat');
  carro = carro.filter(lineaVale);
  // móvil: barra de abajo con lo que más se usa (inicio, categorías, buscar, carrito y cuenta), siempre al alcance del pulgar
  // y los botones flotantes esperan a que se pase la portada: en pantallas cortas tapaban «¿Qué tomar según tu meta?» (que abre el mismo chat)
  { const bt = document.querySelector('.hero.portada-m .botones'); if (bt && 'IntersectionObserver' in window) new IntersectionObserver(([x]) => document.body.classList.toggle('en-botones', x.isIntersecting)).observe(bt); }
  { const sv = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const bm = document.createElement('nav'); bm.id = 'barraM'; bm.setAttribute('aria-label', 'Accesos rápidos');
    bm.innerHTML = [['inicio', 'Inicio', sv('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>')], ['cats', esc(C.textos?.barra || 'Categorías'), sv('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>')], ['buscar', 'Buscar', ICO.lupa.replace(/width="18" height="18"/, 'width="22" height="22"')], ['carro', 'Carrito', ICO.carro.replace(/width="20" height="20"/, 'width="22" height="22"') + '<b id="nCarroB" hidden>0</b>'], ['cuenta', 'Cuenta', sv('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>')]].map(([k, t, ic]) => `<button type="button" data-barra="${k}">${ic}<span>${t}</span></button>`).join('');
    document.body.append(bm); const marcaIni = () => { const enIni = document.querySelector('.cab [data-inicio]')?.getAttribute('aria-current') === 'true'; bm.querySelector('[data-barra="inicio"]').setAttribute('aria-current', String(enIni)); bm.querySelector('[data-barra="cats"]').setAttribute('aria-current', String(!enIni && /(^|[#&])(cat|obj|marca|q)=/.test(location.hash))); }; addEventListener('hashchange', marcaIni); marcaIni(); const ini = document.querySelector('.cab [data-inicio]'); if (ini) new MutationObserver(marcaIni).observe(ini, { attributes: true, attributeFilter: ['aria-current'] }); /* la barra marca dónde estás (Inicio en la portada) */
    bm.addEventListener('click', (ev) => { const b = ev.target.closest('[data-barra]'); if (!b) return; const k = b.dataset.barra; document.body.classList.remove('cab-min');
      if (k === 'inicio') { document.querySelector('.cab [data-inicio]')?.click(); scrollTo({ top: 0, behavior: 'smooth' }); }
      else if (k === 'cats') { const nv = document.querySelector('.cab nav.cats'); if (C.textos?.barra) { nv?.querySelector('[data-cat=""]')?.click(); return; } /* «Catálogo» abre el catálogo entero; las categorías quedan arriba para afinar */ nv?.classList.add('resalta'); setTimeout(() => nv?.classList.remove('resalta'), 1600); nv?.querySelector('button')?.focus({ preventScroll: true }); }
      else if (k === 'buscar') { const i = $('busca'); i?.focus(); }
      else if (k === 'carro') $('carroBtn')?.click();
      else if (k === 'cuenta') $('cuentaBtn')?.click(); }); }
  // móvil: la cabecera se esconde al bajar y vuelve al subir un poco (así la pantalla es para los productos)
  { let ya = scrollY, pend = false; const mv = matchMedia('(max-width:700px),(max-height:520px)'); addEventListener('scroll', () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; const y = scrollY; if (!mv.matches || y < 140 || document.querySelector('#modal.ver, body.sin-scroll')) document.body.classList.remove('cab-min'); else if (y > ya + 6) document.body.classList.add('cab-min'); else if (y < ya - 6) document.body.classList.remove('cab-min'); ya = y; }); }, { passive: true }); }
  // móvil: cada suplemento de la guía enseña lo esencial; «para quién es» y «los que más se llevan», al tocar
  { const gl = document.querySelector('.gs-lista'); const n = gl?.querySelectorAll('.gs').length || 0; if (gl && n > 4) { const vb = document.createElement('button'); vb.type = 'button'; vb.className = 'btn sec gs-todos'; vb.textContent = `Ver los ${n} suplementos`; vb.addEventListener('click', () => { gl.classList.add('todos'); vb.remove(); gl.querySelectorAll('.gs')[4]?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); gl.after(vb); } } /* móvil: la guía enseña 4 y el resto al tocar */
  document.querySelectorAll('.gs').forEach((g) => { const p = g.querySelector('.gs-p'); if (!p || g.querySelector('.gs-mas')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'gs-mas'; b.setAttribute('aria-expanded', 'false'); b.textContent = 'Para quién es y los más vendidos'; b.addEventListener('click', () => { const ab = g.classList.toggle('abierto'); b.setAttribute('aria-expanded', String(ab)); }); p.after(b); });
  preciosFijos(); pintaInicio(); pintaCatalogo(); pintaCarro(); if (h.get('restablecer')) abreRestablecer(h.get('restablecer')); else if (h.get('pedido') && window.TIENDA_API) { history.replaceState(null, '', location.pathname + location.search); abrePedido(h.get('pedido')); } else if (PEST) aplicaHash(); else if (h.get('p')) abreProducto(h.get('p'));
  // entradas al hacer scroll (solo con marca.css y si no se ha pedido menos movimiento)
  if (document.querySelector('.hero.portada-m') && matchMedia('(prefers-reduced-motion: no-preference)').matches && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('con-rev');
    const io = new IntersectionObserver((es) => { for (const x of es) if (x.isIntersecting) { x.target.classList.add('visto'); io.unobserve(x.target); } }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.bloque .env').forEach((env) => { [...env.querySelectorAll('.kicker, h2, .entrada, .cols > div, .metas > *, .guias > *, .planes > *, .criterios > *, .pack-img, .precio-p')].forEach((el, i) => { el.classList.add('rev'); el.style.setProperty('--i', Math.min(i, 5)); io.observe(el); }); });
  }
})();
