/* Demo de tienda por WhatsApp + panel con control de stock (sin servidor: todo en el navegador, se guarda en este equipo).
   La configuración de cada tienda (nombre, colores, productos, dudas) llega en window.TIENDA. */
(() => {
  const C = window.TIENDA;
  const CLAVE = `demo-tienda-${C.id}-v1`;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:()"']/g, ' ').replace(/\s+/g, ' ').trim();
  const euro = (n) => `${n.toFixed(2).replace('.', ',')} €`;
  const hora = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const fmt = (t) => esc(t).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  const CLIENTES = [{ tel: '600111222', nombre: 'Laura' }, { tel: '600333444', nombre: 'Marcos' }, { tel: '600555666', nombre: 'Nerea' }];

  // ---------------------------------------------------------------- estado
  function inicial() {
    const ahora = Date.now();
    const productos = C.productos.map((p) => ({ ...p }));
    const pedidos = (C.pedidosDemo || []).map((x, i) => ({ id: `P${101 + i}`, ...x, ts: ahora - (i + 1) * 3600e3, estado: 'apartado' }));
    for (const p of pedidos) { const pr = productos.find((q) => q.id === p.producto); if (pr) pr.apartado = (pr.apartado || 0) + p.cant; }
    return {
      productos, pedidos, espera: (C.esperaDemo || []).map((e) => ({ ...e, ts: ahora - 7200e3 })),
      ventas: (C.ventasDemo || []).map((v) => ({ ...v, ts: ahora - v.hace * 3600e3 })),
      chats: {}, cliente: CLIENTES[0].tel, sesion: {}, avisos: [], siguiente: 101 + pedidos.length,
      mov: [{ ts: ahora - 5400e3, txt: 'Inventario cargado desde el Excel de la tienda' }],
    };
  }
  // lo guardado puede estar roto o tocado: si no tiene la forma de siempre, se empieza de nuevo; y ningún texto guardado puede traer etiquetas
  const igual = (a, b) => typeof a === typeof b && Array.isArray(a) === Array.isArray(b) && (b === null || typeof b !== 'object' || (a !== null && (Array.isArray(b) || Object.keys(b).every((k) => k in a))));
  const sano = (x) => { const b = inicial(); return x && typeof x === 'object' && Object.keys(b).every((k) => igual(x[k], b[k])) && x.productos.length && x.productos.every((p) => igual(p, b.productos[0])) && x.pedidos.every((p) => p && typeof p === 'object') ? x : b; };
  let E; try { E = sano(JSON.parse(localStorage.getItem(CLAVE), (k, v) => (typeof v === 'string' ? v.replace(/[<>"]/g, '') : v))); } catch { E = inicial(); }
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch { /* sin permiso para guardar: sigue mientras esté abierta */ } };
  const prod = (id) => E.productos.find((p) => p.id === id);
  const libres = (p) => Math.max(0, p.stock - (p.apartado || 0));
  const chat = (tel) => (E.chats[tel] ||= []);
  const nombreDe = (tel) => CLIENTES.find((c) => c.tel === tel)?.nombre || tel;

  // ---------------------------------------------------------------- el bot
  const B = (texto, botones = []) => ({ texto, botones });
  function buscar(t) {
    let mejor = null, largo = 0;
    for (const p of E.productos) for (const k of [p.nombre, ...(p.claves || [])]) { const n = norm(k); if (n.length > largo && new RegExp(`\\b${n}(e?s)?\\b`).test(t)) { mejor = p; largo = n.length; } }
    return mejor;
  }
  const categoriaDe = (t) => C.categorias.find((c) => c.claves.some((k) => new RegExp(`\\b${norm(k)}\\b`).test(t)));
  const conEtiqueta = (t) => C.etiquetas?.find((e) => e.claves.some((k) => new RegExp(`\\b${norm(k)}\\b`).test(t)));
  const lineaProd = (p) => `• *${p.nombre}*: ${euro(p.precio)} · ${libres(p) ? `${libres(p) > 5 ? 'hay stock' : `quedan ${libres(p)}`}` : 'agotado'}`;
  function fichaProd(p) {
    const n = libres(p);
    if (!n) return B(`*${p.nombre}* (${euro(p.precio)}) está *agotado* ahora mismo 😕${p.llega ? ` Esperamos reponer ${p.llega}.` : ''}\n¿Quieres que te avise por aquí en cuanto llegue?`, [[`esp_${p.id}`, 'Avísame cuando llegue'], ['m_cat', 'Ver otros productos']]);
    return B(`*${p.nombre}*: ${euro(p.precio)}${p.detalle ? `\n${p.detalle}` : ''}\n${n > 5 ? '✅ Hay stock en tienda.' : `⚠️ Quedan *${n}* en tienda.`}\nSi quieres, te lo aparto ${C.apartadoHoras} h para que pases a recogerlo.`, [[`ap_${p.id}`, 'Apártamelo'], ['m_cat', 'Ver más productos']]);
  }
  function apartar(tel, p, cant = 1) {
    const n = libres(p);
    if (!n) return fichaProd(p);
    const c = Math.min(cant, n);
    p.apartado = (p.apartado || 0) + c;
    const id = `P${E.siguiente++}`;
    E.pedidos.unshift({ id, tel, nombre: nombreDe(tel), producto: p.id, cant: c, ts: Date.now(), estado: 'apartado' });
    E.mov.unshift({ ts: Date.now(), txt: `WhatsApp · ${nombreDe(tel)} aparta ${c} × ${p.nombre} (pedido ${id})` });
    if (libres(p) <= p.minimo) aviso('stock', `${p.nombre}: quedan ${libres(p)} libres (mínimo ${p.minimo}). Toca pedir al proveedor.`);
    return B(`✅ *Apartado* · pedido *${id}*\n${c} × ${p.nombre} · ${euro(p.precio * c)}${c < cant ? `\n(Solo quedaban ${c}.)` : ''}\nTe lo guardamos ${C.apartadoHoras} h. Pagas al recogerlo, en efectivo, tarjeta o Bizum.\n📍 ${C.direccion}`, [['m_mis', 'Mis pedidos'], ['m_cat', 'Seguir mirando']]);
  }
  function aviso(tipo, txt, tel) { E.avisos.unshift({ id: Math.random().toString(36).slice(2, 8), tipo, txt, tel, ts: Date.now(), hecho: false }); }
  function menu() { return B(`¡Hola! 👋 Soy el asistente de *${C.nombre}*. Te digo precios y si hay stock, te aparto lo que quieras para recoger y te aviso cuando llega lo que está agotado.\n¿Qué necesitas?`, [['m_cat', 'Ver productos'], ['m_mis', 'Mis pedidos'], ['m_info', 'Horario y dirección']]); }
  function catalogo(cat) {
    const lista = (cat ? E.productos.filter((p) => p.cat === cat.id) : E.productos).slice(0, 12);
    return B(`${cat ? `*${cat.nombre}*` : '*Lo que tenemos*'}\n${lista.map(lineaProd).join('\n')}\n\nDime el que te interesa y te lo aparto.`, cat ? [['m_cat', 'Todo el catálogo']] : C.categorias.slice(0, 3).map((c) => [`c_${c.id}`, c.nombre]));
  }
  function misPedidos(tel) {
    const l = E.pedidos.filter((p) => p.tel === tel && p.estado === 'apartado');
    const esp = E.espera.filter((e) => e.tel === tel);
    if (!l.length && !esp.length) return B('No tienes nada apartado ahora mismo 🙂', [['m_cat', 'Ver productos']]);
    return B(`${l.length ? `*Para recoger*\n${l.map((x) => `• ${x.id}: ${x.cant} × ${prod(x.producto)?.nombre}`).join('\n')}` : ''}${esp.length ? `${l.length ? '\n\n' : ''}*Te avisamos cuando llegue*\n${esp.map((e) => `• ${prod(e.producto)?.nombre}`).join('\n')}` : ''}`, l.length ? [[`can_${l[0].id}`, `Anular ${l[0].id}`], ['m_cat', 'Ver productos']] : [['m_cat', 'Ver productos']]);
  }
  function responder(tel, entrada) {
    const s = (E.sesion[tel] ||= {});
    if (entrada.id) {
      const id = entrada.id;
      if (id === 'm_cat') return catalogo();
      if (id === 'm_mis') return misPedidos(tel);
      if (id === 'm_info') return B(C.info);
      if (id === 'm_humano') { aviso('humano', `${nombreDe(tel)} quiere hablar con la tienda.`, tel); return B('Te paso con la tienda 💁 Te contestará una persona por este chat en cuanto pueda.'); }
      if (id.startsWith('c_')) return catalogo(C.categorias.find((c) => c.id === id.slice(2)));
      if (id.startsWith('ap_')) { const p = prod(id.slice(3)); return p ? apartar(tel, p, s.cant || 1) : menu(); }
      if (id.startsWith('esp_')) { const p = prod(id.slice(4)); if (p && !E.espera.some((e) => e.tel === tel && e.producto === p.id)) E.espera.push({ tel, nombre: nombreDe(tel), producto: p.id, ts: Date.now() }); return B(`Hecho 👍 En cuanto llegue *${p?.nombre}* te escribo por aquí y, si quieres, te lo aparto.`, [['m_cat', 'Ver otros productos']]); }
      if (id.startsWith('can_')) { const x = E.pedidos.find((q) => q.id === id.slice(4) && q.estado === 'apartado'); if (x) { x.estado = 'anulado'; prod(x.producto).apartado -= x.cant; E.mov.unshift({ ts: Date.now(), txt: `WhatsApp · ${x.nombre} anula el pedido ${x.id}` }); } return B(x ? `Anulado el pedido *${x.id}* ✅ El producto vuelve a estar disponible.` : 'Ese pedido ya no está apartado.'); }
      return menu();
    }
    const t = norm(entrada.texto);
    if (!t) return menu();
    if (/^(hola|buenas|buenos dias|buenas tardes|hey|menu|empezar)\b/.test(t) && t.split(' ').length <= 3) return menu();
    const faq = C.faqs.find((f) => f.claves.some((k) => new RegExp(`\\b${norm(k)}\\b`).test(t)));
    if (faq && (!buscar(t) || !/\b(cuanto|precio|vale|cuesta|apart|reserv|quiero|teneis|hay|queda|guarda)/.test(t))) { if (faq.humano) aviso('humano', `${nombreDe(tel)}: «${entrada.texto}»`, tel); return B(faq.texto, faq.humano ? [] : [['m_cat', 'Ver productos']]); }
    if (/\b(mis pedidos|mi pedido|que tengo apartado|lo que aparte)\b/.test(t)) return misPedidos(tel);
    if (/\b(anula|cancela|ya no lo quiero|no voy a ir)\b/.test(t)) { const x = E.pedidos.find((q) => q.tel === tel && q.estado === 'apartado'); return x ? responder(tel, { id: `can_${x.id}` }) : B('No tienes nada apartado 🙂'); }
    if (/\b(horario|abris|abierto|cerrais|direccion|donde estais|ubicacion)\b/.test(t)) return B(C.info);
    if (/\b(hablar con|una persona|alguien de la tienda|dependiente)\b/.test(t)) return responder(tel, { id: 'm_humano' });
    const cant = Number((t.match(/\b(\d{1,2})\s*(?:unidades|uds?|botes|cajas|de)?\b/) || [])[1]) || 1;
    const p = buscar(t);
    const quiere = /\b(apartame|apartamelo|apartarme|reservame|reservamelo|guardame|guardamelo|me lo quedo|lo quiero|quiero|me llevo|pasare|paso a por)\b/.test(t);
    if (p) { s.cant = cant; return quiere ? apartar(tel, p, cant) : fichaProd(p); }
    const et = conEtiqueta(t); const cat = categoriaDe(t);
    if (et) { const l = E.productos.filter((x) => (x.tags || []).includes(et.id)); return B(`*${et.nombre}*\n${l.map(lineaProd).join('\n') || 'Ahora mismo no tenemos.'}\n\nDime cuál y te lo aparto.`); }
    if (cat) return catalogo(cat);
    if (/\b(que teneis|catalogo|productos|precios|que vendeis|cuanto)\b/.test(t)) return catalogo();
    aviso('noentiendo', `${nombreDe(tel)}: «${entrada.texto}»`, tel);
    return B('Eso no lo sé contestar por aquí 🙏 Se lo paso a la tienda y te responden por este chat.', [['m_cat', 'Ver productos'], ['m_humano', 'Hablar con la tienda']]);
  }
  function recibir(tel, entrada, titulo) {
    chat(tel).push({ dir: 'in', txt: titulo || entrada.texto, ts: Date.now() });
    const r = responder(tel, entrada);
    chat(tel).push({ dir: 'out', txt: r.texto, botones: r.botones, ts: Date.now() });
    guardar(); pintar();
  }

  // ---------------------------------------------------------------- acciones del panel
  function llegaMercancia(p, n) {
    p.stock += n; p.llega = '';
    E.mov.unshift({ ts: Date.now(), txt: `Entrada de mercancía: +${n} × ${p.nombre} (stock ${p.stock})` });
    const esperando = E.espera.filter((e) => e.producto === p.id);
    for (const e of esperando) chat(e.tel).push({ dir: 'out', ts: Date.now(), txt: `🎉 ¡Ya ha llegado *${p.nombre}*! Hay stock en tienda (${euro(p.precio)}). ¿Te lo aparto?`, botones: [[`ap_${p.id}`, 'Apártamelo']] });
    E.espera = E.espera.filter((e) => e.producto !== p.id);
    toast(esperando.length ? `+${n} ${p.nombre}. Avisados por WhatsApp: ${esperando.map((e) => e.nombre).join(', ')}` : `+${n} ${p.nombre} en stock`);
  }
  function accion(a, d) {
    if (a === 'mas' || a === 'menos') { const p = prod(d.id); const n = a === 'mas' ? 1 : -1; if (p.stock + n < (p.apartado || 0)) return toast('No puede bajar de lo que está apartado'); p.stock += n; E.mov.unshift({ ts: Date.now(), txt: `Ajuste de stock: ${n > 0 ? '+' : ''}${n} ${p.nombre} (recuento)` }); }
    if (a === 'llega') { const p = prod(d.id); const n = Number(prompt(`¿Cuántas unidades de ${p.nombre} han llegado?`, String(p.reponer || 12))); if (n > 0) llegaMercancia(p, n); }
    if (a === 'recogido' || a === 'anular') {
      const x = E.pedidos.find((q) => q.id === d.id); if (!x || x.estado !== 'apartado') return; const p = prod(x.producto);
      p.apartado -= x.cant;
      if (a === 'recogido') { p.stock -= x.cant; E.ventas.unshift({ producto: p.id, cant: x.cant, ts: Date.now() }); x.estado = 'recogido'; E.mov.unshift({ ts: Date.now(), txt: `Venta: ${x.nombre} recoge ${x.cant} × ${p.nombre} (${x.id})` }); }
      else { x.estado = 'anulado'; E.mov.unshift({ ts: Date.now(), txt: `Pedido ${x.id} anulado desde el panel` }); chat(x.tel).push({ dir: 'out', ts: Date.now(), txt: `Hola ${x.nombre}, hemos anulado tu pedido *${x.id}* (${p.nombre}) porque ha pasado el plazo para recogerlo. Si aún lo quieres, dímelo y te lo vuelvo a apartar 🙂` }); }
    }
    if (a === 'venta') { const p = prod(d.id); if (!libres(p)) return toast('No hay unidades libres'); p.stock -= 1; E.ventas.unshift({ producto: p.id, cant: 1, ts: Date.now() }); E.mov.unshift({ ts: Date.now(), txt: `Venta en mostrador: 1 × ${p.nombre}` }); if (libres(p) <= p.minimo) aviso('stock', `${p.nombre}: quedan ${libres(p)} libres (mínimo ${p.minimo}).`); }
    if (a === 'hecho') { const v = E.avisos.find((x) => x.id === d.id); if (v) v.hecho = true; }
    if (a === 'cliente') { E.cliente = d.tel; }
    if (a === 'reiniciar') { if (!confirm('¿Volver a los datos de ejemplo?')) return; E = inicial(); }
    guardar(); pintar();
  }

  // ---------------------------------------------------------------- pintar
  let pest = 'hoy';
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('ver'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('ver'), 3500); }
  function pintarChat() {
    $('clientes').innerHTML = CLIENTES.map((c) => `<button class="cli ${c.tel === E.cliente ? 'sel' : ''}" data-a="cliente" data-tel="${c.tel}"><i>${esc(c.nombre[0])}</i>${esc(c.nombre)}${(E.chats[c.tel] || []).some((m) => m.dir === 'out' && m.ts > Date.now() - 4000) ? '<em></em>' : ''}</button>`).join('');
    const l = chat(E.cliente);
    $('chat').innerHTML = l.length ? l.map((m, i) => `<div class="m ${m.dir}"><div class="b">${fmt(m.txt)}<span class="h">${hora(m.ts)}</span></div>${m.botones?.length && i === l.length - 1 ? `<div class="bts">${m.botones.map(([id, tt]) => `<button data-bot="${esc(id)}">${esc(tt)}</button>`).join('')}</div>` : ''}</div>`).join('')
      : `<div class="vacio-c">Escribe como si fueras ${esc(nombreDe(E.cliente))}, o prueba:<div class="sugs">${C.sugerencias.map((s) => `<button data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`;
    $('chat').scrollTop = 1e9;
  }
  const estadoStock = (p) => (libres(p) === 0 ? ['agotado', 'Agotado'] : libres(p) <= p.minimo ? ['bajo', 'Bajo mínimo'] : ['ok', 'Bien']);
  function vista() {
    const bajo = E.productos.filter((p) => libres(p) <= p.minimo);
    const apart = E.pedidos.filter((x) => x.estado === 'apartado');
    const hoy0 = new Date(); hoy0.setHours(0, 0, 0, 0);
    const vHoy = E.ventas.filter((v) => v.ts >= hoy0.getTime());
    const caja = vHoy.reduce((t, v) => t + (prod(v.producto)?.precio || 0) * v.cant, 0);
    const valor = E.productos.reduce((t, p) => t + p.stock * (p.coste || p.precio * 0.6), 0);
    const avisos = E.avisos.filter((a) => !a.hecho);
    if (pest === 'hoy') return `
      <div class="kpis">
        <div class="kpi"><b>${apart.length}</b><span>Pedidos para recoger</span></div>
        <div class="kpi ${bajo.length ? 'mal' : ''}"><b>${bajo.length}</b><span>Productos bajo mínimo</span></div>
        <div class="kpi"><b>${euro(caja)}</b><span>Vendido hoy</span></div>
        <div class="kpi"><b>${E.espera.length}</b><span>Clientes esperando producto</span></div>
      </div>
      <h3>Para hacer ahora</h3>
      ${avisos.length ? avisos.slice(0, 8).map((a) => `<div class="tarea ${a.tipo}"><div><b>${{ stock: 'Reponer', humano: 'Quiere hablar con vosotros', noentiendo: 'El bot no supo contestar' }[a.tipo]}</b><p>${esc(a.txt)}</p></div><div class="acc">${a.tel ? `<button data-a="cliente" data-tel="${a.tel}">Ver chat</button>` : ''}<button data-a="hecho" data-id="${a.id}">Hecho</button></div></div>`).join('') : '<div class="vacio">Nada pendiente. Aquí aparecen los productos que hay que reponer y quien pide hablar con vosotros.</div>'}
      <h3>Bajo mínimo</h3>
      ${bajo.length ? `<div class="lista">${bajo.map((p) => `<div class="fila-s"><span><b>${esc(p.nombre)}</b><small>${libres(p)} libres · mínimo ${p.minimo}${E.espera.some((e) => e.producto === p.id) ? ` · ${E.espera.filter((e) => e.producto === p.id).length} esperando` : ''}</small></span><button class="p" data-a="llega" data-id="${p.id}">Ha llegado</button></div>`).join('')}</div>` : '<div class="vacio">Todo por encima del mínimo.</div>'}`;
    if (pest === 'stock') return `
      <p class="intro">El stock que ve el bot. «Apartado» son unidades guardadas para pedidos de WhatsApp; «Libres» es lo que se puede vender o apartar. Valor del inventario (a coste): <b>${euro(valor)}</b>.</p>
      <table><thead><tr><th>Producto</th><th class="n">Precio</th><th class="n">Stock</th><th class="n">Apart.</th><th class="n">Libres</th><th>Estado</th><th></th></tr></thead><tbody>
      ${E.productos.map((p) => { const [c, tx] = estadoStock(p); const pct = Math.min(100, (libres(p) / Math.max(p.minimo * 3, 1)) * 100); return `<tr><td><b>${esc(p.nombre)}</b><small>${esc(C.categorias.find((c2) => c2.id === p.cat)?.nombre || '')}</small></td><td class="n">${euro(p.precio)}</td><td class="n">${p.stock}</td><td class="n">${p.apartado || 0}</td><td class="n"><b>${libres(p)}</b><div class="medidor ${c}"><i style="width:${pct}%"></i></div></td><td><span class="pill ${c}">${tx}</span></td><td class="acc"><button title="Vendido en mostrador" data-a="venta" data-id="${p.id}">Venta</button><button title="Recuento: una menos" data-a="menos" data-id="${p.id}">−</button><button title="Recuento: una más" data-a="mas" data-id="${p.id}">+</button><button class="p" data-a="llega" data-id="${p.id}">Ha llegado</button></td></tr>`; }).join('')}
      </tbody></table>`;
    if (pest === 'pedidos') return `
      <p class="intro">Lo que los clientes apartan por WhatsApp. Al recogerlo, «Recogido» lo cuenta como venta y lo quita del stock; «Anular» lo devuelve a libres y avisa al cliente.</p>
      ${E.pedidos.length ? `<table><thead><tr><th>Pedido</th><th>Cliente</th><th>Producto</th><th class="n">Importe</th><th>Estado</th><th></th></tr></thead><tbody>${E.pedidos.map((x) => { const p = prod(x.producto); return `<tr class="${x.estado}"><td><b>${x.id}</b><small>${hora(x.ts)}</small></td><td>${esc(x.nombre)}</td><td>${x.cant} × ${esc(p?.nombre)}</td><td class="n">${euro((p?.precio || 0) * x.cant)}</td><td><span class="pill ${x.estado === 'apartado' ? 'bajo' : x.estado === 'recogido' ? 'ok' : ''}">${{ apartado: 'Para recoger', recogido: 'Recogido', anulado: 'Anulado' }[x.estado]}</span></td><td class="acc">${x.estado === 'apartado' ? `<button class="p" data-a="recogido" data-id="${x.id}">Recogido</button><button data-a="anular" data-id="${x.id}">Anular</button>` : ''}</td></tr>`; }).join('')}</tbody></table>` : '<div class="vacio">Aún no hay pedidos.</div>'}
      <h3>Esperando que llegue un producto</h3>
      ${E.espera.length ? `<div class="lista">${E.espera.map((e) => `<div class="fila-s"><span><b>${esc(e.nombre)}</b><small>${esc(prod(e.producto)?.nombre)}</small></span><span class="sec">se le avisa solo al pulsar «Ha llegado»</span></div>`).join('')}</div>` : '<div class="vacio">Nadie esperando.</div>'}`;
    if (pest === 'mov') return `<p class="intro">Todo lo que cambia el stock, con su hora: lo que aparta el bot, las ventas, las entradas y los recuentos.</p><div class="lista">${E.mov.slice(0, 60).map((m) => `<div class="fila-s"><span class="sec">${hora(m.ts)}</span><span>${esc(m.txt)}</span></div>`).join('')}</div>`;
    return '';
  }
  function pintar() {
    pintarChat();
    const n = { hoy: E.avisos.filter((a) => !a.hecho).length, pedidos: E.pedidos.filter((x) => x.estado === 'apartado').length, stock: E.productos.filter((p) => libres(p) <= p.minimo).length };
    $('pest').innerHTML = [['hoy', 'Hoy'], ['stock', 'Stock'], ['pedidos', 'Pedidos'], ['mov', 'Movimientos']].map(([k, t]) => `<button class="${k === pest ? 'sel' : ''}" aria-pressed="${k === pest}" data-p="${k}">${t}${n[k] ? `<span class="n${k === 'stock' ? ' mal' : ''}">${n[k]}</span>` : ''}</button>`).join('');
    $('cont').innerHTML = vista();
  }

  // ---------------------------------------------------------------- arranque
  document.title = `${C.nombre} · demo de WhatsApp con stock`;
  document.documentElement.style.setProperty('--c', C.color); document.documentElement.style.setProperty('--c2', C.color2);
  $('nombre').textContent = C.nombre; $('sub').textContent = C.sub; $('chatNombre').textContent = C.nombre; $('logo').textContent = C.icono; $('logo2').textContent = C.icono;
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.p) { pest = b.dataset.p; pintar(); return; }
    if (b.dataset.bot) { recibir(E.cliente, { id: b.dataset.bot }, b.textContent); return; }
    if (b.dataset.sug) { recibir(E.cliente, { texto: b.dataset.sug }); return; }
    if (b.dataset.a) accion(b.dataset.a, b.dataset);
  });
  $('form').addEventListener('submit', (ev) => { ev.preventDefault(); const t = $('texto').value.trim(); if (!t) return; $('texto').value = ''; recibir(E.cliente, { texto: t }); });
  pintar();
})();
