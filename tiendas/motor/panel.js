/* Panel de la tienda: lo de hoy, pedidos, stock, atención y estadísticas. Lee el mismo estado que la tienda:
   un pedido hecho en la web (en otra pestaña) aparece aquí al momento, con el stock ya descontado. */
(() => {
  const { C, esc, euro, hora, fechaCorta, fmt, DIA, PAGOS, ESTADOS, prodCfg, stock, estadoStock, estadoPedido, entrada, ajuste, responderDesdePanel, alCambiar, imagen, nombrePago, nombreEstado, faltaElegir, porCobrar } = window.TO;
  const E = () => window.TO.E();
  const $ = (id) => document.getElementById(id);
  const SINWA = !!window.TIENDA.contactoWhatsapp;
  let pest = new URLSearchParams(location.hash.slice(1)).get('p') || 'hoy'; if (pest === 'stock' && window.ADMIN) pest = 'productos'; if (pest === 'seguridad') pest = 'mov'; let fStock = 'todos'; let qStock = ''; let fPed = 'abiertos'; let fOri = ''; let qPed = ''; let fLog = 'todo'; let rLog = '7'; let qLog = '';
  const ICO = {"planes":"<svg class=\"t-ico\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11\"/></svg>","usuarios":"<svg class=\"t-ico\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5\"/><path d=\"M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.4 3.5 5.2\"/></svg>","hoy":"<svg class=\"t-ico\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 10h18M8 3v4M16 3v4\"/></svg>","pedidos":"<svg class=\"t-ico\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 8l9-5 9 5v8l-9 5-9-5z\"/><path d=\"M3 8l9 5 9-5M12 13v8\"/></svg>","productos":"<svg class=\"t-ico\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 12V4h8l10 10-8 8z\"/><circle cx=\"7.500\" cy=\"8.500\" r=\"1.500\"/></svg>","stock":"<svg class=\"t-ico\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 3l9 5-9 5-9-5z\"/><path d=\"M3 13l9 5 9-5M3 17.500l9 5 9-5\" opacity=\".65\"/></svg>","atencion":"<svg class=\"t-ico\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 5h16v11H9l-5 4z\"/><path d=\"M8 9h8M8 12.500h5\"/></svg>","cifras":"<svg class=\"t-ico\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 20V10M10 20V4M16 20v-7M21 20H3\"/></svg>","mov":"<svg class=\"t-ico\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M8 6h13M8 12h13M8 18h13M3.500 6h.01M3.500 12h.01M3.500 18h.01\"/></svg>","seguridad":"<svg class=\"t-ico\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z\"/><path d=\"M9 12l2.500 2.500L15.500 10\"/></svg>"};
  // cada sección con su color, para saber de un vistazo dónde estás
  const DESC = { hoy: 'Lo que hay que hacer hoy, de un vistazo.', pedidos: 'Cada pedido con su estado. Avanza con el botón azul. El cliente solo recibe el correo de «Pedido realizado».', planes: 'Las rutinas y dietas que han contratado tus clientes.', productos: 'Lo que cambies aquí sale al momento en la tienda.', ofertas: 'Rebajas y códigos de descuento.', stock: 'Lo que queda de cada producto.', usuarios: 'Tus clientes con cuenta, el programa de puntos y el boletín de ofertas.', cifras: 'Cuánto vendes, qué se vende más y cómo pagan.', mov: 'Todo lo que pasa en la tienda, con su hora y quién lo hizo.', atencion: 'Las conversaciones del asistente que necesitan una persona.' };
  // «¿Cómo se usa?» de cada sección: los pasos concretos, para quien entra por primera vez
  const GUIA = {
    hoy: ['Arriba ves lo vendido hoy y lo que está pendiente.', '«Para hacer ahora» son los pedidos que esperan algo de ti: pulsa el botón azul de cada uno.', '«Reponer» son los productos bajo su mínimo. Cuando llegue mercancía, pulsa «Ha llegado» y escribe cuántas unidades: a quien esperaba se le avisa por correo.'],
    pedidos: ['Cuando entra un pedido, aparece en «Por preparar» (o en «Por cobrar» si es una transferencia: pulsa «Pago recibido» cuando veas el ingreso).', 'Monta la caja y pulsa «Marcar preparado». Con «Imprimir» sacas la hoja para meterla dentro.', 'Al dárselo a MRW, pulsa «Entregado a MRW» y escribe el número de seguimiento si lo tienes. Si lo recogen en tienda, «Listo para recoger».', 'Al final, «Entregado» o «Recogido». Estos pasos son solo para la tienda: si lo recogen, avisa tú al cliente.', '«Anular» devuelve las unidades al stock y avisa al cliente; si ya había pagado, hay que devolverle el dinero.', '¿Te has equivocado? Abre «Resumen de la compra»: ahí puedes volver un paso atrás o cambiar el número de seguimiento.'],
    planes: ['Cuando alguien paga una rutina o una dieta, aparece aquí.', 'Escríbele (el botón de WhatsApp lleva ya el primer mensaje) y acordad objetivo, nivel y días.', 'Cuando se lo mandes, marca «Plan entregado».'],
    productos: ['Pulsa «Editar» para cambiar el precio, la foto, la descripción o cualquier otro dato. «+ Nuevo producto» crea uno.', 'Sabores y tallas: dentro de «Editar», en «Sabores, tallas o formatos». Cada uno puede tener su foto, su información y marcarse como no disponible.', 'Las unidades se cambian con − y + o escribiendo el número. Si llega una caja, «Ha llegado» las suma por ti. «Visible» lo quita de la tienda sin borrarlo.', 'Para borrarlo del todo, «Editar» y «Eliminar».'],
    ofertas: ['«Rebajar un grupo» baja el precio de una categoría o una marca entera, y se puede deshacer.', '«Códigos de descuento» son los que el cliente escribe en el carrito: puedes poner fecha de fin, usos máximos y pedido mínimo.', 'Abajo ves todo lo que está rebajado ahora mismo.'],
    stock: ['Cambia las unidades con − y + o escribiendo el número.'],
    usuarios: ['Los clientes aparecen solos cuando se crean la cuenta en la tienda. Pulsa «Ver» para abrir su ficha, con sus pedidos y sus datos.', '«Programa de puntos»: cuántos puntos da cada euro y qué premios se pueden canjear. Pulsa «Guardar programa» al terminar.', '«Boletín de ofertas»: copia el texto y los correos de quien aceptó recibir ofertas, y envíalo desde tu correo en copia oculta (CCO).'],
    cifras: ['La gráfica son las ventas de cada día de las dos últimas semanas (hoy, más claro).', 'Abajo, lo que más se vende, cuánto se vende de cada categoría y cómo paga la gente.'],
    mov: ['Cada cambio queda apuntado con su hora y quién lo hizo.', 'Filtra por tipo (pedidos, stock, cupones…) o busca un pedido, un producto o un cliente.'],
  };
  // Notas: un bloc compartido por el equipo en el portal (lo pidió AJ7); se guardan en el estado de la tienda y el servidor no se las da a los clientes
  ICO.ofertas = '<svg class="t-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18 18 6"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>';
  ICO.notas = '<svg class="t-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8.5 11h7M8.5 15h7M8.5 19h4"/></svg>';
  DESC.notas = 'Apuntes del equipo: recados, llamadas pendientes, encargos. Solo los ve quien entra al portal.';
  GUIA.notas = ['Escribe la nota y pulsa «Guardar nota» (o Ctrl + Enter). La ve todo el equipo al momento.', 'Cuando esté resuelta, pulsa «Hecha»: pasa a «Hechas» y deja de contar como pendiente.', '«Fijar arriba» deja una nota importante siempre la primera.', 'Los clientes nunca ven estas notas.'];
  const guiaAb = {}; document.addEventListener('toggle', (e) => { if (e.target.classList?.contains('guia')) guiaAb[pest] = e.target.open; }, true); // la guía sigue abierta aunque el panel se repinte
  const TIT = { hoy: 'Hoy', pedidos: 'Pedidos', productos: 'Productos', stock: 'Stock', atencion: 'Atención al cliente', usuarios: 'Usuarios', planes: 'Planes personalizados', cifras: 'Estadísticas', mov: 'Actividad', ofertas: 'Ofertas y códigos', notas: 'Notas' };
  const ILU = (n) => ((C.ilus || []).includes(n) && C.icoBase ? `<img class="vac-ilu" src="${C.icoBase.replace('/i/', '/guia/')}${n}.webp" alt="" loading="lazy">` : ''); // ilustraciones 3D de los estados vacíos
  const IC = (n) => (C.icoBase ? `<i class="ico ic-${n}" style="--ico:url(${C.icoBase}${n}.png)" aria-hidden="true"></i>` : ''); // iconos de silueta (encargo 04)
  // diálogo propio (en vez de las ventanas del navegador): pregunta de sí/no o petición de un número, con atajos
  function pide({ titulo, texto = '', campo = false, valor = '', largo = 40, rapidos = [], ok = 'Aceptar', peligro = false, ayuda = '' }) {
    return new Promise((res) => {
      document.getElementById('pideDlg')?.remove(); const d = document.createElement('dialog'); d.id = 'pideDlg'; d.className = 'pide';
      d.innerHTML = `<form method="dialog"><h3>${esc(titulo)}</h3>${texto ? `<p>${esc(texto)}</p>` : ''}${campo === 'texto' ? `<input class="pide-t" type="text" maxlength="${largo}" value="${esc(String(valor))}" autocomplete="off" placeholder="${esc(ayuda)}" aria-label="${esc(ayuda || titulo)}">` : campo ? `<div class="pide-c"><button type="button" data-pm="-1" aria-label="Una menos">−</button><input type="number" min="1" step="1" inputmode="numeric" value="${esc(String(valor))}" aria-label="${esc(titulo)}"><button type="button" data-pm="1" aria-label="Una más">+</button></div>${rapidos.length ? `<div class="pide-r">${rapidos.map((n) => `<button type="button" data-pv="${n}">${n}</button>`).join('')}</div>` : ''}` : ''}<div class="pide-b"><button type="button" data-px>Cancelar</button><button type="submit" class="${peligro ? 'peligro' : 'p'}">${esc(ok)}</button></div></form>`;
      document.body.append(d); const inp = d.querySelector('input'); let hecho = false; const fin = (v) => { if (hecho) return; hecho = true; d.close(); d.remove(); res(v); };
      d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (e.target === d || b?.hasAttribute('data-px')) return fin(null); if (b?.dataset.pv) { inp.value = b.dataset.pv; inp.focus(); } if (b?.dataset.pm) { inp.value = Math.max(1, (Number(inp.value) || 0) + Number(b.dataset.pm)); } });
      d.addEventListener('cancel', (e) => { e.preventDefault(); fin(null); });
      d.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); fin(campo === 'texto' ? inp.value.trim() : campo ? Number(inp.value) : true); });
      d.showModal(); (inp || d.querySelector('[type=submit]')).focus(); inp?.select();
    });
  }
  window.PIDE = pide;
  // «Volver a los datos de ejemplo» solo existe en la demostración (sin servidor) o en el servidor de pruebas: nunca en una tienda con datos reales
  let srvPrueba = false; window.TO.modoPrueba?.().then((v) => { srvPrueba = !!v; }); const demoVale = () => !window.TO.servidor?.().api || srvPrueba;
  const toast = (t, deshacer) => { const el = $('toast'); el.textContent = t; if (deshacer) { const b = document.createElement('button'); b.type = 'button'; b.className = 'deshaz'; b.textContent = 'Deshacer'; b.addEventListener('click', () => { el.classList.remove('ver'); deshacer(); }, { once: true }); el.append(b); } el.classList.add('ver'); clearTimeout(toast.t); toast.t = setTimeout(() => { el.classList.remove('ver'); el.querySelector('button')?.remove(); }, deshacer ? 9000 : 4000); };
  // de quién es cada pedido: con seis botones iguales («Marcar preparado») y solo un número, es fácil tocar el del vecino
  const deQuien = (p) => `${p.id}, ${nomCli(p.cliente)}`;
  const abiertos = () => E().pedidos.filter((p) => !['entregado', 'anulado'].includes(p.estado));
  const SIG = { pendiente: ['pagado', 'Pago recibido'], pagado: ['preparado', 'Marcar preparado'], preparado: [null, ''], enviado: ['entregado', 'Marcar entregado'], listo: ['entregado', 'Marcar recogido'] }; /* el botón dice la acción, no el estado */
  const hoy0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
  // confidencialidad: el invitado no ve nombres completos; los datos borrados por RGPD no se enseñan
  const nomCli = (c) => (c.bloqueado ? 'Datos borrados (RGPD)' : window.ACCESO?.revisor?.() ? 'Cliente' : window.ACCESO?.invitado() ? String(c.nombre).split(' ').map((w) => `${w[0]}•••`).join(' ') : c.nombre);
  const ventas = (p) => p.estado !== 'anulado' && p.estado !== 'pendiente';

  // ---- registro (Logs): pedidos, estados, stock, cupones, catálogo y chats, agrupado por días
  const TLOG = { pedido: ['Pedido', 'var(--suave)'], estado: ['Estado', 'var(--suave)'], stock: ['Stock', 'var(--suave)'], cupon: ['Cupón', 'var(--suave)'], producto: ['Catálogo', 'var(--suave)'], precio: ['Precios', 'var(--suave)'], chat: ['Chat', 'var(--suave)'], cuenta: ['Cuentas', 'var(--suave)'], pago: ['Pago', 'var(--suave)'], otro: ['Otros', 'var(--suave)'] };
  const tipoMov = (m) => m.tipo || (/^Pedido \S+:/.test(m.txt) ? 'estado' : /^(Pedido web|Pedido app|WhatsApp) /.test(m.txt) ? 'pedido' : /stock|mercanc|Inventario|Venta /i.test(m.txt) ? 'stock' : /Cupón/.test(m.txt) ? 'cupon' : /Rebaja/.test(m.txt) ? 'precio' : /Producto/.test(m.txt) ? 'producto' : /Asistente|chat/i.test(m.txt) ? 'chat' : /^Portal:|Cuenta nueva|Contraseña|Inicio de sesión|Copia de seguridad/i.test(m.txt) ? 'cuenta' : 'otro');
  function eventos() {
    const S = E(); const l = S.mov.map((m) => ({ ...m, tipo: tipoMov(m) }));
    const conLog = new Set(l.filter((m) => m.tipo === 'pedido' && m.pedido).map((m) => m.pedido));
    for (const p of S.pedidos) if (!conLog.has(p.id)) l.push({ ts: p.ts, tipo: 'pedido', pedido: p.id, importe: p.total, txt: `${p.origen === 'web' ? 'Pedido web' : p.origen === 'app' ? 'Pedido app' : 'WhatsApp'} ${p.id} · ${nomCli(p.cliente)} · ${p.lineas.map((x) => `${x.cant} × ${prodCfg(x.id)?.nombre || x.id}`).join(', ')}` });
    return l.sort((a, b) => b.ts - a.ts);
  }
  const diaDe = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const nomDia = (t) => { const h = diaDe(Date.now()); return t === h ? 'Hoy' : t === h - 864e5 ? 'Ayer' : new Date(t).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' }); };
  function resumenDia(dia) {
    const S = E(); const ps = S.pedidos.filter((p) => diaDe(p.ts) === dia && ventas(p)); // sin los anulados ni las transferencias que no han llegado
    const uds = ps.reduce((t, p) => t + p.lineas.reduce((u, x) => u + x.cant, 0), 0);
    return { n: ps.length, euros: ps.reduce((t, p) => t + p.total, 0), falta: ps.filter(porCobrar).reduce((t, p) => t + p.total, 0), uds, cup: ps.filter((p) => p.cupon).length };
  }
  function filaLog(m) {
    const [t, c] = TLOG[m.tipo] || TLOG.otro;
    const der = m.tipo === 'stock' && m.delta != null ? `<span class="lg-d ${m.delta < 0 ? 'neg' : 'pos'}">${m.delta > 0 ? '+' : ''}${m.delta}${m.stock != null ? ` <small>→ ${m.stock}</small>` : ''}</span>` : m.importe != null ? `<span class="lg-d ${m.importe < 0 ? 'neg' : 'pos'}">${m.importe > 0 ? '+' : ''}${euro(m.importe)}</span>` : '';
    return `<li class="lg" style="--c:${c}"><time>${hora(m.ts)}</time><span class="lg-t">${t}</span><span class="lg-x">${esc(m.txt)}${m.pedido ? ` <button class="enlace" data-verped="${esc(m.pedido)}">ver ${esc(m.pedido)}</button>` : ''}${m.quien ? `<small> · ${esc(m.quien)}</small>` : ''}</span>${der}</li>`;
  }
  function vistaLogs() {
    const q = window.TO.norm(qLog); const desde = rLog === 'hoy' ? diaDe(Date.now()) : rLog === '7' ? diaDe(Date.now()) - 6 * 864e5 : 0;
    const todos = eventos().filter((m) => m.ts >= desde);
    const n = (k) => todos.filter((m) => m.tipo === k || (k === 'producto' && m.tipo === 'precio')).length;
    const l = todos.filter((m) => (fLog === 'todo' || m.tipo === fLog || (fLog === 'producto' && m.tipo === 'precio')) && (!q || window.TO.norm(`${m.txt} ${m.pedido || ''} ${m.quien || ''}`).includes(q))).slice(0, 400);
    const hoy = resumenDia(diaDe(Date.now())); const sem = [...Array(7)].map((_, i) => resumenDia(diaDe(Date.now()) - i * 864e5));
    const dias = []; for (const m of l) { const d = diaDe(m.ts); let g = dias.at(-1); if (!g || g.d !== d) dias.push(g = { d, l: [] }); g.l.push(m); }
    return `<div class="kpis">
        <div class="kpi"><b>${euro(hoy.euros)}</b><span>Ventas de hoy · ${hoy.n} ${hoy.n === 1 ? 'pedido' : 'pedidos'} · ${euro(hoy.euros / 1.21)} sin IVA${hoy.falta ? ` · ${euro(hoy.falta)} se cobran al entregar` : ''}</span></div>
        <div class="kpi"><b>${euro(sem.reduce((t, x) => t + x.euros, 0))}</b><span>Últimos 7 días · ${sem.reduce((t, x) => t + x.n, 0)} pedidos · ${euro(sem.reduce((t, x) => t + x.euros, 0) / 1.21)} sin IVA</span></div>
        <div class="kpi"><b>${hoy.uds}</b><span>Unidades vendidas hoy</span></div>
        <div class="kpi"><b>${todos.filter((m) => m.tipo === 'stock').length}</b><span>Movimientos de stock (${rLog === 'hoy' ? 'hoy' : rLog === '7' ? '7 días' : 'total'})</span></div></div>
      <div class="filtros"><input class="buscar" id="qLog" placeholder="Buscar en la actividad…" value="${esc(qLog)}" aria-label="Buscar en el registro">
        ${[['hoy', 'Hoy'], ['7', '7 días'], ['todo', 'Todo']].map(([k, t]) => `<button class="chip ${rLog === k ? 'sel' : ''}" data-rlog="${k}">${t}</button>`).join('')}</div>
      <div class="filtros lg-f">${[['todo', `Todo (${todos.length})`], ['pedido', `Pedidos (${n('pedido')})`], ['estado', `Estados (${n('estado')})`], ...(n('pago') ? [['pago', `Pagos (${n('pago')})`]] : []), ['stock', `Stock (${n('stock')})`], ['cupon', `Cupones (${n('cupon')})`], ['producto', `Catálogo y precios (${n('producto')})`], ['chat', `Chats (${n('chat')})`], ['cuenta', `Cuentas (${n('cuenta')})`]].map(([k, t]) => `<button class="chip ${fLog === k ? 'sel' : ''}" data-flog="${k}" style="--c:${(TLOG[k] || ['', 'var(--marca)'])[1]}">${t}</button>`).join('')}</div>
      ${dias.length ? dias.map((g) => { const r = resumenDia(g.d); return `<section class="lg-dia"><header><b>${nomDia(g.d)}</b><span>${r.n} ${r.n === 1 ? 'pedido' : 'pedidos'} · <b>${euro(r.euros)}</b> (${euro(r.euros / 1.21)} sin IVA) · ${r.uds} uds vendidas${r.cup ? ` · ${r.cup} con cupón` : ''}</span></header><ol>${g.l.map(filaLog).join('')}</ol></section>`; }).join('') : '<div class="vacio">No hay registros con ese filtro.</div>'}`;
  }
  function historialPedido(id) { return eventos().filter((m) => m.pedido === id && m.tipo !== 'cupon').sort((a, b) => a.ts - b.ts); }
  const pagoTx = (p) => nombrePago(typeof p === 'object' && p ? p : { pago: p });
  const cobraTx = (p) => `Se cobra al ${p.envio === 'tienda' ? 'recogerlo' : 'entregar'}: ${euro(p.total)}`;
  // el cliente ha desistido (14 días): que se vea en el pedido antes de prepararlo o enviarlo
  const desisteTx = (p) => { const f = fechaCorta(p.desiste.ts); const parte = p.desiste.productos ? ` Devuelve: ${p.desiste.productos}.` : ''; const tarde = p.desiste.fueraDePlazo ? ' Han pasado más de 14 días desde la entrega: revisadlo.' : ''; return p.estado === 'anulado' ? `Desistió el ${f} (${p.desiste.ref}).` : `Desistió el ${f} (${p.desiste.ref}).${parte} ${['enviado', 'entregado'].includes(p.estado) ? `Decidle cómo devolverlo y devolved lo pagado antes del ${fechaCorta(p.desiste.ts + 14 * DIA)}.` : `No lo ${p.envio === 'tienda' ? 'entreguéis' : 'enviéis'}: anuladlo y devolved lo que haya pagado antes del ${fechaCorta(p.desiste.ts + 14 * DIA)}.`}${tarde}`; };
  // ¿han salido los correos del pedido? (lo apunta el servidor; en la demostración no hay correos)
  const CORREO = { pendiente: 'en camino', enviado: 'enviado', copia: 'sin enviar (falta conectar el correo de la tienda)', falla: 'aún no ha salido, se reintenta solo', no: 'no se ha podido entregar', tope: 'sin enviar (tope diario a ese correo)', cupo: 'sale mañana (hoy ya se han mandado todos los que deja el servicio de correo)', sobra: 'ya no hacía falta', 'sin-direccion': 'sin enviar (falta la dirección de la tienda)' };
  const correoMal = (p) => ['falla', 'no', 'copia', 'tope', 'sin-direccion'].some((k) => p.correo?.equipo === k || p.correo?.cliente === k || Object.values(p.correo?.estados || {}).includes(k));
  const correoTxt = (p) => (p.correo ? [`Aviso a la tienda: ${CORREO[p.correo.equipo] || '—'}`, `Confirmación al cliente: ${p.correo.cliente ? CORREO[p.correo.cliente] || '—' : 'no dejó correo'}`, ...Object.entries(p.correo.estados || {}).map(([k, v]) => `Correo de «${ESTADOS[k] || k}»: ${CORREO[v] || '—'}`)].join(' · ') : '');
  // pagos que se empezaron y no se terminaron (sin saldo, ventana cerrada…): no son pedidos, no gastan número ni stock
  let verSin = false;
  function sinTerminar() {
    const l = (E().intentos || []).filter((x) => !['sustituido'].includes(x.estado) && Date.now() - x.ts < 7 * DIA); if (!l.length) return ''; const inv = window.ACCESO?.invitado?.(); const ad = window.TIENDA_API && !inv;
    const EST = { abierto: ['Pagando ahora', 'enviado'], denegado: ['No cobrado', 'anulado'], cancelado: ['Lo dejó', 'anulado'], caducado: ['Lo dejó', 'anulado'], importe: ['Revisar en el banco', 'pendiente'], doble: ['Cobro repetido', 'pendiente'] };
    const fila = (x) => { const c = x.ped?.cliente || {}; const [t, k] = EST[x.estado] || [x.estado, 'anulado']; return `<li><div><b>${esc(nomCli(c))}</b> · ${euro(x.cent / 100)} · ${esc(pagoTx(x.metodo))}<small>${fechaCorta(x.ts)} · ${hora(x.ts)}${x.motivo ? ` · ${esc(x.motivo)}` : ''}${!inv && (c.tel || c.email) ? ` · ${esc(c.tel || c.email)}` : ''}</small><small>${(x.ped?.lineas || []).map((y) => `${y.cant} × ${esc(prodCfg(y.id)?.nombre || y.id)}`).join(', ')}${window.TIENDA_API ? ` · operación ${esc(x.num)}` : ''}</small></div><span class="pill e-${k}">${esc(t)}</span>${ad && !['doble'].includes(x.estado) ? `<button class="b2" data-a="cobrado" data-id="${esc(x.num)}" title="Solo si en el panel del banco sale cobrado">El banco sí lo cobró</button>` : ''}</li>`; };
    return `<details class="sin-fin" ${verSin ? 'open' : ''}><summary>Pagos sin terminar <span class="cuenta">${l.length}</span><small>No son pedidos: no se ha cobrado, no gastan número ni stock.</small></summary><ul>${l.slice(0, 30).map(fila).join('')}</ul><p class="nota">Se borran solos a los 7 días. Si alguien dice que pagó, busca su operación en el panel del banco antes de prepararle nada.</p></details>`;
  }
  document.addEventListener('toggle', (e) => { if (e.target.matches?.('.sin-fin')) verSin = e.target.open; }, true);
  // equivocarse de pedido o de número tiene arreglo aunque el «Deshacer» ya no esté. Cobrar y anular no: el cliente ya ha recibido un correo
  const ANTES = (p) => (p.servicio ? '' : { preparado: 'pagado', listo: 'preparado', enviado: 'preparado', entregado: p.envio === 'tienda' ? 'listo' : 'enviado' }[p.estado] || '');
  const nomPaso = (k) => ({ pagado: 'Por preparar', preparado: 'Preparados', listo: 'Listo para recoger', enviado: `Con ${C.envio.empresa}` }[k]);
  const corrigePed = (p) => { const a = ANTES(p); const sg = p.envio !== 'tienda' && !p.servicio && ['enviado', 'entregado'].includes(p.estado); const ya = p.servicio || !['pagado', 'preparado', 'listo'].includes(p.estado) ? '' : p.envio !== 'tienda' ? (p.estado === 'pagado' ? ['enviado', `Poner el número de ${C.envio.empresa} y marcar enviado`] : '') : p.estado === 'listo' ? '' : ['entregado', 'Marcar como recogido']; /* si el paquete ya salió, no hay que pasar por «preparado» para poder escribir el número */ return a || sg || ya ? `<p class="ped-corrige">${ya ? `<button class="enl-csv" data-a="estado" data-id="${p.id}" data-e="${ya[0]}">${ya[1]}</button>` : ''}${sg ? `<button class="enl-csv" data-a="sg-cambia" data-id="${p.id}">${p.seguimiento ? 'Cambiar el seguimiento' : 'Añadir el seguimiento'}</button>` : ''}${a ? `<button class="enl-csv" data-a="paso-atras" data-id="${p.id}">Volver a «${nomPaso(a)}»</button>` : ''}</p>` : ''; };
  function resumenCompra(p) {
    const sub0 = p.lineas.reduce((t, x) => t + x.precio * x.cant, 0); const iva = p.total - p.total / 1.21; const c = p.cliente || {};
    const hist = historialPedido(p.id);
    return `<details class="ped-res"><summary>Resumen de la compra</summary><div class="ped-res-c">
      <div class="res-col"><h4>Cliente</h4><p><b>${esc(nomCli(c))}</b>${c.tel ? `<br>${IC('telefono')} ${esc(window.ACCESO?.invitado() ? '••• •• •• ••' : c.tel)}` : ''}${c.email ? `<br>${IC('correo')} ${esc(c.email)}` : ''}${c.direccion || c.dir ? `<br>${IC('direccion')} ${esc(c.direccion || c.dir)}` : ''}${(E().clientes || []).some((k) => k.email && k.email === (c.email || '').toLowerCase()) ? '<br>' + IC('cuenta') + ' Cliente con cuenta' : ''}</p>
        <h4>Entrega y pago</h4><p>${p.servicio ? 'Plan personalizado: sin envío (se gestiona en «Planes»)' : p.envio === 'tienda' ? 'Recoge en tienda' : `Envío con ${C.envio.empresa}${p.seguimiento ? ` · ${esc(p.seguimiento)}` : ''}`}<br>${esc(pagoTx(p))} · ${p.estado === 'pendiente' ? 'pendiente de cobro' : porCobrar(p) ? (p.envio === 'tienda' ? 'se cobra al recogerlo' : 'se cobra al entregar') : p.estado === 'anulado' ? 'anulado' : 'cobrado'}<br>Origen: ${p.origen === 'web' ? 'tienda online' : p.origen === 'app' ? 'app' : 'WhatsApp'}${p.redsys?.num ? `<br>Operación del banco: ${esc(p.redsys.num)}${p.redsys.devoluciones?.length ? ` · devuelto ${euro(p.redsys.devoluciones.reduce((t, x) => t + x.importe, 0))}` : ''}` : ''}</p>${corrigePed(p)}${p.correo ? `<h4>Correos</h4><p>${esc(correoTxt(p)).replace(/ · /g, '<br>')}</p>` : ''}</div>
      <div class="res-col"><h4>Productos</h4><table class="res-t"><tbody>${p.lineas.map((x) => `<tr><td>${x.cant} ×</td><td>${esc(prodCfg(x.id)?.nombre || x.id)}${x.var ? `<small>${esc(x.var)}</small>` : ''}</td><td class="n">${x.regalo || x.canje ? IC('regalo') : euro(x.precio)}</td><td class="n"><b>${x.regalo ? 'Regalo' : x.canje ? 'Premio' : euro(x.precio * x.cant)}</b></td></tr>`).join('')}</tbody></table>
        <dl class="res-tot"><dt>Productos</dt><dd>${euro(sub0)}</dd>${p.cupon ? `<dt>Cupón <b class="cod">${esc(p.cupon.codigo)}</b>${p.cupon.pct ? ` (−${p.cupon.pct} %)` : ''}</dt><dd class="neg">−${euro(p.cupon.descuento)}</dd>` : ''}<dt>Envío</dt><dd>${p.gastos ? euro(p.gastos) : 'Gratis'}</dd><dt class="tot">Total</dt><dd class="tot">${euro(p.total)}</dd><dt><small>IVA incluido (21 %)</small></dt><dd><small>${euro(iva)}</small></dd></dl></div>
      <div class="res-col"><h4>Historial</h4>${hist.length ? `<ol class="res-h">${hist.map((m) => `<li><time>${fechaCorta(m.ts)} · ${hora(m.ts)}</time>${esc(m.txt.replace(`${p.id}: `, '').replace(` ${p.id}`, ''))}</li>`).join('')}</ol>` : '<p><small>Sin movimientos registrados.</small></p>'}</div>
    </div></details>`;
  }
  function bloqueClientes() {
    const l = (E().clientes || []).slice().sort((a, b) => (b.alta || 0) - (a.alta || 0)); if (!l.length && !C.cuentas) return '';
    const si = l.filter((c) => c.marketing);
    return `<div class="bloque clientes-b"><h3>Clientes con cuenta <span class="sec">${l.length} · ${si.length} aceptan ofertas por correo</span></h3>
      ${l.length ? `<div class="tabla"><table><thead><tr><th>Cliente</th><th>Alta</th><th>Entró con</th><th class="n">Pedidos</th><th>Ofertas</th></tr></thead><tbody>${l.slice(0, 30).map((c) => `<tr><td><b>${esc(c.nombre || '')}</b><small>${esc(window.ACCESO?.invitado() ? c.email.replace(/^(.).*(@.*)$/, '$1•••$2') : c.email)}</small></td><td>${c.alta ? fechaCorta(c.alta) : ''}</td><td>${c.via === 'google' ? 'Google' : 'Correo'}</td><td class="n">${c.pedidos || 0}</td><td>${c.marketing ? '<span class="pill s-ok">Sí</span>' : '<span class="pill">No</span>'}</td></tr>`).join('')}</tbody></table></div>
      <div class="acciones"><button class="p" data-a="csv-ofertas" ${si.length ? '' : 'disabled'}>Descargar correos para ofertas (${si.length})</button><small>Solo quien marcó la casilla de ofertas. Quien se da de baja desaparece de la lista.</small></div>` : '<div class="vacio">' + ILU('avisos') + 'Todavía no se ha registrado nadie. Los clientes crean su cuenta desde «Entrar», en la tienda.</div>'}</div>`;
  }
  let fPlan = 'abiertos';
  function vistaPlanes() {
    const S = E(); const EP = window.TO.ESTADOS_PLAN; const l = (S.planes || []).slice().sort((a, b) => b.ts - a.ts);
    const abiertos = l.filter((x) => ['nuevo', 'contacto'].includes(x.estado));
    const vis = fPlan === 'abiertos' ? abiertos : fPlan === 'todos' ? l : l.filter((x) => x.estado === fPlan);
    const mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
    const ingMes = l.filter((x) => x.ts >= mes.getTime() && !['anulado', 'pago'].includes(x.estado)).reduce((t, x) => t + x.importe, 0);
    const tel = (t) => String(t || '').replace(/\D/g, '').replace(/^34(?=\d{9}$)/, '');
    const saludo = (x) => encodeURIComponent(`Hola ${x.cliente.nombre.split(' ')[0]}, somos ${C.nombre} 👋 Hemos recibido tu pago de la «${x.nombre}». Para prepararte el plan necesitamos saber tu objetivo, tu nivel y cuántos días puedes entrenar a la semana. Si tienes alguna lesión y quieres que la tengamos en cuenta, dinos cuál y que nos das permiso para apuntarla: solo la usamos para tu plan y después la borramos. ¿Cuándo te va bien que hablemos?`);
    const espera14 = (x) => ['nuevo', 'contacto'].includes(x.estado) && Date.now() < x.ts + 14 * 864e5 && (S.pedidos || []).find((p) => p.id === x.pedido)?.empiezaYa === false;
    const sig = { nuevo: ['contacto', 'Ya le hemos escrito'], contacto: ['entregado', 'Plan entregado'], entregado: ['contacto', 'Reabrir'] };
    const tarj = (x) => `<article class="plan e-${x.estado}"><div class="plan-cab"><div><b>${esc(x.cliente.nombre)}</b><small>${esc(x.nombre)} · ${euro(x.importe)} · ${fechaCorta(x.ts)} · pedido ${esc(x.pedido)}</small></div><span class="pill p-${x.estado}">${esc(EP[x.estado] || x.estado)}</span></div>
        <div class="plan-acc">${tel(x.cliente.tel) ? `<a class="p wa" href="https://wa.me/34${tel(x.cliente.tel)}?text=${saludo(x)}" target="_blank" rel="noopener">WhatsApp</a><a href="tel:+34${tel(x.cliente.tel)}">${IC('telefono')} ${esc(x.cliente.tel)}</a>` : ''}${x.cliente.email ? `<a href="mailto:${esc(x.cliente.email)}?subject=${encodeURIComponent(`Tu ${x.nombre} · ${C.nombre}`)}&body=${saludo(x)}">${IC('correo')} Correo</a>` : ''}
          <span class="hueco"></span>${sig[x.estado] ? `<button class="${x.estado === 'nuevo' ? 'p' : ''}" data-plan="${esc(x.id)}" data-plan-e="${sig[x.estado][0]}">${sig[x.estado][1]}</button>` : ''}</div>
        ${espera14(x) ? `<p class="sec"><b>No ha pedido empezar antes de que pasen sus 14 días para desistir.</b> Empieza el plan a partir del ${fechaCorta(x.ts + 14 * 864e5)}, o antes solo si te lo pide por escrito (WhatsApp o correo).</p>` : ''}${x.estado === 'pago' ? '<p class="sec">Pagó por transferencia: cuando llegue el dinero, marca el pedido como pagado y aparecerá aquí para escribirle.</p>' : `<label class="plan-nota"><span>Apuntes del plan (objetivo, nivel, días, lo que vais acordando). Lesiones y salud, solo si el cliente os ha dado permiso por escrito; los apuntes se borran solos 30 días después de entregar el plan.</span><textarea data-nota-plan="${esc(x.id)}" rows="2" placeholder="Ej.: quiere ganar músculo, 4 días, entrena por la tarde…">${esc(x.notas || '')}</textarea></label>`}</article>`;
    return `<div class="kpis"><div class="kpi ${l.filter((x) => x.estado === 'nuevo').length ? 'mal' : ''}"><b>${l.filter((x) => x.estado === 'nuevo').length}</b><span>Por escribirle</span></div><div class="kpi"><b>${l.filter((x) => x.estado === 'contacto').length}</b><span>Hablando / preparando</span></div><div class="kpi"><b>${l.filter((x) => x.estado === 'entregado').length}</b><span>Planes entregados</span></div><div class="kpi"><b>${euro(ingMes)}</b><span>Ingresos por planes este mes</span></div></div>
      <p class="intro">Cuando alguien paga una rutina, te aparece aquí para que le escribas. Escríbele (el botón de WhatsApp lleva ya el primer mensaje), acordad objetivo, nivel y días, y marca «Plan entregado» cuando se lo mandéis.</p>
      <div class="filtros">${[['abiertos', `Por atender (${abiertos.length})`], ['entregado', 'Entregados'], ['pago', 'Pendientes de pago'], ['todos', 'Todos']].map(([k, t]) => `<button class="chip ${fPlan === k ? 'sel' : ''}" data-fplan="${k}">${t}</button>`).join('')}</div>
      <div class="planes-l">${vis.length ? vis.map(tarj).join('') : `<div class="vacio">${l.length ? 'Nada en este filtro.' : ILU('favoritos') + 'Todavía no ha contratado nadie un plan. Cuando alguien pague una rutina en la tienda, aparecerá aquí al momento para escribirle.'}</div>`}</div>`;
  }
  let qUsu = '';
  // un premio nuevo es un borrador hasta «Guardar programa»: antes salía en la tienda, sin nombre y por 200 puntos, nada más pulsar «Añadir»
  let fidNuevos = []; const prodsFid = () => C.productos.filter((p) => !p.servicio && p.precio <= 15).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const filaFid = (x) => `<tr class="fid-fila" data-id="${esc(x.id)}" ${x.borr ? 'data-nuevo' : ''}><td><input data-k="nombre" value="${esc(x.nombre)}" placeholder="Nombre del premio" aria-label="Nombre del premio"></td><td class="n"><input data-k="puntos" type="number" min="1" value="${x.puntos || ''}" aria-label="Puntos"></td><td><select data-k="tipo" aria-label="Tipo"><option value="descuento" ${x.tipo === 'descuento' ? 'selected' : ''}>Descuento</option><option value="producto" ${x.tipo === 'producto' ? 'selected' : ''}>Producto</option></select></td><td><input data-k="valor" type="number" min="0" step="0.5" value="${x.valor || ''}" placeholder="€" aria-label="Euros de descuento"><span class="fid-eu">€ de descuento</span> <select data-k="producto" aria-label="Producto de regalo"><option value="">—</option>${prodsFid().map((p) => `<option value="${esc(p.id)}" ${p.id === x.producto ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></td><td><button class="b2" data-a="fid-quita-${esc(x.id)}" aria-label="Quitar ${esc(x.nombre || 'el premio sin guardar')}">Quitar</button></td></tr>`;
  // programa de puntos: se enciende, se apaga y se editan los premios (lo guarda el portal; la tienda lo usa al momento)
  function bloqueFidelidad() {
    const F = E().fidelidad || C.fidelidad; if (!F) return '';
    const regs = (E().clientes || []).map((c) => window.TO.puntosDe(c.email)); const vivos = regs.reduce((t, x) => t + x.saldo, 0); const gastados = regs.reduce((t, x) => t + x.gastados, 0);
    return `<div class="bloque fid-b" data-borrador="puntos"><h3>Programa de puntos <span class="sec">${F.activo ? 'activo en la tienda' : 'apagado'}</span></h3>
      <p class="nota">Cada compra de un cliente con cuenta suma puntos (sin contar el envío). En el carrito, el cliente cambia sus puntos por un premio (uno por pedido). ${F.activo ? `Ahora hay <b>${vivos}</b> puntos sin gastar y se han canjeado <b>${gastados}</b>.` : ''}</p>
      <div class="fid-cab"><label class="sw"><input type="checkbox" name="fidActivo" ${F.activo ? 'checked' : ''}> Programa activo</label><label>Puntos por cada euro gastado <input name="fidPorEuro" type="text" inputmode="decimal" maxlength="5" autocomplete="off" value="${String(F.porEuro || 1).replace('.', ',')}"></label></div>
      <div class="tabla"><table class="fid-t"><thead><tr><th>Premio</th><th class="n">Puntos</th><th>Tipo</th><th>Qué se lleva</th><th></th></tr></thead><tbody>${[...(F.catalogo || []), ...fidNuevos].map(filaFid).join('')}</tbody></table></div>
      <div class="fid-acc"><button class="b2" data-a="fid-mas">Añadir premio</button><button class="p" data-a="fid-guarda">Guardar programa</button></div></div>`;
  }
  // boletín de ofertas: el texto se prepara aquí con las ofertas activas; se envía desde vuestro correo, solo a quien aceptó recibirlas
  function bloqueBoletin(si) {
    const of = C.productos.filter((p) => p.antes && p.antes > p.precio && stock(p.id) > 0).slice(0, 8); const web = window.TO.enlaceTienda() || location.href.replace(/-gestion\/.*/, '/');
    const cuerpo = `¡Hola!\n\nEstas son las ofertas de esta semana en ${C.nombre}:\n\n${of.map((p) => `• ${p.nombre}: ${euro(p.precio)} (antes ${euro(p.antes)})`).join('\n') || '• (pon aquí las ofertas)'}\n\nLas tienes en ${web}\n\nTe escribimos porque aceptaste recibir ofertas al crear tu cuenta. Si no quieres recibir más, responde a este correo con «BAJA» o desmarca la casilla en «Mi cuenta › Mis datos».\n\n${C.nombre} · ${C.direccion || ''}`;
    return `<div class="bloque bol-b" data-borrador="boletin"><h3>Boletín de ofertas <span class="cuenta">${si.length}</span> <span class="sec">a quien aceptó recibir ofertas</span></h3>
      <label>Asunto<input name="bolAsunto" value="${esc(`Publicidad · Ofertas de la semana en ${C.nombre}`)}"></label>
      <label>Texto<textarea name="bolCuerpo" rows="9">${esc(cuerpo)}</textarea></label>
      <div class="fid-acc"><button class="b2" data-a="bol-copia-texto">Copiar texto</button><button class="p" data-a="bol-copia-correos" ${si.length ? '' : 'disabled'}>Copiar correos (${si.length})</button></div>
      <p class="nota">Pega los correos en «CCO» (copia oculta), nunca en «Para», para que nadie vea los de los demás. Solo aparecen quienes marcaron la casilla de ofertas. El asunto empieza por «Publicidad» y el texto explica cómo darse de baja, como pide la LSSI: no lo quitéis. Si alguien pide la baja, pulsad «Dar de baja» en su fila de la tabla de arriba.</p></div>`;
  }
  let fNota = 'pend'; let borradorNota = ''; let editNota = null; let borradorEd = '';
  const notasDe = () => (Array.isArray(E().notas) ? E().notas : []);
  function vistaNotas() {
    if (E().soloLectura) return '<div class="vacio"><b>Las notas son internas del equipo.</b> La cuenta de revisión no las ve.</div>';
    const l = notasDe(); const pend = l.filter((x) => !x.hecha); const hechas = l.filter((x) => x.hecha);
    const vis = (fNota === 'hechas' ? hechas : fNota === 'todas' ? l : pend).slice().sort((a, b) => (!!b.fija - !!a.fija) || (b.ts || 0) - (a.ts || 0));
    const cuando = (ts) => `${fechaCorta(ts)}, ${hora(ts)}`;
    const tarjeta = (x) => (editNota === x.id
      ? `<li class="nota-i ed"><textarea id="notaEd" rows="4" maxlength="2000" aria-label="Editar la nota">${esc(borradorEd)}</textarea><div class="nota-acc"><button class="b2" data-a="nota-cancela">Cancelar</button><button class="p" data-a="nota-guarda" data-id="${esc(x.id)}">Guardar cambios</button></div></li>`
      : `<li class="nota-i${x.hecha ? ' hecha' : ''}${x.fija ? ' fija' : ''}"><p class="nota-t">${esc(x.txt)}</p><small>${x.fija ? '<b>Fijada</b> · ' : ''}${esc(x.quien || 'Equipo')} · ${cuando(x.ts)}${x.ed ? ` · editada ${cuando(x.ed)}` : ''}${x.hecha && x.hechaTs ? ` · hecha ${cuando(x.hechaTs)}${x.hechaPor ? ` por ${esc(x.hechaPor)}` : ''}` : ''}</small>
        <div class="nota-acc"><button class="${x.hecha ? 'b2' : 'p'}" data-a="nota-hecha" data-id="${esc(x.id)}">${x.hecha ? 'Volver a pendiente' : 'Hecha'}</button><button class="b2" data-a="nota-fija" data-id="${esc(x.id)}" aria-pressed="${!!x.fija}">${x.fija ? 'Soltar' : 'Fijar arriba'}</button><button class="b2" data-a="nota-edita" data-id="${esc(x.id)}">Editar</button><button class="b2 peligro" data-a="nota-borra" data-id="${esc(x.id)}">Borrar</button></div></li>`);
    return `<div class="bloque nota-nueva"><h3>Nota nueva <span class="sec">la ve todo el equipo del portal, nunca los clientes</span></h3>
        <textarea id="notaTxt" rows="3" maxlength="2000" placeholder="Por ejemplo: el lunes llamar al proveedor por la whey de fresa" aria-label="Texto de la nota nueva">${esc(borradorNota)}</textarea>
        <div class="nota-acc"><small class="sec">Ctrl + Enter también la guarda</small><button class="p" data-a="nota-nueva">Guardar nota</button></div></div>
      <div class="filtros" role="group" aria-label="Qué notas ver">${[['pend', `Pendientes (${pend.length})`], ['hechas', `Hechas (${hechas.length})`], ['todas', `Todas (${l.length})`]].map(([k, t]) => `<button class="chip ${fNota === k ? 'sel' : ''}" data-fnota="${k}" aria-pressed="${fNota === k}">${t}</button>`).join('')}</div>
      ${vis.length ? `<ul class="notas">${vis.map(tarjeta).join('')}</ul>` : `<div class="vacio">${fNota === 'hechas' ? 'Todavía no hay notas marcadas como hechas.' : fNota === 'todas' || !l.length ? 'Todavía no hay notas. Escribe la primera arriba.' : 'No queda ninguna nota pendiente.'}</div>`}`;
  }
  function guardaNotas(txtToast) { window.TO.cambio(); if (txtToast) toast(txtToast); pintar(true); }
  function notaNueva() {
    if (window.ACCESO?.invitado?.() || E().soloLectura) { toast('Con esta cuenta no se pueden escribir notas.'); return; }
    const t = String(document.getElementById('notaTxt')?.value || borradorNota).trim().slice(0, 2000); if (!t) { toast('Escribe algo en la nota.'); document.getElementById('notaTxt')?.focus(); return; }
    const S = E(); if (!Array.isArray(S.notas)) S.notas = [];
    S.notas.unshift({ id: `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, txt: t, ts: Date.now(), quien: String(document.querySelector('#usuario b')?.textContent || '').trim().slice(0, 60) || 'Equipo' });
    if (S.notas.length > 500) S.notas.length = 500; borradorNota = ''; if (fNota === 'hechas') fNota = 'pend'; guardaNotas('Nota guardada.');
  }
  function vistaUsuarios() {
    const S = E(); const l = (S.clientes || []).slice().sort((a, b) => (b.alta || 0) - (a.alta || 0));
    const inv = window.ACCESO?.invitado?.(); const correo = (m) => esc(inv ? String(m).replace(/^(.).*(@.*)$/, '$1•••$2') : m);
    const peds = (c) => S.pedidos.filter((p) => (p.cliente?.email || '').toLowerCase() === c.email && p.estado !== 'anulado');
    const sem = Date.now() - 7 * 864e5; const si = l.filter((c) => c.marketing); const espC = S.espera.filter((e) => e.correo);
    const top = {}; for (const c of l) for (const id of c.favoritos || []) top[id] = (top[id] || 0) + 1;
    const tops = Object.entries(top).filter(([id]) => prodCfg(id)).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const conCuenta = new Set(l.map((c) => c.email)); const sinCu = new Map(); for (const p of S.pedidos) { const m = String(p.cliente?.email || '').toLowerCase(); if (m && !conCuenta.has(m) && !sinCu.has(m)) sinCu.set(m, { nombre: p.cliente.nombre, email: m, sinCuenta: true }); }
    const q = qUsu.trim().toLowerCase(); const todosU = [...l, ...sinCu.values()]; const vis = q ? todosU.filter((c) => `${c.nombre || ''} ${c.email}`.toLowerCase().includes(q)) : todosU;
    const nombres = (ids) => (ids || []).map((id) => prodCfg(id)?.nombre).filter(Boolean);
    return `<div class="kpis"><div class="kpi"><b>${l.length}</b><span>Usuarios registrados</span></div><div class="kpi"><b>${l.filter((c) => (c.alta || 0) > sem).length}</b><span>Nuevos en los últimos 7 días</span></div><div class="kpi"><b>${si.length}</b><span>Aceptan ofertas por correo</span></div><div class="kpi"><b>${espC.length}</b><span>Avisos de reposición por correo</span></div></div>
      <div class="bloque usu-b"><h3>Usuarios <span class="sec">se añaden solos en cuanto alguien se crea la cuenta en la tienda</span></h3>
        ${todosU.length ? `<div class="usu-barra"><input id="qUsu" class="buscar" type="search" placeholder="Buscar por nombre o correo" value="${esc(qUsu)}" autocomplete="off" aria-label="Buscar usuario"><button class="p" data-a="csv-ofertas" ${si.length ? '' : 'disabled'}>Descargar correos para ofertas (${si.length})</button></div>
        <div class="tabla"><table class="usu-t"><thead><tr><th>Usuario</th><th>Alta</th><th>Entra con</th><th class="n">Pedidos</th><th class="n">Gastado</th>${window.TO.FID?.() ? '<th class="n">Puntos</th>' : ''}<th>Favoritos</th><th>Avisos</th><th>Ofertas</th><th></th></tr></thead><tbody>${vis.slice(0, 200).map((c) => { const ps = peds(c); const fv = nombres(c.favoritos); const av = nombres(c.avisos); return `<tr><td><b>${esc(c.nombre || '')}</b><small>${correo(c.email)}</small></td><td>${c.alta ? fechaCorta(c.alta) : ''}</td><td>${c.sinCuenta ? '<span class="sec">Sin cuenta</span>' : c.via === 'google' ? 'Google' : 'Correo'}</td><td class="n">${ps.length}</td><td class="n">${euro(ps.reduce((t, p) => t + p.total, 0))}</td>${window.TO.FID?.() ? `<td class="n">${window.TO.puntosDe(c.email).saldo}</td>` : ''}<td>${fv.length ? `<span class="pill" title="${esc(fv.join(' · '))}">${IC('favorito-lleno')} ${fv.length}</span>` : '<span class="sec">—</span>'}</td><td>${av.length ? `<span class="pill s-aviso" title="${esc(av.join(' · '))}">${IC('perfil-avisos')} ${av.length}</span>` : '<span class="sec">—</span>'}</td><td>${c.marketing ? `<span class="pill s-ok">Sí</span> <button class="b2 baja" data-a="baja-ofertas" data-email="${esc(c.email)}" aria-label="Dar de baja de las ofertas a ${esc(c.email)}">Dar de baja</button>` : '<span class="pill">No</span>'}</td><td class="acc"><button data-usu="${esc(c.email)}" aria-label="Ver la ficha de ${esc(c.nombre || '')}">Ver</button></td></tr>`; }).join('') || '<tr><td colspan="10" class="sec">Nadie coincide con la búsqueda.</td></tr>'}</tbody></table></div>
        <p class="nota">Los correos de ofertas solo se descargan de quien marcó la casilla.</p>`
        : '<div class="vacio">' + ILU('avisos') + 'Todavía no se ha registrado nadie. Los clientes se crean la cuenta desde «Entrar» en la tienda (con su correo o con Google) y aparecen aquí al momento.</div>'}</div>
      ${bloqueFidelidad()}${bloqueBoletin(si)}
      <div class="dos-col usu-dos"><div class="bloque"><h3>Lo más guardado en favoritos</h3>${tops.length ? `<ol class="usu-top">${tops.map(([id, n]) => `<li><span>${esc(prodCfg(id).nombre)}</span><b>${IC('favorito-lleno')} ${n}</b></li>`).join('')}</ol>` : '<div class="vacio">Aún nadie ha guardado favoritos.</div>'}</div>
        <div class="bloque"><h3>Esperando reposición por correo <span class="cuenta">${espC.length}</span></h3>${espC.length ? espC.map((e) => `<div class="tarea"><div><b>${esc(prodCfg(e.producto)?.nombre || e.producto)}</b><p>${esc(e.nombre || '')} · ${correo(e.correo)}</p></div><span class="sec">se le escribe al pulsar «Ha llegado»</span></div>`).join('') : '<div class="vacio">Nadie esperando por correo.</div>'}</div></div>${window.SEGURIDAD?.derechos?.() || ''}`;
  }
  // ficha de una persona: contacto, pedidos, puntos, favoritos y avisos, en un vistazo
  function fichaUsuario(email) {
    const S = E(); const c = (S.clientes || []).find((x) => x.email === email); const ps = S.pedidos.filter((p) => String(p.cliente?.email || '').toLowerCase() === email).sort((a, b) => b.ts - a.ts); const u = ps[0]?.cliente || {}; const inv = window.ACCESO?.invitado?.();
    const nom = c?.nombre || u.nombre || ''; const tel = c?.datos?.tel || u.tel || ''; const dir = c?.datos?.dir ? [c.datos.dir, c.datos.cp, c.datos.ciudad].filter(Boolean).join(', ') : u.dir || ''; const val = ps.filter((p) => p.estado !== 'anulado'); const nn = (ids) => (ids || []).map((i) => prodCfg(i)?.nombre).filter(Boolean);
    const dato = (t, v) => (v ? `<dt>${t}</dt><dd>${v}</dd>` : ''); const oculto = '••••••';
    document.getElementById('usuDlg')?.remove(); const d = document.createElement('dialog'); d.id = 'usuDlg'; d.className = 'pide usu-f'; d.setAttribute('aria-labelledby', 'usuTit');
    d.innerHTML = `<div class="usu-c"><header><h3 id="usuTit">${esc(nomCli({ nombre: nom || 'Sin nombre' }))}</h3><button type="button" data-cierra aria-label="Cerrar">✕</button></header>
      <dl>${dato('Correo', inv ? oculto : `<a href="mailto:${esc(email)}">${esc(email)}</a>`)}${dato('Teléfono', tel && (inv ? oculto : `<a href="tel:${esc(String(tel).replace(/[^\d+]/g, ''))}">${esc(tel)}</a>`))}${dato('Dirección', dir && (inv ? oculto : esc(dir)))}${dato('Cuenta', c ? `Desde el ${fechaCorta(c.alta)} · entra con ${c.via === 'google' ? 'Google' : 'su correo'}` : 'Ha comprado sin crear cuenta')}${dato('Ha gastado', `${euro(val.reduce((t, p) => t + p.total, 0))} en ${val.length} ${val.length === 1 ? 'pedido' : 'pedidos'}`)}${c && window.TO.FID?.() ? dato('Puntos', String(window.TO.puntosDe(email).saldo)) : ''}${c ? dato('Ofertas por correo', c.marketing ? 'Sí, las acepta' : 'No') : ''}${dato('Favoritos', esc(nn(c?.favoritos).join(', ')))}${dato('Espera que llegue', esc(nn(c?.avisos).join(', ')))}</dl>
      <h4>Pedidos</h4>${ps.length ? `<ul class="usu-p">${ps.slice(0, 30).map((p) => `<li><button type="button" data-verped="${esc(p.id)}"><b>${esc(p.id)}</b><span>${fechaCorta(p.ts)} · ${esc(ESTADOS[p.estado] || p.estado)}<small>${p.lineas.map((x) => `${x.cant} × ${esc(prodCfg(x.id)?.nombre || x.id)}${x.var ? ` (${esc(x.var)})` : ''}`).join(', ')}</small></span><b>${euro(p.total)}</b></button></li>`).join('')}</ul>` : '<p>Todavía no ha comprado.</p>'}</div>`;
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-cierra],[data-verped]')) d.close(); }); d.addEventListener('close', () => setTimeout(() => d.remove(), 0)); document.body.append(d); d.showModal();
  }
  function tarjetaPedido(p, urgente = false) {
    const tienda = p.envio === 'tienda';
    const sig = p.estado === 'preparado' ? (tienda ? ['listo', 'Listo para recoger'] : ['enviado', `Entregado a ${C.envio.empresa}`]) : SIG[p.estado] || [null, ''];
    const pasos = [['pagado', ['reembolso', 'tienda'].includes(p.pago) ? 'Confirmado' : 'Pagado'], ['preparado', 'Preparado'], tienda ? ['listo', 'Para recoger'] : ['enviado', 'Enviado'], ['entregado', tienda ? 'Recogido' : 'Entregado']];
    const iAct = pasos.findIndex(([k]) => k === p.estado); const noSale = !!p.desiste && !p.desiste.productos && ['pendiente', 'pagado', 'preparado', 'listo'].includes(p.estado); // ha desistido y aún no ha salido: lo que toca es anularlo
    const uds = p.lineas.reduce((t, x) => t + x.cant, 0);
    return `<article class="ped e-${p.estado} ${urgente ? 'urg' : ''}">
      <header><div class="ped-id"><b>${p.id}</b><span>${fechaCorta(p.ts)} · ${hora(p.ts)}</span></div>
        <span class="ori ${p.origen}">${p.origen === 'web' ? 'Tienda online' : p.origen === 'app' ? 'App' : 'WhatsApp'}</span><span class="env">${p.servicio ? 'Plan · sin envío' : tienda ? 'Recoge en tienda' : C.envio.empresa}</span>
        <span class="pill e-${p.estado}">${esc(nombreEstado(p))}</span>${p.desiste ? '<span class="pill urg">Ha desistido</span>' : ''}${urgente ? '<span class="pill urg">Lleva más de 24 h</span>' : ''}
        <div class="ped-tot"><b>${euro(p.total)}</b><small>${esc(pagoTx(p))}</small></div></header>
      <div class="ped-cuerpo"><div class="ped-cli"><span class="av" aria-hidden="true">${esc(nomCli(p.cliente).charAt(0))}</span><div><b>${esc(nomCli(p.cliente))}</b><small>${uds} ${uds === 1 ? 'unidad' : 'unidades'}</small></div></div>
        <ul class="ped-l">${p.lineas.map((x) => { const pr = prodCfg(x.id); return `<li><span class="mini">${pr ? imagen(pr) : ''}${x.cant > 1 ? `<i>${x.cant}</i>` : ''}</span><span><b>${esc(pr?.nombre || x.id)}</b>${x.var ? `<small>${esc(x.var)}</small>` : faltaElegir(x) ? `<small class="ped-ojo">Falta elegir ${esc(faltaElegir(x))}: preguntad al cliente</small>` : ''}</span><em>${x.regalo ? IC('regalo') + ' Regalo' : x.canje ? IC('regalo') + ' Premio por puntos' : `${x.cant} × ${euro(x.precio)}`}</em></li>`; }).join('')}</ul></div>
      ${p.estado === 'anulado' ? '<p class="ped-anul">Pedido anulado · las unidades han vuelto al stock</p>' : `<ol class="ped-pasos" aria-label="Seguimiento">${p.estado === 'pendiente' ? '<li class="act"><span>Esperando el pago</span></li>' : ''}${pasos.map(([k, t], i) => `<li class="${i < iAct ? 'hecho' : i === iAct ? 'act' : ''}"><span>${t}</span></li>`).join('')}</ol>`}
      ${resumenCompra(p)}
      <footer><div class="ped-notas">${p.notas ? `<small class="ped-ojo ped-nota">${ICO.notas} ${esc(p.notas)}</small>` : ''}${p.desiste ? `<small class="ped-ojo">${esc(desisteTx(p))}</small>` : ''}${porCobrar(p) ? `<small>${IC('contra-reembolso')} ${cobraTx(p)}</small>` : ''}${p.sinStock ? '<small class="ped-ojo">Cobrado sin unidades: reponed o devolved el dinero</small>' : ''}${correoMal(p) && Date.now() - p.ts < 7 * DIA ? `<small class="ped-ojo">${correoTxt(p)}</small>` : ''}${p.seguimiento ? `<small>${IC('seguimiento')} ${esc(p.seguimiento)}</small>` : ''}${p.cupon ? `<small class="cup-p">${IC('cupon')} Cupón ${esc(p.cupon.codigo)} −${euro(p.cupon.descuento)}</small>` : ''}</div>
        <div class="acc">${p.estado !== 'anulado' && !p.servicio ? `<button class="imp-b" data-a="imprime" data-id="${p.id}" title="Hoja de preparación para meter en la caja">Imprimir</button>` : ''}<button data-a="ped-nota" data-id="${p.id}" title="Un recado para el equipo: el cliente no lo ve">${p.notas ? 'Cambiar la nota' : 'Añadir nota'}</button>${!['entregado', 'anulado'].includes(p.estado) ? `<button ${noSale ? 'class="p" ' : ''}data-a="estado" data-id="${p.id}" data-e="anulado" title="Devuelve las unidades al stock" aria-label="Anular: ${esc(deQuien(p))}">Anular</button>` : ''}${sig[0] ? `<button ${noSale ? '' : 'class="p" '}data-a="estado" data-id="${p.id}" data-e="${sig[0]}" aria-label="${sig[1]}: ${esc(deQuien(p))}">${sig[1]}</button>` : ''}</div></footer></article>`;
  }
  function filaPedido(p, corto = false) {
    const sig = p.estado === 'preparado' ? (p.envio === 'tienda' ? ['listo', 'Listo para recoger'] : ['enviado', `Entregado a ${C.envio.empresa}`]) : SIG[p.estado] || [null, ''];
    return `<tr class="${p.estado}"><td><b>${p.id}</b><small>${fechaCorta(p.ts)} · ${hora(p.ts)}</small></td>
      <td>${esc(nomCli(p.cliente))}<small>${p.origen === 'web' ? 'Tienda online' : p.origen === 'app' ? 'App' : 'WhatsApp'} · ${p.servicio ? 'plan, sin envío' : p.envio === 'tienda' ? 'recoge en tienda' : C.envio.empresa}</small></td>
      ${corto ? '' : `<td>${p.lineas.map((l) => `${l.cant} × ${esc(prodCfg(l.id)?.nombre || l.id)}${l.var ? ` (${esc(l.var)})` : ''}`).join('<br>')}</td>`}
      <td class="n"><b>${euro(p.total)}</b><small>${esc(pagoTx(p))}</small>${p.cupon ? `<small class="cup-p">Cupón ${esc(p.cupon.codigo)} −${euro(p.cupon.descuento)}</small>` : ''}</td>
      <td><span class="pill e-${p.estado}">${esc(nombreEstado(p))}</span>${p.desiste ? '<small class="ped-ojo">Ha desistido</small>' : ''}${porCobrar(p) ? `<small>${cobraTx(p)}</small>` : ''}${p.seguimiento ? `<small>${p.seguimiento}</small>` : ''}</td>
      <td class="acc">${sig[0] ? `<button class="p" data-a="estado" data-id="${p.id}" data-e="${sig[0]}" aria-label="${sig[1]}: ${esc(deQuien(p))}">${sig[1]}</button>` : ''}${!['entregado', 'anulado'].includes(p.estado) ? `<button data-a="estado" data-id="${p.id}" data-e="anulado" title="Devuelve las unidades al stock" aria-label="Anular: ${esc(deQuien(p))}">Anular</button>` : ''}</td></tr>`;
  }
  // ---- gráficas (SVG a mano, con etiqueta al pasar)
  function barrasDias(dias) {
    const movil = typeof matchMedia === 'function' && matchMedia('(max-width:700px)').matches; /* en el móvil el texto va más grande: más margen */
    const W = 720, H = movil ? 260 : 200, iz = movil ? 100 : 44, ab = movil ? 40 : 24, ar = movil ? 20 : 14, n = dias.length, paso = (W - iz - 8) / n; const max = Math.max(1, ...dias.map((d) => d.total));
    const tope = Math.ceil(max / 100) * 100; let g = '';
    for (const v of [0, tope / 2, tope]) { const y = ar + (1 - v / tope) * (H - ab - ar); g += `<line class="rej" x1="${iz}" x2="${W - 8}" y1="${y}" y2="${y}"/><text x="${iz - 8}" y="${y + (movil ? 8 : 4)}" text-anchor="end">${v} €</text>`; }
    dias.forEach((d, i) => { const h = (d.total / tope) * (H - ab - ar); const x = iz + i * paso + paso * 0.18; const w = paso * 0.64;
      g += `<rect x="${x}" y="${H - ab - h}" width="${w}" height="${Math.max(h, 1)}" rx="3" class="bar${i === n - 1 ? ' hoy' : ''}" data-tip="${esc(`${d.etq}\n${euro(d.total)} · ${d.n} ${d.n === 1 ? 'pedido' : 'pedidos'}`)}" tabindex="0"/>`;
      if ((i % 2 === 0 && !(movil && i === n - 2)) || i === n - 1) g += `<text x="${x + w / 2}" y="${H - 6}" text-anchor="middle">${d.corta}</text>`; });
    return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventas por día">${g}</svg>`;
  }
  const barraH = (l, max, fm = (v) => v) => l.map(([k, v]) => `<div class="bh"><span>${esc(k)}</span><b>${fm(v)}</b><div><i style="width:${(v / max) * 100}%"></i></div></div>`).join('');

  // control de pedidos: numeración sin saltos, sin duplicados y sin pedidos alterados (lo que pedía AJ7: «pasa del 1935 al 1937»)
  function controlHTML() {
    const k = window.TO.controlPedidos(); if (!k.total) return '';
    const viejas = k.sinPagoViejo.length ? ` · <b>${k.sinPagoViejo.length}</b> ${k.sinPagoViejo.length === 1 ? 'transferencia' : 'transferencias'} sin confirmar desde hace más de 3 días` : '';
    if (k.ok) return `<div class="control ok" role="status"><span class="c-ico">${IC('ok')}</span><div><b>Pedidos revisados: todo en orden</b><small>${k.total === 1 ? `1 pedido (${esc(k.desde)})` : `${k.total} pedidos · numeración completa del ${esc(k.desde)} al ${esc(k.hasta)}`} · sin duplicados · ninguno alterado${viejas}</small></div></div>`;
    const qué = [k.huecos.length ? `${k.huecos.length === 1 ? 'falta el' : 'faltan los'} ${k.huecos.slice(0, 6).map(esc).join(', ')}${k.huecos.length > 6 ? '…' : ''}` : '', k.duplicados.length ? `repetidos: ${k.duplicados.slice(0, 4).map(esc).join(', ')}` : '', k.alterados.length ? `con datos cambiados por fuera: ${k.alterados.slice(0, 4).map(esc).join(', ')}` : ''].filter(Boolean).join(' · ');
    return `<div class="control mal" role="alert"><span class="c-ico" aria-hidden="true">!</span><div><b>Revisa los pedidos: ${qué}</b><small>Un número saltado puede ser un pedido que no ha llegado al panel: búscalo en la pasarela de pago antes de darlo por perdido.</small></div></div>`;
  }
  function vista() {
    if (pest === 'usuarios') return vistaUsuarios();
    if (pest === 'planes') return vistaPlanes();
    if (pest === 'notas') return vistaNotas();
    if (pest === 'productos' && window.ADMIN) return window.ADMIN.vista();
    if (pest === 'ofertas' && window.ADMIN) return window.ADMIN.vistaOfertas();
    const S = E(); const peds = S.pedidos;
    const bajos = C.productos.filter((p) => !p.servicio && S.productos[p.id].stock <= S.productos[p.id].minimo);
    const ab = abiertos(); const deHoy = peds.filter((p) => p.ts >= hoy0() && ventas(p));
    const avisos = S.avisos.filter((a) => !a.hecho);
    if (pest === 'hoy') {
      const porHacer = [...avisos.filter((a) => a.tipo === 'sistema').map((a) => ({ cls: 'at', t: 'Aviso de la tienda', txt: a.txt, btn: `<button data-a="hecho" data-id="${esc(a.id)}">Hecho</button>` })), ...ab.filter((p) => p.desiste).map((p) => ({ cls: 'at', t: 'Han desistido de este pedido', txt: `${p.id} · ${nomCli(p.cliente)} · ${desisteTx(p)}`, btn: `<button data-verped="${esc(p.id)}">Ver pedido</button>` })), ...ab.filter((p) => p.estado === 'pagado' && !p.desiste).map((p) => ({ t: 'Preparar', txt: `${p.id} · ${nomCli(p.cliente)} · ${p.lineas.length} ${p.lineas.length === 1 ? 'producto' : 'productos'}`, btn: `<button class="p" data-a="estado" data-id="${p.id}" data-e="preparado" aria-label="Marcar preparado: ${esc(deQuien(p))}">Marcar preparado</button>` })),
        ...ab.filter((p) => p.estado === 'preparado' && !p.desiste).map((p) => ({ t: p.envio === 'tienda' ? 'Avisar de que ya puede recogerlo' : `Entregar el paquete a ${C.envio.empresa}`, txt: `${p.id} · ${nomCli(p.cliente)}`, btn: `<button class="p" data-a="estado" data-id="${p.id}" data-e="${p.envio === 'tienda' ? 'listo' : 'enviado'}" aria-label="${p.envio === 'tienda' ? 'Avisado' : `Entregado a ${esc(C.envio.empresa)}`}: ${esc(deQuien(p))}">${p.envio === 'tienda' ? 'Avisado' : `Entregado a ${esc(C.envio.empresa)}`}</button>` })),
        ...ab.filter((p) => p.estado === 'pendiente' && !p.desiste).map((p) => ({ t: 'Comprobar transferencia', txt: `${p.id} · ${nomCli(p.cliente)} · ${euro(p.total)}`, btn: `<button class="p" data-a="estado" data-id="${p.id}" data-e="pagado" aria-label="Pago recibido: ${esc(deQuien(p))}">Pago recibido</button>` }))];
      const KI = { euro: '<path d="M17 6.5A6.5 6.5 0 1 0 17 17.5M4 10h9M4 14h8"/>', caja: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9"/>', alerta: '<path d="M12 4 2.5 20h19zM12 10v4.5M12 17.5v.01"/>', campana: '<path d="M6 17V11a6 6 0 1 1 12 0v6l1.5 2h-15zM10 21h4"/>' };
      const kpi = (ic, cls, n, t, ir) => `<button class="kpi k-${cls}" data-p="${ir}" title="Ir a ${ir === 'pedidos' ? 'Pedidos' : 'Productos'}"><i class="k-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${KI[ic]}</svg></i><b>${n}</b><span>${t}</span></button>`;
      const hh = new Date().getHours(); const quien = String(document.querySelector('#usuario b')?.textContent || '').trim();
      return `<p class="hoy-hola">${hh < 6 ? 'Buenas noches' : hh < 14 ? 'Buenos días' : hh < 21 ? 'Buenas tardes' : 'Buenas noches'}${quien && !/^equipo$/i.test(quien) ? `, ${esc(quien)}` : ''}. <span>${porHacer.length ? `Tienes ${porHacer.length} ${porHacer.length === 1 ? 'cosa' : 'cosas'} por hacer.` : bajos.length ? `Ningún pedido por preparar ahora${ab.length ? ` (${ab.length} en marcha)` : ''}; ${bajos.length === 1 ? 'hay 1 producto' : `hay ${bajos.length} productos`} por reponer.` : ab.length ? `Ningún pedido por preparar ahora (${ab.length} en marcha).` : 'No hay nada pendiente.'}</span></p>${controlHTML()}<div class="kpis">
          ${kpi('euro', 'ventas', euro(deHoy.reduce((t, p) => t + p.total, 0)), `Vendido hoy · ${deHoy.length} ${deHoy.length === 1 ? 'pedido' : 'pedidos'}`, 'pedidos')}
          ${kpi('caja', 'marcha', ab.length, 'Pedidos en marcha', 'pedidos')}
          ${kpi('alerta', bajos.length ? 'mal' : 'bien', bajos.length, 'Productos bajo mínimo', 'productos')}
          ${kpi('campana', 'espera', S.espera.length, 'Clientes esperando reposición', 'productos')}</div>
        <div class="dos-col"><div><h3>Para hacer ahora <span class="cuenta">${porHacer.length}</span></h3>
          ${porHacer.length ? porHacer.slice(0, 9).map((x) => `<div class="tarea ${x.cls || ''}"><div><b>${x.t}</b><p>${esc(x.txt)}</p></div>${x.btn}</div>`).join('') : '<div class="vacio">' + ILU('pedidos') + '<b class="vac-t">Todo al día.</b> Aquí salen los pedidos por preparar, los envíos por entregar al transportista y quien pide hablar con vosotros.</div>'}</div>
        <div><h3>Reponer <span class="cuenta ${bajos.length ? 'mal' : ''}">${bajos.length}</span></h3>
          ${bajos.length ? bajos.slice(0, 8).map((p) => { const esp = S.espera.filter((e) => e.producto === p.id).length; const st = stock(p.id), mi = S.productos[p.id].minimo || 1; return `<div class="tarea st ${st ? '' : 'agot'}"><span class="mini">${window.TO.imagen ? window.TO.imagen(p) : ''}</span><div><b>${esc(p.nombre)}</b><p>${st ? `Quedan ${st}` : 'Agotado'} · aviso al quedar ${S.productos[p.id].minimo}${esp ? ` · <em>${esp} ${esp === 1 ? 'cliente esperando' : 'clientes esperando'}</em>` : ''}</p><i class="tarea-m"><i style="width:${Math.min(100, Math.round(100 * st / mi))}%"></i></i></div><button class="b2" data-a="llega" data-id="${esc(p.id)}">Ha llegado</button></div>`; }).join('') + (bajos.length > 8 ? `<button class="tarea-mas" data-p="productos">Ver los ${bajos.length} en Productos</button>` : '') : '<div class="vacio">Todo el catálogo está por encima de su mínimo.</div>'}</div></div>` + (() => { const hoy = eventos().filter((m) => m.ts >= diaDe(Date.now())); const r = resumenDia(diaDe(Date.now())); return `<div class="bloque lg-hoy"><h3>Lo de hoy <span class="sec">${r.n} ${r.n === 1 ? 'pedido' : 'pedidos'} · ${euro(r.euros)} · ${hoy.length} movimientos</span></h3>${hoy.length ? `<ol>${hoy.slice(0, 12).map(filaLog).join('')}</ol>` : '<div class="vacio">Todavía no ha pasado nada hoy.</div>'}<button class="p" data-p="mov">Ver toda la actividad</button></div>`; })();
    }
    if (pest === 'pedidos') {
      const FASES = [['pendiente', 'Por cobrar', 'Transferencias sin recibir'], ['pagado', 'Por preparar', 'Pagados, a montar la caja'], ['preparado', 'Preparados', `Listos para ${C.envio.empresa} o la tienda`], ['enviado', 'En camino', `Con ${C.envio.empresa}`], ['listo', 'Para recoger', 'Esperan en la tienda']];
      const cuenta = (e) => peds.filter((p) => p.estado === e).length;
      const q = window.TO.norm(qPed);
      let l = q ? peds : fPed === 'abiertos' ? ab : fPed === 'todos' ? peds : peds.filter((p) => p.estado === fPed); /* al buscar, en todos los pedidos */
      if (fOri) l = l.filter((p) => p.origen === fOri);
      if (q) l = l.filter((p) => window.TO.norm(`${p.id} ${nomCli(p.cliente)} ${p.lineas.map((x) => prodCfg(x.id)?.nombre || '').join(' ')}`).includes(q));
      const urg = (p) => p.estado === 'pagado' && Date.now() - p.ts > 24 * 36e5;
      return `${controlHTML()}${sinTerminar()}
        <div class="fases" role="group" aria-label="Pedidos por fase">${FASES.map(([k, t, sub]) => `<button class="fase f-${k} ${fPed === k && !q ? 'sel' : ''}" data-fped="${k}" aria-pressed="${fPed === k && !q}"><b>${cuenta(k)}</b><span>${t}</span><small>${sub}</small></button>`).join('')}</div>
        <div class="filtros ped-f"><input class="buscar" id="qPed" placeholder="Buscar pedido, cliente o producto…" value="${esc(qPed)}" aria-label="Buscar pedido">
          ${[['abiertos', `En marcha (${ab.length})`], ['todos', `Todos (${peds.length})`], ['entregado', 'Entregados'], ['anulado', 'Anulados']].map(([k, t]) => `<button class="chip ${fPed === k && !q ? 'sel' : ''}" data-fped="${k}">${t}</button>`).join('')}
          ${SINWA ? '' : `<span class="sep" aria-hidden="true"></span>${[['', 'Todo origen'], ['web', 'Tienda online'], ['whatsapp', 'WhatsApp']].map(([k, t]) => `<button class="chip ${fOri === k ? 'sel' : ''}" data-fori="${k}">${t}</button>`).join('')}`}</div>
        <p class="intro">${l.length} ${l.length === 1 ? 'pedido' : 'pedidos'}${q ? ' (buscando en todos)' : ''}${l.length > 60 ? ' · se ven los 60 más recientes: usa el buscador para los demás' : ''}. Los cambios de estado no se avisan al cliente; anular sí, y devuelve las unidades al stock. <button class="enl-csv" data-a="csv-pedidos">Descargar todos los pedidos (CSV)</button></p>
        ${l.length ? `<div class="peds">${l.slice(0, 60).map((p) => tarjetaPedido(p, urg(p))).join('')}</div>` : `<div class="vacio">${q ? `Ningún pedido coincide con «${esc(qPed)}».${window.ADMIN && window.TO.cupones().some((x) => window.TO.norm(x.codigo) === q) ? ' Es un código de descuento: <button class="enl-csv" data-p="ofertas">verlo en Ofertas</button>' : ''}` : 'No hay pedidos con ese filtro.'}</div>`}`;
    }
    if (pest === 'stock') {
      const q = window.TO.norm(qStock);
      const l = C.productos.filter((p) => !p.servicio && (!q || window.TO.norm(`${p.nombre} ${p.marca || ''}`).includes(q)) && (fStock === 'todos' || (fStock === 'bajo' ? S.productos[p.id].stock <= S.productos[p.id].minimo : p.cat === fStock)));
      const valor = C.productos.reduce((t, p) => t + (p.servicio ? 0 : S.productos[p.id].stock * p.precio * 0.6), 0);
      return `<p class="intro">Es el mismo stock que usan la tienda online y el asistente: ${SINWA ? 'lo que se vende en la web' : 'lo que se vende en la web o se aparta por WhatsApp'} se descuenta solo. Valor aproximado del inventario a coste: <b>${euro(valor)}</b>.</p>
        <div class="filtros"><input class="buscar" id="qStock" placeholder="Buscar producto…" value="${esc(qStock)}" aria-label="Buscar producto">
          ${[['todos', 'Todo'], ['bajo', `Bajo mínimo (${bajos.length})`], ...C.categorias.filter((c) => C.productos.some((p) => p.cat === c.id && !p.servicio)).map((c) => [c.id, c.nombre])].map(([k, t]) => `<button class="chip ${fStock === k ? 'sel' : ''}" data-fstock="${esc(k)}">${esc(t)}</button>`).join('')}</div>
        <div class="tabla"><table><thead><tr><th>Producto</th><th class="n">Precio</th><th class="n">Stock</th><th>Estado</th><th></th></tr></thead><tbody>
        ${l.slice(0, 80).map((p) => { const s = S.productos[p.id]; const [c, tx] = estadoStock(p.id); const esp = S.espera.filter((e) => e.producto === p.id).length;
          return `<tr><td class="con-img"><span class="mini">${imagen(p)}</span><span><b>${esc(p.nombre)}</b><small>${esc(C.categorias.find((x) => x.id === p.cat)?.nombre || '')}${esp ? ` · ${esp} esperando` : ''}</small></span></td><td class="n">${euro(p.precio)}</td>
            <td class="n"><input class="uds" type="number" min="0" step="1" inputmode="numeric" value="${s.stock}" data-uds="${esc(p.id)}" aria-label="Unidades de ${esc(p.nombre)}"><small>aviso al quedar ${s.minimo}</small><div class="medidor ${c}"><i style="width:${Math.min(100, (s.stock / Math.max(s.minimo * 3, 1)) * 100)}%"></i></div></td>
            <td><span class="pill s-${c}">${c === 'bajo' ? 'Bajo mínimo' : tx}</span></td>
            <td class="acc"><button data-a="menos" data-id="${esc(p.id)}" title="Recuento: una menos" aria-label="Una menos">−</button><button data-a="mas" data-id="${esc(p.id)}" title="Recuento: una más" aria-label="Una más">+</button>${s.stock > 0 ? `<button data-adm="sin-stock" data-id="${esc(p.id)}">Sin stock</button>` : ''}<button class="p" data-a="llega" data-id="${esc(p.id)}">Ha llegado</button></td></tr>`; }).join('')}
        </tbody></table></div>${l.length > 80 ? `<p class="intro">Se muestran 80 de ${l.length}. Usa el buscador para afinar.</p>` : ''}`;
    }
    if (pest === 'atencion') pest = 'hoy'; // la columna de Atención ya no existe: el asistente atiende solo
    if (pest === 'atencion' && window.ACCESO?.invitado()) return '<div class="vacio">Las conversaciones con clientes solo las ve el equipo con cuenta. Inicia sesión para verlas.</div>';
    if (pest === 'atencion') {
      const canales = Object.keys(S.chats).filter((k) => S.chats[k].length).sort((a, b) => (S.chats[b].at(-1)?.ts || 0) - (S.chats[a].at(-1)?.ts || 0)); // la conversación más reciente, primero const canal = S.chats[S.canal]?.length ? S.canal : canales[0] || 'web'; S.canal = canal; const chat = window.TO.chatDe(canal);
      const nombreCanal = (k) => { const m = (S.chats[k] || []).at(-1); const h = m ? new Date(m.ts).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''; return (C.personas || {})[k]?.nombre || S.sesion?.[k]?.nombre || (k === 'web' ? 'Chat de la web' : `${String(k).startsWith('app') ? 'App' : 'Web'}${h ? ` · ${h}` : ''}`); }; // con servidor, cada visitante tiene su canal
      return `<div class="dos-col"><div><h3>Conversaciones</h3><p class="intro">${SINWA ? 'Lo que preguntan los clientes al asistente de la web. Cuando alguien quiere hablar con vosotros, el asistente le abre vuestro WhatsApp con su pregunta ya escrita.' : 'Lo que el cliente habla con el asistente. Si pide una persona o el asistente no sabe, contestáis vosotros desde aquí y le llega al mismo chat.'}</p>
          ${canales.length > 1 ? `<div class="filtros">${canales.map((k) => `<button class="chip ${k === canal ? 'sel' : ''}" data-canal="${esc(k)}">${esc(nombreCanal(k))}</button>`).join('')}</div>` : ''}
          <div class="chat-p">${chat.length ? chat.slice(-30).map((m) => `<div class="m ${m.dir}"><div class="b">${m.persona ? '<span class="quien">Equipo</span>' : ''}${fmt(m.txt)}<span class="h">${hora(m.ts)}</span></div></div>`).join('') : '<div class="vacio">Aún no ha escrito nadie. Abre la tienda y prueba el asistente.</div>'}</div>
          ${SINWA ? '' : '<form id="fResp" class="resp"><input id="resp" placeholder="Escribe como persona del equipo…" aria-label="Respuesta" autocomplete="off"><button class="p">Enviar</button></form>'}</div>
        <div><h3>Esperando reposición <span class="cuenta">${S.espera.length}</span></h3>
          ${S.espera.length ? S.espera.map((e) => `<div class="tarea"><div><b>${esc(e.nombre)}</b><p>${esc(prodCfg(e.producto)?.nombre)}</p></div><span class="sec">se le avisa al pulsar «Ha llegado»</span></div>`).join('') : '<div class="vacio">Nadie esperando.</div>'}
          <h3>Avisos del asistente</h3>
          ${avisos.filter((a) => a.tipo !== 'stock').length ? avisos.filter((a) => a.tipo !== 'stock').map((a) => `<div class="tarea at"><div><b>${a.tipo === 'sistema' ? 'Aviso de la tienda' : a.tipo === 'humano' ? (SINWA ? 'Ha pasado a vuestro WhatsApp' : 'Pide una persona') : 'No supo contestar'}</b><p>${esc(a.txt)}</p></div><button data-a="hecho" data-id="${a.id}">Hecho</button></div>`).join('') : '<div class="vacio">Sin avisos.</div>'}</div></div>`;
    }
    if (pest === 'cifras') {
      const dias = []; for (let i = 13; i >= 0; i--) { const a = hoy0() - i * DIA; const l = peds.filter((p) => p.ts >= a && p.ts < a + DIA && ventas(p)); const d = new Date(a); dias.push({ total: l.reduce((t, p) => t + p.total, 0), n: l.length, corta: `${d.getDate()}/${d.getMonth() + 1}`, etq: d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) }); }
      const d30 = peds.filter((p) => p.ts >= hoy0() - 20 * DIA && ventas(p));
      const total = d30.reduce((t, p) => t + p.total, 0);
      const porProd = {}; const porCat = {}; const porPago = {};
      for (const p of d30) { porPago[pagoTx(p)] = (porPago[pagoTx(p)] || 0) + 1; for (const l of p.lineas) { const c = prodCfg(l.id); if (!c) continue; porProd[c.nombre] = (porProd[c.nombre] || 0) + l.cant; const cn = C.categorias.find((x) => x.id === c.cat)?.nombre || 'Otros'; porCat[cn] = (porCat[cn] || 0) + l.precio * l.cant; } }
      const top = Object.entries(porProd).sort((a, b) => b[1] - a[1]).slice(0, 7); const cats = ((l) => l.length > 7 ? [...l.slice(0, 6), ['Otras', l.slice(6).reduce((a, x) => a + x[1], 0)]] : l)(Object.entries(porCat).sort((a, b) => b[1] - a[1])); const pagos = Object.entries(porPago).sort((a, b) => b[1] - a[1]);
      const wa = d30.filter((p) => p.origen === 'whatsapp').length;
      return `<div class="kpis">
          <div class="kpi"><b>${euro(total)}</b><span>Vendido en las últimas 3 semanas (IVA incluido)</span></div>
          <div class="kpi"><b>${d30.length}</b><span>Pedidos en las últimas 3 semanas</span></div>
          <div class="kpi"><b>${euro(d30.length ? total / d30.length : 0)}</b><span>Gasto medio por pedido</span></div>
          ${SINWA ? (() => { const s7 = dias.slice(7).reduce((t, d) => t + d.total, 0), a7 = dias.slice(0, 7).reduce((t, d) => t + d.total, 0); const v = a7 ? Math.round(100 * (s7 - a7) / a7) : 0; return `<div class="kpi k-sem ${v >= 0 ? 'sube' : 'baja'}"><b>${euro(s7)}</b><span>Últimos 7 días${a7 ? ` · <em>${v >= 0 ? '▲' : '▼'} ${Math.abs(v)} %</em> frente a los 7 anteriores` : ''}</span></div>`; })() : `<div class="kpi"><b>${d30.length ? Math.round((wa / d30.length) * 100) : 0} %</b><span>Pedidos que entran por WhatsApp</span></div>`}</div>
        <div class="bloque"><h3>Ventas por día <span class="sec">últimos 14 días · hoy, más claro</span></h3>${barrasDias(dias)}</div>
        <div class="tres-col"><div class="bloque"><h3>Lo que más se vende <span class="sec">unidades</span></h3>${barraH(top, top[0]?.[1] || 1)}</div>
          <div class="bloque"><h3>Ventas por categoría <span class="sec">productos, sin gastos de envío</span></h3>${barraH(cats, cats[0]?.[1] || 1, euro)}</div>
          <div class="bloque"><h3>Cómo pagan <span class="sec">pedidos</span></h3>${barraH(pagos, pagos[0]?.[1] || 1)}</div></div>`;
    }
    return vistaLogs() + (window.SEGURIDAD?.extra?.() || '') + (C.propuesta && demoVale() ? `<div class="bloque demo-b"><h3>Datos de ejemplo</h3><p class="nota">Mientras la tienda no abra puedes probarlo todo sin miedo: con este botón vuelve al punto de partida.</p><button class="b2" data-a="reiniciar">Volver a los datos de ejemplo</button></div>` : '');
  }
  function pintar(conservaFoco = false) {
    try { pintar0(conservaFoco); } catch (err) {
      console.error(err);
      $('cont').innerHTML = `<div class="vacio fallo" role="alert"><b>No se ha podido mostrar esta pestaña.</b><p>Los datos están a salvo. Prueba otra vez; si se repite, recarga la página.</p><button class="p" data-a="reintentar">Reintentar</button></div>`;
    }
  }
  // en las pestañas largas, atajos a cada bloque (Usuarios: clientes, puntos, boletín; Ofertas: rebajas, códigos)
  function saltos() {
    const blq = [...document.querySelectorAll('#cont .bloque')].map((b) => ({ b, t: (b.querySelector('h3')?.childNodes[0]?.textContent || b.querySelector('h3')?.textContent || '').trim() })).filter((x) => x.t);
    if (!['usuarios', 'ofertas'].includes(pest) || blq.length < 3) return;
    const nav = document.createElement('nav'); nav.className = 'saltos'; nav.setAttribute('aria-label', 'Ir a');
    nav.innerHTML = blq.map((x, i) => { x.b.id ||= `blq-${pest}-${i}`; return `<button type="button" data-salta="${x.b.id}">${esc(x.t)}</button>`; }).join('');
    document.querySelector('#cont .cont-cab')?.after(nav);
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-salta]'); if (!b) return; document.getElementById(b.dataset.salta)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  function pintar0(conservaFoco = false) {
    const S = E(); const n = { planes: (S.planes || []).filter((x) => x.estado === 'nuevo').length, hoy: abiertos().filter((p) => ['pagado', 'preparado', 'pendiente'].includes(p.estado)).length, stock: C.productos.filter((p) => !p.servicio && S.productos[p.id].stock <= S.productos[p.id].minimo).length, atencion: S.avisos.filter((a) => !a.hecho && a.tipo !== 'stock').length, notas: S.soloLectura ? 0 : (Array.isArray(S.notas) ? S.notas : []).filter((x) => !x.hecha).length };
    $('pest').innerHTML = [['hoy', 'Hoy'], ['pedidos', 'Pedidos'], ...(C.productos.some((p) => p.servicio) ? [['planes', 'Planes']] : []), ...(window.ADMIN ? [['productos', 'Productos'], ['ofertas', 'Ofertas y códigos']] : [['stock', 'Stock']]), ...(C.cuentas ? [['usuarios', 'Usuarios']] : []), ['notas', 'Notas'], ['cifras', 'Estadísticas'], ['mov', 'Actividad']].map(([k, t]) => `<button role="tab" aria-selected="${k === pest}" class="${k === pest ? 'sel' : ''}" data-p="${k}">${ICO[k] || ''}<span>${t}</span>${(n[k] ?? (k === 'productos' ? n.stock : 0)) ? `<span class="n ${['stock', 'productos'].includes(k) ? 'mal' : ''}">${n[k] ?? n.stock}</span>` : ''}</button>`).join('');
    const foco = conservaFoco && ['qStock', 'qProd', 'qPed', 'qLog', 'qUsu'].includes(document.activeElement?.id) ? document.activeElement.id : null;
    // un formulario a medio rellenar no se pierde porque entre un pedido y el panel se repinte
    const medias = conservaFoco && $('cont').dataset.pest === pest ? [...$('cont').querySelectorAll('[data-borrador][data-sucio]')].map((f) => ({ k: f.dataset.borrador, v: [...f.querySelectorAll('input,select,textarea')].map((i) => (i.type === 'checkbox' ? i.checked : i.value)) })) : [];
    // la copia lleva un archivo elegido, que no se puede volver a poner: se conserva el bloque entero. Y las unidades que se están escribiendo, también
    const mismo = conservaFoco && $('cont').dataset.pest === pest; const entero = mismo ? $('cont').querySelector('[data-entero][data-medio]') : null; const act = document.activeElement; const ud = mismo && act?.dataset?.uds && act.dataset.medio ? { id: act.dataset.uds, v: act.value } : null; if (ud) delete act.dataset.medio; const enfoca = entero?.contains(act) ? act : null;
    $('cont').dataset.pest = pest;
    $('cont').innerHTML = `<header class="cont-cab"><span class="cab-ic" aria-hidden="true">${ICO[pest] || ''}</span><div class="cab-t"><h2>${TIT[pest] || ''}</h2>${DESC[pest] ? `<p>${DESC[pest]}</p>` : ''}${GUIA[pest] ? `<details class="guia"${guiaAb[pest] ? ' open' : ''}><summary>¿Cómo se usa?</summary><ol>${GUIA[pest].map((x) => `<li>${esc(x)}</li>`).join('')}</ol></details>` : ''}</div><span class="cab-f">${new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</span></header>` + vista();
    saltos();
    if (foco && $(foco)) { const i = $(foco); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    for (const m of medias) { const f = $('cont').querySelector(`[data-borrador="${m.k}"]`); const l = f ? [...f.querySelectorAll('input,select,textarea')] : []; if (!l.length || l.length !== m.v.length) continue; l.forEach((i, x) => { if (i.type === 'checkbox') i.checked = m.v[x]; else i.value = m.v[x]; }); f.dataset.sucio = '1'; }
    if (entero) { const nuevo = $('cont').querySelector('[data-entero]'); if (nuevo) { nuevo.replaceWith(entero); enfoca?.focus(); } }
    if (ud) { const i = $('cont').querySelector(`[data-uds="${CSS.escape(ud.id)}"]`); if (i) { i.value = ud.v; i.dataset.medio = '1'; i.focus(); } }
    if (pest === 'ofertas') window.ADMIN?.despues();
    const cp = $('cont').querySelector('.chat-p'); if (cp) cp.scrollTop = 1e9;
  }
  document.addEventListener('input', (e) => { const f = e.target.closest?.('[data-borrador]'); if (f) f.dataset.sucio = '1'; const m = e.target.closest?.('[data-entero]') || (e.target.dataset?.uds ? e.target : null); if (m) m.dataset.medio = '1'; });
  // unidades escritas antes de un repintado: el navegador ya no las da por cambiadas al salir de la casilla, así que se guardan aquí
  document.addEventListener('change', (e) => { if (e.target.dataset?.uds) delete e.target.dataset.medio; }, true);
  document.addEventListener('focusout', (e) => { const i = e.target; if (i.dataset?.uds && i.dataset.medio && i.isConnected) { delete i.dataset.medio; i.dispatchEvent(new Event('change', { bubbles: true })); } });
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const d = b.dataset; if (String(d.a || '').startsWith('fid-') || ['cup-editar', 'cup-nuevo', 'quitar-rebajas'].includes(d.adm)) document.querySelectorAll('#cont [data-sucio]').forEach((f) => { delete f.dataset.sucio; });
    if (d.usu) { fichaUsuario(d.usu); return; }
    if (window.ADMIN?.click(b, d)) return;
    if (d.p) { if (d.p === 'pedidos' && pest !== 'pedidos') qPed = ''; pest = d.p; history.replaceState(null, '', `#p=${pest}`); $('cont').classList.remove('entra'); void $('cont').offsetWidth; $('cont').classList.add('entra'); pintar(); return; }
    if (d.fped) { fPed = d.fped; qPed = ''; pintar(); return; } // elegir una fase quita la búsqueda: si no, el botón parece que no hace nada
    if (d.fplan) { fPlan = d.fplan; pintar(); return; }
    if (d.plan && d.planE) { window.TO.estadoPlan(d.plan, d.planE); toast(d.planE === 'contacto' ? 'Apuntado: ya estáis hablando con el cliente.' : d.planE === 'entregado' ? 'Plan entregado ✔' : 'Plan reabierto.'); return; }
    if (d.a === 'imprime') { // hoja de preparación de un pedido: lo que va dentro de la caja
      const p = E().pedidos.find((x) => x.id === d.id); if (!p) return; const c = p.cliente || {}; const inv = window.ACCESO?.invitado();
      document.getElementById('imprime')?.remove(); const h = document.createElement('div'); h.id = 'imprime';
      h.innerHTML = `<header><div><b>${esc(C.nombre)}</b><small>${esc(C.direccion || '')}${C.telefono ? ` · ${esc(C.telefono)}` : ''}</small></div><div class="imp-n"><small>Pedido</small><b>${esc(p.id)}</b><small>${fechaCorta(p.ts)} · ${hora(p.ts)}</small></div></header>
        <section class="imp-dos"><div><h4>Cliente</h4><p><b>${esc(inv ? '•••' : nomCli(c))}</b>${!inv && c.tel ? `<br>${esc(c.tel)}` : ''}${!inv && c.email ? `<br>${esc(c.email)}` : ''}</p></div>
          <div><h4>${p.envio === 'tienda' ? 'Recoge en tienda' : `Envío con ${esc(C.envio.empresa)}`}</h4><p>${p.envio === 'tienda' ? 'Lo recoge el cliente.' : (!inv && (c.direccion || c.dir) ? `${esc(c.direccion || c.dir)}${c.cp || c.ciudad ? `<br>${esc([c.cp, c.ciudad].filter(Boolean).join(' '))}` : ''}` : 'Sin dirección apuntada en el pedido')}</p></div></section>
        <table><thead><tr><th>✓</th><th>Uds.</th><th>Producto</th><th>Sabor / talla</th></tr></thead><tbody>${p.lineas.map((x) => `<tr><td class="imp-c"></td><td><b>${x.cant}</b></td><td>${esc(prodCfg(x.id)?.nombre || x.id)}${x.regalo ? ' <em>(regalo)</em>' : ''}${x.canje ? ' <em>(premio)</em>' : ''}</td><td>${x.var ? esc(x.var) : faltaElegir(x) ? '<b>Preguntar al cliente</b>' : ''}</td></tr>`).join('')}</tbody></table>
        <p class="imp-tot">${((u) => `${u} ${u === 1 ? 'unidad' : 'unidades'}`)(p.lineas.reduce((t, x) => t + x.cant, 0))} · Total del pedido: <b>${euro(p.total)}</b> · ${esc(pagoTx(p))}</p>
        ${p.notas ? `<p class="imp-nota"><b>Nota:</b> ${esc(p.notas)}</p>` : ''}${p.desiste && p.estado !== 'anulado' ? '<p class="imp-cobro">EL CLIENTE HA DESISTIDO: MIRAD EL PEDIDO ANTES DE ENVIARLO</p>' : ''}${porCobrar(p) ? `<p class="imp-cobro">COBRAR AL ${p.envio === 'tienda' ? 'RECOGERLO' : 'ENTREGAR'}: ${euro(p.total)}</p>` : ''}
        <footer>Preparado por: ____________________ &nbsp; Fecha: ___________</footer>`;
      document.body.append(h); document.body.classList.add('imprimiendo'); const fin = () => { document.body.classList.remove('imprimiendo'); h.remove(); removeEventListener('afterprint', fin); };
      addEventListener('afterprint', fin); setTimeout(() => { try { window.print(); } catch { fin(); } }, 60); return;
    }
    // un nombre que empiece por = + - @ se abriría en Excel como fórmula: con un apóstrofo delante es solo texto
    const celda = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/^(?=\s*[=+\-@＝＋－＠])/, "'")}"`;
    if (d.a === 'csv-pedidos') { // todos los pedidos, para la gestoría o para una hoja de cálculo
      if (window.ACCESO?.invitado()) { toast('Como invitado no se pueden descargar los pedidos.'); return; }
      const q = celda; const num = (v) => String(Math.round((v || 0) * 100) / 100).replace('.', ',');
      const filas = E().pedidos.slice().sort((a, b) => a.ts - b.ts).map((p) => { const c = p.cliente || {}; return [p.id, new Date(p.ts).toISOString().slice(0, 16).replace('T', ' '), nomCli(c), c.email || '', c.tel || '', nombreEstado(p), pagoTx(p), p.servicio ? 'Plan' : p.envio === 'tienda' ? 'Recogida en tienda' : C.envio.empresa, p.lineas.map((x) => `${x.cant} x ${prodCfg(x.id)?.nombre || x.id}${x.var ? ` (${x.var})` : ''}`).join(' | '), p.cupon?.codigo || '', num(p.cupon?.descuento), num(p.gastos), num(p.total), num(p.total - p.total / 1.21)].map(q).join(';'); });
      const csv = '\ufeff' + ['numero', 'fecha', 'cliente', 'correo', 'telefono', 'estado', 'pago', 'entrega', 'productos', 'cupon', 'descuento', 'envio', 'total', 'iva incluido (21 %)'].join(';') + '\n' + filas.join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `pedidos-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast(`Descargados ${filas.length} pedidos.`); return;
    }
    if (d.a === 'csv-ofertas') { const l = (E().clientes || []).filter((c) => c.marketing); const csv = 'nombre;correo;alta;acepta ofertas desde;texto aceptado\n' + l.map((c) => [c.nombre, c.email, c.alta ? new Date(c.alta).toISOString().slice(0, 10) : '', c.consentimiento?.ofertas ? new Date(c.consentimiento.ofertas).toISOString().slice(0, 16).replace('T', ' ') : '', c.consentimiento?.texto].map(celda).join(';')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })); a.download = `clientes-ofertas-${C.id}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); return; }
    if (d.fnota) { fNota = d.fnota; editNota = null; pintar(); return; }
    if (d.a === 'nota-nueva') { notaNueva(); return; }
    if (String(d.a || '').startsWith('nota-')) {
      if (d.a === 'nota-cancela') { editNota = null; pintar(true); return; }
      if (window.ACCESO?.invitado?.() || E().soloLectura) { toast('Con esta cuenta no se pueden cambiar las notas.'); return; }
      const S = E(); const x = (Array.isArray(S.notas) ? S.notas : []).find((n) => n.id === d.id); if (!x) { pintar(true); return; }
      if (d.a === 'nota-hecha') { x.hecha = !x.hecha; if (x.hecha) { x.hechaTs = Date.now(); x.hechaPor = String(document.querySelector('#usuario b')?.textContent || '').trim().slice(0, 60) || 'Equipo'; } else { delete x.hechaTs; delete x.hechaPor; } guardaNotas(x.hecha ? 'Nota marcada como hecha.' : 'La nota vuelve a pendientes.'); return; }
      if (d.a === 'nota-fija') { x.fija = !x.fija; guardaNotas(x.fija ? 'Nota fijada arriba.' : 'Nota soltada.'); return; }
      if (d.a === 'nota-edita') { editNota = x.id; borradorEd = x.txt; pintar(true); setTimeout(() => { const t = document.getElementById('notaEd'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, 0); return; }
      if (d.a === 'nota-guarda') { const t = String(document.getElementById('notaEd')?.value ?? borradorEd).trim().slice(0, 2000); if (!t) { toast('La nota no puede quedar vacía: usa «Borrar».'); return; } if (t !== x.txt) { x.txt = t; x.ed = Date.now(); } editNota = null; guardaNotas('Nota guardada.'); return; }
      if (d.a === 'nota-borra') { if (!(await pide({ titulo: '¿Borrar esta nota?', texto: x.txt.length > 120 ? `${x.txt.slice(0, 120)}…` : x.txt, ok: 'Sí, borrar', peligro: true }))) return; { const A = E(); A.notas = (A.notas || []).filter((n) => n.id !== x.id); } /* la lista de ahora: mientras se leía el cuadro ha podido refrescarse */ if (editNota === x.id) editNota = null; guardaNotas('Nota borrada.'); return; }
    }
    if (d.flog) { fLog = d.flog; pintar(); return; }
    if (d.rlog) { rLog = d.rlog; pintar(); return; }
    if (d.verped) { pest = 'pedidos'; fPed = 'todos'; fOri = ''; qPed = d.verped; history.replaceState(null, '', `#p=pedidos`); pintar(); setTimeout(() => { const det = document.querySelector('#cont .ped details.ped-res'); if (det) det.open = true; }, 30); return; }
    if ('fori' in d) { fOri = d.fori; pintar(); return; }
    if (d.canal) { E().canal = d.canal; window.TO.guardar(); pintar(); return; }
    if (d.fstock) { fStock = d.fstock; pintar(); return; }
    if (d.a === 'reintentar') { pintar(); return; }
    if (d.a === 'ped-nota') { if (window.ACCESO?.invitado?.() || E().soloLectura) { toast('Con esta cuenta no se pueden escribir notas.'); return; }
      const p0 = E().pedidos.find((x) => x.id === d.id); const n = await pide({ titulo: `Nota del pedido ${d.id}`, texto: 'La ve todo el equipo en el pedido y sale en la hoja que se imprime. El cliente no la ve. Déjala vacía para quitarla.', campo: 'texto', valor: p0?.notas || '', largo: 200, ayuda: 'Por ejemplo: llamar antes de entregar', ok: 'Guardar nota' }); if (n === null) return;
      const p = E().pedidos.find((x) => x.id === d.id); if (!p) return; if (n) p.notas = n; else delete p.notas; window.TO.guardar(); pintar(true); toast(n ? 'Nota guardada en el pedido.' : 'Nota quitada.'); return; }
    if (d.a === 'estado') { let extra = {}; const ped0 = E().pedidos.find((x) => x.id === d.id); if (!ped0) return; const era = ped0.estado; const sgAntes = ped0.seguimiento; const quien = nomCli(ped0.cliente);
      if (ped0.desiste && ['preparado', 'enviado', 'listo'].includes(d.e) && !(await pide({ titulo: `El cliente ha desistido del pedido ${d.id}`, texto: `${desisteTx(ped0)} ¿Seguro que quieres seguir?`, ok: 'Seguir de todas formas', peligro: true }))) return;
      if (d.e === 'enviado') { const sg = await pide({ titulo: `Entregar ${d.id} a ${C.envio.empresa}`, texto: `Pedido de ${quien}. Si tienes el número de seguimiento de ${C.envio.empresa}, escríbelo: el cliente lo ve en su cuenta, dentro del pedido (no le llega un correo). Puedes dejarlo vacío.`, campo: 'texto', ayuda: 'Número de seguimiento (opcional)', ok: 'Marcar como enviado' }); if (sg === null) return; extra = { seguimiento: sg }; }
      if (d.e === 'anulado' && !(await pide({ titulo: `¿Anular el pedido de ${quien}?`, texto: `${d.id} · ${euro(ped0.total)} · ${ped0.lineas.slice(0, 3).map((l) => `${l.cant} × ${prodCfg(l.id)?.nombre || l.id}`).join(', ')}${ped0.lineas.length > 3 ? ` y ${ped0.lineas.length - 3} más` : ''}. ` + (() => { const pa = E().pedidos.find((x) => x.id === d.id); const cobrado = pa && ['pagado', 'preparado', 'listo', 'enviado'].includes(pa.estado) && !['reembolso', 'tienda'].includes(pa.pago); return `Las unidades vuelven al stock. ${pa?.cliente?.email ? 'El cliente recibe un aviso por correo.' : 'Este cliente no dejó correo: si hace falta, avísale por teléfono.'}${cobrado ? ' Ya estaba pagado: el dinero se devuelve aparte, por el mismo medio de pago (el portal no lo hace solo).' : ''} No se puede deshacer.${pa?.estado === 'enviado' ? ' Si solo está mal el número de seguimiento o el estado, no lo anules: se corrige en «Resumen de la compra».' : ''}`; })(), ok: 'Sí, anular', peligro: true }))) return; { const y = E().pedidos.find((x) => x.id === d.id); if (!y || y.estado !== era) { toast(`El pedido ${d.id} ha cambiado mientras tanto${y?.estado === 'anulado' ? ': ahora está anulado' : ''}. Míralo otra vez antes de tocarlo.`); pintar(true); return; } } /* p. ej. lo anula otra persona mientras aquí se escribe el seguimiento */ estadoPedido(d.id, d.e, extra); const pp = E().pedidos.find((x) => x.id === d.id); const vuelve = ['preparado', 'listo', 'enviado', 'entregado'].includes(d.e) && era !== 'pendiente' && !ped0.servicio; /* marcar por error se puede deshacer; cobrar y anular no: ya ha salido un correo */ toast(`Pedido ${d.id}, de ${quien}: ${d.e === 'entregado' && pp?.envio === 'tienda' ? 'recogido' : ESTADOS[d.e].toLowerCase()}${extra.seguimiento ? `, con el seguimiento ${extra.seguimiento}` : ''}. ${d.e !== 'anulado' ? '' : pp?.cliente?.email ? 'Le avisamos por correo.' : pp?.cliente?.canal ? 'Avisado por el chat de la web.' : 'No dejó correo: avísale por teléfono si hace falta.'}`, vuelve ? () => { const x = E().pedidos.find((y) => y.id === d.id); if (!x || x.estado !== d.e) return; estadoPedido(d.id, era, { seguimiento: sgAntes }); if (era !== 'enviado' && !sgAntes && x.seguimiento) { delete x.seguimiento; window.TO.cambio(); } toast(`Pedido ${d.id}, de ${quien}: ${era === 'pagado' ? 'vuelve a «Por preparar»' : `vuelve a estar ${ESTADOS[era].toLowerCase()}`}.`); pintar(true); } : null); }
    if (d.a === 'sg-cambia') { const p = E().pedidos.find((x) => x.id === d.id); if (!p) return; const n = await pide({ titulo: `Seguimiento de ${d.id}`, texto: `Pedido de ${nomCli(p.cliente)}. El cliente lo ve en su cuenta, dentro del pedido.`, campo: 'texto', valor: p.seguimiento || '', ayuda: 'Número de seguimiento', ok: 'Guardar' }); if (n === null) return; window.TO.seguimientoPedido(d.id, n); toast(n.trim() ? `Seguimiento de ${d.id}: ${n.trim()}.` : `${d.id} queda sin número de seguimiento.`); pintar(true); return; }
    if (d.a === 'paso-atras') { const p = E().pedidos.find((x) => x.id === d.id); const a = p && ANTES(p); if (!a) return; if (!(await pide({ titulo: `¿Volver a «${nomPaso(a)}»?`, texto: `${d.id}, de ${nomCli(p.cliente)}. Es para corregir un error: al cliente no le llega nada.`, ok: 'Sí, volver' }))) return; const y = E().pedidos.find((x) => x.id === d.id); if (!y || ANTES(y) !== a) return; if (a === 'preparado' && y.seguimiento) window.TO.seguimientoPedido(d.id, ''); estadoPedido(d.id, a, { seguimiento: y.seguimiento }); toast(`Pedido ${d.id}, de ${nomCli(p.cliente)}: vuelve a «${nomPaso(a)}».`); pintar(true); return; }
    if (d.a === 'llega') { const p = prodCfg(d.id); const n = await pide({ titulo: '¿Cuántas unidades han llegado?', texto: p.nombre, campo: true, valor: 12, rapidos: [6, 12, 24, 48], ok: 'Sumar al stock' }); if (n > 0) { const av = entrada(d.id, Math.round(n)); toast(av.length ? `+${n} en stock. Avisados${SINWA ? '' : ' por WhatsApp'}: ${av.join(', ')}.` : `+${n} ${p.nombre} en stock.`); } }
    if (d.a === 'mas') ajuste(d.id, 1);
    if (d.a === 'menos') ajuste(d.id, -1);
    if (d.a === 'fid-guarda' || d.a === 'fid-mas' || String(d.a || '').startsWith('fid-quita')) {
      if (window.ACCESO?.invitado()) { toast('Como invitado no se puede cambiar.'); return; }
      const caja = document.querySelector('[data-borrador="puntos"]');
      if (d.a === 'fid-mas') { const x = { id: `p${Date.now().toString(36)}`, nombre: '', tipo: 'descuento', borr: true }; fidNuevos.push(x); caja.dataset.sucio = '1'; caja.querySelector('tbody').insertAdjacentHTML('beforeend', filaFid(x)); const n = caja.querySelector('tbody tr:last-child [data-k="nombre"]'); n.scrollIntoView({ block: 'center' }); n.focus(); return; }
      if (d.a.startsWith('fid-quita') && fidNuevos.some((x) => x.id === d.a.slice(10))) { fidNuevos = fidNuevos.filter((x) => x.id !== d.a.slice(10)); b.closest('tr').remove(); return; }
      if (d.a === 'fid-guarda') for (const r of document.querySelectorAll('.fid-fila')) { const q = (k) => r.querySelector(`[data-k="${k}"]`); const falla = !q('nombre').value.trim() ? ['nombre', 'Ponle nombre al premio, o pulsa «Quitar».'] : !(Number(q('puntos').value) >= 1) ? ['puntos', '¿Cuántos puntos cuesta este premio?'] : q('tipo').value === 'producto' ? !q('producto').value && ['producto', 'Elige qué producto se lleva.'] : !(Number(String(q('valor').value).replace(',', '.')) > 0) && ['valor', '¿Cuántos euros descuenta este premio?']; if (falla) { toast(falla[1]); q(falla[0]).focus(); return; } }
      const f = (n) => document.querySelector(`[name="${n}"]`); const filas = [...document.querySelectorAll('.fid-fila')].filter((r) => d.a === 'fid-guarda' || !r.hasAttribute('data-nuevo')).map((r) => ({ id: r.dataset.id, nombre: r.querySelector('[data-k="nombre"]').value.trim(), puntos: Math.max(1, Math.round(Number(r.querySelector('[data-k="puntos"]').value) || 0)), tipo: r.querySelector('[data-k="tipo"]').value, valor: Math.max(0, Number(String(r.querySelector('[data-k="valor"]').value).replace(',', '.')) || 0), producto: r.querySelector('[data-k="producto"]').value }));
      let cat = filas.filter((x) => x.nombre).map((x) => (x.tipo === 'descuento' ? { id: x.id, nombre: x.nombre, puntos: x.puntos, tipo: 'descuento', valor: x.valor } : { id: x.id, nombre: x.nombre, puntos: x.puntos, tipo: 'producto', producto: x.producto }));
      if (d.a === 'fid-guarda') fidNuevos = [];
      if (d.a.startsWith('fid-quita')) cat = cat.filter((x) => x.id !== d.a.slice(10));
      const fAntes = { ...(E().fidelidad || {}) }; E().fidelidad = { activo: f('fidActivo').checked, porEuro: Math.max(0.1, Number(String(f('fidPorEuro').value).replace(',', '.')) || 1), catalogo: cat };
      { const F2 = E().fidelidad; const pe = (v) => `${String(v).replace('.', ',')} ${v === 1 ? 'punto' : 'puntos'} por euro`; window.TO.cuentaLog?.(`Programa de puntos ${F2.activo ? 'activo' : 'apagado'} · ${pe(F2.porEuro)}${(fAntes.porEuro ?? 1) !== F2.porEuro ? ` (antes ${pe(fAntes.porEuro ?? 1)})` : ''} · ${cat.length} premios`, { tipo: 'precio' }); } window.TO.cambio(); toast(d.a === 'fid-guarda' ? 'Programa de puntos guardado.' : 'Premio quitado.'); pintar(true); return;
    }
    if (d.a === 'baja-ofertas') { // alguien pide no recibir más ofertas (por correo o en la tienda): se le quita al momento
      if (window.ACCESO?.invitado()) { toast('Como invitado no se puede cambiar.'); return; }
      const c = (E().clientes || []).find((x) => x.email === d.email); if (!c) return; c.marketing = false; c.consentimiento = { ...(c.consentimiento || {}), baja: Date.now(), bajaVia: 'portal' };
      window.TO.cuentaLog?.(`Baja de ofertas: ${c.email} · desde el portal`); window.TO.cambio(); toast(`${c.email} ya no recibirá ofertas.`); pintar(true); return;
    }
    if (d.a === 'bol-copia-correos' || d.a === 'bol-copia-texto') {
      const txt = d.a === 'bol-copia-correos' ? (E().clientes || []).filter((c) => c.marketing && c.email).map((c) => c.email).join(', ') : `${document.querySelector('[name="bolAsunto"]').value}\n\n${document.querySelector('[name="bolCuerpo"]').value}`;
      navigator.clipboard?.writeText(txt).then(() => toast(d.a === 'bol-copia-correos' ? 'Correos copiados: pégalos en «CCO» para que nadie vea los de los demás.' : 'Texto copiado.'), () => toast('No se ha podido copiar.'));
      if (d.a === 'bol-copia-texto') window.TO.cuentaLog?.('Boletín de ofertas: texto copiado para enviarlo'); return;
    }
    if (d.a === 'cobrado') { const x = (E().intentos || []).find((y) => y.num === d.id); if (!x) return; if (!await pide({ titulo: '¿Seguro que el banco lo ha cobrado?', texto: `Míralo antes en el panel del banco: operación ${x.num}, ${euro(x.cent / 100)}. Al aceptar se crea el pedido, se descuenta el stock y se avisa al cliente.`, ok: 'Sí, crear el pedido' })) return; const r = await window.TO.confirmaPago(x.num); toast(r.ok ? `Creado el pedido ${r.id}.` : r.msg); pintar(); return; }
    if (d.a === 'hecho') { const a = E().avisos.find((x) => x.id === d.id); if (a) { a.hecho = true; window.TO.cambio(); } }
    if (d.a === 'reiniciar' && demoVale() && await pide({ titulo: '¿Volver a los datos de ejemplo?', texto: 'Se borran los pedidos y los cambios hechos en esta demostración.', ok: 'Sí, reiniciar', peligro: true })) { window.TO.reiniciar(); toast('Datos de ejemplo restaurados.'); }
  });
  document.addEventListener('change', (e) => { if (e.target.dataset?.notaPlan) { window.TO.notaPlan(e.target.dataset.notaPlan, e.target.value); toast('Apuntes guardados.'); } });
  document.addEventListener('input', (e) => { if (e.target.id === 'qStock') { qStock = e.target.value; pintar(true); } if (e.target.id === 'qPed') { qPed = e.target.value; pintar(true); } if (e.target.id === 'qUsu') { qUsu = e.target.value; pintar(true); } if (e.target.id === 'qLog') { qLog = e.target.value; pintar(true); } });
  document.addEventListener('input', (e) => { if (e.target.id === 'notaTxt') borradorNota = e.target.value; if (e.target.id === 'notaEd') borradorEd = e.target.value; });
  document.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey)) return; if (e.target.id === 'notaTxt') { e.preventDefault(); notaNueva(); } if (e.target.id === 'notaEd' && editNota) { e.preventDefault(); document.querySelector('[data-a="nota-guarda"]')?.click(); } });
  document.addEventListener('submit', (e) => { if (e.target.id !== 'fResp') return; e.preventDefault(); const t = $('resp').value.trim(); if (!t) return; responderDesdePanel(t); toast('Enviado al chat del cliente.'); });
  // etiqueta flotante de las gráficas
  const tip = $('tip'); let act = null;
  const coloca = (x, y) => { const r = tip.getBoundingClientRect(); tip.style.transform = `translate(${Math.round(Math.min(x + 14, innerWidth - r.width - 8))}px,${Math.round(Math.max(8, y - r.height - 12))}px)`; };
  document.addEventListener('pointerover', (e) => { const el = e.target.closest?.('[data-tip]'); if (el === act) return; act = el; if (!el) { tip.classList.remove('ver'); return; } tip.textContent = el.dataset.tip; tip.classList.add('ver'); coloca(e.clientX, e.clientY); });
  document.addEventListener('pointermove', (e) => { if (act) coloca(e.clientX, e.clientY); }, { passive: true });
  document.addEventListener('focusin', (e) => { const el = e.target.closest?.('[data-tip]'); if (!el) return; const r = el.getBoundingClientRect(); tip.textContent = el.dataset.tip; tip.classList.add('ver'); coloca(r.left, r.top); });
  document.addEventListener('focusout', () => tip.classList.remove('ver'));
  if (window.ADMIN) window.ADMIN.repinta = () => pintar(true);
  if (window.SEGURIDAD) window.SEGURIDAD.repinta = () => { if (['mov', 'usuarios'].includes(pest)) pintar(true); };
  // Si el cambio viene de otra pestaña (un pedido nuevo, un mensaje) y aquí se está pulsando o escribiendo,
  // el panel espera a que se termine para repintarse: así no se pierde un clic ni lo que se teclea.
  let apretado = false; let pendiente = false;
  const escribiendo = () => { const a = document.activeElement; return !!a && $('cont').contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName); };
  const alDia = () => { if (pendiente && !apretado && !escribiendo()) { pendiente = false; pintar(true); } };
  document.addEventListener('pointerdown', () => { apretado = true; }, true);
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { apretado = false; setTimeout(alDia, 60); }, true);
  document.addEventListener('focusout', () => setTimeout(alDia, 60));
  alCambiar(() => { if (window.TO.esExterno() && (apretado || escribiendo())) { pendiente = true; return; } pendiente = false; pintar(true); });
  { const vivo = document.createElement('span'); vivo.id = 'vivo'; vivo.className = 'vivo'; vivo.setAttribute('role', 'status'); vivo.title = 'El panel se actualiza solo: lee los pedidos y mensajes nuevos cada pocos segundos';
    document.querySelector('.barra .hueco')?.before(vivo);
    // tono al entrar un pedido (dos notas suaves, sin archivos), con su botón para silenciarlo
    const KTONO = `tono-${C.id}`; let suena = localStorage.getItem(KTONO) !== 'no'; let audio = null; const tono = document.createElement('button'); tono.type = 'button'; tono.id = 'tono'; tono.className = 'vivo tono';
    const campana = () => { tono.setAttribute('aria-pressed', String(suena)); tono.setAttribute('aria-label', 'Sonido al entrar un pedido'); tono.title = suena ? 'Suena un tono al entrar un pedido. Pulsa para silenciarlo' : 'Sin sonido. Pulsa para que suene un tono al entrar un pedido'; tono.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 1 1 12 0v6l1.5 2h-15zM10 21h4"/>${suena ? '' : '<path d="M4 4l16 16"/>'}</svg>`; };
    const toca = () => { if (!suena) return; try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); const t0 = audio.currentTime + 0.02; for (const [i, hz] of [[0, 784], [1, 1047]]) { const o = audio.createOscillator(), v = audio.createGain(), t = t0 + i * 0.16; o.frequency.value = hz; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.16, t + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + 0.52); } } catch { /* sin audio en este equipo */ } };
    tono.addEventListener('click', () => { suena = !suena; localStorage.setItem(KTONO, suena ? 'si' : 'no'); campana(); toca(); }); campana(); vivo.after(tono);
    const tit = document.title; let sinVer = 0; let seq = E().seq; let msgs = Object.values(E().chats || {}).reduce((t, l) => t + l.filter((m) => m.dir === 'in').length, 0);
    const pinta = () => { const s = Math.max(0, Math.round((Date.now() - window.TO.ultimaLectura()) / 1000)); vivo.innerHTML = `<i aria-hidden="true"></i>En directo · ${s < 5 ? 'al día' : `hace ${s} s`}`; };
    pinta(); setInterval(pinta, 1000);
    alCambiar(() => {
      const S = E(); const m = Object.values(S.chats || {}).reduce((t, l) => t + l.filter((x) => x.dir === 'in').length, 0);
      if (S.seq > seq) { const nuevos = S.pedidos.filter((p) => Number(String(p.id).split('-').pop()) > seq); sinVer += nuevos.length; const p = nuevos[0]; if (p) toast(nuevos.length > 1 ? `${nuevos.length} pedidos nuevos: ${nuevos.map((x) => x.id).slice(0, 4).join(', ')}${nuevos.length > 4 ? '…' : ''}` : `Pedido nuevo ${p.id} · ${nomCli(p.cliente)} · ${euro(p.total)}`); if (p && window.TO.esExterno()) toca(); }
      else if (m > msgs && window.TO.esExterno()) { sinVer++; toast(SINWA ? '💬 Mensaje nuevo en el chat de la web' : '💬 Mensaje nuevo por WhatsApp'); }
      seq = S.seq; msgs = m;
      document.title = sinVer && document.hidden ? `(${sinVer}) ${tit}` : tit;
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { sinVer = 0; document.title = tit; } });
  }
  $('cont').classList.add('entra'); pintar();
})();
