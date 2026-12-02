/* Motor común de las tiendas de ejemplo de ImpactWere: estado compartido entre la tienda y el panel (localStorage),
   el asistente de WhatsApp y las utilidades. Sin servidor: es una demostración que funciona entera en el navegador.
   La configuración de cada tienda llega en window.TIENDA. */
(() => {
  const C = window.TIENDA;
  const CLAVE = `impactwere-tienda-${C.id}-v3`;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ%+ ]/g, ' ').replace(/\s+/g, ' ').trim();
  const euro = (n) => `${(Math.round(n * 100) / 100).toFixed(2).replace('.', ',')} €`;
  const hora = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const fechaCorta = (ts) => new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const fmt = (t) => esc(t).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  const DIA = 86400e3;
  // azar con semilla, para que los datos de ejemplo sean siempre los mismos
  function azarDe(semilla) { let x = [...String(semilla)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

  const PAGOS = { tarjeta: 'Tarjeta (TPV Redsys)', bizum: 'Bizum', paypal: 'PayPal', reembolso: 'Contra reembolso', transferencia: 'Transferencia', tienda: 'En tienda' };
  const ESTADOS = { pendiente: 'Pendiente de pago', pagado: 'Pagado', preparado: 'Preparado', enviado: 'Enviado', listo: 'Listo para recoger', entregado: 'Entregado', anulado: 'Anulado' };
  const prodCfg = (id) => C.productos.find((p) => p.id === id);
  const catDe = (p) => C.categorias.find((c) => c.id === p.cat);

  // ---------------------------------------------------------------- estado
  function inicial() {
    const r = azarDe(C.id);
    const productos = {};
    for (const p of C.productos) {
      const minimo = p.minimo ?? (p.precio > 40 ? 3 : p.precio > 15 ? 5 : 8);
      const t = r();
      productos[p.id] = { stock: p.stock ?? (p.destacado ? minimo * 3 + Math.floor(r() * 12) : t < 0.07 ? 0 : t < 0.2 ? Math.ceil(r() * minimo) : minimo + 2 + Math.floor(r() * minimo * 4)), minimo };
    }
    const vendibles = C.productos.filter((p) => !p.servicio);
    const pedidos = []; let seq = 1000;
    const NOMBRES = ['Laura Gómez', 'Marcos Ruiz', 'Nerea Vidal', 'Sergio Pastor', 'Elena Marín', 'Iván Soto', 'Paula Sanz', 'Diego León', 'Carmen Nieto', 'Álvaro Cano', 'Sara Ortiz', 'Rubén Gil'];
    const hoy0 = new Date(); hoy0.setHours(0, 0, 0, 0);
    for (let d = 20; d >= 0; d--) {
      const n = d === 0 ? 4 : 2 + Math.floor(r() * 7);
      for (let i = 0; i < n; i++) {
        const lineas = []; const k = 1 + Math.floor(r() * 3);
        for (let j = 0; j < k; j++) { const p = vendibles[Math.floor(r() * vendibles.length)]; if (!lineas.some((l) => l.id === p.id)) lineas.push({ id: p.id, cant: r() < 0.8 ? 1 : 2, precio: p.precio }); }
        const sub = lineas.reduce((t, l) => t + l.precio * l.cant, 0);
        const recoge = r() < 0.3; const gastos = recoge || sub >= C.envio.gratisDesde ? 0 : C.envio.coste;
        const peso = { tarjeta: 46, bizum: 26, paypal: 14, reembolso: 9, transferencia: 5 }; const bolsa = C.pagos.flatMap((k) => Array(peso[k] || 5).fill(k));
        const pago = recoge && r() < 0.5 ? 'tienda' : bolsa[Math.floor(r() * bolsa.length)];
        const ts = hoy0.getTime() - d * DIA + (9 + r() * 11) * 3600e3;
        if (ts > Date.now()) continue;
        const estado = d > 1 ? 'entregado' : d === 1 ? (recoge ? 'listo' : 'enviado') : (pago === 'transferencia' ? 'pendiente' : r() < 0.5 ? 'pagado' : 'preparado');
        pedidos.push({ id: `${C.prefijo}-${++seq}`, ts, origen: r() < 0.25 ? 'whatsapp' : 'web', cliente: { nombre: NOMBRES[Math.floor(r() * NOMBRES.length)], tel: `6${String(Math.floor(r() * 1e8)).padStart(8, '0')}` }, lineas, envio: recoge ? 'tienda' : 'mrw', gastos, pago, total: sub + gastos, estado });
      }
    }
    pedidos.sort((a, b) => b.ts - a.ts);
    const agot = C.productos.filter((p) => productos[p.id].stock === 0 && !p.servicio);
    const espera = agot.slice(0, 2).map((p, i) => ({ tel: `60011122${i}`, nombre: NOMBRES[i + 3].split(' ')[0], producto: p.id, ts: Date.now() - (i + 2) * 3600e3 }));
    return { v: 3, productos, pedidos, seq, espera, avisos: [], chat: [], sesion: {}, mov: [{ ts: Date.now() - 3 * 3600e3, txt: 'Inventario sincronizado con la tienda online' }] };
  }
  let E;
  function cargar() { try { E = JSON.parse(localStorage.getItem(CLAVE)); } catch { E = null; } if (!E || E.v !== 3) { E = inicial(); guardar(); } return E; }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch { /* sin almacenamiento: sigue en memoria */ } }
  const oyentes = [];
  const alCambiar = (f) => oyentes.push(f);
  const cambio = () => { guardar(); oyentes.forEach((f) => f()); };
  addEventListener('storage', (e) => { if (e.key === CLAVE) { cargar(); oyentes.forEach((f) => f()); } });
  cargar();

  const stock = (id) => E.productos[id]?.stock ?? 0;
  const estadoStock = (id) => { const p = E.productos[id]; if (prodCfg(id)?.servicio) return ['ok', 'Disponible']; return !p || p.stock <= 0 ? ['agotado', 'Agotado'] : p.stock <= p.minimo ? ['bajo', 'Últimas unidades'] : ['ok', 'En stock']; };
  function aviso(tipo, txt, extra = {}) { E.avisos.unshift({ id: Math.random().toString(36).slice(2, 8), tipo, txt, ts: Date.now(), hecho: false, ...extra }); }
  function mover(txt) { E.mov.unshift({ ts: Date.now(), txt }); if (E.mov.length > 200) E.mov.length = 200; }

  /** Crea un pedido (de la web o del asistente), descuenta el stock y avisa si algo queda bajo mínimo. */
  function crearPedido({ origen, cliente, lineas, envio, pago }) {
    const sub = lineas.reduce((t, l) => t + l.precio * l.cant, 0);
    const gastos = envio === 'tienda' || sub >= C.envio.gratisDesde ? 0 : C.envio.coste;
    const estado = pago === 'transferencia' ? 'pendiente' : pago === 'tienda' ? 'listo' : 'pagado';
    const ped = { id: `${C.prefijo}-${++E.seq}`, ts: Date.now(), origen, cliente, lineas, envio, gastos, pago, total: sub + gastos, estado };
    E.pedidos.unshift(ped);
    for (const l of lineas) {
      const p = E.productos[l.id]; const cfg = prodCfg(l.id); if (!p || cfg?.servicio) continue;
      p.stock = Math.max(0, p.stock - l.cant);
      if (p.stock <= p.minimo && !E.avisos.some((a) => a.tipo === 'stock' && a.producto === l.id && !a.hecho)) aviso('stock', `${cfg.nombre}: ${p.stock ? `quedan ${p.stock}` : 'agotado'} (mínimo ${p.minimo}).`, { producto: l.id });
    }
    mover(`${origen === 'web' ? 'Pedido web' : 'WhatsApp'} ${ped.id} · ${cliente.nombre} · ${lineas.map((l) => `${l.cant} × ${prodCfg(l.id)?.nombre}`).join(', ')}`);
    cambio();
    return ped;
  }
  function estadoPedido(id, estado) {
    const p = E.pedidos.find((x) => x.id === id); if (!p || p.estado === estado) return;
    if (estado === 'anulado' && p.estado !== 'anulado') for (const l of p.lineas) { if (E.productos[l.id] && !prodCfg(l.id)?.servicio) E.productos[l.id].stock += l.cant; }
    p.estado = estado; if (estado === 'enviado') p.seguimiento = `MRW ${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;
    mover(`Pedido ${p.id}: ${ESTADOS[estado].toLowerCase()}`);
    const txt = { preparado: `Tu pedido *${p.id}* ya está preparado 📦`, enviado: `Tu pedido *${p.id}* ha salido con ${C.envio.empresa} (seguimiento ${p.seguimiento}). Llega en ${C.envio.plazo}.`, listo: `Tu pedido *${p.id}* está listo para recoger en tienda 🙌`, entregado: `Pedido *${p.id}* entregado. ¡Gracias por comprar en ${C.nombre}!`, anulado: `Hemos anulado tu pedido *${p.id}*. Si ha sido un error, escríbenos.`, pagado: `Hemos recibido el pago de tu pedido *${p.id}* ✅` }[estado];
    if (txt && p.cliente.demo) E.chat.push({ dir: 'out', txt, ts: Date.now() });
    cambio();
  }
  function entrada(id, n) {
    const p = E.productos[id]; const cfg = prodCfg(id); p.stock += n;
    mover(`Entrada de mercancía: +${n} × ${cfg.nombre} (stock ${p.stock})`);
    const esp = E.espera.filter((e) => e.producto === id);
    for (const e of esp) if (e.demo) E.chat.push({ dir: 'out', ts: Date.now(), txt: `🎉 ¡Ya ha llegado *${cfg.nombre}*! Vuelve a haber stock (${euro(cfg.precio)}). ¿Te lo aparto o lo pides en la web?`, botones: [[`ap_${id}`, 'Apártamelo en tienda']] });
    E.espera = E.espera.filter((e) => e.producto !== id);
    for (const a of E.avisos) if (a.tipo === 'stock' && a.producto === id) a.hecho = true;
    cambio();
    return esp.map((e) => e.nombre);
  }
  function ajuste(id, n) { const p = E.productos[id]; if (p.stock + n < 0) return; p.stock += n; mover(`Ajuste de stock (recuento): ${n > 0 ? '+' : ''}${n} ${prodCfg(id).nombre}`); cambio(); }

  // ---------------------------------------------------------------- el asistente de WhatsApp
  const B = (texto, botones = []) => ({ texto, botones });
  const palabra = (k) => new RegExp(`\\b${norm(k).replace(/[+%]/g, '\\$&')}(e?s)?\\b`);
  function buscarProducto(t) {
    let mejor = null, puntos = 0;
    for (const p of C.productos) {
      const claves = [p.nombre, ...(p.claves || [])];
      for (const k of claves) { const n = norm(k); if (n.length > 2 && palabra(n).test(t) && n.length + 100 > puntos) { mejor = p; puntos = n.length + 100; } }
      if (puntos < 100) { // por palabras sueltas del nombre (marca, formato)
        const pal = norm(p.nombre).split(' ').filter((w) => w.length > 3 && !/^(para|con|sin|los|las|del|gramos|caps|capsulas)$/.test(w));
        const n = pal.filter((w) => t.split(' ').includes(w)).length;
        if (n >= 2 && n > puntos) { mejor = p; puntos = n; }
      }
    }
    return mejor;
  }
  const categoriaEnTexto = (t) => C.categorias.find((c) => [c.nombre, ...(c.claves || [])].some((k) => palabra(k).test(t)));
  const objetivoEnTexto = (t) => (C.objetivos || []).find((o) => o.claves.some((k) => palabra(k).test(t)));
  const linea = (p) => { const [c, tx] = estadoStock(p.id); return `• *${p.nombre}*: ${euro(p.precio)} · ${c === 'agotado' ? 'agotado' : tx.toLowerCase()}`; };
  function ficha(p) {
    const [c] = estadoStock(p.id);
    if (c === 'agotado') return B(`*${p.nombre}* (${euro(p.precio)}) está *agotado* ahora mismo 😕\n¿Quieres que te avise por aquí en cuanto llegue?`, [[`esp_${p.id}`, 'Avísame cuando llegue'], ['m_cat', 'Ver otros productos']]);
    return B(`*${p.nombre}*\n${euro(p.precio)}${p.antes ? ` (antes ${euro(p.antes)})` : ''}${p.detalle ? `\n${p.detalle}` : ''}\n${c === 'bajo' ? `⚠️ Quedan ${stock(p.id)}.` : '✅ En stock.'}${p.servicio ? '' : ` Envío en ${C.envio.plazo}${C.tiendaFisica ? ' o recogida en tienda' : ''}.`}`, p.servicio ? [[`ver_${p.id}`, 'Verlo en la web'], ['m_humano', 'Hablar con nosotros']] : [[`ver_${p.id}`, 'Verlo en la web'], ...(C.tiendaFisica ? [[`ap_${p.id}`, 'Apártamelo en tienda']] : [])]);
  }
  function menu() { return B(`¡Hola! 👋 Soy el asistente de *${C.nombre}*. Te digo precios y si hay stock, te recomiendo según tu objetivo, miro cómo va tu pedido${C.tiendaFisica ? ' y te aparto lo que quieras para recoger en tienda' : ''}.\n¿Qué necesitas?`, [['m_cat', 'Ver productos'], ['m_pedido', 'Mi pedido'], ['m_envio', 'Envíos y pagos']]); }
  function catalogo(cat) {
    if (!cat) return B(`Tenemos esto:\n${C.categorias.map((c) => `• ${c.nombre}`).join('\n')}\n\nDime qué buscas (por ejemplo «${C.bot.ejemplo}») y te digo precio y stock.`, C.categorias.slice(0, 3).map((c) => [`c_${c.id}`, c.nombre]));
    const l = C.productos.filter((p) => p.cat === cat.id).slice(0, 7);
    return B(`*${cat.nombre}*\n${l.map(linea).join('\n')}\n\nDime cuál te interesa.`, [[`web_${cat.id}`, `Ver ${cat.nombre.toLowerCase()} en la web`]]);
  }
  function estadoDe(t) {
    const m = t.toUpperCase().match(new RegExp(`${C.prefijo}[- ]?(\\d{3,6})`));
    const ped = m ? E.pedidos.find((p) => p.id === `${C.prefijo}-${m[1]}`) : E.pedidos.find((p) => p.cliente.demo);
    if (!ped) return B(`Dime el número de tu pedido (empieza por *${C.prefijo}-*, viene en el correo de confirmación) y te digo cómo va.`);
    return B(`Pedido *${ped.id}* · ${fechaCorta(ped.ts)}\n${ped.lineas.map((l) => `• ${l.cant} × ${prodCfg(l.id)?.nombre}`).join('\n')}\nTotal: ${euro(ped.total)} · ${PAGOS[ped.pago]}\nEstado: *${ESTADOS[ped.estado]}*${ped.seguimiento ? ` (${ped.seguimiento})` : ''}${ped.estado === 'pendiente' ? '\nEn cuanto veamos la transferencia, sale.' : ''}`, [['m_humano', 'Hablar con nosotros']]);
  }
  function responder(ent) {
    const s = E.sesion; const yo = { nombre: s.nombre || 'Cliente de la demo', tel: '600 111 222', demo: true };
    if (ent.id) {
      const id = ent.id;
      if (id === 'm_cat') return catalogo();
      if (id === 'm_pedido') return estadoDe('');
      if (id === 'm_envio') return B(C.bot.envios);
      if (id === 'm_humano') { aviso('humano', 'Un cliente quiere hablar con una persona (chat de la web).'); return B(`Te paso con el equipo 💁 Te contestan por este chat en cuanto puedan${C.telefono ? ` (o llama al ${C.telefono})` : ''}.`); }
      if (id.startsWith('c_')) return catalogo(C.categorias.find((c) => c.id === id.slice(2)));
      if (id.startsWith('web_')) return { ...B('Te lo abro en la tienda 👇'), accion: { cat: id.slice(4) } };
      if (id.startsWith('ver_')) return { ...B('Te lo abro en la tienda 👇'), accion: { producto: id.slice(4) } };
      if (id.startsWith('esp_')) { const p = prodCfg(id.slice(4)); if (p && !E.espera.some((e) => e.demo && e.producto === p.id)) E.espera.push({ ...yo, producto: p.id, ts: Date.now() }); return B(`Hecho 👍 En cuanto llegue *${p?.nombre}* te escribo por aquí.`, [['m_cat', 'Ver otros productos']]); }
      if (id.startsWith('ap_')) {
        const p = prodCfg(id.slice(3)); if (!p || stock(p.id) <= 0) return p ? ficha(p) : menu();
        const ped = crearPedido({ origen: 'whatsapp', cliente: yo, lineas: [{ id: p.id, cant: Math.min(s.cant || 1, stock(p.id)), precio: p.precio }], envio: 'tienda', pago: 'tienda' });
        s.cant = 1;
        return B(`✅ *Apartado* · pedido *${ped.id}*\n${ped.lineas[0].cant} × ${p.nombre} · ${euro(ped.total)}\nTe lo guardamos 48 h. Pagas al recogerlo.\n📍 ${C.direccion}`, [['m_pedido', 'Mi pedido'], ['m_cat', 'Seguir mirando']]);
      }
      return menu();
    }
    const t = norm(ent.texto);
    if (!t) return menu();
    if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|menu|empezar)\b/.test(t) && t.split(' ').length <= 3) return menu();
    if (/\b(mi pedido|donde esta mi pedido|como va mi pedido|seguimiento|no me ha llegado|cuando llega mi pedido)\b/.test(t) || new RegExp(`\\b${C.prefijo.toLowerCase()} ?\\d{3,6}\\b`).test(t)) return estadoDe(ent.texto);
    const cuidado = (C.bot.cuidado || []).find((f) => f.claves.some((k) => palabra(k).test(t)));
    if (cuidado) { aviso('humano', `Consulta delicada en el chat: «${ent.texto}»`); return B(cuidado.texto, [['m_humano', 'Hablar con nosotros']]); }
    const quierePrecio = /\b(cuanto|precio|vale|cuesta|apart|reserv|quiero|teneis|hay|queda|guarda|stock)\b/.test(t);
    const faq = C.bot.faqs.find((f) => f.claves.some((k) => palabra(k).test(t)));
    const p = buscarProducto(t);
    if (faq && (!p || !quierePrecio)) return B(faq.texto, faq.botones || []);
    if (/\b(hablar con|una persona|alguien|dependiente|humano|asesor)\b/.test(t)) return responder({ id: 'm_humano' });
    const cant = Number((t.match(/\b(\d{1,2}) (?:unidades|uds?|botes|cajas|de )?/) || [])[1]) || 1;
    const aparta = /\b(apartame|apartamelo|reservame|reservamelo|guardame|guardamelo|paso a por|me lo quedo)\b/.test(t);
    if (p) { s.cant = cant; guardar(); return aparta && C.tiendaFisica ? responder({ id: `ap_${p.id}` }) : ficha(p); }
    const obj = objetivoEnTexto(t);
    if (obj) { const l = C.productos.filter((x) => (x.objetivos || []).includes(obj.id) && stock(x.id) > 0).slice(0, 4); return B(`${obj.consejo}\n\n${l.map(linea).join('\n')}\n\nSi me dices algo más de ti (experiencia, presupuesto), afino. Y para un plan a medida, mejor una persona del equipo.`, [[`webobj_${obj.id}`, 'Verlos en la web'], ['m_humano', 'Hablar con nosotros']]); }
    const cat = categoriaEnTexto(t);
    if (cat) return catalogo(cat);
    if (/\b(que teneis|catalogo|productos|precios|que vendeis)\b/.test(t)) return catalogo();
    aviso('noentiendo', `El asistente no supo contestar: «${ent.texto}»`);
    return B('Eso no lo sé contestar por aquí 🙏 Se lo paso al equipo y te responden por este chat.', [['m_cat', 'Ver productos'], ['m_humano', 'Hablar con nosotros']]);
  }
  function recibir(ent, titulo) {
    E.chat.push({ dir: 'in', txt: titulo || ent.texto, ts: Date.now() });
    const r = ent.id?.startsWith('webobj_') ? { ...B('Te los enseño en la tienda 👇'), accion: { objetivo: ent.id.slice(7) } } : responder(ent);
    E.chat.push({ dir: 'out', txt: r.texto, botones: r.botones, ts: Date.now() });
    cambio();
    return r.accion || null;
  }
  function responderDesdePanel(txt) { E.chat.push({ dir: 'out', txt, persona: true, ts: Date.now() }); for (const a of E.avisos) if (a.tipo !== 'stock') a.hecho = true; mover('Respuesta de una persona en el chat de la web'); cambio(); }

  // ---------------------------------------------------------------- envases dibujados (para las tiendas de plantilla, sin fotos)
  function envase(p, t = 220) {
    const col = p.color || 'var(--marca)'; const col2 = p.color2 || 'var(--tinta)';
    const pal = (p.etiqueta || p.nombre).replace(/[·®%]/g, ' ').split(' ').filter(Boolean); const dos = pal.slice(0, 2).join(' ');
    const txt = esc((p.etiqueta || (dos.length <= 12 ? dos : pal[0].slice(0, 11))).toUpperCase());
    const marca = esc((p.marca || C.marcaCorta || '').toUpperCase());
    const F = {
      bote: `<rect x="62" y="34" width="96" height="22" rx="6" fill="${col2}"/><rect x="48" y="52" width="124" height="140" rx="16" fill="${col}"/><rect x="48" y="96" width="124" height="62" fill="#fff" opacity=".94"/><text x="110" y="124" text-anchor="middle" font-size="13" font-weight="800" fill="${col2}">${txt}</text><text x="110" y="143" text-anchor="middle" font-size="9" fill="${col2}" opacity=".7">${marca}</text>`,
      bolsa: `<path d="M56 46h108l8 142a10 10 0 0 1-10 10H58a10 10 0 0 1-10-10z" fill="${col}"/><rect x="56" y="40" width="108" height="14" rx="3" fill="${col2}"/><rect x="62" y="96" width="96" height="58" rx="6" fill="#fff" opacity=".94"/><text x="110" y="122" text-anchor="middle" font-size="12.5" font-weight="800" fill="${col2}">${txt}</text><text x="110" y="141" text-anchor="middle" font-size="9" fill="${col2}" opacity=".7">${marca}</text>`,
      frasco: `<rect x="96" y="26" width="28" height="24" rx="4" fill="${col2}"/><rect x="88" y="48" width="44" height="12" rx="3" fill="${col2}" opacity=".6"/><rect x="62" y="58" width="96" height="136" rx="14" fill="${col}" opacity=".9"/><rect x="62" y="58" width="96" height="136" rx="14" fill="url(#brillo)"/><rect x="76" y="112" width="68" height="46" rx="3" fill="#fff" opacity=".92"/><text x="110" y="134" text-anchor="middle" font-size="10.5" font-weight="700" fill="${col2}">${txt}</text><text x="110" y="149" text-anchor="middle" font-size="8" fill="${col2}" opacity=".7">${marca}</text>`,
      tarro: `<rect x="70" y="40" width="80" height="20" rx="5" fill="${col2}"/><path d="M62 66h96v112a16 16 0 0 1-16 16H78a16 16 0 0 1-16-16z" fill="${col}"/><rect x="70" y="100" width="80" height="54" rx="5" fill="#fff" opacity=".94"/><text x="110" y="125" text-anchor="middle" font-size="11.5" font-weight="800" fill="${col2}">${txt}</text><text x="110" y="143" text-anchor="middle" font-size="8.5" fill="${col2}" opacity=".7">${marca}</text>`,
      botella: `<rect x="98" y="24" width="24" height="20" rx="3" fill="${col2}"/><path d="M98 44h24c0 22 22 26 22 52v84a14 14 0 0 1-14 14H90a14 14 0 0 1-14-14V96c0-26 22-30 22-52z" fill="${col}"/><rect x="82" y="112" width="56" height="52" rx="4" fill="#fff" opacity=".93"/><text x="110" y="136" text-anchor="middle" font-size="10" font-weight="800" fill="${col2}">${txt}</text><text x="110" y="152" text-anchor="middle" font-size="8" fill="${col2}" opacity=".7">${marca}</text>`,
      queso: `<path d="M30 150l150-62 12 62z" fill="${col}"/><path d="M30 150h162v34a8 8 0 0 1-8 8H38a8 8 0 0 1-8-8z" fill="${col}" opacity=".82"/><circle cx="80" cy="170" r="6" fill="${col2}" opacity=".25"/><circle cx="124" cy="164" r="4" fill="${col2}" opacity=".25"/><circle cx="156" cy="176" r="5" fill="${col2}" opacity=".25"/>`,
      camiseta: `<path d="M78 40l-44 22 16 34 20-9v104h80V87l20 9 16-34-44-22c-6 12-18 18-32 18s-26-6-32-18z" fill="${col}" stroke="rgb(0 0 0 / .14)" stroke-width="1.5"/><text x="110" y="128" text-anchor="middle" font-size="11" font-weight="800" fill="${p.tinta || '#fff'}">${txt}</text>`,
      prenda: `<path d="M70 36h80l14 60-22 6v92H78v-92l-22-6z" fill="${col}"/><path d="M96 36c2 12 8 18 14 18s12-6 14-18" fill="none" stroke="${col2}" stroke-width="3"/><line x1="110" y1="60" x2="110" y2="194" stroke="${col2}" stroke-width="1.5" opacity=".4"/>`,
      caja: `<path d="M44 80l66-30 66 30v82l-66 32-66-32z" fill="${col}"/><path d="M44 80l66 30 66-30M110 110v84" fill="none" stroke="${col2}" stroke-width="2.5" opacity=".55"/><text x="110" y="92" text-anchor="middle" font-size="10" font-weight="800" fill="${col2}">${txt}</text>`,
      lata: `<ellipse cx="110" cy="56" rx="52" ry="14" fill="${col2}"/><path d="M58 56v112c0 8 23 14 52 14s52-6 52-14V56" fill="${col}"/><rect x="58" y="92" width="104" height="52" fill="#fff" opacity=".93"/><text x="110" y="116" text-anchor="middle" font-size="11.5" font-weight="800" fill="${col2}">${txt}</text><text x="110" y="134" text-anchor="middle" font-size="8.5" fill="${col2}" opacity=".7">${marca}</text>`,
    };
    return `<svg viewBox="0 0 220 220" width="${t}" height="${t}" role="img" aria-label="${esc(p.nombre)}" style="font-family:inherit"><defs><linearGradient id="brillo" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><ellipse cx="110" cy="200" rx="64" ry="7" fill="#000" opacity=".08"/>${F[p.forma] || F.bote}</svg>`;
  }
  const imagen = (p, grande = false) => (p.img ? `<img src="${esc(grande && p.grande ? p.grande : p.img)}" alt="${esc(p.nombre)}" loading="lazy" decoding="async" width="250" height="250">` : envase(p));

  window.TO = { C, E: () => E, esc, norm, euro, hora, fechaCorta, fmt, DIA, PAGOS, ESTADOS, prodCfg, catDe, stock, estadoStock, crearPedido, estadoPedido, entrada, ajuste, recibir, responderDesdePanel, alCambiar, cambio, guardar, imagen, envase, aviso,
    reiniciar() { E = inicial(); cambio(); } };
})();
