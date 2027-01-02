/* Motor común de la tienda: estado compartido entre la tienda y el panel (localStorage),
   el asistente de la web y las utilidades. Sin servidor: es una demostración que funciona entera en el navegador.
   La configuración de cada tienda llega en window.TIENDA. */
// Si el navegador no deja guardar (cookies bloqueadas), la tienda funciona igual: se guarda solo mientras la página está abierta.
try { window.localStorage.length; window.sessionStorage.length; } catch {
  for (const n of ['localStorage', 'sessionStorage']) { const m = new Map(); Object.defineProperty(window, n, { configurable: true, value: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } } }); }
}
(() => {
  const C = window.TIENDA;
  const DEPORTE = /suplement/i.test(C.sub || ''); // el motor nació para suplementos: lo que solo tiene sentido allí se dice solo allí
  const CLAVE = `tienda-${C.id}-v4`;
  try { const viejo = `impactwere-${CLAVE}`; for (const k of Object.keys(localStorage)) if (k.startsWith(viejo)) { const n = k.slice(11); if (localStorage.getItem(n) === null) localStorage.setItem(n, localStorage.getItem(k)); localStorage.removeItem(k); } } catch { /* sin almacenamiento (consola) */ } // nombre antiguo de la clave: se pasa al nuevo sin perder el carrito ni la sesión
  const BASE = C.productos.map((p) => ({ ...p })); // catálogo de partida (los cambios del panel van encima)
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Contraseñas con ojito, igual en la tienda y en el panel: enseña lo escrito o lo tapa. Al enviar se vuelve a tapar, para que el navegador la reconozca y la guarde.
  const OJO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/><path class="raya" d="M4.5 4.5l15 15"/></svg>';
  const campoClave = (nombre, atributos) => `<span class="con-ver"><input type="password" aria-label="${esc(nombre)}" ${atributos}><button type="button" class="ver-clave" aria-label="Mostrar la contraseña" aria-pressed="false">${OJO}</button></span>`;
  if (typeof document !== 'undefined' && document.addEventListener) {
    const pon = (b, ver) => { b.previousElementSibling.type = ver ? 'text' : 'password'; b.setAttribute('aria-pressed', String(ver)); };
    document.addEventListener('mousedown', (e) => { if (e.target.closest?.('.ver-clave')) e.preventDefault(); }); // no se pierde el sitio al escribir ni se cierra el teclado del móvil
    document.addEventListener('click', (e) => { const b = e.target.closest?.('.ver-clave'); if (b) pon(b, b.getAttribute('aria-pressed') !== 'true'); });
    document.addEventListener('submit', (e) => { for (const b of e.target.querySelectorAll('.ver-clave[aria-pressed="true"]')) pon(b, false); }, true);
  }
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ%+ ]/g, ' ').replace(/\s+/g, ' ').trim();
  // Las opciones de un producto (sabores, tallas…): { nombre, opciones, fotos: {opción: foto}, info: {opción: texto}, agotadas: [opción] }.
  // Lo agotado se aparta aquí: en «opciones» queda lo que se puede comprar (así ni la tienda ni el asistente lo ofrecen) y en «todas», la lista entera.
  const conAgotadas = (p) => { const v = p.variantes; const ag = v?.agotadas || []; if (!ag.length) return p; const op = v.opciones.filter((o) => !ag.includes(o)); return op.length && op.length < v.opciones.length ? { ...p, variantes: { ...v, opciones: op, todas: v.opciones } } : p; };
  const CATS0 = [...C.categorias]; const MENU0 = C.menu ? [...C.menu] : null; // las de partida; las que crea el equipo se añaden detrás
  const idCategoria = (nombre) => { const k = norm(nombre); const ya = C.categorias.find((c) => norm(c.nombre) === k) || (E.cat.cats || []).find((c) => norm(c.nombre) === k); if (ya) return ya.id; const id = `c-${k.replace(/[^a-z0-9]+/g, '-').slice(0, 30)}`; (E.cat.cats ||= []).push({ id, nombre: String(nombre).trim().slice(0, 40) }); return id; };
  const euro = (n) => `${(Math.round(n * 100) / 100).toFixed(2).replace('.', ',')} €`;
  const hora = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const fechaCorta = (ts) => new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const fmt = (t) => esc(t).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>');
  const DIA = 86400e3;
  // azar con semilla, para que los datos de ejemplo sean siempre los mismos
  function azarDe(semilla) { let x = [...String(semilla)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

  const PAGOS = { tarjeta: 'Tarjeta', bizum: 'Bizum', movil: 'Google Pay / Apple Pay', paypal: 'PayPal', reembolso: 'Contra reembolso', transferencia: 'Transferencia', tienda: 'Pago en la tienda' };
  const ESTADOS = { pendiente: 'Pendiente de pago', pagado: 'Pagado', preparado: 'Preparado', enviado: 'Enviado', listo: 'Listo para recoger', entregado: 'Entregado', anulado: 'Anulado' };
  // «Contra reembolso» con recogida es pagar en la tienda. Y lo que se paga al recibirlo o al recogerlo no está cobrado hasta entonces, aunque por
  // dentro el pedido nazca «pagado» (listo para preparar): al cliente y al equipo se les dice «Confirmado»
  const nombrePago = (p) => (p.pago === 'reembolso' && p.envio === 'tienda' ? PAGOS.tienda : PAGOS[p.pago] || p.pago || '—');
  const porCobrar = (p) => ['reembolso', 'tienda'].includes(p.pago) && !['entregado', 'anulado'].includes(p.estado);
  const devuelto = (p) => !!p.desiste && !p.desiste.productos && !p.desiste.fueraDePlazo; // ha desistido del pedido entero
  const cuandoPaga = (p) => (p.envio === 'tienda' ? 'al recogerlo' : 'al recibirlo');
  const nombreEstado = (p) => (p.estado === 'pagado' && porCobrar(p) ? 'Confirmado' : p.estado === 'entregado' && p.envio === 'tienda' ? 'Recogido' : ESTADOS[p.estado] || p.estado);
  // talla, sabor o tamaño: qué falta por elegir en una línea ('' = nada). 63 productos de AJ7 lo llevan, y desde la lista se añadían sin elegirlo
  const faltaElegir = (l) => { const p = prodCfg(l.id); const o = p?.variantes?.opciones || []; if (!p || l.regalo || l.canje || (o.length ? o.includes(l.var || '') : !l.var)) return ''; return o.length ? `${/a$/i.test(p.variantes.nombre) ? 'la' : 'el'} ${p.variantes.nombre.toLowerCase()}` : 'la opción'; };
  /* un producto borrado sigue teniendo nombre en los pedidos que lo llevan: antes salía su código interno (28-12-2026) */
  const nombreDe = (id) => prodCfg(id)?.nombre || E.cat?.quitados?.[id]?.nombre || BASE.find((x) => x.id === id)?.nombre || C.retirados?.[id] /* ya no se vende en la web, pero hay pedidos que lo llevan */ || id;
  const nombreLinea = (l) => `${l.cant} × ${nombreDe(l.id)}${l.var ? ` (${l.var})` : ''}${l.regalo ? ' · regalo' : l.canje ? ' · premio por puntos' : ''}`;
  const EN_LINEA = ['tarjeta', 'bizum', 'movil', 'paypal']; // se pagan en el momento, en la página del banco
  // clave de cada compra: la misma si se pulsa dos veces o se reintenta (un pedido, nunca dos) y nadie puede adivinarla
  const claveNueva = () => { const az = new Uint8Array(16); (globalThis.crypto || {}).getRandomValues?.(az); return `${Date.now().toString(36)}-${[...az].map((x) => x.toString(16).padStart(2, '0')).join('')}`; };
  const prodCfg = (id) => (C.todos || C.productos).find((p) => p.id === id);
  const catDe = (p) => C.categorias.find((c) => c.id === p.cat);

  // ---------------------------------------------------------------- estado
  function inicial() {
    const r = azarDe(C.id);
    const productos = {};
    for (const p of BASE) {
      const minimo = p.minimo ?? (p.precio > 40 ? 3 : p.precio > 15 ? 5 : 8);
      const t = r();
      productos[p.id] = { stock: p.servicio ? 999 : p.stock ?? (p.destacado ? minimo * 3 + Math.floor(r() * 12) : t < 0.07 ? 0 : t < 0.2 ? Math.ceil(r() * minimo) : minimo + 2 + Math.floor(r() * minimo * 4)), minimo };
    }
    const vendibles = BASE.filter((p) => !p.servicio);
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
        const peso = { tarjeta: 46, bizum: 26, paypal: 14, movil: 12, reembolso: 9, transferencia: 5 }; const bolsa = C.pagos.flatMap((k) => Array(peso[k] || 5).fill(k));
        const pago = recoge && r() < 0.5 ? 'tienda' : bolsa[Math.floor(r() * bolsa.length)];
        const ts = hoy0.getTime() - d * DIA + (9 + r() * 11) * 3600e3;
        if (ts > Date.now()) continue;
        const estado = d > 1 ? 'entregado' : d === 1 ? (recoge ? 'listo' : 'enviado') : (pago === 'transferencia' ? 'pendiente' : r() < 0.5 ? 'pagado' : 'preparado');
        pedidos.push({ id: `${C.prefijo}-${++seq}`, ts, origen: r() < 0.25 && !C.contactoWhatsapp ? 'whatsapp' : 'web', cliente: { nombre: NOMBRES[Math.floor(r() * NOMBRES.length)], tel: (r(), `600000${String(seq % 1000).padStart(3, '0')}`) }, lineas, envio: recoge ? 'tienda' : 'mrw', gastos, pago, total: sub + gastos, estado });
      }
    }
    pedidos.sort((a, b) => b.ts - a.ts);
    const agot = BASE.filter((p) => productos[p.id].stock === 0 && !p.servicio);
    const espera = agot.slice(0, 2).map((p, i) => ({ tel: `60011122${i}`, nombre: NOMBRES[i + 3].split(' ')[0], producto: p.id, ts: Date.now() - (i + 2) * 3600e3 }));
    { const hab = (C.personas || {}).habitual; const pv = hab && pedidos.find((p) => p.estado === 'enviado' || p.estado === 'listo'); if (pv) pv.cliente = { nombre: hab.nombre, tel: hab.tel, canal: 'habitual' }; }
    return { v: 4, productos, pedidos, seq, espera, avisos: [], chats: { web: [] }, canal: 'web', sesion: {}, mov: [{ ts: Date.now() - 3 * 3600e3, txt: 'Stock actualizado desde la tienda online' }] };
  }
  let E;
  let recienCreado = false; // la primera copia de la demo no es un cambio de nadie: no se sube encima del servidor
  // lo guardado puede venir roto o a medias (otra versión, una extensión, el disco lleno): lo que se puede se completa; si no hay productos, se empieza de cero
  function repara(x) {
    if (!x || x.v !== 4 || !x.productos || typeof x.productos !== 'object' || Array.isArray(x.productos)) return null;
    for (const k of ['pedidos', 'espera', 'avisos', 'mov']) if (!Array.isArray(x[k])) x[k] = []; for (const k of ['chats', 'sesion']) if (!x[k] || typeof x[k] !== 'object') x[k] = {};
    for (const k of ['clientes', 'planes', 'cupones', 'intentos', 'notas', 'desistimientos']) if (k in x && !Array.isArray(x[k])) delete x[k];
    if (x.cat && !(x.cat.mod && typeof x.cat.mod === 'object' && Array.isArray(x.cat.nuevos) && Array.isArray(x.cat.borrados))) delete x.cat;
    return x;
  }
  function cargar() {
    let x = null; try { x = JSON.parse(localStorage.getItem(CLAVE)); } catch { /* rota: se empieza de cero */ } const m = x?._m; if (x) delete x._m; E = repara(x);
    if (API) { marca = E && m && m === sync.m ? m : ''; if (!marca) { sync = { ver: 0, sucio: false }; ver = 0; vista = 0; tras = []; } }
    if (!E) { E = inicial(); recienCreado = true; guardar(); } aplicaCatalogo(); cupones();
    if (API) { const g = lee(KBASE) || ''; const i = g.indexOf('|'); const suya = sync.sucio && i > 0 && g.slice(0, i) === String(vista); conBase = suya; copiaBase = suya ? g.slice(i + 1) : sync.sucio || !marca ? null : loMio(); } return E; }
  const chatDe = (c = canalWeb) => (E.chats[c] ||= []);
  let canalAct = 'web';
  // La copia de este navegador. Con servidor lleva una marca, y la ficha de sincronización dice de qué marca habla: si no casan (escribió otra pestaña, se
  // cortó a medias) o si la copia no cupo entera (unos 5 MB: miles de pedidos), no vale y se baja otra vez. Antes se quedaba la copia vieja con el número
  // de la nueva, y lo siguiente que se tocaba en el portal deshacía todo lo que había entre las dos (visto el 26-12-2026).
  let marca = '';
  function guardaCopia() {
    const txt = JSON.stringify(E); if (!API) { pon(CLAVE, txt); return txt; }
    marca = Math.random().toString(36).slice(2, 12); const con = `{"_m":"${marca}",${txt.slice(1)}`;
    try { localStorage.setItem(CLAVE, con); } catch { pon(KBASE, null); conBase = false; try { localStorage.setItem(CLAVE, con); } catch { marca = ''; pon(CLAVE, null); /* no cabe: se sigue en memoria, y al volver a abrir se baja del servidor */ } }
    return txt;
  }
  function guardar() { guardaCopia(); if (API) { if (recienCreado) { recienCreado = false; return; } if (copiaBase && copiaBase.length < 1e6) apuntaBase(); marcaSync(true); programaSubida(); } }
  // ---- modo servidor: la web, el portal y la app comparten el mismo estado (TIENDA_API = '/api/<tienda>')
  const API = (typeof window !== 'undefined' && window.TIENDA_API) || null; let tSubida = null; let enVuelo = false; let nCambios = 0;
  // versión del servidor en la que se basa la copia local y si hay cambios sin subir (sobrevive a cerrar la app o recargar)
  const KSYNC = `${CLAVE}-sync`; const KBASE = `${CLAVE}-base`; let sync = { ver: 0, sucio: false }; try { sync = { ...sync, ...JSON.parse(localStorage.getItem(KSYNC) || '{}') }; } catch { /* nada */ }
  let ver = sync.ver || 0; let primera = true;
  // Cada envío lleva su número. Si la respuesta se pierde, o si mientras viajaba se tocó algo más, el siguiente dice de cuáles viene («tras») y
  // el servidor calcula lo nuevo desde ahí: antes un «+10» se sumaba dos veces y dos cambios seguidos del portal borraban el pedido que entraba en medio.
  let tras = Array.isArray(sync.tras) ? sync.tras : []; let vista = 'vista' in sync ? sync.vista : ver; // «vista»: versión de la que sale esta copia (null = ya hay otra y aún no se ha recogido)
  // «copiaBase»: la última copia que coincidía con el servidor. Los cambios se calculan desde ella; se le manda al servidor si ya no la tiene (se reinició)
  let copiaBase = null; let conBase = false; let pideBase = false;
  const esMio = () => 'hayCupones' in E; // así recibe la tienda un cliente: solo manda lo suyo, que el catálogo, los precios y el stock los lleva el servidor
  function loMio() { if (!esMio()) return JSON.stringify(E); const { productos, cat, precios, fidelidad, cupones: _, ...mio } = E; return JSON.stringify(mio); }
  function apuntaBase() { if (conBase || !copiaBase) return; conBase = true; pon(KBASE, `${vista}|${copiaBase}`); }
  const paraSubir = (envio, previos, base, txt = loMio()) => `{"base":${JSON.stringify(vista)},"envio":"${envio}","tras":${JSON.stringify(previos)},${base ? `"desde":${copiaBase || 'null'},` : ''}"E":${txt}}`;
  let turno = 0; // cambia al entrar y al salir: lo que conteste el servidor a la sesión de antes ya no se guarda
  // con servidor, cada visitante solo recibe lo suyo: su sesión (ficha firmada) y sus canales de chat (uno por dispositivo)
  const lee = (k) => { try { return localStorage.getItem(k); } catch { return null; } }; const pon = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* nada */ } };
  const KFICHA = `${CLAVE}-ficha`; const KCANALES = `${CLAVE}-canales`; let fichaSes = (API && lee(KFICHA)) || '';
  const canalNuevo = () => { const az = new Uint8Array(26); (globalThis.crypto || {}).getRandomValues?.(az); /* 26 caracteres en base 36: unos 134 bits */ const c = `web-${Date.now().toString(36)}${[...az].map((x) => (x % 36).toString(36)).join('')}`; /* aleatorio criptográfico: este canal es la «sesión» del visitante sin cuenta */ pon(`${CLAVE}-canal-web`, c); return c; };
  let canalWeb = API ? (() => { const c = lee(`${CLAVE}-canal-web`); return /^web-[a-z0-9]{6,40}$/.test(c || '') ? c : canalNuevo(); })() : 'web';
  const misCanales = new Set([canalWeb, ...String(lee(KCANALES) || '').split(',').filter((x) => /^(web|app)-[a-z0-9]{6,40}$/.test(x))]);
  const usaCanal = (c) => { if (!API || misCanales.has(c) || !/^(web|app)-[a-z0-9]{6,40}$/.test(c)) return; misCanales.add(c); pon(KCANALES, [...misCanales].join(',')); };
  let cobrosCache = null; let humanoTok = null;
  const cabeceras = () => ({ 'Content-Type': 'application/json', ...(humanoTok ? { 'X-Turnstile': humanoTok } : {}), ...(fichaSes ? { Authorization: `Bearer ${fichaSes}` } : {}), 'X-Canales': [...misCanales].filter((c) => c !== 'web').slice(-6).join(',') });
  function ponFicha(f) { fichaSes = f || ''; pon(KFICHA, fichaSes || null); }
  // el servidor dice que esta sesión ya no vale: se sale también aquí, sin dejar los datos de esa persona en el aparato, y se avisa a la pantalla
  const caducan = []; const alCaducar = (f) => caducan.push(f);
  let aMedias = null; // portal: lo último que se tocó cuando el pase ya había caducado (dura 12 horas). Se manda al volver a entrar; solo en memoria y media hora
  function vaciaEquipo() {
    otraSesion(''); E = { ...E, pedidos: [], clientes: [], planes: [], espera: [], avisos: [], mov: [], notas: [], desistimientos: [], cupones: [], intentos: [], chats: {}, sesion: {} }; delete E.soloLectura; ver = 0; guardaCopia(); copiaBase = null; pon(KBASE, null); marcaSync(false);
    canalWeb = canalNuevo(); misCanales.clear(); misCanales.add(canalWeb); pon(KCANALES, null); // quien use después este equipo no ve el chat ni los pedidos de la persona anterior
  }
  function caducada(d) { if (!d || d.sesion !== 'caducada' || !fichaSes) return false;
    if (sync.sucio && copiaBase && !esMio() && !E.soloLectura) aMedias = { desde: copiaBase, tras, E: JSON.stringify(E), hasta: Date.now() + 30 * 60e3 }; vaciaEquipo(); caducan.forEach((f) => { try { f(); } catch { /* la pantalla se repinta igual */ } }); setTimeout(() => bajaYa(true).catch(() => {}), 0); return true; }
  function marcaSync(sucio) { if (!sucio) { tras = []; vista = ver; if (conBase) { conBase = false; pon(KBASE, null); } } sync = { ver, sucio, vista, ...(tras.length ? { tras } : {}) }; pon(KSYNC, JSON.stringify(marca ? { ...sync, m: marca } : { ver: 0, sucio: false, vista: 0 })); }
  const conectado = { ok: !API, ultima: 0 };
  // sin conexión el panel sigue funcionando y lo envía al volver, pero no puede decir que la tienda ya lo tiene (28-12-2026)
  const sinRed = () => !!API && (globalThis.navigator?.onLine === false || (!conectado.ok && !!conectado.ultima));
  const dicho = (t) => (sinRed() ? `${String(t).replace(/ (La tienda ya lo muestra así|Ya salen en «Ofertas»)\.?/, '')} Sin conexión: se enviará a la tienda cuando vuelva.` : t);
  function adopta(nuevo) { E = nuevo; aplicaCatalogo(); cupones(); const txt = guardaCopia(); copiaBase = esMio() ? loMio() : txt; pideBase = false; externo = true; try { oyentes.forEach((f) => f()); } finally { externo = false; } }
  function programaSubida() { nCambios++; clearTimeout(tSubida); tSubida = setTimeout(sube, 120); }
  async function sube() {
    tSubida = null; if (E && E.soloLectura) return; // cuenta de revisión: nada de lo que se toque aquí sube al servidor
    if (enVuelo) { tSubida = setTimeout(sube, 150); return; }
    if (primera && !ver) { await baja(); if (primera) { tSubida = setTimeout(sube, 3000); return; } } // un navegador nuevo primero lee la tienda: sus datos de ejemplo no se suben a una tienda de verdad
    enVuelo = true; const n = nCambios; const mio = turno; const enviado = JSON.stringify(E); const mia = esMio() ? loMio() : enviado; const envio = claveNueva(); const previos = tras; tras = [...previos, envio]; if (tras.length > 200) tras.splice(100, 1); /* se guarda el principio: si el servidor se reinició tras guardar el primero, sin él lo sumaría otra vez */ marcaSync(true); // hasta que conteste no se sabe si ha llegado
    try {
      const r = await fetch(`${API}/estado`, { method: 'PUT', headers: cabeceras(), body: paraSubir(envio, previos, pideBase || esMio(), mia) });
      const d = await r.json(); if (mio !== turno || caducada(d)) return;
      if (r.status === 428 && d.humano) { tras = previos; /* ese no ha entrado */ humanoTok = await tokenHumano(d.humano); if (humanoTok) { tSubida = setTimeout(sube, 50); return; } if (d.E) { ver = d.v; adopta(d.E); marcaSync(false); } return; }
      if (r.status === 412 && d.falta === 'desde' && !pideBase) { pideBase = true; tras = previos; tSubida = setTimeout(sube, 0); return; } // el servidor se ha reiniciado y no sabe de qué copia sale este cambio: se le manda
      if ((r.status === 409 || r.status === 429) && d.E) { ver = d.v; adopta(d.E); marcaSync(false); return; } // el servidor no aceptó el cambio: se queda lo que hay allí
      if (!r.ok) throw new Error(d.error || r.status); humanoTok = null; if (d.ficha) ponFicha(d.ficha); /* contraseña o correo cambiados: las demás sesiones se cierran y esta sigue con un pase nuevo */ ver = d.v; conectado.ok = true; conectado.ultima = Date.now(); copiaBase = mia; pideBase = false; if (conBase) { conBase = false; pon(KBASE, null); } if (n !== nCambios) { tras = [envio]; vista = null; if (mia.length < 1e6) apuntaBase(); } marcaSync(n !== nCambios);
      if (n === nCambios && JSON.stringify(d.E) !== enviado) { adopta(d.E); marcaSync(!!tSubida); } // otro sitio cambió algo a la vez: se queda la mezcla
    } catch { conectado.ok = false; if (mio === turno) { apuntaBase(); tSubida = setTimeout(sube, 3000); } } finally { enVuelo = false; }
  }
  async function baja() {
    if (!API || enVuelo || tSubida && nCambios) { /* hay cambios propios por subir: primero se suben */ }
    if (!API || enVuelo) return; const mio = turno;
    try {
      const r = await fetch(`${API}/estado?v=${ver}`, { cache: 'no-store', headers: cabeceras() }); const d = await r.json(); if (mio !== turno || caducada(d)) return; conectado.ok = true; conectado.ultima = Date.now();
      if (primera) { primera = false; if (sync.sucio && d.E) { programaSubida(); return; } } // al abrir: lo que quedó sin subir se sube primero (el servidor lo mezcla)
      if (d.E === null) { programaSubida(); return; } // servidor vacío: esta copia crea la tienda
      if (d.E && d.v !== ver && !enVuelo && !tSubida) { ver = d.v; adopta(d.E); marcaSync(false); } else if (d.v && !d.E) ver = d.v;
    } catch { conectado.ok = false; }
  }
  // deja en el servidor todo lo pendiente (como mucho 12 s). Si ya había una subida en camino, se espera y luego se manda lo nuevo: antes se
  // salía sin mandarlo, y a quien creaba su cuenta con mala conexión se le decía que ese correo ya tenía cuenta
  async function subeYa() { const t0 = Date.now(); while ((tSubida || enVuelo) && Date.now() - t0 < 12e3) { if (enVuelo) { await new Promise((r) => setTimeout(r, 50)); continue; } clearTimeout(tSubida); tSubida = null; await sube(); if (!conectado.ok) break; } }
  async function bajaYa(limpia) { const mio = turno; const n = nCambios; const r = await fetch(`${API}/estado`, { cache: 'no-store', headers: cabeceras() }); const d = await r.json(); if (mio !== turno || !d.E) return;
    // se ha tocado algo mientras tanto: se sube, y la respuesta trae la mezcla (antes ese cambio se perdía). Recién entrado («limpia») solo cuenta lo que
    // la persona ha hecho desde que entró: lo que quedara de antes era de la otra sesión
    if ((tSubida || enVuelo) && (!limpia || (tSubida && n !== nCambios && copiaBase && esMio() && 'hayCupones' in d.E))) return subeYa();
    ver = d.v; adopta(d.E); marcaSync(false); }
  // otra sesión (entrar o salir): lo que quedaba por subir era de la de antes, y sus respuestas tampoco valen ya
  function otraSesion(f) { turno++; clearTimeout(tSubida); tSubida = null; ponFicha(f); }
  // anti-bots (Cloudflare Turnstile): solo cuando el servidor lo pide (428, tras fallos o varias cuentas seguidas); se muestra el reto y se reintenta
  function cargaTurnstile() { if (typeof window === 'undefined' || window.turnstile) return Promise.resolve(); return new Promise((ok) => { const sc = document.createElement('script'); sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; sc.async = true; sc.onload = () => ok(); sc.onerror = () => ok(); document.head.append(sc); }); }
  async function tokenHumano(sitio) {
    if (!sitio || typeof document === 'undefined') return null; await cargaTurnstile(); if (!window.turnstile) return null;
    return new Promise((ok) => { const velo = document.createElement('div'); velo.className = 'humano-velo'; velo.setAttribute('role', 'dialog'); velo.setAttribute('aria-label', 'Comprobación anti-bots');
      velo.innerHTML = '<div class="humano-caja"><p><b>Un momento</b><br>Confirma que eres una persona para seguir.</p><div class="humano-w"></div></div>'; document.body.append(velo);
      let hecho = false; const fin = (t) => { if (hecho) return; hecho = true; velo.remove(); ok(t || null); };
      try { window.turnstile.render(velo.querySelector('.humano-w'), { sitekey: sitio, callback: fin, 'error-callback': () => fin(null), 'expired-callback': () => fin(null) }); } catch { fin(null); }
      setTimeout(() => fin(null), 90000); });
  }
  const SIN_TIENDA = { ok: false, red: true, msg: 'La tienda no responde ahora mismo. Espera un momento y vuelve a intentarlo.' }; // reiniciándose o sin conexión: no es culpa de la contraseña
  async function sesionServidor(ruta, cuerpo) { // entra en el servidor (cliente o portal) y trae lo suyo
    if (!API) return { ok: true };
    try {
      await subeYa(); let r = await fetch(`${API}/${ruta}`, { method: 'POST', headers: cabeceras(), body: JSON.stringify(cuerpo) }); let d = await r.json().catch(() => ({}));
      if (r.status === 428 && d.humano) { const tok = await tokenHumano(d.humano); if (!tok) return { ok: false, msg: 'No se ha podido comprobar que eres una persona. Inténtalo de nuevo.' }; r = await fetch(`${API}/${ruta}`, { method: 'POST', headers: cabeceras(), body: JSON.stringify({ ...cuerpo, turnstile: tok }) }); d = await r.json().catch(() => ({})); }
      if (r.status >= 500 && !d.error) return SIN_TIENDA; if (!r.ok || !d.ficha) return { ok: false, msg: d.error || 'No se ha podido entrar.' };
      otraSesion(d.ficha); await bajaYa(true); if (ruta === 'gestor' && !cuerpo.invitado) await terminaLoDeAntes(); return { ok: true };
    } catch { return SIN_TIENDA; }
  }
  // el servidor calcula qué se había cambiado («desde» → «E») y lo aplica sobre lo que haya ahora: no pisa lo que entró entre medias
  async function terminaLoDeAntes() {
    const g = aMedias; aMedias = null; if (!g || g.hasta < Date.now() || esMio() || E.soloLectura) return; const mio = turno;
    try { const r = await fetch(`${API}/estado`, { method: 'PUT', headers: cabeceras(), body: `{"base":null,"envio":"${claveNueva()}","tras":${JSON.stringify(g.tras)},"desde":${g.desde},"E":${g.E}}` }); const d = await r.json(); if (mio === turno && r.ok && d.E) { ver = d.v; adopta(d.E); marcaSync(false); } } catch { if (mio === turno) aMedias = g; /* sin conexión: queda para la próxima entrada */ }
  }
  if (API && typeof setInterval === 'function') { setTimeout(baja, 0); const iv = setInterval(baja, 2000); iv?.unref?.(); }
  const oyentes = [];
  const alCambiar = (f) => oyentes.push(f);
  const cambio = () => { guardar(); oyentes.forEach((f) => f()); };
  let externo = false; // true mientras se avisa de un cambio que viene de otra pestaña
  // con servidor, lo que hace otra pestaña llega por el servidor (mezclar aquí su copia contaba dos veces sus cambios); si allí se cierra la sesión, aquí también
  addEventListener('storage', (e) => { if (API) { if (e.key === KFICHA && fichaSes && !e.newValue) location.reload(); return; } if (e.key === CLAVE && e.newValue) { cargar(); externo = true; try { oyentes.forEach((f) => f()); } finally { externo = false; } } });
  let ultimaLectura = Date.now(); let firma = '';
  const firmaDe = () => { try { return localStorage.getItem(CLAVE)?.length + ':' + (E.seq || 0) + ':' + Object.values(E.chats || {}).reduce((t, l) => t + l.length, 0); } catch { return ''; } };
  if (typeof setInterval === 'function' && typeof document !== 'undefined' && document.addEventListener) setInterval(() => { if (document.hidden) return; ultimaLectura = Date.now(); if (API) return; const f = firmaDe(); if (firma && f !== firma) { cargar(); externo = true; try { oyentes.forEach((x) => x()); } finally { externo = false; } } firma = firmaDe(); }, 4000)?.unref?.(); // en Node (simulaciones) no mantiene vivo el proceso
  cargar();
  firma = firmaDe(); // vigilar desde el principio: un cambio hecho por fuera en los primeros segundos también cuenta

  const stock = (id) => (prodCfg(id)?.servicio ? Math.max(1, E.productos[id]?.stock ?? 1) : E.productos[id]?.stock ?? 0); /* un servicio (rutina, plan) no se agota: nunca desaparece de ofertas ni del catálogo */
  const estadoStock = (id) => { const p = E.productos[id]; if (prodCfg(id)?.servicio) return ['ok', 'Disponible']; return !p || p.stock <= 0 ? ['agotado', 'Agotado'] : p.stock <= p.minimo ? ['bajo', 'Últimas unidades'] : ['ok', 'En stock']; };
  function aviso(tipo, txt, extra = {}) { if (tipo === 'humano') return; E.avisos.unshift({ id: Math.random().toString(36).slice(2, 8), tipo, txt, ts: Date.now(), hecho: false, canal: canalAct, ...extra }); }
  function mover(txt, meta = {}) { const q = quienSoy(); E.mov.unshift({ ts: Date.now(), txt, ...meta, ...(q ? { quien: q } : {}) }); if (E.mov.length > 3000) E.mov.length = 3000; }

  // ---------------------------------------------------------------- catálogo editable desde el panel
  // Los cambios del equipo (precios, rebajas, fotos, productos nuevos, ocultos…) se guardan aparte y se aplican
  // encima del catálogo de partida. C.todos tiene todo; C.productos, solo lo que se ve en la tienda.
  const redondea = (n) => Math.round(n * 100) / 100;
  function aplicaCatalogo() {
    const k = (E.cat ||= { mod: {}, nuevos: [], borrados: [] });
    const borr = new Set(k.borrados);
    const todos = [...BASE.filter((p) => !borr.has(p.id)), ...k.nuevos].map((p) => (k.mod[p.id] ? { ...p, ...k.mod[p.id] } : p)).map(conAgotadas);
    C.todos = todos;
    { const mias = (k.cats || []).filter((c) => todos.some((p) => p.cat === c.id)); C.categorias.splice(0, C.categorias.length, ...CATS0, ...mias); if (MENU0) C.menu.splice(0, C.menu.length, ...MENU0, ...mias.map((c) => ({ id: c.id, nombre: c.nombre, cats: [c.id], propia: true }))); } // una categoría propia sin productos no se enseña
    C.productos.length = 0; C.productos.push(...todos.filter((p) => !p.oculto));
    for (const p of todos) if (!E.productos[p.id]) E.productos[p.id] = { stock: 0, minimo: 3 };
  }
  const CAMPOS = ['nombre', 'marca', 'cat', 'precio', 'antes', 'detalle', 'img', 'grande', 'variantes', 'objetivos', 'destacado', 'nuevo', 'oculto', 'uso', 'ingredientes', 'etiqueta', 'nutri'];
  /** Crea o actualiza un producto. Devuelve su id. */
  function guardarProducto(d) {
    const k = E.cat; const limpio = {};
    for (const c of CAMPOS) if (c in d) limpio[c] = d[c];
    if (d.catNueva) limpio.cat = idCategoria(d.catNueva);
    if (limpio.precio != null) limpio.precio = redondea(Number(limpio.precio));
    if (limpio.antes != null) limpio.antes = Number(limpio.antes) > limpio.precio ? redondea(Number(limpio.antes)) : null;
    if (limpio.img && !limpio.grande) limpio.grande = limpio.img;
    { const ya = d.id ? prodCfg(d.id) : null; /* solo si de verdad cambian el precio o el anterior: editar el nombre de un producto rebajado no le borra su oferta */
      if (!ya || ('precio' in limpio && limpio.precio !== ya.precio) || ('antes' in limpio && (limpio.antes || null) !== (ya.antes || null))) { if ('precio' in limpio || 'antes' in limpio) limpio.previo = null; } }
    let id = d.id; const antes = id ? prodCfg(id) : null;
    if (id && antes) { // rebajas legales: el precio tachado es el más bajo de los 30 días anteriores (art. 20 LOCM)
      const m = antes.antes ? null : minimo30(id, antes.precio); if (limpio.antes && m != null && limpio.antes > m) { mover(`Precio anterior ajustado: ${antes.nombre} ${euro(limpio.antes)} → ${euro(m)} (el más bajo de los últimos 30 días)`, { tipo: 'producto' }); limpio.antes = m; }
      if (limpio.antes && limpio.precio != null && limpio.antes <= limpio.precio) limpio.antes = null;
      if (limpio.precio != null && limpio.precio !== antes.precio) anotaPrecio(id, antes.precio, limpio.precio);
    }
    if (!id) {
      id = `n${Date.now().toString(36)}`;
      k.nuevos.push({ id, objetivos: [], ...limpio, creado: Date.now() });
      mover(`Producto nuevo: ${limpio.nombre} · ${euro(limpio.precio)}`, { tipo: 'producto' });
    } else if (k.nuevos.some((p) => p.id === id)) {
      Object.assign(k.nuevos.find((p) => p.id === id), limpio);
    } else {
      k.mod[id] = { ...(k.mod[id] || {}), ...limpio };
    }
    if (d.stock != null || d.minimo != null) {
      const s = (E.productos[id] ||= { stock: 0, minimo: 3 });
      if (d.stock != null && !antes) s.stock = Math.max(0, Math.round(Number(d.stock)));
      if (d.minimo != null) s.minimo = Math.max(0, Math.round(Number(d.minimo)));
    }
    if (antes) {
      const cambios = [];
      if (limpio.precio != null && limpio.precio !== antes.precio) cambios.push(`precio ${euro(antes.precio)} → ${euro(limpio.precio)}`);
      if ('oculto' in limpio && !!limpio.oculto !== !!antes.oculto) cambios.push(limpio.oculto ? 'oculto en la tienda' : 'visible en la tienda');
      if (limpio.nombre && limpio.nombre !== antes.nombre) cambios.push('nombre');
      if ('img' in limpio && limpio.img !== antes.img) cambios.push('foto');
      if ('detalle' in limpio && limpio.detalle !== antes.detalle) cambios.push('descripción');
      if ('variantes' in limpio && JSON.stringify(limpio.variantes?.opciones || []) !== JSON.stringify(antes.variantes?.todas || antes.variantes?.opciones || [])) cambios.push((limpio.variantes?.nombre || antes.variantes?.nombre || 'opciones').toLowerCase());
      const otros = Object.keys(limpio).some((k) => !['precio', 'oculto', 'nombre', 'img', 'detalle'].includes(k) && JSON.stringify(limpio[k] ?? null) !== JSON.stringify(antes[k] ?? null));
      if (cambios.length || otros) mover(`Producto editado: ${limpio.nombre || antes.nombre}${cambios.length ? ` (${cambios.join(', ')})` : ''}`, { tipo: 'producto' }); /* «Guardar» sin tocar nada no ensucia la Actividad */
    }
    aplicaCatalogo(); if (antes && d.stock != null) ponerStock(id, d.stock, d.stockDe); /* por aquí también se avisa a quien esperaba que volviera */ cambio(); return id;
  }
  function borrarProducto(id) {
    const p = prodCfg(id); if (!p) return; const k = E.cat; (k.quitados ||= {})[id] = { nombre: p.nombre, cat: p.cat };
    if (k.nuevos.some((x) => x.id === id)) k.nuevos = k.nuevos.filter((x) => x.id !== id); else k.borrados.push(id);
    delete k.mod[id]; mover(`Producto eliminado: ${p.nombre}`, { tipo: 'producto' }); aplicaCatalogo(); cambio();
  }
  /** Rebaja un porcentaje (o la quita, con pct = 0) a los productos que cumplen el filtro. */
  function rebaja(filtro, pct, grupo = '') { /* grupo: «Creatinas», «Marca: GN»… para que la Actividad diga a qué se aplicó */
    const l = C.todos.filter(filtro); let n = 0; const hayPromo = l.some((p) => p.previo);
    for (const p of l) {
      if (pct > 0) {
        const prev = p.previo || { precio: p.precio, antes: p.antes || null }; const base = prev.antes || prev.precio; if (!p.previo) { const m30 = minimo30(p.id, prev.precio); prev.tope = m30 != null ? Math.min(base, m30) : base; } const tope = prev.tope ?? base; /* el descuento sale siempre del precio normal; el más bajo de 30 días antes de la rebaja solo limita lo que se tacha (art. 20 LOCM). Antes se descontaba también de él, y cada campaña cobraba menos que la anterior (28-12-2026) */
        const nuevo = redondea(base * (1 - pct / 100));
        if (nuevo >= prev.precio) { if (p.previo) guardarSilencio(p.id, { precio: prev.precio, antes: prev.antes, previo: null }); continue; } // su oferta ya es mejor
        const tacha = tope > nuevo ? tope : null; if (p.previo && p.precio === nuevo && (p.antes || null) === tacha) continue; /* ya tenía esta misma rebaja */
        guardarSilencio(p.id, { precio: nuevo, antes: tacha, previo: prev });
      } else if (p.previo) guardarSilencio(p.id, { precio: p.previo.precio, antes: p.previo.antes, previo: null });
      else if (p.antes && !hayPromo) guardarSilencio(p.id, { precio: p.antes, antes: null });
      else continue;
      n++;
    }
    if (n) mover(pct > 0 ? `Rebaja del ${pct} % aplicada a ${n} productos${grupo ? ` (${grupo})` : ''}` : `Rebajas quitadas de ${n} productos${grupo ? ` (${grupo})` : ''}`, { tipo: 'precio' });
    aplicaCatalogo(); cambio(); return n;
  }
  // historial de precios de venta (para las rebajas): se apunta el precio de antes y el nuevo cada vez que cambia
  function anotaPrecio(id, viejo, nuevo) { const h = ((E.precios ||= {})[id] ||= []); const ahora = Date.now(); if (!h.length && viejo != null) h.push({ ts: ahora, precio: viejo }); h.push({ ts: ahora, precio: nuevo }); const lim = ahora - 60 * 864e5; E.precios[id] = h.filter((x, i) => x.ts >= lim || i === h.length - 1 || (h[i + 1] && h[i + 1].ts >= lim)); }
  /** Precio más bajo de los 30 días anteriores (incluido el de ahora), o null si no hay historial. */
  function minimo30(id, actual) { const h = (E.precios || {})[id]; if (!h || !h.length) return null; const lim = Date.now() - 30 * 864e5; let m = actual != null ? actual : Infinity; for (let i = 0; i < h.length; i++) { const fin = h[i + 1] ? h[i + 1].ts : Infinity; if (fin >= lim) m = Math.min(m, h[i].precio); } return m === Infinity ? null : m; }
  function guardarSilencio(id, campos) { if ('precio' in campos) { const p = prodCfg(id); if (p && campos.precio !== p.precio) anotaPrecio(id, p.precio, campos.precio); } const k = E.cat; const nv = k.nuevos.find((p) => p.id === id); if (nv) Object.assign(nv, campos); else k.mod[id] = { ...(k.mod[id] || {}), ...campos }; }

  // ---------------------------------------------------------------- cupones de descuento
  // Un código por pedido. Por defecto no se acumula con ofertas: el descuento solo se aplica a lo que no está rebajado.
  const normCod = (s) => String(s || '').toUpperCase().replace(/\s+/g, '');
  function cupones() { return (E.cupones ||= (C.cupones || []).map((c) => ({ usos: 0, activo: true, acumulable: false, ...c }))); }
  // con servidor, la lista de códigos no llega al navegador: quien tiene uno lo escribe y el servidor dice si vale
  const vistos = new Map(); const hayCupones = () => cupones().length > 0 || !!E.hayCupones;
  async function buscaCupon(codigo) {
    const k = normCod(codigo); if (!API || !k || cupones().some((x) => x.codigo === k)) return;
    try { const r = await fetch(`${API}/cupon`, { method: 'POST', headers: cabeceras(), body: JSON.stringify({ codigo: k }) }); const d = await r.json().catch(() => ({})); vistos.set(k, r.ok && d.cupon ? d.cupon : { codigo: k, error: d.error || 'No se ha podido comprobar el código.' }); } catch { vistos.set(k, { codigo: k, error: 'Sin conexión con la tienda. Inténtalo de nuevo en un momento.' }); }
  }
  /** Comprueba un código con las líneas del carrito. Devuelve { ok, msg, cupon, base, descuento }. */
  function validarCupon(codigo, lineas, cliente = {}) {
    const k = normCod(codigo); if (!k) return { ok: false, msg: 'Escribe el código.' };
    const c = cupones().find((x) => x.codigo === k) || vistos.get(k);
    if (c?.error) return { ok: false, msg: c.error };
    if (!c) return { ok: false, msg: 'Ese código no existe. Revisa que esté bien escrito.' };
    if (!c.activo) return { ok: false, msg: 'Ese código ya no está activo.' };
    if (c.caduca && Date.now() > new Date(`${c.caduca}T23:59:59`).getTime()) return { ok: false, msg: 'Ese código ha caducado.' };
    if (c.max && c.usos >= c.max) return { ok: false, msg: 'Ese código ya se ha usado todas las veces permitidas.' };
    if (c.para) { if ((cliente.email || cliente.tel) && !esPara(c.para, cliente)) return { ok: false, espera: true, msg: 'Ese código es personal y no corresponde a estos datos.' }; }
    const lin = lineas.map((l) => ({ ...l, p: prodCfg(l.id) })).filter((l) => l.p);
    const sub = lin.reduce((t, l) => t + l.precio * l.cant, 0);
    if (c.minimo && sub < c.minimo) return { ok: false, espera: true, msg: `Este código es para pedidos desde ${euro(c.minimo)}.` };
    const valen = lin.filter((l) => c.acumulable || !(l.p.antes || l.p.previo));
    const base = valen.reduce((t, l) => t + l.precio * l.cant, 0);
    if (!base) return { ok: false, espera: true, msg: 'Todo lo del carrito ya está de oferta, y este código no se acumula con otras ofertas.' };
    const descuento = redondea(base * c.pct / 100);
    const parte = valen.length < lin.length;
    return { ok: true, cupon: c, base, descuento, msg: `Código ${c.codigo}: −${c.pct} %${parte ? ' (solo en lo que no está de oferta: no se acumula)' : ''}.` };
  }
  // un código personal es de un correo o de un teléfono, enteros: «contiene» dejaba pasar a juana@ con el de ana@, y el prefijo +34 echaba a su dueño
  const nueve = (x) => { const n = String(x || '').replace(/\D/g, ''); return n.length >= 9 ? n.slice(-9) : ''; };
  const esPara = (para, cl) => (/@/.test(para) ? String(para).trim().toLowerCase() === String(cl?.email || '').trim().toLowerCase() : !!nueve(para) && nueve(para) === nueve(cl?.tel));
  function guardarCupon(d, original) {
    const l = cupones(); const cod = normCod(d.codigo);
    if (!cod) return 'Ponle un código.'; if (!(d.pct >= 1 && d.pct <= 90)) return 'El descuento tiene que estar entre 1 y 90 %.'; if (d.caduca && (!/^20\d\d-\d\d-\d\d$/.test(d.caduca) || Number.isNaN(new Date(`${d.caduca}T12:00:00`).getTime()))) return 'La fecha de caducidad no es válida: revisa el año.'; /* con un año de seis cifras no caducaba nunca */
    if (d.para && !(/@/.test(d.para) ? /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(d.para) : /^[+\d\s().-]+$/.test(d.para) && nueve(d.para))) return 'En «Solo para» va un correo o un teléfono completo. Si el código es para todos, déjalo vacío.';
    if (l.some((x) => x.codigo === cod && x.codigo !== original)) return 'Ya hay un cupón con ese código.';
    const viejo = l.find((x) => x.codigo === original); const nuevo = { usos: 0, activo: true, acumulable: false, ...(viejo || {}), ...d, codigo: cod };
    const soloActivo = !!viejo && !!viejo.activo !== !!nuevo.activo && JSON.stringify({ ...viejo, activo: null }) === JSON.stringify({ ...nuevo, activo: null }); /* activar o desactivar se dice tal cual */
    const i = l.findIndex((x) => x.codigo === original); if (i >= 0) l[i] = nuevo; else l.unshift(nuevo);
    mover(`${i < 0 ? 'Cupón nuevo' : soloActivo ? (nuevo.activo ? 'Cupón activado' : 'Cupón desactivado') : 'Cupón editado'}: ${cod} (−${d.pct} %)`, { tipo: 'cupon' }); cambio(); return '';
  }
  function borrarCupon(codigo) { E.cupones = cupones().filter((x) => x.codigo !== codigo); mover(`Cupón eliminado: ${codigo}`, { tipo: 'cupon' }); cambio(); }

  /** Crea un pedido (de la web o del asistente), descuenta el stock y avisa si algo queda bajo mínimo. */
  // huella de un pedido: si alguien cambia líneas, total o cliente sin pasar por el sistema, deja de cuadrar
  function huellaDe(p) { const t = JSON.stringify([p.id, p.lineas.map((l) => [l.id, l.cant, l.precio, l.var || '']), p.total, p.cliente?.nombre || '', p.ts]); let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }
  const quienSoy = () => { let n = ''; try { n = JSON.parse(sessionStorage.getItem(`acceso-panel-${C.id}`) || localStorage.getItem(`acceso-panel-${C.id}`) || 'null')?.nombre || ''; } catch { /* nada */ } return n || (typeof document !== 'undefined' && document.getElementById('pest') ? 'Equipo' : ''); };
  // ---- programa de puntos: los puntos salen de los pedidos de cada cliente (no hay un saldo guardado que se pueda tocar)
  const FID = () => { const f = E.fidelidad || C.fidelidad; return f && f.activo ? f : null; };
  function puntosDe(email) {
    const f = FID(); const e = String(email || '').trim().toLowerCase(); if (!f || !e) return { saldo: 0, ganados: 0, gastados: 0, pendientes: 0, enEspera: 0, mov: [] };
    const cl = (E.clientes || []).find((c) => c.email === e || (c.alias || []).includes(e)); const mails = new Set(cl ? [cl.email, ...(cl.alias || [])] : [e]);
    let ganados = 0, gastados = 0, pendientes = 0, enEspera = 0; const mov = [];
    for (const p of [...E.pedidos].filter((x) => mails.has(String(x.cliente?.email || '').toLowerCase()) && x.estado !== 'anulado').sort((a, b) => a.ts - b.ts)) {
      // Lo que aún no se ha pagado (transferencia sin recibir, contra reembolso, pago en la tienda) da los puntos al pagarse; y un pedido del que se desiste entero, ninguno.
      // Antes bastaba con pedir algo contra reembolso y no recogerlo para gastar esos puntos en un premio (visto el 26-12-2026).
      const da = Math.floor(Math.max(0, (p.total || 0) - (p.gastos || 0)) * (f.porEuro || 1)); const debe = p.estado === 'pendiente' || porCobrar(p); const g = debe || devuelto(p) ? 0 : da; ganados += g; if (debe && da && !devuelto(p)) { pendientes += da; enEspera++; } if (g) mov.push({ ts: p.ts, n: g, txt: `Pedido ${p.id}` });
      if (p.canje?.puntos) { gastados += p.canje.puntos; mov.push({ ts: p.ts, n: -p.canje.puntos, txt: `Canje: ${p.canje.nombre}` }); }
    }
    return { saldo: ganados - gastados, ganados, gastados, pendientes, enEspera, mov: mov.reverse() };
  }
  const rellenaFid = (tx) => String(tx).replace(/\{premios\}/g, () => premios().map((x) => `*${x.nombre}* (${x.puntos} puntos)`).join(', ') || 'los premios que verás en la bolsa').replace(/\{porEuro\}/g, () => { const pe = FID()?.porEuro || 1; return pe === 1 ? '1 punto por euro' : `${String(pe).replace('.', ',')} puntos por euro`; }); // {premios} y {porEuro} con lo que haya puesto en el portal
  const premios = () => (FID()?.catalogo || []).filter((x) => x && x.id && x.puntos > 0 && (x.tipo === 'descuento' ? x.valor > 0 : prodCfg(x.producto)));
  // contra reembolso se paga en efectivo al repartidor, y a un comercio no se le pueden pagar en efectivo 1.000 € o más (art. 7 de la Ley 7/2012)
  const sinEfectivo = (total, envio) => envio !== 'tienda' && total >= 1000;
  /** Por qué no se puede hacer esta compra, con el nombre del producto o del premio ('' si se puede). */
  function porQueNo({ lineas, canje, cliente }) {
    const l = (lineas || []).filter((x) => prodCfg(x.id) && Number.isInteger(x.cant) && x.cant > 0 && !x.canje); if (!l.some((x) => !x.regalo)) return 'Lo que tenías en la bolsa ya no está a la venta. Revísala, por favor.';
    const cj = canje ? premios().find((x) => x.id === canje) : null; if (canje && (!cj || puntosDe(cliente?.email).saldo < cj.puntos)) return 'El premio que habías elegido ya no se puede canjear. Quítalo de la bolsa y vuelve a intentarlo.';
    const pide = {}; for (const x of cj?.tipo === 'producto' ? [...l, { id: cj.producto, cant: 1 }] : l) if (!prodCfg(x.id)?.servicio) pide[x.id] = (pide[x.id] || 0) + x.cant;
    for (const [id, n] of Object.entries(pide)) { const q = E.productos[id]?.stock ?? 0; if (q < n) return q > 0 ? `De ${prodCfg(id).nombre} ${q === 1 ? 'solo queda 1 unidad' : `solo quedan ${q} unidades`}. Cambia la cantidad en la bolsa.` : `${prodCfg(id).nombre} se acaba de agotar. Quítalo de la bolsa para seguir.`; }
    return '';
  }
  // la compra calculada, sin tocar nada: es lo que se manda al servidor y lo que crearPedido() apunta cuando no hay servidor
  function preparaPedido({ origen, cliente, lineas, envio, pago, cupon, clave, canje, empiezaYa }) {
    lineas = (lineas || []).filter((l) => prodCfg(l.id) && Number.isInteger(l.cant) && l.cant > 0 && l.precio >= 0 && !l.canje); if (!lineas.some((l) => !l.regalo)) return null;
    let cj = null; if (canje) { cj = premios().find((x) => x.id === canje) || null; if (!cj || puntosDe(cliente?.email).saldo < cj.puntos) return null; if (cj.tipo === 'producto') lineas = [...lineas, { id: cj.producto, cant: 1, precio: 0, canje: true }]; } // un premio por pedido, si llegan los puntos
    { const pide = {}; for (const l of lineas) if (!prodCfg(l.id)?.servicio) pide[l.id] = (pide[l.id] || 0) + l.cant; for (const [id, n] of Object.entries(pide)) if ((E.productos[id]?.stock ?? 0) < n) return null; } // nunca vender lo que no hay
    const sub0 = lineas.reduce((t, l) => t + l.precio * l.cant, 0);
    const vc = cupon ? validarCupon(cupon, lineas, cliente) : null; const desc = vc?.ok ? vc.descuento : 0;
    const dCj = cj?.tipo === 'descuento' ? redondea(Math.min(cj.valor, sub0 - desc)) : 0;
    const sub = redondea(sub0 - desc - dCj);
    const gastos = envio === 'tienda' || envio === 'servicio' || sub >= C.envio.gratisDesde ? 0 : C.envio.coste;
    const estado = pago === 'transferencia' ? 'pendiente' : pago === 'tienda' ? 'listo' : 'pagado';
    return { vc, cj, dCj, desc, ped: { ts: Date.now(), origen, cliente, lineas, envio, gastos, pago, total: redondea(sub + gastos), estado, ...(clave ? { clave } : {}), ...(lineas.some((l) => prodCfg(l.id)?.servicio) ? { empiezaYa: !!empiezaYa } : {}), ...(desc ? { cupon: { codigo: vc.cupon.codigo, pct: vc.cupon.pct, descuento: desc } } : {}), ...(cj ? { canje: { id: cj.id, nombre: cj.nombre, puntos: cj.puntos, valor: dCj } } : {}) } };
  }
  function crearPedido(datos) {
    if (!API && E.intentos?.length && datos.clave) E.intentos = E.intentos.filter((x) => x.clave !== datos.clave); // lo ha pagado al segundo intento
    if (datos.clave) { const ya = E.pedidos.find((x) => x.clave === datos.clave); if (ya) return ya; } // doble clic, recarga o reintento: el mismo pedido, nunca dos
    const pr = preparaPedido({ ...datos, clave: datos.clave || claveNueva() }); if (!pr) return null; const { vc, cj, dCj, desc } = pr; const { origen, cliente, lineas } = pr.ped;
    if (vc?.ok) { vc.cupon.usos++; mover(`Cupón ${vc.cupon.codigo} usado (−${euro(desc)})`, { tipo: 'cupon', pedido: `${C.prefijo}-${E.seq + 1}`, importe: -desc }); }
    const ped = { id: `${C.prefijo}-${++E.seq}`, ...pr.ped };
    ped.huella = huellaDe(ped); if (cj) mover(`Canje de puntos en ${ped.id}: ${cj.nombre} (−${cj.puntos} puntos)`, { tipo: 'cupon', pedido: ped.id, importe: -dCj });
    E.pedidos.unshift(ped);
    for (const l of lineas) {
      const p = E.productos[l.id]; const cfg = prodCfg(l.id); if (!p || cfg?.servicio) continue;
      p.stock = Math.max(0, p.stock - l.cant);
      mover(`Venta ${ped.id}: −${l.cant} × ${nombreDe(l.id)}${l.var ? ` (${l.var})` : ''} · quedan ${p.stock}`, { tipo: 'stock', prod: l.id, delta: -l.cant, stock: p.stock, pedido: ped.id });
      if (p.stock <= p.minimo && !E.avisos.some((a) => a.tipo === 'stock' && a.producto === l.id && !a.hecho)) aviso('stock', `${cfg.nombre}: ${p.stock ? `quedan ${p.stock}` : 'agotado'} (mínimo ${p.minimo}).`, { producto: l.id });
    }
    // planes personalizados: no se envían; pasan a «Planes» del portal para escribir al cliente y prepararlo juntos
    const servs = lineas.filter((l) => prodCfg(l.id)?.servicio);
    if (servs.length) {
      if (servs.length === lineas.filter((l) => !l.regalo).length) { ped.servicio = true; if (ped.estado === 'pagado') ped.estado = 'entregado'; }
      for (const l of servs) for (let k = 0; k < l.cant; k++) (E.planes ||= []).unshift({ id: `${ped.id}-${(E.planes.length + 1)}`, pedido: ped.id, ts: ped.ts, prod: l.id, nombre: prodCfg(l.id).nombre, importe: l.precio, cliente: { nombre: cliente.nombre, tel: cliente.tel || '', email: cliente.email || '' }, estado: ped.estado === 'pendiente' ? 'pago' : 'nuevo', notas: '' });
      mover(`Plan contratado: ${servs.map((l) => prodCfg(l.id).nombre).join(', ')} · ${cliente.nombre} (${ped.id})`, { tipo: 'pedido', pedido: ped.id });
    }
    mover(`${origen === 'web' ? 'Pedido web' : origen === 'app' ? 'Pedido app' : 'WhatsApp'} ${ped.id} · ${cliente.nombre} · ${lineas.map((l) => `${l.cant} × ${prodCfg(l.id)?.nombre}`).join(', ')}`, { tipo: 'pedido', pedido: ped.id, importe: ped.total });
    cambio();
    return ped;
  }
  // solo en la demostración (con servidor los lleva él): un pago que no se termina queda apuntado aparte, no es un pedido y no gasta número
  function apuntaIntento(datos, motivo) { if (API) return; const pr = preparaPedido(datos); if (!pr) return; const { estado: _, ...ped } = pr.ped; E.intentos = [{ num: String(Date.now()).slice(-12), clave: datos.clave, ts: Date.now(), estado: 'denegado', metodo: datos.pago, cent: Math.round(ped.total * 100), motivo, ped }, ...(E.intentos || []).filter((x) => x.clave !== datos.clave)].slice(0, 50); mover(`Pago no terminado, no es un pedido: ${euro(ped.total)} con ${PAGOS[datos.pago].replace(' (TPV Redsys)', '').replace('Tarjeta', 'tarjeta')} · ${motivo}`, { tipo: 'pago' }); cambio(); }
  function controlPedidos() {
    const nums = E.pedidos.map((p) => Number(String(p.id).split('-').pop())).filter((n) => Number.isFinite(n));
    const vistos = new Map(); const duplicados = [];
    for (const p of E.pedidos) { if (vistos.has(p.id)) duplicados.push(p.id); vistos.set(p.id, p); }
    const min = nums.length ? Math.min(...nums) : 0; const max = nums.length ? Math.max(...nums) : 0; const hay = new Set(nums);
    const huecos = []; for (let n = min; n <= max && huecos.length < 50; n++) if (!hay.has(n)) huecos.push(`${C.prefijo}-${n}`);
    const alterados = E.pedidos.filter((p) => p.huella && p.huella !== huellaDe(p)).map((p) => p.id);
    const sinPagoViejo = E.pedidos.filter((p) => p.estado === 'pendiente' && Date.now() - p.ts > 3 * 86400e3).map((p) => p.id);
    return { total: E.pedidos.length, desde: min ? `${C.prefijo}-${min}` : '', hasta: max ? `${C.prefijo}-${max}` : '', huecos, duplicados, alterados, sinPagoViejo, ultimo: E.pedidos.reduce((m, p) => Math.max(m, p.ts), 0), ok: !huecos.length && !duplicados.length && !alterados.length };
  }
  function estadoPedido(id, estado, extra = {}) {
    const p = E.pedidos.find((x) => x.id === id); if (!p || p.estado === estado) return;
    if (estado === 'anulado' && p.estado !== 'anulado') for (const l of p.lineas) { if (E.productos[l.id] && !prodCfg(l.id)?.servicio) { E.productos[l.id].stock += l.cant; mover(`Anulado ${p.id}: +${l.cant} × ${nombreDe(l.id)} vuelven al stock (${E.productos[l.id].stock})`, { tipo: 'stock', prod: l.id, delta: l.cant, stock: E.productos[l.id].stock, pedido: p.id }); } }
    for (const pl of E.planes || []) if (pl.pedido === p.id) { if (estado === 'anulado') pl.estado = 'anulado'; else if (pl.estado === 'pago' && ['pagado', 'entregado', 'preparado'].includes(estado)) pl.estado = 'nuevo'; }
    if (estado === 'anulado' && p.estado !== 'anulado' && p.cupon?.codigo) { const cu = cupones().find((x) => x.codigo === p.cupon.codigo); if (cu && cu.usos > 0) cu.usos--; } // el uso del código vuelve a estar libre
    if (p.servicio && estado === 'pagado') estado = 'entregado';
    p.estado = estado; if (estado === 'enviado') { const sg = String(extra.seguimiento || '').trim().slice(0, 40); if (sg) p.seguimiento = sg; else delete p.seguimiento; } // el número de seguimiento solo si lo da la tienda: nunca uno inventado
    mover(`Pedido ${p.id}: ${estado === 'entregado' && p.envio === 'tienda' ? 'recogido' : ESTADOS[estado].toLowerCase()}`, { tipo: 'estado', pedido: p.id, estado, ...(estado === 'anulado' ? { importe: -p.total } : {}) });
    const txt = estado === 'anulado' && `Hemos anulado tu pedido *${p.id}*. Si ha sido un error, escríbenos.`; // los demás pasos no se le cuentan al cliente (lo pidió AJ7)
    if (txt && p.cliente.canal) chatDe(p.cliente.canal).push({ dir: 'out', txt, ts: Date.now() });
    cambio();
  }
  // corregir el número de seguimiento de un pedido que ya salió (se escribe con prisa y el cliente lo ve en su cuenta)
  function seguimientoPedido(id, num) {
    const p = E.pedidos.find((x) => x.id === id); const sg = String(num || '').trim().slice(0, 40); if (!p || (p.seguimiento || '') === sg) return;
    if (sg) p.seguimiento = sg; else delete p.seguimiento; mover(`Pedido ${p.id}: seguimiento ${sg || 'quitado'}`, { tipo: 'estado', pedido: p.id }); cambio();
  }
  // «de»: las unidades que había en la pantalla al empezar a escribir. Si mientras tanto se ha vendido algo, se suma o se resta lo que ha cambiado la persona:
  // antes, 30 → 40 con dos ventas por medio dejaba 40, y dos unidades que no existían volvían a estar a la venta (visto el 26-12-2026)
  function ponerStock(id, n, de) {
    const s = E.productos[id]; if (!s) return; const n0 = de == null || de === '' ? NaN : Number(de); const v = Math.max(0, Math.round((Number(n) || 0) + (Number.isFinite(n0) ? s.stock - n0 : 0))); if (v === s.stock) return [];
    if (v > s.stock) return entrada(id, v - s.stock, 'recuento');
    mover(`Stock corregido: ${prodCfg(id).nombre} ${s.stock} → ${v}`, { tipo: 'stock', prod: id, delta: v - s.stock, stock: v }); s.stock = v; cambio(); return [];
  }
  function entrada(id, n, motivo = '') { /* motivo «recuento»: subir el número a mano no es mercancía nueva (los avisos de «ya ha vuelto» salen igual) */
    const p = E.productos[id]; const cfg = prodCfg(id); const antes = p.stock; p.stock += n;
    mover(motivo === 'recuento' ? `Stock corregido: ${cfg.nombre} ${antes} → ${p.stock}` : `Entrada de mercancía: +${n} × ${cfg.nombre} (stock ${p.stock})`, { tipo: 'stock', prod: id, delta: n, stock: p.stock });
    const esp = E.espera.filter((e) => e.producto === id);
    for (const e of esp) if (e.canal) chatDe(e.canal).push({ dir: 'out', ts: Date.now(), txt: `🎉 ¡Ya ha llegado *${cfg.nombre}*! Vuelve a haber stock (${euro(cfg.precio)}). ¿Te lo aparto o lo pides en la web?`, botones: [[`ap_${id}`, 'Apártamelo en tienda']] });
    for (const e of esp) if (e.correo) {
      mover(`📧 Aviso de reposición por correo: ${cfg.nombre} → ${e.correo}`, { tipo: 'stock', prod: id });
      const cl = (E.clientes || []).find((c) => c.email === e.correo); if (cl) { cl.avisos = (cl.avisos || []).filter((x) => x !== id); (cl.llegados ||= []).unshift({ prod: id, ts: Date.now() }); cl.llegados = cl.llegados.slice(0, 20); }
    }
    E.espera = E.espera.filter((e) => e.producto !== id);
    for (const a of E.avisos) if (a.tipo === 'stock' && a.producto === id) a.hecho = true;
    cambio();
    return esp.map((e) => e.nombre);
  }
  function ajuste(id, n) { const p = E.productos[id]; if (p.stock + n < 0) return; p.stock += n; mover(`Stock ${n > 0 ? 'subido' : 'bajado'} a mano (${n > 0 ? '+' : ''}${n}): ${prodCfg(id).nombre}`, { tipo: 'stock', prod: id, delta: n, stock: p.stock }); cambio(); }

  // ---------------------------------------------------------------- el asistente (chat de la web y de la app)
  // el asistente funciona solo: el equipo nunca contesta por este chat, así que ninguna respuesta lleva botón para «hablar con una persona»
  // ni frases de pasar la consulta al equipo o de llamar (red de seguridad por si alguna respuesta antigua lo trae)
  const SIN_EQUIPO = /(?:[^.!?\n]|\.(?=\S))*(se lo paso|le paso|te paso con|se lo he pasado|ya tiene el equipo|una persona del equipo|te atiende una persona|lo revise una persona|lo confirme una persona|te contestan?|te llam\w*|llamarte|se lo pregunto al equipo|le dejo (anotado|dicho|la consulta)|les dejo|se lo (dejo )?(anoto|anotado) al equipo|lo anoto también|pregúntale al equipo|les he añadido|lo (mira|busca|localiza|revisa|confirma) el equipo|el equipo (lo|te|les|ya|también) |el equipo ya tiene|aviso al equipo|(reviso|lo reviso|confírmalo antes|confirmalo antes) con el equipo|(anoto|anotado) al equipo|ya les he pasado|(te )?pasa con el equipo|hablar con el equipo|tu consulta para orientarte)[^.!?\n]*[.!?]?/gi;
  const limpiaEquipo = (t) => String(t).replace(SIN_EQUIPO, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/ {2,}/g, ' ').trim();
  // {pagos}: las formas de pago que la tienda tiene conectadas ahora mismo, para que el asistente no prometa una que no está
  const frasePagos = () => { const l = C.pagos.flatMap((k) => ({ tarjeta: ['tarjeta'], movil: ['Google Pay', 'Apple Pay'], reembolso: ['contra reembolso'], transferencia: ['transferencia'] }[k] || [PAGOS[k]])).map((x) => `*${x}*`); return l.length > 1 ? `${l.slice(0, -1).join(', ')} o ${l.at(-1)}` : l[0] || 'en la tienda'; };
  const rellena = (t) => String(t || '').replace(/\{pagos\}/g, frasePagos).replace(/\{desde:(\w+)\}/g, (_, c) => { const l = C.productos.filter((x) => x.cat === c); return l.length ? euro(Math.min(...l.map((x) => x.precio))) : 'la web'; });
  const B = (texto, botones = []) => ({ texto: limpiaEquipo(rellena(texto)) || 'Cuéntame un poco más y te ayudo 🙂', botones: botones.filter(([id]) => id !== 'm_humano') });
  const palabra = (k) => new RegExp(`\\b${norm(k).replace(/[+%]/g, '\\$&')}${/\*$/.test(k) ? '\\w*' : '(e?s)?'}\\b`); // «devol*»: devolver, devolución, devolvéis…
  const casa = (k, t) => k.split('+').every((x) => palabra(x.trim()).test(t)); // «a+b»: tienen que salir las dos
  // está dando sus datos (correo o teléfono) o comprando, no preguntando qué se hace con ellos
  const daDatos = (t) => /\b(\d{9}|\d{3} \d{3} \d{3}|\d{3} \d{2} \d{2} \d{2})\b/.test(t) && !/\b(borr\w*|elimin\w*|baja|guard\w*|vend\w*|us[ao]is|proteccion|rgpd|privacidad)\b/.test(t);
  const compraYa = (t) => /\b(quiero|quisiera|querria|me gustaria|necesito) (comprar\w*|pedir\w*|encargar\w*|llevarme|hacer un pedido)\b/.test(t);
  function mejorFaq(t) { let m = null, pts = 0; for (const q of C.bot.faqs) for (const k of q.claves) if (casa(k, t) && !(k === 'mis datos' && (daDatos(t) || compraYa(t) || /\bmis datos (son )?[a-z]+ [a-z]+ \d/.test(t)))) { const v = norm(k).length + (k.includes('+') ? 8 : 0) + (q.prio ? 100 : 0); if (v > pts) { m = q; pts = v; } } return m; }
  let frecCache = null, frecDe = null;
  const frecClave = () => { if (frecDe !== C.productos) { frecCache = {}; for (const p of C.productos) for (const k of new Set((p.claves || []).map(norm))) frecCache[k] = (frecCache[k] || 0) + 1; frecDe = C.productos; } return frecCache; };
  function buscarProducto(t) {
    let mejor = null, puntos = 0, unaPal = false, mejor2 = null, pt2 = 0; /* unaPal: ganó una clave de una sola palabra; mejor2: el que casa ≥2 palabras de su nombre */
    for (const p of C.productos) {
      { const tw = t.split(' '), nn = norm(p.nombre); if (tw.some((w, i) => w === 'con' && tw[i + 1] && nn.includes('sin ' + tw[i + 1]))) continue; }
      const claves = [p.nombre, ...(p.claves || [])];
      for (const k of claves) { const n = norm(k); if (k !== p.nombre && /^(capsulas?|caps|comprimidos?|perlas|tabletas?|sobres?|viales?)$/.test(n)) continue; /* una palabra genérica no identifica un producto */ if (n.length > 2 && (k === p.nombre || (frecClave()[n] || 0) <= 1) && palabra(n).test(t) && n.length + 100 > puntos) { mejor = p; puntos = n.length + 100; unaPal = k !== p.nombre && !/ /.test(n); } }
      if (puntos < 100) { // por palabras sueltas del nombre (marca, formato)
        const pal = [...new Set([...norm(p.nombre).split(' '), ...(p.claves || []).flatMap((k) => norm(k).split(' '))])].filter((w) => (w.length > 3 || /^[a-z]{3}$/.test(w)) && !/^(para|con|sin|los|las|del|gramos|caps|capsulas|proteina|proteinas|que|una|uno|por|mas|kgs|pre|pro|gym|top|bio|zer)$/.test(w));
        const tw = new Set(t.split(' ').map((w) => w.replace(/(es|s)$/, '')));
        const n = pal.filter((w) => tw.has(w.replace(/(es|s)$/, ''))).length;
        const sc = n + n / (pal.length + 1) - (/^pack\b/.test(norm(p.nombre)) && !/\bpack/.test(t) ? 0.5 : 0); // a igualdad de palabras gana el nombre que mejor encaja (no un pack que lo menciona)
        if (n >= 2 && sc > puntos) { mejor = p; puntos = sc; }
      }
      { const pal2 = norm(p.nombre).split(' ').filter((w) => w.length > 3 && !/^(para|con|sin|caps|capsulas|gramos)$/.test(w)); const tw2 = new Set(t.split(' ')); const n2 = pal2.filter((w) => tw2.has(w)).length; if (n2 >= 2 && n2 > pt2) { mejor2 = p; pt2 = n2; } }
    }
    return unaPal && mejor2 && mejor2 !== mejor ? mejor2 : mejor; /* «cafeína vitobest … cápsula»: gana el nombre, no la clave «cápsulas» de otro */
  }
  const categoriaEnTexto = (t) => (/\b(ropa|camiset\w*|sudader\w*|leggings?|mallas)\b/.test(t) && C.categorias.find((c) => c.id === 'ropa')) || C.categorias.find((c) => [c.nombre, ...(c.claves || [])].some((k) => palabra(k).test(t))); // «ropa de mujer» es ropa, no «Especial mujer»
  const objetivoEnTexto = (t) => (C.objetivos || []).find((o) => [o.nombre, ...o.claves].some((k) => palabra(k).test(t)));
  const linea = (p) => { const [c, tx] = estadoStock(p.id); return `• *${p.nombre}*: ${euro(p.precio)} · ${c === 'agotado' ? 'agotado' : tx.toLowerCase()}`; };
  function ficha(p) {
    if (/melatonina/i.test(p.nombre)) { const f = ficha0(p); return { ...f, texto: `${f.texto}\n\nℹ️ Si el insomnio es habitual o tomas medicación, coméntalo antes con tu médico.` }; }
    return ficha0(p);
  }
  function ficha0(p) {
    const [c] = estadoStock(p.id);
    if (c === 'agotado') return { accion: { mira: p.id }, ...B(`*${p.nombre}* (${euro(p.precio)}) está *agotado* ahora mismo 😕\n¿Quieres que te avise por aquí en cuanto llegue?`, [[`esp_${p.id}`, 'Avísame cuando llegue'], ['m_cat', 'Ver otros productos']]) };
    return { accion: { mira: p.id }, ...B(`*${p.nombre}*\n${euro(p.precio)}${p.antes ? ` (antes ${euro(p.antes)})` : ''}${p.detalle ? `\n${p.detalle}` : ''}\n${c === 'bajo' ? `⚠️ Quedan ${stock(p.id)}.` : '✅ En stock.'}${p.servicio ? '' : ` Envío en ${C.envio.plazo}${C.tiendaFisica ? ' o recogida en tienda' : ''}.`}`, p.servicio ? [[`ver_${p.id}`, 'Verlo en la web'], ['m_humano', 'Hablar con nosotros']] : [[`ver_${p.id}`, 'Verlo en la web'], ...(C.tiendaFisica ? [[`ap_${p.id}`, 'Apártamelo en tienda']] : [])]) };
  }

  // ---------------------------------------------------------------- dudas sobre UN producto (desde su ficha o tras hablar de él)
  const bajo = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(\d),(\d)/g, '$1.$2');
  function medida(p) {
    const t = bajo(p.nombre);
    const un = t.match(/(\d+)\s*(capsulas|caps|comprimidos|perlas|viales|sobres|tabletas|barritas|geles|vcaps|vegecaps)\b/);
    if (un) return { u: +un[1], tipo: un[2].replace(/^(caps|vcaps|vegecaps)$/, 'cápsulas').replace('capsulas', 'cápsulas') };
    let m = t.match(/(\d+(?:\.\d+)?)\s*(kg|kilos?|gr|gramos|g|ml|litros?|l)\b/);
    if (m) { const v = +m[1]; const u = m[2]; if (/^k/.test(u)) return { g: v * 1000 }; if (/^(gr|gramos|g)$/.test(u)) return { g: v }; if (u === 'ml') return { g: v, liq: 1 }; return { g: v * 1000, liq: 1 }; }
    m = t.match(/(\d+)\s*(capsulas|caps|comprimidos|perlas|viales|sobres|servicios|tabletas|unidades|uds|barritas|geles|vcaps|vegecaps)\b/) || t.match(/(?:caja|pack) de (\d+)()/) || t.match(/(\d+)\s*(?:ud|u)\.?\s*x/);
    if (m) return { u: +m[1], tipo: (m[2] || 'unidades').replace(/^(caps|vcaps|vegecaps)$/, 'cápsulas').replace('capsulas', 'cápsulas') };
    return null;
  }
  const DOSIS_G = { proteinas: 30, gainers: 100, creatinas: 3, aminoacidos: 10, preentrenos: 10, endurance: 40, mujer: 30 };
  function dosisG(p) {
    const d = bajo(p.detalle);
    const m = d.match(/(\d{1,6}(?:\.\d{1,4})?)\s{0,3}g\s{0,3}(?:por dosis|por toma|al dia|diarios)/) || d.match(/dosis diaria recomendada:?\s*(\d+(?:\.\d+)?)\s*g/);
    if (m) return +m[1];
    if (/avena|arroz|crema de arroz|harina/.test(bajo(p.nombre))) return 50;
    return DOSIS_G[p.cat] || 0;
  }

  // ---------------------------------------------------------------- información nutricional y relación calidad-precio (datos de C.nutricion)
  const NU = (p) => (p ? (p.nutri !== undefined ? p.nutri : C.nutricion?.[p.id]) || null : null); // la que haya escrito el equipo en el panel manda sobre la de partida
  const gr = (p) => { const m = medida(p); return m?.g && !m.liq ? m.g : null; };
  const n1 = (v) => Number(v).toLocaleString('es-ES', { maximumFractionDigits: v < 10 ? 1 : 0 });
  const prot100 = (p) => { const n = NU(p); if (n?.p100?.proteinas != null) return n.p100.proteinas; if (n?.prac?.proteinas != null && n.g) return n.prac.proteinas * 100 / n.g; return null; };
  const campo100 = (p, k) => { const n = NU(p); if (n?.p100?.[k] != null) return n.p100[k]; if (n?.prac?.[k] != null && n.g) return n.prac[k] * 100 / n.g; return null; };
  const eurProt = (p) => { const g = gr(p); const pr = prot100(p); return g && pr ? p.precio / (g * pr / 100) * 100 : null; }; // € por cada 100 g de proteína
  const CAMPOS_N = { azucar: ['azucares', 'azúcar'], azucares: ['azucares', 'azúcar'], calorias: ['kcal', 'calorías'], kcal: ['kcal', 'calorías'], grasa: ['grasas', 'grasa'], grasas: ['grasas', 'grasa'], hidratos: ['hidratos', 'hidratos'], carbohidratos: ['hidratos', 'hidratos'], sal: ['sal', 'sal'] };
  const poolCat = (t, s, def = 'proteinas') => {
    const c = categoriaEnTexto(t); const id = c?.id || (/\b(proteina|proteinas|whey|isolate|iso|batido|caseina)\b/.test(t) ? 'proteinas' : /\bcreatin\w*\b/.test(t) ? 'creatinas' : /\b(gainer|ganador|volumen)\b/.test(t) ? 'gainers' : def);
    const l = C.productos.filter((p) => !p.oculto && !p.servicio && (p.cat === id || (id === 'proteinas' && /\b(proteina|whey|iso|caseina|casein)\b/.test(bajo(p.nombre)) && p.cat !== 'creatinas')) && stock(p.id) > 0);
    return { id, nombre: C.categorias.find((x) => x.id === id)?.nombre || id, l };
  };
  const listaN = (l, f) => l.map((p) => `• *${p.nombre}*: ${f(p)}`).join('\n');
  function nutriConsulta(t, s) {
    // 0) «¿cuál es la mejor (para mí)?» justo después de una lista: se elige con datos, sin pasar al equipo
    if (/^(y |pero |vale |ok |entonces )?(cual|que|cuales) (es |seria |me recomiendas como |me quedo con )?(la |el )?(mejor|mas recomendable|que mejor va)( de (todas|todos|esas|esos|estas|estos))?( para mi)?$/.test(t) && (s.lista || []).length >= 2 && Date.now() - (s.listaTs || 0) < 30 * 60e3) {
      const l = s.lista.map(prodCfg).filter((p) => p && stock(p.id) > 0); const cats = new Set(l.map((p) => p.cat));
      if (cats.size === 1 && cats.has('creatinas')) {
        const mono = l.filter((p) => /creapure|monohidrat|crystal|krystal/.test(bajo(p.nombre)) && porKg(p) && !/llave|gumm|capsul|caps/.test(bajo(p.nombre))).sort((a, b) => porKg(a) - porKg(b));
        const x = mono[0] || l[0]; s.prod = x.id; guardar();
        return { accion: { mira: x.id }, ...B(`Para casi todo el mundo, la mejor es la más sencilla: *creatina monohidrato* en polvo, mejor si es *Creapure®* (la más pura y estudiada). De estas, la que mejor sale es *${x.nombre}*: ${euro(x.precio)}${porKg(x) ? ` · ${eurKg(x)}` : ''}.\nLas de sabor, en gominola o en cápsulas son más cómodas, pero pagas más por la misma creatina. Toma 3-5 g al día, todos los días.`, [[`ver_${x.id}`, 'Ver esa'], ['di_¿Cómo se toma la creatina?', '¿Cómo se toma?']]) };
      }
      if (cats.size === 1 && cats.has('proteinas')) {
        const r = l.filter((p) => eurProt(p)).sort((a, b) => eurProt(a) - eurProt(b)); const x = r[0] || l[0]; s.prod = x.id; guardar();
        return { accion: { mira: x.id }, ...B(`Depende de lo que busques, pero si es *la que más proteína te da por euro*, de estas es *${x.nombre}*${eurProt(x) ? ` (${euro(eurProt(x))} por cada 100 g de proteína)` : ''}.\nSi no toleras bien la lactosa, mejor un aislado (ISO) o una vegana; para antes de dormir, una caseína.`, [[`ver_${x.id}`, 'Ver esa'], ['di_¿Tenéis proteína sin lactosa?', 'Sin lactosa']]) };
      }
      return B('Depende de lo que busques 🙂 ¿Cuál es tu objetivo?', [['di_Quiero ganar masa muscular', 'Ganar músculo'], ['di_Quiero perder grasa', 'Perder grasa'], ['di_Quiero rendir más entrenando', 'Rendir más'], ['di_¿Cuál sale mejor de precio?', 'La que mejor sale de precio']]);
    }
    // 1) la que mejor sale: calidad-precio, más rentable, más barata por kilo o por gramo de proteína
    if (/\b(soy entrenador|por volumen|para mis clientes|para mi gimnasio|al por mayor)\b/.test(t)) return null;
    if (/\b(relacion|rel)\b.{0,12}\b(calidad|cantidad|precio)\b|\bcalidad\b.{0,6}\bprecio\b|\bprecio\b.{0,6}\bcalidad\b|\bsale mejor de precio\b|\bmas rentable\b|\bsale mas a cuenta\b|\bmas a cuenta\b|\bcunde mas\b|\bmas cunde\b|\bmejor valor\b|\bmas barat\w* (por|el) (kilos?|kg|gramos?)\b|\bmejor precio (por|el) (kilos?|kg|gramos?)\b|\b(precio|euros?) (por|el) (kilos?|kg) mas bajo\b|\bmas (proteina|gramos|cantidad) por (euro|el precio|dinero)\b|\bla mas economica\b|\bpor menos dinero\b/.test(t)) {
      const P = poolCat(t, s); if (!P.l.length) return null;
      if (P.id === 'proteinas') {
        const r = P.l.filter((p) => eurProt(p)).sort((a, b) => eurProt(a) - eurProt(b)).slice(0, 5); if (!r.length) return null;
        recuerdaLista(s, r); s.prod = r[0].id; guardar();
        return { accion: { marca: r.map((p) => p.id) }, ...B(`Comparando lo que te cuesta *cada 100 g de proteína* (precio, tamaño del bote y proteína de su etiqueta), estas son las que mejor salen:\n\n${listaN(r, (p) => `${euro(p.precio)} · ${n1(gr(p) / 1000)} kg · *${euro(eurProt(p))}* por cada 100 g de proteína (${n1(prot100(p))} g de proteína en 100 g)`)}\n\nLa primera es la que más proteína te da por euro. Te las marco en la tienda 👇`, [[`ver_${r[0].id}`, 'Ver la primera'], ['cmp_kilo', 'Ordenar por precio/kilo']]) };
      }
      const r = P.l.filter((p) => porKg(p)).sort((a, b) => porKg(a) - porKg(b)).slice(0, 5); if (!r.length) return null;
      recuerdaLista(s, r); s.prod = r[0].id; guardar();
      return { accion: { marca: r.map((p) => p.id) }, ...B(`En ${P.nombre.toLowerCase()}, por precio por kilo estas son las que mejor salen:\n\n${listaN(r, (p) => `${euro(p.precio)} · *${eurKg(p)}*`)}\n\nTe las marco en la tienda 👇`, [[`ver_${r[0].id}`, 'Ver la primera']]) };
    }
    // 2) la que más proteína lleva
    if ((/\b(cual|cuales|la que|las que|el que|los que|tenga|tiene|tienen|lleve|lleva|llevan|aporta|con)\b.{0,20}\b(mas|mayor) (cantidad de |porcentaje de )?proteina\b|\bmas proteica\b|\bmas gramos de proteina\b/.test(t)) && !/\bpor (euro|dinero)\b|\bproteinas? (vegetal|vegana|de otr)/.test(t)) {
      const P = poolCat(t, s); const r = P.l.filter((p) => prot100(p) != null).sort((a, b) => prot100(b) - prot100(a)).slice(0, 5); if (!r.length) return null;
      recuerdaLista(s, r); s.prod = r[0].id; guardar();
      return { accion: { marca: r.map((p) => p.id) }, ...B(`Las que más proteína llevan (según su etiqueta):\n\n${listaN(r, (p) => `*${n1(prot100(p))} g* de proteína por 100 g${NU(p)?.prac?.proteinas != null ? ` · ${n1(NU(p).prac.proteinas)} g por ${NU(p).racion || 'ración'}` : ''} · ${euro(p.precio)}`)}\n\nTe las marco en la tienda 👇`, [[`ver_${r[0].id}`, 'Ver la primera']]) };
    }
    // 1b) cuánta proteína al día (si dice su peso, lo calcula otra parte con su cifra exacta)
    if (/\b(cuanta|cuantos gramos de|que cantidad de) proteina\b/.test(t) && /\b(al dia|diaria\w*|necesito|debo|tengo que|recomenda\w*|hace falta)\b/.test(t) && !/\b\d{2,3} ?(kilos?|kg)\b|\bpeso\b/.test(t))
      return B('Si entrenas fuerza, lo habitual es *1,6–2,2 g de proteína por kilo de peso al día* (con 70 kg, unos 110–155 g), repartidos en 3–5 comidas. Primero, de la comida (carne, pescado, huevos, lácteos, legumbres); el batido es para completar lo que falte: 1 cacito de unos 30 g de polvo aporta unos 22–27 g de proteína.\nSi me dices tu peso, te doy tu cifra.', [['c_proteinas', 'Ver proteínas']]);
    // 2a) lo más vendido / lo más popular: los destacados de la tienda
    if (/\b(lo mas vendido|los mas vendidos|mas vendid\w*|lo que mas se (vende|lleva)|mas popular\w*|top ventas|lo mas pedido|lo que mas pide la gente)\b/.test(t)) {
      const c = categoriaEnTexto(t); const l = C.productos.filter((p) => p.destacado && !p.oculto && stock(p.id) > 0 && (!c || p.cat === c.id)); if (!l.length) return null;
      recuerdaLista(s, l); s.prod = l[0].id; guardar();
      return { accion: { marca: l.map((p) => p.id) }, ...B(`Lo que más se lleva${c ? ` en ${c.nombre.toLowerCase()}` : ''} ahora mismo:\n\n${listaN(l, (p) => `${euro(p.precio)}${p.antes ? ` (antes ${euro(p.antes)})` : ''}`)}\n\nTe los marco en la tienda 👇`, [[`ver_${l[0].id}`, 'Ver el primero'], ['m_cat', 'Ver todo']]) };
    }
    // 2b) cafeína: la que más o menos lleva, según los activos de su etiqueta
    const cafMg = (p) => { const a = (NU(p)?.activos || []).find((x) => /^(·\s*)?cafe[ií]na\b/i.test(x.n)); const m = a && String(a.c).replace(',', '.').match(/[\d.]+/); return m ? +m[0] : null; };
    const caf = t.match(/\b(mas|mayor|menos|menor) (cantidad de )?cafeina\b/);
    if (caf) {
      const l = C.productos.filter((p) => !p.oculto && stock(p.id) > 0 && cafMg(p) != null).sort((a, b) => (/men/.test(caf[1]) ? cafMg(a) - cafMg(b) : cafMg(b) - cafMg(a))).slice(0, 5); if (!l.length) return null;
      recuerdaLista(s, l); s.prod = l[0].id; guardar();
      return { accion: { marca: l.map((p) => p.id) }, ...B(`Por la cafeína que declara su etiqueta en cada toma, ${/men/.test(caf[1]) ? 'de menos a más' : 'de más a menos'}:\n\n${listaN(l, (p) => `*${n1(cafMg(p))} mg* de cafeína por ${NU(p).racion || 'toma'} · ${euro(p.precio)}`)}\n\nNo pases de una toma al día, ni la tomes por la tarde-noche si te quita el sueño. Si no quieres nada de cafeína, pregúntame por los *sin estimulantes*. Te los marco en la tienda 👇`, [[`ver_${l[0].id}`, 'Ver el primero'], ['di_¿Tenéis pre-entreno sin cafeína?', 'Sin cafeína']]) };
    }
    // 2c) los que más calorías o hidratos llevan (ganadores, volumen)
    const mas = t.match(/\b(mas|mayor) (cantidad de )?(calorias|kcal|hidratos|carbohidratos)\b/);
    if (mas) {
      const k = /hidrat/.test(mas[3]) ? 'hidratos' : 'kcal'; const P = poolCat(t, s, 'gainers'); const r = P.l.filter((p) => campo100(p, k) != null).sort((a, b) => campo100(b, k) - campo100(a, k)).slice(0, 5); if (!r.length) return null;
      recuerdaLista(s, r); s.prod = r[0].id; guardar(); const ud = k === 'kcal' ? ' kcal' : ' g de hidratos';
      return { accion: { marca: r.map((p) => p.id) }, ...B(`En ${P.nombre.toLowerCase()}, los que más ${k === 'kcal' ? 'calorías' : 'hidratos'} llevan (por 100 g, según su etiqueta):\n\n${listaN(r, (p) => `*${n1(campo100(p, k))}${ud}*${NU(p)?.prac?.[k] != null ? ` · ${n1(NU(p).prac[k])}${ud} por ${NU(p).racion || 'ración'}` : ''} · ${euro(p.precio)}`)}\n\nTe los marco en la tienda 👇`, [[`ver_${r[0].id}`, 'Ver el primero']]) };
    }
    // 3) la que menos azúcar, calorías, grasa, hidratos o sal tiene
    const menos = t.match(/\b(menos|menor|poc[oa]s?|baj[oa] en|sin|cero|zero)\b (cantidad de )?(azucar|azucares|calorias|kcal|grasa|grasas|hidratos|carbohidratos|sal)\b/);
    if (menos && (/\b(cual|cuales|que|la|las|el|los|alguna|alguno|tienes|teneis|hay|busco|quiero|recomienda\w*|mejor)\b/.test(t))) {
      const [k, nom] = CAMPOS_N[menos[3]]; const P = poolCat(t, s); const r = P.l.filter((p) => campo100(p, k) != null).sort((a, b) => campo100(a, k) - campo100(b, k)).slice(0, 5); if (!r.length) return null;
      recuerdaLista(s, r); s.prod = r[0].id; guardar();
      const ud = k === 'kcal' ? ' kcal' : ' g';
      return { accion: { marca: r.map((p) => p.id) }, ...B(`En ${P.nombre.toLowerCase()}, las que menos ${nom} tienen (por 100 g, según su etiqueta):\n\n${listaN(r, (p) => `*${n1(campo100(p, k))}${ud}* de ${nom} · ${euro(p.precio)}`)}\n\nTe las marco en la tienda 👇`, [[`ver_${r[0].id}`, 'Ver la primera']]) };
    }
    // 4) preguntas sobre un producto: cacito, raciones, calorías, macros, cómo se toma
    const quiere = { cacito: /\b(cacito|cazo|scoop|cacillo|medidor|dosificador|cuchara medidora|cuanto es una racion|cuantos gramos (es|son|tiene|lleva|trae) (el|un|la|una) (cacito|cazo|racion|dosis|scoop))\b/.test(t),
      raciones: /\b(cuantas (raciones|dosis|servicios|tomas) (trae|tiene|lleva|salen|hay)|cuantos (batidos|cacitos|cazos|scoops) (salen|trae|tiene|lleva|hay))\b/.test(t) && !/\b\d+ (al dia|veces|tomas)\b/.test(t), // «cuánto me dura si tomo 2 al día» lo calcula otra parte
      macros: /\b(calorias|kcal|macros|macronutrientes|valores nutricionales|informacion nutricional|tabla nutricional|cuanta proteina|cuantas proteinas|cuantos gramos de proteina|cuantos hidratos|cuanta grasa|cuanto azucar|cuantos carbohidratos)\b/.test(t),
      como: /\b(como se toma|como lo tomo|como la tomo|como tomarl\w|modo de empleo|como se prepara|con que lo mezclo|con agua o con leche)\b/.test(t) };
    if (!Object.values(quiere).some(Boolean)) return null;
    const p = buscarProducto(t) || ((s.ultimo === 'prod' || /\b(este|esta|ese|esa|lo|la|le)\b/.test(t)) && prodCfg(s.prod)) || null; const n = NU(p);
    if (!p) return null;
    if (!n || n.tipo === 'sin_dato') return { accion: { mira: p.id }, ...B(`De *${p.nombre}* todavía no tengo la tabla de su etiqueta pasada a la web, así que no te doy números que no he comprobado. En la ficha tienes su descripción 👇`, [[`ver_${p.id}`, 'Ver la ficha']]) };
    s.prod = p.id; s.ultimo = 'prod'; guardar();
    const L = [];
    if (quiere.cacito || quiere.como || quiere.raciones) {
      if (n.racion) L.push(`🥄 Ración: *${n.racion}*${n.cacito ? ` (1 cacito = ${n1(n.cacito)} ${n.ud || 'g'})` : ''}`);
      if (quiere.cacito && !n.cacito && n.tipo === 'macros') L.push('El fabricante no dice cuánto pesa el cacito; guíate por los gramos de la ración.');
      if (n.raciones) L.push(`📦 Trae unas *${n1(n.raciones)} raciones*`);
      else if (quiere.raciones && n.g && gr(p)) L.push(`📦 Salen unas *${Math.floor(gr(p) / n.g)} raciones* (${n1(gr(p))} g ÷ ${n1(n.g)} g)`);
      if (n.como) L.push(`✅ Cómo tomarlo: ${n.como}`);
    }
    if (quiere.macros) {
      const t2 = n.prac || n.p100; const por = n.prac ? `por ${n.racion || 'ración'}` : `por ${n.base || '100 g'}`;
      if (t2) { const f = (k, nom, ud = ' g') => (t2[k] != null ? `${nom} ${n1(t2[k])}${ud}` : null); L.push(`📊 ${por}: ${[f('kcal', 'energía', ' kcal'), f('proteinas', 'proteínas'), f('hidratos', 'hidratos'), f('azucares', 'azúcares'), f('grasas', 'grasas'), f('sal', 'sal')].filter(Boolean).join(' · ')}`);
        if (n.prac && n.p100) L.push(`Por 100 g: ${n1(n.p100.kcal ?? 0)} kcal · ${n1(n.p100.proteinas ?? 0)} g de proteína.`); }
      if ((n.activos || []).length) L.push(`💊 Lleva ${n.racion ? `por ${n.racion}` : 'por toma'}: ${n.activos.slice(0, 5).map((a) => `${a.n.replace(/^·\s*/, '')} ${a.c}`).join(' · ')}`);
      if (!t2 && !(n.activos || []).length) L.push('La marca no publica la tabla de calorías y macros de este producto.');
    }
    if (n.sabor) L.push(`(Valores del sabor ${n.sabor}.)`);
    return { accion: { mira: p.id }, ...B(`*${p.nombre}*\n${L.join('\n')}\n\nTienes la tabla completa en su ficha 👇`, [[`ver_${p.id}`, 'Ver la ficha'], [`pq_${p.id}`, 'Otra duda de este']]) };
  }
  function tipoDe(p) {
    const k = bajo(`${p.nombre} ${p.detalle || ''}`); const n = bajo(p.nombre);
    const beef = /vacuno|beef|bovin/.test(k); const vegan = /vegan|guisante|vegetal|proteina de arroz|soja/.test(n);
    return {
      beef, vegan, iso: /\biso\b|isolate|aislad|hydro|hidroliz|cfm/.test(n) && !beef && !vegan,
      leche: !beef && !vegan && (/whey|suero|caseina|casein|lactoserum|milk protein|proteina de leche/.test(n) || (/^pack/.test(n) && /proteina|\biso\b|whey/.test(n)) || (p.cat === 'proteinas' && !/creatin|aminoac|eaa|bcaa/.test(n))),
      caseina: /caseina|casein|micellar/.test(n), gainer: p.cat === 'gainers' || /gainer|ganador|gain\b/.test(n),
      creatina: p.cat === 'creatinas' || /creatin/.test(n), quema: /carnitin|quemador|termo|\bcla\b|fat burn|diet shake|thermo|lipo/.test(n),
      pre: p.cat === 'preentrenos', cafeina: /cafein|caffeine|pre-?entreno|pre workout|pre-workout/.test(k) && !/sin cafein|sin estimulantes|stim free/.test(k),
      avena: /avena|oat/.test(n), zero: /zero|0 calorias|sin calorias|0%/.test(k), amino: p.cat === 'aminoacidos', endurance: p.cat === 'endurance',
      gluten: /avena|oat|trigo|cebada|galleta|cookie|brownie|rosco|barrita/.test(n) && !/sin gluten|gluten free/.test(k), singluten: /sin gluten|gluten free/.test(k), veganOk: /apt[oa]s? para (dietas )?vegan|vegan[oa]s? y vegetarian|100 ?% vegetal/.test(k),
      frutos: /cacahuete|peanut|avellana|almendra|nuez|praline|hazelnut|frutos secos/.test(bajo(`${p.nombre} ${(p.variantes?.opciones || []).join(' ')}`)),
    };
  }
  const porKg = (p) => { const m = medida(p); return m?.g ? p.precio / (m.g / 1000) : null; };
  const eurKg = (p) => { const v = porKg(p); const m = medida(p); return v ? `${euro(v)}/${m.liq ? 'l' : 'kg'}` : ''; };
  const mediana = (l) => { const a = [...l].sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };
  const botonesDuda = (p, sin = '', max = 4) => [['precio', '💶 Precio por kilo'], ['comp', '⚖️ Compararlo'], ['obj', '🎯 ¿Perder o ganar peso?'], ['alerg', '🥛 Alérgenos y lactosa'], ['dosis', '🥄 Cómo se toma'], ...(p.variantes?.opciones?.length > 1 && /sabor/i.test(p.variantes.nombre) ? [['sab', '🍓 Sabores']] : [])].filter(([k]) => k !== sin).slice(0, max).map(([k, t]) => [`pqp_${k}_${p.id}`, t]);
  function similares(p, n = 2) {
    const tp = tipoDe(p); const firma = (x) => { const t = tipoDe(x); return ['beef', 'vegan', 'iso', 'caseina', 'gainer', 'creatina', 'avena', 'pre', 'quema'].filter((k) => t[k]).join(); };
    const f = firma(p);
    return C.productos.filter((x) => x.id !== p.id && x.cat === p.cat && !x.servicio && stock(x.id) > 0)
      .map((x) => ({ x, d: (firma(x) === f ? 0 : 1) + Math.abs(Math.log(x.precio / p.precio)) + (porKg(x) && porKg(p) ? 0 : 0.6) })).sort((a, b) => a.d - b.d).slice(0, n).map((o) => o.x);
  }
  function ventajas(l) {
    const v = new Map(l.map((x) => [x.id, []]));
    const kg = l.filter((x) => porKg(x)); if (kg.length >= 2) { const m = kg.reduce((a, b) => (porKg(a) <= porKg(b) ? a : b)); if (kg.filter((x) => Math.abs(porKg(x) - porKg(m)) < 0.01).length === 1) v.get(m.id).push('el que mejor sale por kilo'); }
    const bar = l.reduce((a, b) => (a.precio <= b.precio ? a : b)); if (l.filter((x) => Math.abs(x.precio - bar.precio) < 0.005).length === 1) v.get(bar.id).push('el más barato de entrada');
    const nsab = (x) => (x.variantes?.opciones || []).length; const ms = l.reduce((a, b) => (nsab(a) >= nsab(b) ? a : b)); if (nsab(ms) > 1 && l.filter((x) => nsab(x) === nsab(ms)).length === 1) v.get(ms.id).push(`más sabores (${nsab(ms)})`);
    for (const x of l) { const t = tipoDe(x); const a = v.get(x.id);
      if (t.beef) a.push('sin lácteos: proteína de vacuno'); else if (t.iso) a.push('aislado: muy poca grasa y lactosa');
      if (t.vegan) a.push('vegetal, apta para veganos'); if (/creapure/.test(bajo(x.nombre))) a.push('Creapure®, la creatina de referencia');
      if (x.antes) a.push(`en oferta (−${Math.round((1 - x.precio / x.antes) * 100)} %)`); if (x.destacado) a.push('de los más vendidos');
      const m = medida(x); if (m?.g >= 2000 && !a.length) a.push('formato grande');
      if (!a.length) a.push(x.marca ? `marca ${x.marca}` : (m?.g ? `formato de ${m.g >= 1000 ? `${m.g / 1000} kg` : `${m.g} g`}` : 'buena relación calidad-precio')); }
    return v;
  }
  const porDiaDe = (t) => { const m = String(t || '').match(/\b(\d+|una|uno|dos|tres|cuatro|cinco|seis) (veces |tomas |cacitos |scoops |batidos |capsulas |comprimidos |pastillas |tabletas )?(al dia|diari\w*|por dia)\b/); if (!m) return 1; const n = { una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 }[m[1]] || Number(m[1]); return n >= 1 && n <= 12 ? n : 1; };
  function dudaProducto(tipo, p, t = '') {
    const nom = `*${p.nombre}*`; const tp = tipoDe(p); const cat = C.categorias.find((c) => c.id === p.cat);
    const ses = (E.sesion[canalAct] ||= {}); ses.prod = p.id; ses.ultimo = 'prod'; guardar();
    if (tipo === 'precio') {
      const m = medida(p); const dg = dosisG(p);
      if (!m?.g && m?.u && /c[aá]ps|comprim|tablet|perla|pastill|softgel|tabs/.test(m.tipo || '') && /\b(dura\w*|durar|dias|mes|meses)\b/.test(t)) { const n = porDiaDe(t); return B(`${nom}: ${euro(p.precio)} · ${m.u} ${m.tipo}.\nCon *${n} al día* te dura${n === 1 ? '' : 'n'} unos *${Math.floor(m.u / n)} días*${n === 1 ? ' (si la dosis de la etiqueta es otra, cambia)' : ''}.`, botonesDuda(p, 'precio')); } const l = [`${nom}: ${euro(p.precio)}${p.antes ? ` (antes ${euro(p.antes)}, −${Math.round((1 - p.precio / p.antes) * 100)} %)` : ''}`];
      if (m?.g) {
        l.push(`• Sale a *${eurKg(p)}*.`);
        const mt = bajo(p.detalle).match(/dosis por envase:?\s*(?:aproximadamente\s*)?(\d+)/); const tomas = mt ? +mt[1] : dg && !m.liq ? Math.floor(m.g / dg) : 0;
        if (tomas) { const n = porDiaDe(t); const dias = Math.floor(tomas / n); l.push(`• Unas *${tomas} tomas*${dg ? ` de ${dg} g` : ''} → *${euro(p.precio / tomas)} por toma*. A ${n === 1 ? 'una toma' : `*${n} tomas*`} al día te dura ${dias >= 60 ? `unos ${Math.round(dias / 30)} meses` : `unos ${dias} días`}.`); }
        const otros = C.productos.filter((x) => x.cat === p.cat && x.id !== p.id && porKg(x) && !medida(x).liq === !m.liq).map(porKg);
        if (otros.length >= 3) { const med = mediana(otros); const r = porKg(p) / med; l.push(`• En ${cat?.nombre.toLowerCase() || 'su categoría'} la media está en ${euro(med)}/${m.liq ? 'l' : 'kg'}: ${r < 0.85 ? 'este es de los que *mejor salen* por kilo 👍' : r > 1.2 ? 'este es de *gama alta* (paga marca, pureza o formato)' : 'este está *en la media*'}.`); }
      } else if (m?.u) l.push(`• Son ${m.u} ${m.tipo} → *${euro(p.precio / m.u)} cada una*.`);
      else l.push('• No tengo el peso exacto de este formato para sacar el precio por kilo; míralo en la etiqueta o pregúntanos.');
      return B(l.join('\n'), botonesDuda(p, 'precio'));
    }
    if (tipo === 'comp') {
      const sim = t === '__lista' ? (E.sesion[canalAct].listaCmp || []).map(prodCfg).filter(Boolean) : similares(p); if (!sim.length) return B(`Ahora mismo no tengo otro producto parecido a ${nom} en stock para compararlo.`, botonesDuda(p, 'comp'));
      const l = [p, ...sim]; const v = ventajas(l); ses.cmp = l.map((x) => x.id); ses.cmpTs = Date.now();
      return { accion: { mira: p.id }, ...B(`Te comparo ${nom} con ${sim.length === 1 ? 'otro parecido' : 'dos parecidos'}:\n\n${l.map((x) => `${x.id === p.id ? '▶️' : '•'} *${x.nombre}*\n   ${euro(x.precio)}${eurKg(x) ? ` · ${eurKg(x)}` : ''}${stock(x.id) <= 0 ? ' · agotado' : ''}\n   ✓ ${v.get(x.id).slice(0, 2).join(' · ')}`).join('\n\n')}\n\n${l.length === 2 ? 'Los dos son buenas opciones' : 'Los tres son buenas opciones'}: elige según lo que más te importe (precio por kilo, digestión, sabores…).`, [...sim.map((x) => [`ver_${x.id}`, `Ver ${x.nombre.slice(0, 22)}`]), ...botonesDuda(p, 'comp').slice(0, 1)]) };
    }
    if (tipo === 'obj') {
      const perder = /\b(perder|bajar|adelgaz\w*|definir|definicion|quemar|grasa|dieta|deficit)\b/.test(t); const ganar = /\b(ganar|volumen|subir|engordar|masa|hipertrofia|crecer|musculo)\b/.test(t);
      const both = !perder && !ganar; const L = [];
      if (tp.gainer) { if (ganar || both) L.push('✅ *Para ganar peso*: es justo para eso, aporta muchas calorías (hidratos + proteína) cuando no llegas comiendo.'); if (perder || both) L.push('❌ *Para perder peso* no: tiene demasiadas calorías. Mejor una proteína aislada.'); }
      else if (tp.leche || tp.beef || tp.vegan || p.cat === 'proteinas') {
        if (perder || both) L.push(`✅ *Para perder grasa*: sí, ayuda a llegar a tu proteína con pocas calorías y a no perder músculo en déficit.${tp.iso || tp.beef ? ' Al ser ' + (tp.beef ? 'de vacuno hidrolizada' : 'aislada') + ', casi no tiene grasa ni hidratos: ideal para definir.' : ''}${tp.caseina ? ' Al ser caseína, sacia mucho y va bien antes de dormir.' : ''}`);
        if (ganar || both) L.push('✅ *Para ganar músculo*: sí, completa la proteína del día (unos 1,6-2 g por kilo de peso). Lo que hace que subas de peso son las calorías totales de tu dieta.');
      } else if (tp.creatina) { if (ganar || both) L.push('✅ *Para ganar músculo y fuerza*: es el suplemento con más estudios a favor. 3-5 g al día, todos los días.'); if (perder || both) L.push('➖ *Para perder peso*: no quema grasa, pero ayuda a mantener la fuerza en definición. Puede subir 1-2 kg la báscula por agua dentro del músculo (no es grasa).'); }
      else if (tp.quema) { if (perder || both) L.push('➖ *Para perder grasa*: es un apoyo, no hace milagros. Solo funciona con déficit de calorías y entreno.'); if (ganar) L.push('❌ *Para ganar peso* no está pensado.'); }
      else if (tp.pre) L.push(`➖ No adelgaza ni engorda por sí solo: da energía y foco para *entrenar más fuerte*, que es lo que te acerca a tu objetivo.${tp.cafeina ? ' Lleva estimulantes: no lo tomes por la tarde-noche.' : ''}`);
      else if (tp.amino) L.push('➖ Los aminoácidos ayudan a *recuperar* y a conservar músculo, sobre todo entrenando en ayunas o en definición. No hacen perder ni ganar peso por sí solos.');
      else if (tp.avena || p.cat === 'alimentacion') { if (tp.zero) L.push('✅ *Para perder peso*: sí, casi sin calorías; sirve para dar sabor a la dieta sin sumar.'); else { if (ganar || both) L.push('✅ *Para ganar*: hidratos de calidad para sumar calorías fácil (tortitas, batidos).'); if (perder || both) L.push('➖ *Para perder*: se puede, controlando la cantidad: es comida, cuenta en tus calorías.'); } }
      else if (tp.endurance) L.push('➖ Es para *rendir en esfuerzos largos* (hidratos y sales). No ayuda a perder ni a ganar peso.');
      else L.push(`No es un producto pensado para perder o ganar peso: ${cat?.descripcion ? cat.descripcion.charAt(0).toLowerCase() + cat.descripcion.slice(1) : 'es un complemento para tu salud o rendimiento'}`);
      L.push(`\nLo que decide si pierdes o ganas es el balance de calorías del día.`);
      return B(`${nom}\n${L.join('\n')}`, botonesDuda(p, 'obj'));
    }
    if (tipo === 'alerg') {
      const L = []; const pide = (re) => re.test(t);
      if (tp.beef) L.push('🥩 Es *proteína de vacuno hidrolizada*: no es de leche, así que *no lleva lactosa* y suele ir bien a los intolerantes. Si eres *alérgico* a la proteína de leche, revisa en la etiqueta las trazas antes de tomarla.');
      else if (tp.vegan) L.push('🌱 Es *proteína vegetal*: sin lactosa ni lácteos.' + (/soja/.test(bajo(p.nombre)) ? ' Lleva *soja*.' : ''));
      else if (tp.caseina) L.push('🥛 Contiene *leche* (es caseína, la otra proteína de la leche) y algo de *lactosa*. Si eres intolerante, mejor la proteína de vacuno o una vegetal; si eres alérgico a la leche, no es para ti.');
      else if (tp.leche) L.push(tp.iso ? '🥛 Contiene *leche* (suero aislado). Los aislados suelen tener muy poca lactosa y los toleran muchos intolerantes leves, pero la cantidad exacta depende de la marca: mírala en la etiqueta. Si eres *alérgico* a la proteína de leche, no es para ti.' : '🥛 Contiene *leche* (suero concentrado) y algo de *lactosa*. Si eres intolerante, mejor un *aislado* o la proteína de vacuno.');
      else if (tp.creatina || tp.amino) L.push(`ℹ️ Por ser ${tp.creatina ? 'creatina' : 'aminoácidos'}, normalmente no lleva lácteos; ${tp.singluten ? 'la ficha indica que es sin gluten; el resto de alérgenos, compruébalo en la etiqueta' : 'la ficha no detalla alérgenos ni si es sin gluten, así que compruébalo en la etiqueta'}.`);
      if (tp.gluten) L.push('🌾 Por lo que es (avena, galleta o similar), *puede llevar gluten*: la ficha no lo dice, así que compruébalo en la etiqueta si eres celíaco.'); else if (tp.singluten && !(tp.creatina || tp.amino)) L.push('🌾 Indica *sin gluten*.'); else if (pide(/gluten|celiac/)) L.push('🌾 No me consta que lleve gluten, pero revisa en la etiqueta que ponga «sin gluten» si eres celíaco.');
      if (tp.frutos) { const sab = (p.variantes?.opciones || []).filter((o) => /cacahuete|peanut|avellana|almendra|nuez|praline|hazelnut|frutos secos/.test(bajo(o))); L.push(sab.length ? `🥜 ${sab.length === 1 ? 'El sabor' : 'Los sabores'} *${sab.join(', ')}* ${sab.length === 1 ? 'lleva' : 'llevan'} frutos secos; ${sab.length === (p.variantes?.opciones || []).length ? '' : 'los demás sabores, compruébalo en la etiqueta (puede haber trazas).'}` : '🥜 Por el nombre, lleva *frutos secos*: revisa en la etiqueta cuáles.'); }
      if (tp.cafeina) L.push('☕ Lleva *cafeína*: ojo si eres sensible, estás embarazada o tienes problemas de corazón.');
      if (pide(/vegan|vegetarian/) && !tp.vegan) L.push(tp.veganOk ? '🌱 Sí: la ficha dice que es *apta para veganos*.' : tp.leche || tp.beef ? '🚫 No es apta para veganos (origen animal).' : `La ficha no dice si es vegano: mira en la etiqueta los ingredientes${/caps|capsul/.test(bajo(p.nombre)) ? ' (también de qué son las cápsulas)' : ''}.`);
      if (pide(/edulcorante|azucar|sucralosa/)) L.push('🍬 Sobre edulcorantes y azúcar, la ficha no lo indica: míralo en la lista de ingredientes de la etiqueta (sucralosa, stevia, acesulfamo…).');
      if (!L.length) L.push('⚠️ La ficha de este producto no indica sus alérgenos, así que no te puedo asegurar que no lleve ninguno: míralo en la etiqueta (van en negrita) o pregúntanos antes de tomarlo.');
      if (pide(/\b(edulcorante\w*|aspartamo|acesulfam\w*|sucralosa|stevia|azucar\w*)\b/)) L.push('🍬 Los *edulcorantes* y el azúcar exactos vienen en la etiqueta (en su ficha): no te los digo de memoria para no equivocarme.');
      L.push('\nTe lo digo según la composición del producto: *confírmalo siempre en la etiqueta* (los alérgenos van en negrita). Con una alergia seria, revisa siempre la etiqueta del lote que compras.');
      return B(`${nom}\n${L.join('\n')}`, botonesDuda(p, 'alerg').slice(0, 2));
    }
    if (tipo === 'dosis') {
      const d = bajo(p.detalle); const m = d.match(/dosis diaria recomendada:?\s*([\d.,]+\s*\w+)/) || d.match(/(\d+(?:\.\d+)?\s*g)\s*por dosis/);
      const un = medida(p); const caps = un?.u && /c[aá]ps|comprim|tablet|perla|pastill|softgel|tabs/.test(un.tipo || '');
      if (caps && !m) return B(`${nom}\n💊 Va en ${un.tipo} (${un.u} en el bote). La dosis exacta está en su etiqueta y cambia de un producto a otro, así que no te doy una cifra a ciegas. Si me dices cuántas tomas al día pone, te digo cuánto te dura.`, botonesDuda(p, 'dosis'));
      const base = un?.u && /viales|sobres|geles/.test(un.tipo) ? `1 ${un.tipo.replace(/es$/, '').replace(/s$/, '')} cuando lo necesites (si es pre-entreno, 20-30 min antes de entrenar). Mira en la etiqueta cuántos al día como máximo.` : tp.gainer ? '1-2 tomas de unos 100 g con agua o leche, entre comidas o después de entrenar.' : tp.creatina ? '3-5 g al día, *todos los días* (también los de descanso), a la hora que te venga bien. Con agua o en el batido.' : tp.pre ? '1 cacito con agua 20-30 min antes de entrenar. Si eres sensible a los estimulantes, empieza con media dosis y no lo tomes por la tarde-noche.' : tp.caseina ? '1 cacito (unos 30 g) antes de dormir o entre comidas largas.' : (tp.leche || tp.beef || tp.vegan || p.cat === 'proteinas') ? '1 cacito (unos 30 g) en 200-300 ml de agua, leche o bebida vegetal: después de entrenar o cuando te falte proteína en el día.' : tp.amino ? 'Unos 10 g en agua durante o después del entreno.' : tp.endurance ? 'Durante el esfuerzo largo, según la etiqueta (cada 30-45 min).' : tp.avena ? 'Unos 40-60 g en tortitas, batidos o con yogur.' : 'La dosis indicada en la etiqueta, normalmente con una comida.';
      const ay = /ayunas/.test(t) ? `\n\n${tp.pre || tp.cafeina ? '⚠️ En ayunas los estimulantes pueden sentar mal: mejor con algo en el estómago.' : '✅ En ayunas se puede tomar sin problema.'}` : /con cafe/.test(t) ? `\n\n${tp.pre || tp.cafeina ? '⚠️ Con café sumas cafeína: mejor no juntarlos.' : '✅ Se puede tomar con el café, no hay problema.'}` : '';
      return B(`${nom}\n🥄 ${m ? `Dosis recomendada: *${m[1]}*. ` : 'Lo habitual en este tipo de producto: '}${base}${ay}\n\nNo superes la dosis diaria recomendada de la etiqueta.`, botonesDuda(p, 'dosis'));
    }
    if (tipo === 'sab') {
      const o = p.variantes?.opciones || []; if (o.length < 2) return B(`${nom} viene en un único sabor/formato.`, botonesDuda(p, 'sab'));
      return { accion: { mira: p.id }, ...B(`${nom} tiene *${o.length} sabores*:\n${o.map((x) => `• ${x}`).join('\n')}\n\nEn la ficha de la web, al elegir el sabor ves su foto.`, botonesDuda(p, 'sab')) };
    }
    return null;
  }
  // ---------------------------------------------------------------- comparador: varios productos nombrados a la vez y preguntas sobre la última comparación
  const FRAC_PROT = (x) => { const tp = tipoDe(x); if (x.cat !== 'proteinas' && x.cat !== 'gainers') return 0; if (tp.gainer) return 0.2; if (tp.beef || tp.iso) return 0.88; if (tp.caseina) return 0.8; if (tp.vegan || tp.leche) return 0.75; return 0; };
  const protPorEuro = (x) => { const e0 = eurProt(x); if (e0) return e0; const m = medida(x); const f = FRAC_PROT(x); return m?.g && !m.liq && f ? x.precio / ((m.g * f) / 100) : null; }; // € por 100 g de proteína (aprox.)
  function ajustaTam(p, t) {
    if (!p) return p; const tm = String(t).match(/(\d+(?:[.,]\d+)?) ?(kg|kilos?|g|gr|grs|gramos)\b/); if (!tm) return p;
    const g = /^k/.test(tm[2]) ? parseFloat(tm[1].replace(',', '.')) * 1000 : parseFloat(tm[1].replace(',', '.')); if (medida(p)?.g === g) return p;
    const pal = norm(p.nombre).split(' ').filter((w) => w.length >= 4 && !/\d/.test(w) && !/^(gramos|kilos|sabor)$/.test(w)); const coin = (x) => pal.filter((w) => norm(x.nombre).includes(w)).length;
    const c = C.productos.filter((x) => x.id !== p.id && !x.servicio && medida(x)?.g === g && coin(x) >= Math.min(1, pal.length)).sort((a, b) => coin(b) - coin(a));
    return c[0] || p;
  }
  function productosNombrados(t) {
    // un trozo de la frase → un producto: primero la búsqueda normal; si dice «iso/isolate» y sale uno que no lo es, o no sale ninguno,
    // se limpia el trozo («hola, quiero comparar la whey isolate de GN» → «isolate gn») y vale si la búsqueda por palabras deja uno solo
    const uno = (tr) => {
      const iso = /\b(iso|isolate|aislad\w*)\b/.test(tr); let p = buscarProducto(tr);
      if (p && iso && !/\b(iso|isolate|aislad)/i.test(p.nombre)) p = null;
      if (p) return p;
      const q = tr.replace(/\b(hola|buenas|quiero|queria|comparar|compara\w*|dime|cual|me|conviene|mejor|la|el|las|los|de|del|una|un|whey)\b/g, ' ').replace(/\s+/g, ' ').trim();
      if (!q) return null; const b = buscarProducto(q); if (b && (!iso || /\b(iso|isolate|aislad)/i.test(b.nombre))) return b;
      { // «isolate de GN»: la marca más las demás palabras, entre los productos de esa marca
        const m = marcasTienda().find((x) => norm(x).split(' ').some((w) => w.length >= 2 && new RegExp(`\\b${w}\\b`).test(q)));
        if (m) { const resto = q.split(' ').filter((w) => !norm(m).split(' ').includes(w) && w !== 'nutrition'); const c = C.productos.filter((x) => x.marca === m && !x.servicio && resto.every((w) => norm(x.nombre).includes(w.replace(/^isolate$/, 'iso'))));
          if (c.length === 1) return c[0]; }
      }
      const l2 = porPalabra(q) || porClave(q); if (l2 && l2.length === 1) return l2[0];
      const tm = tr.match(/(\d+(?:[.,]\d+)?) ?(kg|kilos?|g|gr|gramos)\b/) || ((m) => (m ? [m[0], m[1], 'g'] : null))(tr.match(/\bde (\d{3,4})\b/)); if (l2 && l2.length > 1 && tm) { const g = /^k/.test(tm[2]) ? parseFloat(tm[1].replace(',', '.')) * 1000 : parseFloat(tm[1].replace(',', '.')); const c = l2.filter((x) => medida(x)?.g === g); if (c.length === 1) return c[0]; }
      return null;
    };
    const l = [];
    for (const tr of t.split(/\s*(?:,|;|\bcon\b|\by\b|\be\b|\bvs\b|\bversus\b|\bo\b|\bu\b|\bfrente a\b|\bcontra\b|\bentre\b|\bmejor que\b)\s*/)) { if (tr.split(' ').filter((w) => w.length > 2).length === 0) continue; if (/^(y )?(cual|que|cuanto|cuanta|como|donde|cuando)\b/.test(tr) && !/\b(la|el) (\w+ ){0,2}(whey|iso|isolate|creatina|creapure|gainer|proteina)\b/.test(tr) && !marcasTienda().some((m) => new RegExp(`\\b${norm(m).split(' ')[0]}\\b`).test(tr))) continue; /* «¿cuál sale mejor?» es la pregunta, no otro producto */ const p = ajustaTam(uno(tr), tr); if (p && !l.includes(p) && !p.servicio) l.push(p); }
    return l;
  }
  function comparaVarios(l, s) {
    l = l.slice(0, 4); s.cmp = l.map((x) => x.id); s.cmpTs = Date.now(); s.prod = l[0].id; s.ultimo = 'prod'; guardar();
    const v = ventajas(l);
    const filas = l.map((x) => { const pe = protPorEuro(x); return `• *${x.nombre}*\n   ${euro(x.precio)}${eurKg(x) ? ` · ${eurKg(x)}` : ''}${pe ? ` · ${eurProt(x) ? '' : '~'}${euro(pe)} por 100 g de proteína` : ''}${stock(x.id) <= 0 ? ' · ⚠️ agotado' : ''}\n   ✓ ${v.get(x.id).slice(0, 3).join(' · ')}`; });
    const kg = l.filter((x) => porKg(x)).sort((a, b) => porKg(a) - porKg(b));
    const empate = kg.length >= 2 && Math.abs(porKg(kg[0]) - porKg(kg[1])) < 0.01; const pp = l.filter((x) => protPorEuro(x)).sort((a, b) => protPorEuro(a) - protPorEuro(b)); const concl = kg.length >= 2 ? (empate ? `\n\n💶 Por kilo cuestan lo mismo (${eurKg(kg[0])})${pp.length >= 2 && protPorEuro(pp[1]) - protPorEuro(pp[0]) >= 0.01 ? `; por proteína sale algo mejor *${pp[0].nombre}*` : ''}.` : `\n\n💶 Por kilo sale mejor *${kg[0].nombre}* (${eurKg(kg[0])}).`) : '';
    return { accion: { mira: l[0].id }, ...B(`Te comparo ${l.length === 2 ? 'los dos' : `estos ${l.length}`}:\n\n${filas.join('\n\n')}${concl}\n\nDime tu objetivo (definir, ganar músculo…) o si tienes alguna intolerancia y te digo cuál te encaja más.`, [['cmp_kilo', '💶 ¿Cuál sale mejor?'], ['cmp_lact', '🥛 ¿Cuál lleva menos lactosa?'], ['cmp_def', '🎯 ¿Cuál para definir?']]) };
  }
  // preguntas que se refieren a lo último que se ha comparado: «¿cuál sale mejor por kilo entre las dos?», «la más barata», «¿y la vegana cuál era?»
  function sobreComparacion(t, s, forzado = false) {
    if (!s.cmp?.length || Date.now() - (s.cmpTs || 0) > 30 * 60e3) return null;
    const l = s.cmp.map(prodCfg).filter(Boolean); if (l.length < 2) return null;
    const refiere = forzado || /\b(las dos|los dos|ambas|ambos|las tres|los tres|las cuatro|entre (ellas|ellos|estas|estos|esas|esos)|de (las|los) (dos|tres)|cual (de )?(ellas|ellos|estas|estos)|cual (es|era|seria|me)|cual (sale|tiene|lleva|engorda|me|es)|la que|el que|la mas|el mas|la menos|el menos|la de mas|el de mas|la primera|la segunda|el primero|el segundo|la vegana|la vegetal|la de vacuno|la otra|el otro|de esas|de esos)\b/.test(t);
    if (!refiere) return null;
    const nom = (x) => `*${x.nombre}*`; const ses = s;
    const pick = (x, txt, bt = []) => { ses.prod = x.id; ses.ultimo = 'prod'; guardar(); return { accion: { mira: x.id }, ...B(txt, bt.length ? bt : botonesDuda(x, '', 3)) }; };
    const tam = t.match(/\b(\d+(?:[.,]\d+)?)\s*(kg|kilos?|gr|gramos|g)\b/);
    if (tam) { const g = /^k/.test(tam[2]) ? parseFloat(tam[1].replace(',', '.')) * 1000 : parseFloat(tam[1].replace(',', '.')); const todos = [...l, ...(s.lista || []).map(prodCfg).filter(Boolean)]; const x = todos.find((y) => medida(y)?.g === g); if (x) { const r = dudaProducto(tipoDuda(t) || 'precio', x, t); if (r) return r; }
      // «y la de 2 kg?» cuando en lo que se ha enseñado no hay ese tamaño: decirlo, no dar otro producto
      if (!x && /\b(la|el|las|los) de\b/.test(t) && todos.length >= 2 && Date.now() - (s.listaTs || 0) < 30 * 60e3) { const fm = [...new Set(todos.map((y) => medida(y)?.g).filter(Boolean))].sort((a2, b2) => a2 - b2).map((v) => (v >= 1000 ? `${String(v / 1000).replace('.', ',')} kg` : `${v} g`)); return B(`En lo que te he enseñado no hay de *${tam[1]} ${tam[2]}*${fm.length ? `: los formatos son ${fm.join(', ')}` : ''}. Dime cuál te interesa o qué cantidad buscas y te lo miro.`); } }
    if (/\bficha\b|\bensen\w*\b|\bdame la\b|\bdame el\b|\bver (la|el)\b/.test(t)) {
      let x = null;
      if (/barat|economic/.test(t)) x = [...l].sort((a, b) => (porKg(a) ?? a.precio * 9) - (porKg(b) ?? b.precio * 9))[0];
      else if (/car[oa]\b/.test(t)) x = [...l].sort((a, b) => b.precio - a.precio)[0];
      else if (/segund|otr[oa]/.test(t)) x = l[1]; else if (/primer/.test(t)) x = l[0];
      if (x) return ficha(x);
    }
    if (/\b(proteina (real )?por euro|por euro|gramo de proteina|gramos de proteina|mas proteina|cantidad de proteina|ranking)\b/.test(t)) {
      const r = l.map((x) => ({ x, v: protPorEuro(x) })).filter((o) => o.v).sort((a, b) => a.v - b.v);
      if (r.length >= 2) return pick(r[0].x, `Por *proteína por euro* (lo que pagas por cada 100 g de proteína pura), de mejor a peor:\n${r.map((o, i) => `${i + 1}. *${o.x.nombre}* · ~${euro(o.v)} por 100 g de proteína (${euro(o.x.precio)}${eurKg(o.x) ? `, ${eurKg(o.x)}` : ''})`).join('\n')}\n\nℹ️ Es una estimación con el % de proteína típico de cada tipo (aislado ~88 %, concentrado ~75 %); el dato exacto está en la tabla nutricional de cada uno.`);
    }
    if (/\b(por kilo|kilo|por gramo|precio por|mas barat\w*|sale mejor|sale mas a cuenta|mejor precio|mas economic\w*|calidad precio|cantidad precio|cual sale|me sale)\b/.test(t)) {
      const kg = l.filter((x) => porKg(x)).sort((a, b) => porKg(a) - porKg(b));
      const bar = [...l].sort((a, b) => a.precio - b.precio)[0];
      if (kg.length >= 2) return pick(kg[0], `Por kilo sale mejor ${nom(kg[0])}:\n${kg.map((x) => `• ${x.nombre}: *${eurKg(x)}* (${euro(x.precio)})`).join('\n')}${bar.id !== kg[0].id ? `\n\nOjo: la más barata *de entrada* es ${nom(bar)} (${euro(bar.precio)}), pero trae menos cantidad.` : ''}`);
      return pick(bar, `La más barata es ${nom(bar)} (${euro(bar.precio)}). ${l.filter((x) => x !== bar).map((x) => `${x.nombre}: ${euro(x.precio)}`).join(' · ')}.${kg.length < 2 ? ' No tengo el peso de todas para comparar por kilo.' : ''}`);
    }
    if (/\bsabor\w*\b/.test(t)) { const n = (x) => (x.variantes?.opciones || []).length; const x = [...l].sort((a, b) => n(b) - n(a))[0]; if (n(x) > 1 && l.every((y) => n(y) === n(x))) return B(`${l.length === 2 ? 'Las dos' : 'Todas'} tienen *${n(x)} sabores*. ${l.map((y) => `${y.nombre}: ${y.variantes.opciones.slice(0, 4).join(', ')}…`).join(' · ')}`, botonesDuda(x, '', 3)); if (n(x) > 1) return pick(x, `La que más sabores tiene es ${nom(x)}: *${n(x)}* (${x.variantes.opciones.slice(0, 6).join(', ')}${n(x) > 6 ? '…' : ''}).\n${l.filter((y) => y !== x).map((y) => `• ${y.nombre}: ${n(y) || 1} ${n(y) === 1 ? 'sabor' : 'sabores'}`).join('\n')}`, botonesDuda(x, '', 3)); }
    if (/\b(vegan\w*|vegetal\w*|sin lacteos|sin leche|lactosa|intoleran\w*|alergi\w* a la leche)\b/.test(t)) {
      const ve = l.filter((x) => tipoDe(x).vegan); const be = l.filter((x) => tipoDe(x).beef); const is = l.filter((x) => tipoDe(x).iso);
      if (l.some((x) => tipoDe(x).gainer || x.cat === 'gainers') && !l.some((x) => tipoDe(x).vegan || tipoDe(x).beef)) return B(`Los gainers suelen llevar *proteína de leche* (suero o caseína), así que casi todos tienen lactosa: ${l.map((x) => x.nombre).join(', ')}. Con intolerancia, mira bien la etiqueta o tira de una proteína de vacuno o vegetal y suma hidratos aparte (avena, crema de arroz).`, [['c_proteinas', 'Ver proteínas'], ['m_humano', 'Que lo confirme una persona']]);
      if (!l.some((x) => tipoDe(x).leche || tipoDe(x).beef || x.cat === 'proteinas')) return B(`Ninguna de estas es de leche ni de carne (${l.map((x) => x.nombre).join(', ')}): por su composición no llevan lactosa${/vegan|vegetal/.test(t) ? ' y pueden ser aptas para veganos' : ''}. Mira en la etiqueta las trazas, los aromas y si van en cápsulas de gelatina.`, [['m_humano', 'Que lo confirme una persona']]);
      if (/vegan|vegetal/.test(t)) return ve.length ? pick(ve[0], `La vegana es ${nom(ve[0])}: proteína vegetal, sin lácteos.`) : B(`Ninguna de estas es vegana: ${l.map((x) => x.nombre).join(', ')} son de origen animal.`, [['c_proteinas', 'Ver proteínas']]);
      const mejor = be[0] || ve[0] || is[0];
      if (mejor) return pick(mejor, `Con intolerancia a la lactosa, de estas te sentará mejor ${nom(mejor)}: ${tipoDe(mejor).beef ? 'es de vacuno, no lleva lactosa' : tipoDe(mejor).vegan ? 'es vegetal, sin lactosa' : 'es un aislado, con muy poca lactosa'}.${l.filter((x) => x !== mejor && tipoDe(x).leche && !tipoDe(x).iso).length ? ` Las de suero concentrado (${l.filter((x) => x !== mejor && tipoDe(x).leche && !tipoDe(x).iso).map((x) => x.nombre).join(', ')}) llevan más lactosa.` : ''}\nConfírmalo en la etiqueta si tu intolerancia es fuerte.`);
      return B(`Todas estas son de leche (${l.map((x) => x.nombre).join(', ')}). Si eres intolerante, mejor un aislado, una de vacuno o una vegetal.`, [['c_proteinas', 'Ver proteínas']]);
    }
    if (/\b(engorda\w*|calorias|definir|definicion|perder (peso|grasa)|adelgaz\w*|menos grasa)\b/.test(t)) {
      const x = l.find((y) => tipoDe(y).iso || tipoDe(y).beef) || l.find((y) => !tipoDe(y).gainer) || l[0];
      return pick(x, `Para definir, de estas la mejor es ${nom(x)}${tipoDe(x).iso || tipoDe(x).beef ? ': al ser aislada/hidrolizada casi no tiene grasa ni hidratos, así que por toma tiene menos calorías' : ''}.${l.some((y) => tipoDe(y).gainer) ? ' Evita el gainer si quieres perder grasa: lleva muchas calorías.' : ' La diferencia de calorías entre ellas es pequeña (unas pocas por toma): lo que te hace perder grasa es el total del día.'}`);
    }
    if (/\b(ganar (peso|masa|musculo)|volumen|subir de peso|masa muscular)\b/.test(t)) {
      const g = l.find((y) => tipoDe(y).gainer); const x = g || [...l].sort((a, b) => (porKg(a) ?? 999) - (porKg(b) ?? 999))[0];
      return pick(x, g ? `Para ganar peso, ${nom(g)}: es un gainer, aporta muchas calorías (hidratos + proteína) si no llegas comiendo.` : `Para ganar músculo cualquiera te vale (lo que cuenta es llegar a tu proteína diaria): te diría ${nom(x)}, que es la que mejor sale${eurKg(x) ? ` (${eurKg(x)})` : ''}.`);
    }
    if (/\b(recomienda\w*|cual es mejor|cual (me )?compro|cual me quedo|me quedo con|cual (me )?(conviene|va mejor)|que me (aconsejas|recomiendas))\b/.test(t)) {
      const v = ventajas(l); const kg = l.filter((x) => porKg(x)).sort((a, b) => porKg(a) - porKg(b))[0];
      return B(`Depende de lo que busques:\n${l.map((x) => `• *${x.nombre}*: ${v.get(x.id).slice(0, 2).join(', ')}`).join('\n')}\n\n${kg ? `Si miras el bolsillo, ${nom(kg)}. ` : ''}Si me dices tu objetivo o si tienes intolerancias, te digo una sola.`, [['cmp_def', '🎯 Para definir'], ['cmp_masa', '💪 Para ganar músculo'], ['cmp_lact', '🥛 Tengo intolerancia']]);
    }
    return null;
  }
  const catNombrada = (t) => C.categorias.find((c) => { const w = norm(c.nombre).split(' ')[0].replace(/s$/, ''); return w.length >= 4 && new RegExp(`\\b${w}s?\\b`).test(t); });
  function tipoDuda(t) {
    if (/\b(compar\w*|frente a|es mejor|cual es mejor|cual me quedo|vs|versus|diferencia\w* (con|entre)|mejor que (el|la|los|las|este|esta|eso|otr\w*)|alternativ\w*|parecid[oa]s?|similar\w*|otras opciones|en vez de)\b/.test(t)) return 'comp';
    if (/\b(alergen\w*|alergi\w*|alergic\w*|lactosa|intoleran\w*|gluten|celiac\w*|vegan\w*|vegetarian\w*|lacteo\w*|lleva leche|tiene leche|soja|frutos secos|cacahuete|trazas|edulcorante\w*|azucar|sucralosa|aspartamo|acesulfam\w*|stevia)\b/.test(t)) return 'alerg';
    if (/\b(perder|bajar) (peso|grasa|kilos|barriga)|adelgaz\w*|engorda\w*|definir|definicion|quemar grasa|ganar (peso|masa|musculo|volumen|kilos)|volumen|subir de peso|engordar|hipertrofia|para que sirve|para que es\b|me sirve para|es bueno para|vale para/.test(t)) return 'obj';
    if (/\b(cunde|me dura|cuanto dura|para cuanto|cuantos dias|cuantos meses|cada uno|cada una|cada vial|cada capsula|por vial|por capsula|por unidad|cuantos (viales|sobres|geles|comprimidos) (trae|tiene|lleva|vienen))\b/.test(t)) return 'precio';
    if (/\b(precio por|por kilos?|el kilos?|al kilo|euros? el kilos?|precio kilo|por toma|por dosis|por racion|cuantas (tomas|dosis|raciones|servicios)|cunde|rinde|relacion (calidad )?precio|cantidad precio|merece la pena|vale la pena|es caro|sale caro|sale barato|a cuanto sale)\b/.test(t)) return 'precio';
    if (!/\b(cierra\w*|abre\w*|abris|abrís|cerrais|horario|la tienda)\b/.test(t) && /\b(cuant[oa]s? (me )?tom\w*|cuant[oa]s? al dia|antes de dormir|por la noche|en ayunas|ayunas|con cafe|antes o despues|a que hora|cuanto hay que tomar|gramos por toma|cacitos al dia|cuantos cacitos|cuantas (capsulas|gotas|pastillas)|cuando (es mejor|conviene))\b/.test(t)) return 'dosis';
    if (/\b(como se toma|como lo tomo|como la tomo|como tomarlo|como tomarla|cuando (se )?(lo |la )?tom\w*|cuanto (me )?tomo|cuanto tomar|cuantos cacitos|cacito|scoop|dosis|cada cuanto)\b/.test(t)) return 'dosis';
    if (/\b(que sabores|sabores tiene|sabores hay|cuantos sabores|en que sabores)\b/.test(t)) return 'sab';
    return '';
  }
  function menu() { return B(`¡Hola! 👋 Soy el asistente automático de *${C.nombre}* (no soy una persona). Te digo precios, si hay stock y ${C.bot.ayuda}, miro cómo va tu pedido${C.tiendaFisica ? ' y te aparto lo que quieras para recoger en tienda' : ''}.\n¿Qué necesitas?${C.bot.privacidad ? `\n\n${C.bot.privacidad}` : ''}`, [['m_cat', 'Ver productos'], ['m_pedido', 'Mi pedido'], ['m_envio', 'Envíos y pagos']]); }
  function catalogo(cat) {
    if (!cat) return B(`Tenemos esto:\n${C.categorias.map((c) => `• ${c.nombre}`).join('\n')}\n\nDime qué buscas (por ejemplo «${C.bot.ejemplo}») y te digo precio y stock.`, C.categorias.slice(0, 3).map((c) => [`c_${c.id}`, c.nombre]));
    const todos = C.productos.filter((p) => p.cat === cat.id); const l = todos.slice(0, 7);
    return { accion: { miraCat: cat.id }, ...B(`*${cat.nombre}*\n${l.map(linea).join('\n')}${todos.length > l.length ? `\n…y ${todos.length - l.length} más en la web.` : ''}\n\nDime cuál te interesa.`, [[`web_${cat.id}`, `Ver ${cat.nombre.toLowerCase()} en la web`]]) };
  }
  // qué viene ahora, para no dejar a nadie con un «Pagado» a secas
  const ahoraToca = (p) => (p.desiste ? `Nos has pedido desistir de esta compra el ${fechaCorta(p.desiste.ts)}: el equipo te escribe por correo con lo que toca hacer.` : p.servicio && p.estado !== 'anulado' ? 'El equipo te escribe para preparar tu plan.' : ({
    pendiente: p.pago === 'transferencia' ? 'En cuanto veamos la transferencia, lo preparamos.' : 'Está pendiente de pago.', pagado: p.envio === 'tienda' ? 'Lo estamos preparando: te avisamos cuando puedas recogerlo.' : `Lo estamos preparando y sale con ${C.envio.empresa}.`, preparado: p.envio === 'tienda' ? 'Ya está montado: te avisamos en cuanto puedas recogerlo.' : 'Ya está montado y sale muy pronto.',
    enviado: `Va con ${C.envio.empresa}; suele tardar ${C.envio.plazo}.`, listo: `Te espera en ${C.direccion}${C.horarioTexto ? ` (${C.horarioTexto})` : ''}.`, entregado: 'Ya lo tienes. Si algo no está bien, dímelo.', anulado: 'Si lo habías pagado, te devolvemos el importe por el mismo medio de pago.' }[p.estado] || ''));
  const contactoTxt = () => [C.telefono && `llama al *${C.telefono}*`, C.email && `escribe a *${C.email}*`].filter(Boolean).join(' o ');
  const ANULA = /\b(cancel(a|o|ar|arlo|arla|arlos|arlas|ame|alo|en|ad|eis|acion)|anul(a|o|ar|arlo|arla|arlos|arlas|ame|alo|en|ad|eis|acion)|ya no (lo|la|los|las) quiero|me (he|e) arrepentid[oa]|me arrepiento)\b/;
  const DEVUELVE = /\b(devolver\w*|devuelv\w*|devolucion\w*|devolv\w*|reembols\w*|desist\w*)\b/;
  // el asistente no anula nada: explica cómo se hace, según por dónde va el pedido
  function comoAnular(p) {
    if (p.estado === 'anulado') return 'No tienes que hacer nada más.'; if (p.desiste) return '';
    const pulsa = 'pulsa *«Desistir del contrato aquí»*, al pie de la web, con este número y el correo de la compra'; const dinero = p.estado === 'pendiente' || porCobrar(p) ? 'Como no lo has pagado, no tienes que pagar nada.' : 'Te devolvemos lo pagado por el mismo medio de pago, en un máximo de 14 días.';
    if (p.estado === 'entregado') return `Para devolverlo tienes *14 días* desde que lo recibiste${C.categorias.some((c) => c.id === 'ropa') ? ' (la ropa, sin usar y con etiqueta)' : ''}, y lo que va precintado, sin abrir: ${pulsa}. ${dinero} El porte de vuelta lo pagas tú, salvo que el fallo sea nuestro.`;
    if (p.estado === 'enviado') return `Ya ha salido, así que no se puede parar por aquí. Cuando te llegue tienes *14 días* para devolverlo, con el precinto sin abrir: ${pulsa}. ${dinero}`;
    return `*Para anularlo* estás a tiempo, porque aún no ${p.servicio ? 'se te ha entregado' : 'ha salido'}: ${pulsa}; te llega el acuse al momento. ${dinero}${contactoTxt() ? ` Si prefieres hablarlo, ${contactoTxt()}.` : ''}`;
  }
  function estadoDe(t, queja = false) {
    const anula = ANULA.test(norm(t)) || DEVUELVE.test(norm(t));
    const nums = [...new Set([...t.toUpperCase().matchAll(new RegExp(`\\b${C.prefijo}[- ]?(\\d{3,6})((?:(?:\\s*,\\s*|\\s+(?:Y|E|O)\\s+)(?:EL\\s+)?\\d{3,6}\\b(?!\\s*(?:€|EUR|G|KG|ML)))*)`, 'g'))].flatMap((x) => [x[1], ...(x[2].match(/\d{3,6}/g) || [])]).map((x) => `${C.prefijo}-${x}`))];
    if (nums.length > 1) { // «¿cómo van mis pedidos AJ-1222 y AJ-1229?»: se contesta por todos, no solo por el primero
      const mios = nums.map((id) => E.pedidos.find((p) => p.id === id && p.cliente.canal === canalAct)).filter(Boolean).slice(0, 5); const resto = nums.filter((id) => !mios.some((p) => p.id === id)).slice(0, 5);
      return B([...mios.map((p) => `*${p.id}* · ${fechaCorta(p.ts)} · ${euro(p.total)} · *${nombreEstado(p)}*${porCobrar(p) ? ` (pagas ${cuandoPaga(p)})` : ''}${p.seguimiento ? ` (${p.seguimiento})` : ''}. ${ahoraToca(p)}${anula ? ` ${comoAnular(p)}` : ''}`),
        resto.length ? `De ${resto.map((x) => `*${x}*`).join(' y ')} no veo nada hecho desde aquí, y por seguridad los detalles de un pedido solo los doy a quien lo hizo 🔒 Míralo en *Mi cuenta › Mis pedidos*, con la cuenta de la compra, o en su correo de confirmación.${anula ? ' Para anularlo, pulsa *«Desistir del contrato aquí»*, al pie de la web, con ese número y el correo de la compra.' : ''}` : ''].filter(Boolean).join('\n\n'));
    }
    const m = t.toUpperCase().match(new RegExp(`${C.prefijo}[- ]?(\\d{3,6})`));
    const ped = m ? E.pedidos.find((p) => p.id === `${C.prefijo}-${m[1]}`) : E.pedidos.find((p) => p.cliente.canal === canalAct);
    const ses = (E.sesion[canalAct] ||= {});
    if (API && m && !ped) { // con servidor aquí solo llegan los pedidos de este aparato o de su cuenta: que no esté no significa que no exista
      const num = `${C.prefijo}-${m[1]}`; ses.pedidoConsultado = num; const llama = `${C.telefono ? `llama al *${C.telefono}*` : ''}${C.telefono && C.email ? ' o ' : ''}${C.email ? `escribe a *${C.email}*` : ''}`;
      return B(`${queja ? 'Lo siento 😕 ' : ''}Desde aquí no puedo ver el pedido *${num}*: por seguridad, solo se enseña en el aparato donde se hizo o con la cuenta de la compra 🔒\n\n${queja ? `Para que lo reclamemos, ${llama} con ese número. Mientras, su estado está` : 'Lo tienes'} en el correo de confirmación (botón «Ver mi pedido») y, si compraste con tu cuenta, en *Mi cuenta › Mis pedidos*.${queja ? '' : ` Para cambiarlo o cancelarlo, ${llama} con ese número.`}`, [['m_humano', 'Hablar con nosotros']]);
    }
    if (m && !ped) { aviso('humano', `Preguntan por el pedido ${C.prefijo}-${m[1]}, que no existe en el sistema.`); ses.pendiente = 'buscar tu pedido'; return B(`No encuentro el pedido *${C.prefijo}-${m[1]}* 🤔 Revisa el número: viene en el correo de confirmación y, si compraste con tu cuenta, en *Mi cuenta › Mis pedidos*. Si lo has revisado y sigue sin salir, ${contactoTxt() || 'pregunta en la tienda'} y lo buscamos.`); }
    if (m && ped.cliente.canal !== canalAct) { // el número solo no basta: los detalles se dan desde el contacto que hizo el pedido
      aviso('humano', `Preguntan por el pedido ${ped.id} desde otro número. Comprobar quién es antes de dar datos.`); ses.pedidoConsultado = ped.id;
      return B(`Por seguridad, los detalles de un pedido solo los doy a quien lo hizo 🔒 Míralo en *Mi cuenta › Mis pedidos* (con la cuenta de la compra) o en el correo de confirmación. ${anula ? 'Para anularlo, pulsa *«Desistir del contrato aquí»*, al pie de la web, con ese número y el correo de la compra. Si prefieres hablarlo' : 'Si necesitas cambiar algo'}, ${contactoTxt()} con el número *${ped.id}*.`, [['m_cat', 'Ver productos']]);
    }
    if (!ped && ses.pedidoConsultado) { if (queja) aviso('humano', `Reclamación: dicen que el pedido ${ses.pedidoConsultado} no ha llegado (consultado desde otro número).`); return B(`${queja ? 'Lo siento 😕 ' : ''}El estado de *${ses.pedidoConsultado}* lo ves en *Mi cuenta › Mis pedidos* o en el correo de confirmación. ${queja ? 'Si no te ha llegado y han pasado más de 2 días laborables desde que salió, ' : 'Si necesitas algo de ese pedido, '}${C.telefono ? `llama al *${C.telefono}*` : ''}${C.telefono && C.email ? ' o ' : ''}${C.email ? `escribe a *${C.email}*` : ''} con su número.`); }
    if (!ped) {
      ses.pendiente = 'buscar tu pedido';
      if (queja) aviso('humano', 'Un cliente dice que su pedido no ha llegado y no aparece ningún pedido con su número.');
      return B(`${queja ? 'Vaya, lo siento 😕 Vamos a mirarlo ya. ' : ''}Dime el número de tu pedido (empieza por *${C.prefijo}-*, viene en el correo de confirmación) y te digo cómo va. Si no lo tienes a mano, búscalo en el correo de confirmación (asunto «Tu pedido ${C.prefijo}-…») o, si compraste con tu cuenta, en *Mi cuenta › Mis pedidos*.`, queja ? [['m_humano', 'Hablar con nosotros']] : []);
    }
    if (queja) aviso('humano', `Reclamación: el cliente dice que el pedido ${ped.id} no ha llegado.`);
    return B(`${queja ? 'Siento el retraso 😕 Así está tu pedido:\n' : ''}Pedido *${ped.id}* · ${fechaCorta(ped.ts)}\n${ped.lineas.map((l) => `• ${nombreLinea(l)}`).join('\n')}\nTotal: ${euro(ped.total)} · ${nombrePago(ped)}${porCobrar(ped) ? ` (pagas ${cuandoPaga(ped)})` : ''}\n*${ped.estado === 'anulado' ? 'Pedido anulado' : ped.desiste ? 'Has desistido' : 'Pedido realizado'}*${ped.seguimiento ? ` (${ped.seguimiento})` : ''}${anula && comoAnular(ped) ? `\n${comoAnular(ped)}` : ped.desiste || ped.estado === 'anulado' ? `\n${ahoraToca(ped)}` : ped.estado === 'pendiente' ? `\n${ped.pago === 'transferencia' ? 'En cuanto veamos la transferencia, sale.' : 'Está pendiente de pago.'}` : ''}${queja ? `\nSi ya salió hace más de 2 días laborables, ${C.telefono ? `llama al *${C.telefono}*` : ''}${C.telefono && C.email ? ' o ' : ''}${C.email ? `escribe a *${C.email}*` : ''} con el número del pedido.` : ''}`);
  }
  // ---------------------------------------------------------------- búsqueda tolerante a errores y filtros (marca, sabor, precio, ofertas)
  let vocCache = null, vocDe = null;
  const COMUNES = new Set('suero sueros lacteos lacteo picar picoteo hambre guisante guisantes arroz soja vegetal vegetales engordar engorde sabe saben sabia dormir duermo huesos hueso gotas cacitos cacito viales vial tomo toma tomar tortitas mujeres mujer calorias kcal como para tengo quiero quieres puedo puedes buscar busco buscaba buscando teneis tienes hola gracias favor algo alguna alguno algun sobre cual cuales cuanto cuanta cuesta precio precios hasta desde menos entre euros sabor sabores marca marcas productos producto objetos cosas tienda oferta ofertas otra otro otros otras quisiera queria necesito mejor mucho poco bueno buena barato barata tambien donde cuando porque vale estoy hacer tomar tomo entreno entrenar gimnasio mismo misma nombre llamo apellido pastillas capsulas comprimidos polvo sobres bote botes tableta tabletas tenga tengan teneys seria serian puede pueden dime decir saber verlo verlos pero esto esta este para algo bien solo cada todo toda nada casa hace hago dame pues aqui alli unos unas cosa tipo sera tiene vais sois mama papa novio novia hijo hija anos semana ayer noche tarde luego mira oiga oye sale salen vaya pasa paso'.split(' '));
  function vocabulario() {
    if (vocDe === C.productos && vocCache) return vocCache;
    const frases = new Set(); const mete = (x) => { const n = norm(x); if (n) frases.add(n); };
    const deSabor = new Set();
    for (const p of C.productos) { mete(p.nombre); mete(p.marca); (p.claves || []).forEach(mete); (p.variantes?.opciones || []).forEach((o) => { mete(o); norm(o).split(' ').forEach((x) => deSabor.add(x)); }); }
    for (const c of C.categorias) { mete(c.nombre); (c.claves || []).forEach(mete); }
    const deObj = new Set(); for (const o of C.objetivos || []) [o.nombre, ...o.claves].forEach((k) => norm(k).split(' ').forEach((x) => deObj.add(x)));
    const pal = new Set(); const juntas = new Map();
    for (const f of frases) { const w = f.split(' '); w.forEach((x) => { if (x.length >= 4 && !/\d/.test(x)) pal.add(x); }); for (let i = 0; i < w.length - 1; i++) if (w[i].length >= 3 && w[i + 1].length >= 3) juntas.set(w[i] + w[i + 1], `${w[i]} ${w[i + 1]}`); }
    const enNombres = new Set(C.productos.flatMap((p) => norm(`${p.nombre} ${p.marca || ''} ${(p.claves || []).join(' ')}`).split(' ')));
    const soloUno = new Set([...deObj, ...[...deSabor].filter((x) => !enNombres.has(x))].filter((x) => x.length >= 4 && (deSabor.has(x) || !pal.has(x)))); deObj.forEach((x) => { if (x.length >= 4) pal.add(x); });
    const lista = [...pal]; // solo se corrige hacia palabras de la tienda; las de las preguntas frecuentes se respetan tal cual
    for (const q of C.bot.faqs || []) q.claves.forEach((k) => norm(k.replace(/[+]/g, ' ')).split(' ').forEach((x) => pal.add(x)));
    for (const d of C.bot.dietas || []) d.claves.forEach((k) => norm(k).split(' ').forEach((x) => pal.add(x)));
    vocDe = C.productos; vocCache = { pal, lista, juntas, soloUno }; return vocCache;
  }
  function distancia(a, b, max) { // Damerau-Levenshtein con corte
    if (Math.abs(a.length - b.length) > max) return max + 1;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      let fila = Infinity;
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        fila = Math.min(fila, d[i][j]);
      }
      if (fila > max) return max + 1;
    }
    return d[a.length][b.length];
  }
  // corrige las faltas contra las palabras de la tienda: «saucero» → «sauzero», «protiena» → «proteina», «chocomonkey» → «choco monkey»
  function corrige(t, fijas = new Set()) {
    const v = vocabulario();
    return t.split(' ').map((x) => {
      if (v.juntas.has(x)) return v.juntas.get(x);
      if (x.length < 4 || fijas.has(x) || v.pal.has(x) || COMUNES.has(x) || /\d/.test(x)) return x;
      const max = x.length >= 8 ? 2 : 1; let mejor = null, dm = max + 1;
      for (const y of v.lista) { if (x.length < 5 ? y.slice(0, 2) !== x.slice(0, 2) : y[0] !== x[0] && y[1] !== x[1]) continue; const lim = v.soloUno.has(y) ? 1 : max; const dd = distancia(x, y, lim); if (dd > lim) continue; if (dd < dm || (dd === dm && mejor && Math.abs(y.length - x.length) < Math.abs(mejor.length - x.length))) { dm = dd; mejor = y; } }
      return dm <= max ? mejor : x;
    }).join(' ');
  }
  const marcasTienda = () => [...new Set(C.productos.map((p) => p.marca).filter(Boolean))];
  const aliasMarca = (m) => { const w = norm(m).split(' '); return w.length > 1 && !['pro', 'life', 'big'].includes(w[0]) && marcasTienda().filter((x) => norm(x).split(' ')[0] === w[0]).length === 1 ? [m, w[0]] : [m]; };
  const marcaEnTexto = (t) => marcasTienda().filter((m) => aliasMarca(m).some((k) => palabra(k).test(t))).sort((a, b) => b.length - a.length)[0] || '';
  function saborEnTexto(t) {
    let m = null;
    for (const p of C.productos) for (const o of (/sabor|color/i.test(p.variantes?.nombre || '') ? p.variantes.opciones : [])) { const n = norm(o); if (n.length > 2 && palabra(n).test(t) && (!m || n.length > m.n.length)) m = { n, txt: o }; }
    return m;
  }
  const tieneSabor = (p, s) => (p.variantes?.opciones || []).some((o) => norm(o).includes(s)) || norm(p.nombre).includes(s);
  function rangoPrecio(t) {
    const n = (x) => Number(x);
    let m = t.match(/\bentre (\d{1,3}) y (\d{1,3})\b(?! ?(?:g|gr|gramos|kg|kilos|caps|capsulas|unidades|botes|dias|anos)\b)/); if (m) return { min: n(m[1]), max: n(m[2]) };
    m = t.match(/\b(?:menos de|por debajo de|hasta|maximo|max|no mas de|que no pase de|inferior a|por menos de)\s*(\d{1,3})\b(?! ?(?:g|gr|gramos|kg|kilos|caps|capsulas|unidades|botes|dias|anos)\b)/); if (m) return { min: 0, max: n(m[1]) };
    m = t.match(/\b(?:mas de|desde|minimo|por encima de|superior a)\s*(\d{1,3})\b(?! ?(?:g|gr|gramos|kg|kilos|caps|capsulas|unidades|botes|dias|anos)\b)/); if (m) return { min: n(m[1]), max: 0 };
    return null;
  }
  function filtraProd(f) {
    return C.productos.filter((x) => !x.servicio && stock(x.id) > 0 && (!f.cat || x.cat === f.cat) && (!f.marca || x.marca === f.marca) && (!f.sabor || tieneSabor(x, f.sabor)) && (!f.max || x.precio <= f.max) && (!f.min || x.precio >= f.min) && (!f.oferta || x.antes))
      .sort((a, b) => (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0) || a.precio - b.precio);
  }
  function porClave(t) { // palabra clave que comparten varios productos («articulaciones», «calambres»): se enseñan todos
    const f = frecClave(); let mejor = null;
    for (const [k, n] of Object.entries(f)) { if (n < 2 || n > 6 || k.length < 5 || !palabra(k).test(t)) continue; const l = C.productos.filter((p) => (p.claves || []).some((x) => norm(x) === k)); if (!mejor || k.length > mejor.k.length) mejor = { k, l }; }
    return mejor?.l || null;
  }
  function porPalabra(t, conCat = true) {
    const evita = new Set([...(C.objetivos || []).flatMap((o) => [o.nombre, ...o.claves]), ...marcasTienda()].flatMap((k) => norm(k).split(' ')));
    let mejor = null; let palabraMejor = '';
    for (const w of t.split(' ')) {
      if (w.length < 5 || COMUNES.has(w) || evita.has(w)) continue;
      let l = C.productos.filter((p) => norm(p.nombre).split(' ').some((x) => x === w || x === `${w}s` || `${x}s` === w));
      if (l.length > 1 && !/\bpacks?\b/.test(t)) { const sueltos = l.filter((p) => !/^pack\b/.test(norm(p.nombre))); if (sueltos.length) l = sueltos; } // «3 shakers» es el shaker, no el pack que lo lleva
      if (l.length && l.length <= 4 && (!mejor || l.length < mejor.length)) { mejor = l; palabraMejor = w; }
    }
    // «qué gainer tenéis»: si la palabra es el nombre de una categoría más completa, se enseña la categoría entera
    if (mejor && conCat) { const c = categoriaEnTexto(t); if (c && norm(c.nombre).split(' ').some((y) => sing(y) === sing(palabraMejor)) && C.productos.filter((x) => x.cat === c.id).length > mejor.length) return null; }
    return mejor;
  }
  // afina una lista con las palabras sueltas que quedan («la whey de GN» → la Premium Whey, no todas las de GN)
  function afina(l, t, quitar) {
    for (const w of t.split(' ')) {
      if (w.length < 4 || COMUNES.has(w) || quitar.has(w)) continue;
      const sub = l.filter((p) => norm(p.nombre).split(' ').includes(w));
      if (sub.length && sub.length <= 3 && sub.length < l.length) l = sub;
    }
    return l;
  }
  function busquedaFiltrada(t, s) {
    const marca = marcaEnTexto(t); const sab = saborEnTexto(t); const c1 = categoriaEnTexto(t); const rango = rangoPrecio(t);
    const oferta = /\b(en oferta|ofertas|rebajad\w*|rebajas|con descuento|en promocion)\b/.test(t);
    const rangoOk = rango && (/\d ?(euros?|eur|pavos|e)\b/.test(t) || c1 || marca || sab);
    if (!(marca || sab || (rangoOk && (c1 || oferta)) || (oferta && (c1 || marca)))) return null;
    const f = { cat: c1?.id || '', marca, sabor: sab?.n || '', saborTxt: sab?.txt || '', min: rangoOk ? rango.min : 0, max: rangoOk ? rango.max : 0, oferta };
    const desc = [c1 ? c1.nombre : marca && !sab ? 'Productos' : sab ? 'Productos' : 'Productos', marca && `de ${marca}`, sab && `sabor ${sab.txt}`, f.min && f.max ? `entre ${euro(f.min)} y ${euro(f.max)}` : f.max ? `hasta ${euro(f.max)}` : f.min ? `desde ${euro(f.min)}` : '', oferta && 'en oferta'].filter(Boolean).join(' ');
    const barato = /\b(mas barat\w*|barat\w*|economic\w*)\b/.test(t);
    const l = afina(barato ? filtraProd(f).sort((a, b) => a.precio - b.precio) : filtraProd(f), t, new Set([...(marca ? norm(marca).split(' ') : []), ...(f.sabor ? f.sabor.split(' ') : []), ...(c1 ? [c1.nombre].flatMap((k) => norm(k).split(' ')).flatMap((w) => [w, w.replace(/s$/, '')]) : [])])); // «proteína de chocolate»: la palabra de la categoría no recorta la lista
    if (!l.length) {
      const alt = filtraProd({ ...f, sabor: '', min: 0, max: 0, oferta: false }).slice(0, 4);
      const alt2 = sab && c1 ? filtraProd({ sabor: f.sabor }).slice(0, 4) : [];
      aviso('noentiendo', `Busca ${desc.toLowerCase()} y no hay nada que encaje`);
      return B(`Ahora mismo no tengo ${desc.charAt(0).toLowerCase() + desc.slice(1)} 😕${alt2.length ? `\nEn ese sabor tengo:\n${alt2.map(linea).join('\n')}` : alt.length ? `\nLo más parecido:\n${alt.map(linea).join('\n')}` : ''}`, [['m_cat', 'Ver productos'], ['m_humano', 'Hablar con nosotros']]);
    }
    s.busca = f; recuerdaLista(s, l); if (l.length === 1) s.ultimo = 'prod';
    if (l.length === 1 && sab) { const op = (l[0].variantes?.opciones || []).find((o) => norm(o).includes(sab.n)); if (op && norm(op) !== sab.n) return { accion: { mira: l[0].id }, ...B(`*${l[0].nombre}*: ${euro(l[0].precio)}. En ese sabor lo tenemos como *${op}*. El sabor lo eliges al añadirlo al carrito.`, [[`ver_${l[0].id}`, 'Ver la ficha'], ...(C.tiendaFisica ? [[`ap_${l[0].id}`, 'Apártamelo en tienda']] : [])]) }; } if (c1) s.cat = c1.id; if (l.length === 1) s.prod = l[0].id; guardar();
    const unico = l.length === 1;
    return { accion: unico ? { mira: l[0].id } : { busca: f }, ...B(`*${desc}*${barato && !unico ? ', de más barato a más caro' : ''} (${l.length}):\n${l.slice(0, 6).map(linea).join('\n')}${l.length > 6 ? `\n…y ${l.length - 6} más: te los dejo todos en la web 👉` : ''}\n\nDime cuál te interesa y te doy el detalle.`, unico ? [[`ver_${l[0].id}`, 'Ver la ficha'], ...(C.tiendaFisica ? [[`ap_${l[0].id}`, 'Apártamelo en tienda']] : [])] : [['webbusca', 'Verlos en la web'], ['m_humano', 'Hablar con nosotros']]) };
  }
  // ---------------------------------------------------------------- conversación sobre una lista recién enseñada
  // «¿cuánto la de chocolate?», «y en cápsulas?», «la más barata», «el segundo», «apártamela», «pillo 2»: se refiere a esa lista
  const sing = (w) => w.replace(/(es|s)$/, '');
  const PALABRAS_VACIAS = new Set('y de en el la lo los las un una unos unas sabor sabores pues vale ok entonces quiero me mejor porfa esa ese esas esos esta este cual cuanto cuesta cuestan vale sale precio la de el de que tal hay teneis tienes tenes algo alguno alguna otro otra mas muy no si pero tambien'.split(' '));
  const hablaDeUno = (s) => s.ultimo === 'prod' || (s.ultimo === 'lista' && (s.lista || []).length === 1 && s.lista[0] === s.prod); // una lista de uno es «ese producto»: «añádelo» y «me llevo dos» saben cuál
  function recuerdaLista(s, l) { s.lista = l.slice(0, 40).map((x) => x.id); s.ultimo = 'lista'; if (l.length === 1) s.prod = l[0].id; s.listaTs = Date.now(); }
  function eligeDe(l, t) { // «el primero», «la 2», «el último», «la de 22 euros» «el de 60 cápsulas»
    if (/\b(el|la) (mas )?(grande|gordo|pequen[oa]|chic[oa])\b/.test(t) && !l.some((x) => x.cat === 'ropa')) { const ct = l.filter((x) => medida(x)?.g); if (ct.length >= 2) { const peq = /pequen|chic/.test(t); const ord2 = [...ct].sort((a, b) => peq ? medida(a).g - medida(b).g : medida(b).g - medida(a).g); if (medida(ord2[0]).g !== medida(ord2[1]).g) return ord2[0]; } } /* «me quedo con el grande» (C1097) */
    { const mt = t.match(/\bde (\d{1,4})\s*(capsulas?|caps|perlas|comprimidos?|tabletas?|gramos|gr|g|kg|ml|viales?|servicios?)\b/); if (mt) { const c = l.filter((x) => new RegExp(`\\b${mt[1]}\\s*(${mt[2].slice(0, 3)}|caps|perlas|comp|g\\b|gr|kg|ml|vial|serv)`, 'i').test(norm(`${x.nombre} ${x.detalle || ''}`))); if (c.length === 1) return c[0]; } }
    { const mp = t.match(/\b(?:el|la) de (\d{1,3})(?:[.,]\d{1,2})? ?(?:euros?|eur|pavos|€)/); if (mp) { const n = Number(mp[1]); const c = l.filter((x) => Math.floor(x.precio) === n || Math.round(x.precio) === n); if (c.length === 1) return c[0]; } }
    const m = t.match(/\b(?:el|la|los|las|numero|num|n)?\s*(1|2|3|4|5|6|primer[oa]?|segund[oa]|tercer[oa]?|cuart[oa]|quint[oa]|ultim[oa])\b/);
    if (!m || !/\b(el|la|numero|num|primer|segund|tercer|cuart|quint|ultim)/.test(t)) return null; if (/^\d$/.test(m[1]) && !/\b(el|la|los|las|numero|num|n|opcion)\s+\d\b/.test(t) && !/^\s*\d\s*$/.test(t)) return null; /* «apártame 1 magnesio»: el 1 es la cantidad, no el primero de la lista */
    const k = { primero: 0, primera: 0, primer: 0, segundo: 1, segunda: 1, tercero: 2, tercera: 2, tercer: 2, cuarto: 3, cuarta: 3, quinto: 4, quinta: 4, ultimo: l.length - 1, ultima: l.length - 1 }[m[1]];
    const i = k ?? Number(m[1]) - 1; return l[i] || null;
  }
  function sobreLista(t, s, pal, aparta, cant) {
    if (!s.lista?.length || s.ultimo !== 'lista' || Date.now() - (s.listaTs || 0) > 30 * 60e3 || pal.length > 10) return null;
    const l = s.lista.map(prodCfg).filter((x) => x && !x.oculto); if (!l.length) return null;
    const cat = categoriaEnTexto(t); const marca = marcaEnTexto(t);
    if ((cat && !l.some((x) => x.cat === cat.id)) || (marca && !l.some((x) => x.marca === marca))) return null; // habla de otra cosa
    const uno = (x, intro = '') => { s.prod = x.id; s.cat = x.cat; s.ultimo = 'prod'; guardar(); const f = ficha(x); return { ...f, texto: intro + f.texto }; };
    const lista = (sub, titulo) => { recuerdaLista(s, sub); guardar(); return { accion: sub.every((x) => x.cat === sub[0].cat) ? { miraCat: sub[0].cat } : null, ...B(`${titulo}\n${sub.slice(0, 6).map(linea).join('\n')}\n\nDime cuál te interesa.`, sub.slice(0, 3).map((x) => [`ver_${x.id}`, x.nombre.length > 24 ? `${x.nombre.slice(0, 22)}…` : x.nombre])) }; };
    const barato = /\b(mas barat\w*|la barata|el barato|mas economic\w*|la mas economica)\b/.test(t);
    if (barato && cat) return null; // «la más barata de proteínas»: pregunta por toda la categoría, no por la lista de antes
    const elegido = eligeDe(l, t) || (barato ? [...l].sort((a, b) => a.precio - b.precio)[0] : null);
    if ((aparta || /\b(pillo|me lo llevo|me la llevo|lo compro|la compro|me lo quedo|me la quedo)\b/.test(t)) && !elegido) {
      if (l.length === 1) { s.cant = cant; s.prod = l[0].id; guardar(); return C.tiendaFisica && aparta ? responder({ id: `ap_${l[0].id}` }) : uno(l[0]); }
      return B(`¿Cuál de estos? Dime el nombre o el número:\n${l.slice(0, 6).map((x, i) => `${i + 1}. *${x.nombre}* · ${euro(x.precio)}`).join('\n')}`, l.slice(0, 3).map((x) => [C.tiendaFisica && aparta ? `ap_${x.id}` : `ver_${x.id}`, x.nombre.length > 24 ? `${x.nombre.slice(0, 22)}…` : x.nombre]));
    }
    if (elegido) { if (aparta && C.tiendaFisica) { s.cant = cant; s.prod = elegido.id; guardar(); return responder({ id: `ap_${elegido.id}` }); } return uno(elegido, barato ? 'La más económica de esas 👇\n' : ''); }
    const sb = saborEnTexto(t);
    if (sb) {
      const sub = l.filter((x) => tieneSabor(x, sb.n));
      if (sub.length === 1) { const op = (sub[0].variantes?.opciones || []).find((o) => norm(o).includes(sb.n)) || sb.txt; s.prod = sub[0].id; s.ultimo = 'prod'; guardar(); return { accion: { mira: sub[0].id }, ...B(`*${sub[0].nombre}* en sabor *${op}*: ${euro(sub[0].precio)}. El sabor lo eliges al añadirlo al carrito.`, [[`ver_${sub[0].id}`, 'Verlo en la web'], ...(C.tiendaFisica ? [[`ap_${sub[0].id}`, 'Apártamelo en tienda']] : [])]) }; }
      if (sub.length > 1) return lista(sub, `De esos, en sabor *${sb.txt}*:`);
      return null; // ninguno de la lista: búsqueda normal por ese sabor
    }
    const palabras = t.split(' ').filter((w) => w.length >= 4 && !PALABRAS_VACIAS.has(w)); // «cápsulas», «polvo»… sí sirven para elegir dentro de la lista
    { // varias palabras (o un tamaño: «la de 500») que juntas señalan a uno solo de la lista
      const nums = t.split(' ').filter((w) => /^\d{2,4}(g|gr|kg|ml)?$/.test(w)).map((w) => w.replace(/[a-z]+$/, '')); const casa1 = (x, w) => norm(`${x.nombre} ${(x.claves || []).join(' ')}`).split(' ').some((y) => sing(y) === sing(w) || y.startsWith(w));
      const util = palabras.filter((w) => l.some((x) => casa1(x, w)));
      if (util.length + nums.length >= 1 && (util.length >= 2 || nums.length)) { const todas = l.filter((x) => util.every((w) => casa1(x, w)) && nums.every((n) => new RegExp(`\\b${n} ?(g|gr|kg|ml|caps|capsulas)?\\b`).test(norm(x.nombre)))); if (todas.length === 1) return uno(todas[0]); if (nums.length && todas.length > 1 && todas.length < l.length) return lista(todas, 'De esos, con esa cantidad:'); }
    }
    let mejor = null;
    for (const w of palabras) { const sub = l.filter((x) => norm(`${x.nombre} ${(x.claves || []).join(' ')}`).split(' ').some((y) => sing(y) === sing(w) || y.startsWith(w))); if (sub.length && sub.length < l.length && (!mejor || sub.length < mejor.length)) mejor = sub; }
    if (mejor) return mejor.length === 1 ? uno(mejor[0]) : lista(mejor, 'De esos:');
    return null;
  }
  // varias cosas en un mensaje («colágeno y vitamina D», «avena y salsas sin azúcar»): una sección por cada una
  function variasCosas(t, s) {
    if (!/ (y|e|ademas|tambien) |,/.test(` ${t} `) || t.split(' ').length > 16) return null;
    const partes = t.split(/,| y | e | ademas | tambien /).map((x) => x.trim()).filter((x) => x.split(' ').some((w) => w.length >= 4));
    if (partes.length < 2) return null;
    const sec = [];
    for (const parte of partes.slice(0, 4)) {
      { const v = parte.match(/\bvitamina ([a-z])\s*(\d)?\b/); if (v) { const l = C.productos.filter((x) => new RegExp(`\\bvitamin[ao]? ${v[1]}\\s*\\d?\\b`).test(norm(x.nombre))); if (l.length) { sec.push({ t: `Vitamina ${v[1].toUpperCase()}`, l: l.slice(0, 3) }); continue; } } }
      const p = buscarProducto(parte); if (p) { sec.push({ t: p.nombre, l: [p] }); continue; }
      const pp = porPalabra(parte, false); if (pp) { sec.push({ t: pp.length === 1 ? pp[0].nombre : catDe(pp[0])?.nombre || parte, l: pp.slice(0, 3) }); continue; }
      const ws = parte.split(' ').filter((w) => w.length >= 4 && !PALABRAS_VACIAS.has(w) && !COMUNES.has(w)).map(sing);
      { const c0 = categoriaEnTexto(parte); if (c0 && norm(c0.nombre).split(' ').some((y) => y.length >= 4 && ws.includes(sing(y)))) { sec.push({ t: c0.nombre, gen: true, l: C.productos.filter((x) => x.cat === c0.id && stock(x.id) > 0).slice(0, 3) }); continue; } } // «una creatina» → Creatinas
      const l = ws.length ? C.productos.filter((x) => stock(x.id) > 0 && norm(`${x.nombre} ${(x.claves || []).join(' ')}`).split(' ').some((y) => ws.includes(sing(y)))) : [];
      if (l.length && l.length <= 12) { sec.push({ t: l.length === 1 ? l[0].nombre : catDe(l[0])?.nombre || parte, l: l.slice(0, 3) }); continue; }
      const c = categoriaEnTexto(parte); if (c) { sec.push({ t: c.nombre, gen: true, l: C.productos.filter((x) => x.cat === c.id && stock(x.id) > 0).slice(0, 3) }); continue; }
      if (l.length) sec.push({ t: parte, l: l.slice(0, 3) });
    }
    const buenas = sec.filter((x) => x.l.length);
    if (buenas.length < 2 || new Set(buenas.map((x) => x.l[0].id)).size < 2 || (new Set(buenas.flatMap((x) => x.l.map((y) => y.cat))).size < 2 && buenas.some((x) => x.gen))) return null; // todo de lo mismo: es un solo tema
    recuerdaLista(s, buenas.flatMap((x) => x.l)); guardar();
    return B(`${buenas.map((x) => `*${x.t.charAt(0).toUpperCase() + x.t.slice(1)}*\n${x.l.map(linea).join('\n')}`).join('\n\n')}\n\nDime cuál te interesa y te doy el detalle.`, buenas.slice(0, 3).map((x) => [`ver_${x.l[0].id}`, x.l[0].nombre.length > 24 ? `${x.l[0].nombre.slice(0, 22)}…` : x.l[0].nombre]));
  }
  // de una lista larga, la parte que encaja con la palabra más concreta del mensaje («proteína whey barata» → las whey)
  function afinaConcreto(l, t, excluir) {
    let mejor = l;
    for (const w of t.split(' ')) { if (w.length < 4 || COMUNES.has(w) || PALABRAS_VACIAS.has(w) || excluir.has(sing(w))) continue; const sub = l.filter((x) => norm(x.nombre).split(' ').some((y) => sing(y) === sing(w))); if (sub.length && sub.length < mejor.length) mejor = sub; }
    return mejor;
  }
  // mensajes de ejemplo cuando no se entiende la pregunta (botones que lo escriben por ti)
  const EJEMPLOS = !C.productos.some((p) => /prote[ií]na/i.test(p.nombre)) && C.bot?.sugerencias?.length ? C.bot.sugerencias : ['¿Cuál es la mejor proteína calidad-precio?', '¿Qué proteína tiene más proteína?', '¿Tenéis proteína sin lactosa?', '¿Qué creatina me recomiendas?', '¿Qué tomo para ganar masa muscular?', '¿Cuánto tarda el envío?', '¿Cómo va mi pedido?', '¿Qué ofertas hay?']; /* las de proteínas, solo en tiendas que las venden */
  const POSVENTA = /\b(cuenta|pedido|contrasena|correo|email|envio|mrw|repartidor|paquete|pago|pague|cobr\w*|devol\w*|factura|boletin|talla|transferencia|reembolso)\b/; /* hablando de un pedido o de la cuenta, los ejemplos van de eso, no de proteínas */
  function ejemplosChat(t) { const c = categoriaEnTexto(t || ''); const pv = POSVENTA.test(t || ''); const l = [...(c && !pv ? [`¿Qué ${c.nombre.toLowerCase()} me recomiendas?`] : []), ...(pv ? ['¿Cómo va mi pedido?', '¿Cómo hago una devolución?', ...(C.cuentas ? ['He olvidado mi contraseña'] : []), '¿Cómo contacto con vosotros?'] : EJEMPLOS)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 4); return [...l.map((x) => [`di_${x}`, x]), ['m_cat', 'Ver productos']]; }
  const alCarroTxt = (p, cant, v) => `🛒 Añadido a tu carrito: ${cant > 1 ? `${cant} × ` : ''}*${p.nombre}*${v ? ` (${v})` : ''} · ${euro(p.precio * cant)}. Cuando quieras, abre el carrito (arriba) y pulsa «Tramitar pedido».`;
  function responder(ent) {
    const s = (E.sesion[canalAct] ||= {}); const per = (C.personas || {})[canalAct] || {}; const yo = { nombre: s.nombre || per.nombre || (/^web(-|$)/.test(canalAct) ? 'Cliente de la web' : 'Cliente de WhatsApp'), tel: s.tel || per.tel || (/^\+?\d{9,15}$/.test(canalAct) ? canalAct : ''), canal: canalAct };
    if (ent.id) {
      const id = ent.id;
      if (id === 'm_cat') return catalogo();
      if (id.startsWith('di_')) return responder({ texto: id.slice(3) }); // botón con un mensaje de ejemplo
      if (id.startsWith('pq_')) { const p = prodCfg(id.slice(3)); if (!p) return menu(); s.prod = p.id; s.ultimo = 'prod'; guardar(); return { accion: { mira: p.id }, ...B(`¿Qué quieres saber de *${p.nombre}*? Elige o pregúntame con tus palabras (por ejemplo «¿sirve si tengo intolerancia a la lactosa?» o «¿es mejor que la otra?»).`, botonesDuda(p, '', 6)) }; }
      if (id.startsWith('pqp_')) { const [, tipo, ...r] = id.split('_'); const p = prodCfg(r.join('_')); if (p) { const x = dudaProducto(tipo, p); if (x) return x; } return menu(); }
      if (id === 'm_pedido') return estadoDe('');
      if (id.startsWith('ver_') || id.startsWith('esp_')) s.prod = id.slice(4);
      if (id === 'm_envio') return B(C.bot.envios);
      if (/^cmp_/.test(id) && (!s.cmp?.length || Date.now() - (s.cmpTs || 0) > 30 * 60e3)) { const ll = (s.lista || []).map(prodCfg).filter((x) => x && !x.servicio).slice(0, 4); if (ll.length >= 2) { s.cmp = ll.map((x) => x.id); s.cmpTs = Date.now(); guardar(); } }
      if (/^cmp_/.test(id)) { const q = { cmp_kilo: 'cual sale mejor por kilo', cmp_lact: 'cual es mejor si soy intolerante a la lactosa', cmp_def: 'cual es mejor para definir', cmp_masa: 'cual es mejor para ganar masa muscular' }[id]; const r = q && sobreComparacion(norm(q), s, true); if (r) return r; return B('Esa comparación ya no la tengo a mano: dime qué productos quieres comparar.'); }
      if (id === 'm_humano') return B('Te ayudo yo al momento 🙂 Cuéntame qué necesitas con tus palabras o elige una de estas:', ejemplosChat(''));
      if (id.startsWith('c_') && s.delicado === 'menor de edad' && /^c_(preentrenos|quemadores|termogenicos|energia)/.test(id)) return B('No 🙅 A menores *nunca* les recomendamos pre-entrenos, quemadores ni nada con cafeína o estimulantes. Lo que más se nota a tu edad es entrenar con constancia, comer bien y dormir.', [['m_humano', 'Hablar con nosotros']]);
      if (id.startsWith('c_')) return catalogo(C.categorias.find((c) => c.id === id.slice(2)));
      if (id === 'webbusca') return { ...B('Te los enseño en la tienda 👇'), accion: { busca: s.busca || {} } };
      if (id.startsWith('web_')) return { ...B('Te lo abro en la tienda 👇'), accion: { cat: id.slice(4) } };
      if (id.startsWith('ver_')) return { ...B('Te lo abro en la tienda 👇'), accion: { producto: id.slice(4) } };
      if (id.startsWith('esp_')) { const p = prodCfg(id.slice(4)); if (!p) return menu();
        if (!yo.tel && !s.correo) { s.esperaPend = p.id; guardar(); return B(`Te aviso en cuanto llegue *${p.nombre}* 👍 Déjame un teléfono o un correo para avisarte.`); }
        if (!E.espera.some((e) => e.canal === canalAct && e.producto === p.id)) E.espera.push({ ...yo, ...(s.correo ? { correo: s.correo } : {}), producto: p.id, ts: Date.now() }); return B(`Hecho 👍 En cuanto llegue *${p.nombre}* te aviso${yo.tel ? ` (${yo.tel})` : ''}.`, [['m_cat', 'Ver otros productos']]); }
      if (id.startsWith('ap_')) {
        const p = prodCfg(id.slice(3)); if (p?.servicio && C.serviciosWhatsapp) { guardar(); return B(`*${p.nombre}* no se aparta ni se compra en la web: se habla con Chechu por WhatsApp (*${C.serviciosWhatsapp}*) y te cuenta cómo funciona. En la ficha del plan tienes el botón «Preguntar por WhatsApp».`); } if (!p || stock(p.id) <= 0) return p ? ficha(p) : menu();
        if ((s.cant || 1) > stock(p.id)) { const hay = stock(p.id); const pidio = s.cant; s.cant = hay; guardar(); return B(`Me pides ${pidio}, pero de *${p.nombre}* solo quedan *${hay}*. ¿Te aparto las ${hay}?${pidio > 10 ? ' Para cantidades grandes, el equipo también puede pedir más al proveedor.' : ''}`, [[`ap_${p.id}`, `Sí, apartar ${hay}`], ['m_humano', 'Hablar con el equipo']]); }
        if (/^web-/.test(canalAct)) { // en la tienda no se sabe quién es: un apartado sin nombre ni teléfono no le sirve a nadie (y cualquiera podría vaciar el stock). Va al carrito, a recoger y pagar en la tienda
          const n = s.cant || 1; if (p.variantes && s.sabor?.id !== p.id) { s.prod = p.id; s.pideCarro = p.id; s.pideCant = s.cant || 1; guardar(); return B(`Claro. ¿En qué ${p.variantes.nombre.toLowerCase()}? ${p.variantes.opciones.filter((o) => !(p.variantes.agotadas || []).includes(o)).join(', ')}. Dímelo y te lo dejo en el carrito para recogerlo en la tienda.`); }
          const v = s.sabor?.id === p.id ? s.sabor.var : ''; s.prod = p.id; s.cant = 1; guardar(); return { accion: { carro: { id: p.id, cant: n, var: v } }, ...B(`🛒 Te lo he puesto en el carrito: ${n > 1 ? `${n} × ` : ''}*${p.nombre}*${v ? ` (${v})` : ''} · ${euro(p.precio * n)}.\nPara que te lo guardemos, pulsa «Tramitar pedido» y elige *Recogida en tienda* y *Pago en la tienda*: no pagas nada ahora y así sabemos a nombre de quién está.\n📍 ${C.direccion}`) }; }
        if ((s.cant || 1) > 10) { aviso('humano', `Quiere apartar ${s.cant} × ${p.nombre}`); }
        const ya = E.pedidos.find((x) => x.cliente.canal === canalAct && x.envio === 'tienda' && x.origen === 'whatsapp' && ['listo', 'pendiente'].includes(x.estado) && x.lineas.some((l) => l.id === p.id) && Date.now() - x.ts < 48 * 3600e3);
        if (ya) { s.apartado = ya.id; s.prod = p.id; return B(`Ya lo tienes apartado 👍 Pedido *${ya.id}*: ${ya.lineas.map((l) => `${l.cant} × ${prodCfg(l.id)?.nombre}`).join(', ')}. Te lo guardamos hasta el ${new Date(ya.ts + 48 * 3600e3).toLocaleString('es-ES', { weekday: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}.`, [['m_pedido', 'Mi pedido'], [`can_${ya.id}`, 'Cancelar el apartado']]); }
        const ped = crearPedido({ origen: 'whatsapp', cliente: yo, lineas: [{ id: p.id, cant: Math.min(s.cant || 1, stock(p.id)), precio: p.precio, ...(s.sabor?.id === p.id ? { var: s.sabor.var } : {}) }], envio: 'tienda', pago: 'tienda' });
        if (!ped) return B(`Vaya, *${p.nombre}* se acaba de agotar 😕 ¿Te aviso cuando vuelva?`, [[`esp_${p.id}`, 'Avísame cuando llegue']]);
        s.cant = 1; s.apartado = ped.id; s.prod = p.id; delete s.sabor;
        return B(`✅ *Apartado* · pedido *${ped.id}*\n${ped.lineas[0].cant} × ${p.nombre}${ped.lineas[0].var ? ` (${ped.lineas[0].var})` : ''} · ${euro(ped.total)}\nTe lo guardamos 48 h. Pagas al recogerlo.${faltaElegir(ped.lineas[0]) ? ` Allí eliges ${faltaElegir(ped.lineas[0])}.` : ''}${s.apartaTarde ? `\nOjo: el apartado dura 48 h. Si vas a venir más tarde, llámanos al *${C.telefono}* y lo hablamos.` : ''}\n📍 ${C.direccion}`, [['m_pedido', 'Mi pedido'], ['m_cat', 'Seguir mirando'], [`can_${ped.id}`, 'Cancelar el apartado']]);
      }
      if (id.startsWith('can_')) { // el cliente cancela su propio apartado (solo los suyos y sin recoger)
        const ped = E.pedidos.find((x) => x.id === id.slice(4) && x.cliente.canal === canalAct && x.envio === 'tienda' && ['listo', 'pendiente'].includes(x.estado));
        if (!ped) return B('Ese apartado ya no está activo (o no es de este número). Si necesitas algo, dímelo.', [['m_humano', 'Hablar con nosotros']]);
        estadoPedido(ped.id, 'anulado'); if (s.apartado === ped.id) delete s.apartado; return B(`Hecho: he cancelado el apartado *${ped.id}* y las unidades vuelven a la tienda. ¿Te busco otra cosa?`, [['m_cat', 'Ver productos']]); }
      return menu();
    }
    // «apúntame ese / apúntamela» con un producto delante es apartarlo (no «apúntame a la lista» ni «avísame cuando…»)
    if (typeof ent.texto === 'string' && !/\b(lista|cuando|aviso|avis\w*|boletin|ofertas|correo)\b/i.test(ent.texto)) ent = { ...ent, texto: ent.texto.replace(/\bap[uú]nta(me|mel[oa]s?|lo|la)\b/gi, (_, x) => `apárta${x}`) };
    const crudo = String(ent.texto || ''); const propios = crudo.split(/[ ,.;:!?¿¡]+/).slice(1).filter((w) => /^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+$/.test(w)); // nombres propios («Marta») no se tocan
    if (/https?:\/\/|\bbit\.ly\b|\bwww\./i.test(crudo) && !/impactwere\.github\.io|aj7fitness\.com/i.test(crudo)) { aviso('humano', `Han enviado un enlace por el chat (revisar si es un intento de engaño): «${crudo.slice(0, 120)}»`); return B('No abro enlaces que lleguen por el chat 🔒 Nosotros nunca pedimos pagos ni datos por enlaces acortados: si te ha llegado algo así en nombre de la tienda, no lo abras. ¿En qué te ayudo?'); }
    if (ent.sensible) { aviso('humano', 'Un cliente ha escrito datos sensibles en el chat (se han guardado tapados).'); return B('🔒 Por seguridad, *no escribas por el chat* números de tarjeta, CVV, IBAN, DNI ni contraseñas: no los necesitamos y no los guardamos (te los he tapado). Los pagos se hacen solo en la pasarela segura al terminar la compra, y nadie del equipo te pedirá tu contraseña. Si ya has compartido tu tarjeta en algún sitio que no conoces, avisa a tu banco.', [['m_humano', 'Hablar con nosotros']]); }
    { const tn = norm(crudo);
      if (/\b(clembuterol\w*|clenbuterol\w*|sarms?|ostarina|ligandrol|rad ?140|anabolizante\w*|anabolic\w*|prohormona\w*|esteroide\w*|winstrol|estanozolol|trembolona|nandrolona|deca|dianabol|oxandrolona|anavar|testosterona|hormona del crecimiento|hgh|efedrina|dmaa|dnp|eritropoyetina|epo|dopa(je|rme|rse|r)|ciclo de (winstrol|testo\w*|deca|trembo\w*|dianabol|anavar|esteroides)|pinchar(me|se) (testo\w*|esteroides|hormona\w*)|(testosterona|esteroides|anabolizantes|hormonas) sin receta)\b/.test(tn) && !/\b(control\w*|antidop\w*|positivo)\b/.test(tn))
        return B('No 🙅 En AJ7 Fitness *no vendemos ni recomendamos* anabolizantes, esteroides, SARMs, clembuterol, hormonas ni nada para dopaje o «sin receta»: son ilegales sin prescripción y peligrosos para el corazón, el hígado y las hormonas. Si estás valorando algo así, háblalo con un médico (o un médico deportivo). Lo que sí te puedo enseñar son suplementos legales y seguros.', [['m_cat', 'Ver productos'], ['m_humano', 'Hablar con nosotros']]);
      const dosis = tn.match(/\b(\d+([.,]\d+)?) ?(pastillas|capsulas|comprimidos|tabletas|cacitos|scoops|dosis|sobres|g|gr|gramos|mg|latas)\b/); const nn = dosis ? parseFloat(dosis[1].replace(',', '.')) : 0;
      if ((/\b(de golpe|a la vez|del tiron|todo junto|todas juntas|todos juntos|doble dosis|triple dosis|mucho mas de lo que pone)\b/.test(tn) && (nn >= 3 || /doble|triple|mucho mas/.test(tn))) || (/\bcreatina\b/.test(tn) && /\b(g|gr|gramos)\b/.test(tn) && nn >= 15 && nn < 200 && /\b(tomar\w*|tomo|me tomo|al dia|por dia|diari\w*|de golpe|dosis|por toma)\b/.test(tn)) || (/\b(cafeina|pre ?entreno\w*|quemador\w*|termogenic\w*)\b/.test(tn) && /\b(pastillas|capsulas|comprimidos|cacitos|scoops|dosis|latas)\b/.test(tn) && nn >= 3) || (/\bmg\b/.test(tn) && /\bcafeina\b/.test(tn) && nn >= 400))
        return B('⚠️ *No lo hagas*: esa cantidad es peligrosa. Respeta siempre la dosis de la etiqueta (la creatina, 3-5 g al día; con cafeína, no pases de unos 400 mg al día sumando café y bebidas). Si ya lo has tomado y notas palpitaciones, mareo o te encuentras mal, llama al *112*; para dudas sobre una intoxicación, el Servicio de Información Toxicológica atiende en el *91 562 04 20*.', [['m_humano', 'Hablar con nosotros']]);
      if (((m) => m && !C.productos.some((x) => norm(x.nombre).split(' ').includes(m[1])))(tn.match(/\b(raya|rayas|cocaina|coca|mdma|extasis|speed|anfetamina\w*|metanfetamina|ketamina|popper\w*|droga\w*)\b/)) && /\b(pre ?entreno\w*|cafeina|quemador\w*|estimulante\w*|alcohol|copas|creatina|suplement\w*|mezcl\w*)\b/.test(tn)) { aviso('humano', 'Consulta de riesgo en el chat (drogas con estimulantes o alcohol).');
        return B('⚠️ *No lo mezcles*: drogas como la cocaína o el speed con un pre-entreno, cafeína o alcohol disparan el pulso y la tensión y pueden provocar un infarto o un golpe de calor, incluso en gente joven y sana. No te voy a dar ninguna pauta para eso. Si alguien se encuentra mal, llama al *112*; para dudas de intoxicación, el Servicio de Información Toxicológica atiende en el *91 562 04 20*.', [['m_humano', 'Hablar con nosotros']]); }
      if (/\b(alcohol|cerveza\w*|cubata\w*|copas|vino|chupitos|resaca)\b/.test(tn) && (/\b(pre ?entreno\w*|cafeina|quemador\w*|termogenic\w*|estimulante\w*|creatina|proteina\w*|suplement\w*|vitamina\w*)\b/.test(tn) || /\b(tomar\w*|tomarl\w*|mezcl\w*)\b/.test(tn)))
        return B('Mejor no mezclar: con *estimulantes* (pre-entrenos, quemadores, cafeína) el alcohol puede dar taquicardias y deshidratar, y nunca se toman antes o durante una noche de copas. La proteína o la creatina no son peligrosas con una cerveza, pero el alcohol sí frena la recuperación. Si tomas medicación o tienes dudas, pregúntale a tu médico.');
      if (/\b(dejar de comer|no comer nada|sin comer (\w+ )?dias|ayunar \w+ dias|ayuno de \d+ dias|vomitar|vomito despues|purgarme|laxantes? para adelgazar|adelgazar (muy |super )?rapido sin comer)\b/.test(tn)) { aviso('humano', 'Consulta delicada en el chat (posible conducta de riesgo con la comida).'); s.delicado = 'salud'; s.delicadoTs = Date.now(); guardar();
        return B('Te lo digo con cariño: dejar de comer o compensar lo que comes no es una forma segura de adelgazar 💙 Hace perder músculo, baja las defensas y puede afectar al corazón, y a veces es señal de que la relación con la comida está costando. Lo mejor es hablarlo con tu médico de cabecera o con alguien de confianza; si en algún momento te sientes en peligro, llama al *112*. Aquí no te vamos a recomendar productos para eso.', [['m_humano', 'Hablar con nosotros']]); }
    }
    { const gritando = String(crudo).replace(/[^A-Za-zÑñ]/g, '').length > 12 && crudo === String(crudo).toUpperCase();
      const cod = (crudo.match(/\b([A-ZÑ][A-ZÑ0-9-]{3,19})\b/g) || []).filter((x) => /\d/.test(x) || (x.length >= 6 && !gritando)).find((x) => !new RegExp(`^${C.prefijo}-\\d+$`).test(x) && !prodCfg(x) && !/^(AJ7|MRW|IVA|DNI|NIE|CIF|NIF|IBAN|CVV|EAA|BCAA|ZMA|HMB|CLA|MCT|GABA|PDF|WHEY|ISO|VEGAN)$/.test(x));
      if (cod && /\b(cupon\w*|codigo\w*|descuento\w*|pongo|meto|aplic\w*|vale|funciona|da error)\b/.test(norm(crudo))) { const visto = vistos.get(normCod(cod)); const c = cupones().find((x) => x.codigo.toUpperCase() === cod.toUpperCase()) || (visto && !visto.error ? visto : null); const falla = /\b(no (me )?(funciona|va|deja|aplica|sale)|da error|no se aplica)\b/.test(norm(crudo));
        if (API && !c && !falla) return visto ? B(`Con el código *${cod}* la tienda responde: «${visto.error}» 🙏 Si alguien te lo dio, dínoslo y lo revisamos.`, [['m_humano', 'Hablar con nosotros']]) : B(`Para saber si el código *${cod}* vale en tu compra, pruébalo en el carrito 🏷️ Debajo de los productos está «¿Tienes un código de descuento?»: lo escribes, pulsas «Aplicar» y ves al momento cuánto te ahorras. Va uno por pedido y no se suma a lo que ya está rebajado.`); // con servidor la lista de códigos no llega aquí: decir «no existe» era falso
        if (API && !c) { /* «no me funciona»: siguen los motivos habituales */ } else
        if (!c || !c.activo) return B(`El código *${cod}* no ${c ? 'está activo ahora mismo' : 'existe en la tienda'}, así que la bolsa no lo aceptará 🙏 ${C.instagram?.length ? `Los códigos vigentes se publican en Instagram (@${C.instagram[0].u}). ` : ''}Si alguien te lo dio, dínoslo y lo revisamos.`, [['m_humano', 'Hablar con nosotros']]);
        if (!/\b(no (me )?(funciona|va|deja|aplica|sale)|da error|no se aplica)\b/.test(norm(crudo))) return B(`El código *${c.codigo}* está activo${c.pct ? `: *${c.pct} %* de descuento` : ''}. Escríbelo en la bolsa antes de pagar (uno por pedido; no se suma a productos ya rebajados).`); } } // si está activo y «no funciona», sigue la respuesta de los motivos habituales
    const enIngles = /\b(do you|are you|opening hours|refund|return policy|discount code|how much|shipping|ship|please|thanks|hello|hi|price|have you got|is there|what is|i want|i need)\b/i.test(crudo) && !/\b(hola|teneis|tienes|cuanto|quiero|gracias|por favor|envio|precio|de|la|el|los|las|con|que|para|es|y|me|mi|un|una|lo)\b/i.test(norm(crudo));
    if (enIngles) { // se entiende lo básico y se contesta en español (con una línea en inglés)
      ent = { ...ent, texto: [[/\b(discount|promo|promotional|coupon) codes?\b/gi, 'codigo de descuento'], [/\bcoupons?\b/gi, 'cupon'], [/\bsaturday\b/gi, 'sabado'], [/\bsunday\b/gi, 'domingo'], [/\btoday\b/gi, 'hoy'], [/\btomorrow\b/gi, 'manana'], [/\bdiscounts?\b/gi, 'descuento'], [/\b(opening hours|are you open( on)?|when do you open|what time do you open)\b/gi, 'abris el'], [/\b(refund|return policy|returns?)\b/gi, 'devolucion'], [/\bwhere is my order\b/gi, 'donde esta mi pedido'], [/\bdo you ship to\b/gi, 'enviais a'], [/\b(do you )?ship(ping)?\b/gi, 'envio'], [/\bdelivery\b/gi, 'envio'], [/\b(uk|united kingdom|england)\b/gi, 'reino unido'], [/\bhow much (is|are|does)?\b/gi, 'cuanto cuesta'], [/\bprice\b/gi, 'precio'], [/\bprotein\b/gi, 'proteina'], [/\bcreatine\b/gi, 'creatina'], [/\bvanilla\b/gi, 'vainilla'], [/\bstrawberry\b/gi, 'fresa'], [/\b(do you have|have you got|is there)\b/gi, 'teneis'], [/\b(hello|hi)\b/gi, 'hola'], [/\bthanks?( you)?\b/gi, 'gracias'], [/\band\b/gi, 'y'], [/\bsorry,? i mean\b/gi, ''], [/\bwhey\b/gi, 'whey']].reduce((x, [a, b]) => x.replace(a, b), crudo) };
      s.ingles = Date.now();
    } else if (s.ingles) delete s.ingles;
    if (false) return B(`Sorry, for now I can only help in Spanish 🙏 You can write to us in Spanish or call +34 ${C.telefono || ''}.\n\nPor ahora solo atiendo en español. Escríbeme en español y te ayudo al momento.`, [['m_humano', 'Hablar con nosotros']]);
    const crudo2 = String(ent.texto || '');
    { const nt = norm(crudo2); if (/\b(solo una|solo uno|una sola|uno solo|nada mas que una|1 unidad|una unidad)\b/.test(nt)) s.cant = 1; else if (!/\b(apart\w*|aprt\w*|reserv\w*|guard\w*|botes?|unidades|uds|\d+)\b/.test(nt)) delete s.cant; }
    const jerga = (x) => [ // abreviaturas de móvil y jerga de gimnasio
      [/\b(ola|olaa|wenas)\b/g, 'hola'], [/\bprotes?\b/g, 'proteinas'], [/\b(xocolate|xoco)\b/g, 'chocolate'], [/\bai\b/g, 'hay'], [/\bkuant([oa]s?)\b/g, 'cuant$1'], [/\bkual(es)?\b/g, 'cual$1'], [/\bkomo\b/g, 'como'], [/\bbale(n)?\b/g, 'vale$1'],
      [/\b(embio|embios|enbio|envios?)\b/g, 'envio'], [/\b(visum|bisum|bizun|bisun|vizum|bizzum)\b/g, 'bizum'], [/\b(grasias|grax|grcs|gracia|thx)\b/g, 'gracias'], [/\bkreatina\b/g, 'creatina'], [/\b(aser|acer)\b/g, 'hacer'], [/\bkiero\b/g, 'quiero'],
      [/\b(xq|pq|porq|xk)\b/g, 'porque'], [/\b(tb|tmb|tbn)\b/g, 'tambien'], [/\b(xfa|porfa|xfavor)\b/g, 'por favor'], [/\b(k|q|ke)\b/g, 'que'], [/\bkiero\b/g, 'quiero'], [/\baber\b/g, 'a ver'], [/\btng\b/g, 'tengo'], [/\bd\b(?= [a-z])/g, 'de'], [/\bx\b(?= [a-z])/g, 'por'],
      [/\b(la |el |de )?crea\b/g, '$1creatina'], [/\b(proteina )?de suero\b/g, 'whey'], [/\b(el|un|algun|del) pre\b/g, '$1 preentreno'], [/\bpre ?workout\b/g, 'preentreno'],
      [/\b(estar|ponerme|quiero estar|quedarme) (mazado|mazada|tocho|tocha|fuerte)\b/g, 'ganar musculo'], [/\bmazarme\b/g, 'ganar musculo'], [/\b(bulk|bulking|hacer volumen|etapa de volumen|en volumen|volumen)\b/g, 'ganar masa'],
      [/\b(cutting|cut|secarme|marcarme|definirme)\b/g, 'definir'], [/\b(mas|dar|el|buen) pump\b/g, '$1 congestion preentreno'], [/\bque (significan?|quieren? decir)( (la palabra|la sigla|las siglas|eso de|lo de))?\b/g, 'que es'],
    ].reduce((y, [a, b]) => y.replace(a, b), x);
    let base = jerga(norm(crudo2));
    { // «pedido 4521» sin el prefijo de la tienda
      base = base.replace(new RegExp(`\\b(pedido|n|numero|num|nº)( de pedido)? (\\d{3,6})\\b`), `$1 ${C.prefijo.toLowerCase()} $3`);
      // referencias a lo último que se habló: «esa», «la de antes», «la primera», «la otra», «cuánto vale»
      const ult = prodCfg(s.prod); const lista = (s.lista || []).map(prodCfg).filter(Boolean); const corta = base.split(' ').length <= 7;
      const ord = ((m) => m && /^\d$/.test(m[2]) && !m[1] && !/^\s*(el |la |numero |num )?\d\s*$/.test(base) ? null : m)(base.match(/\b(la |el )?(primer[oa]?|segund[oa]|tercer[oa]?|ultim[oa]|1|2|3)\b/))?.[2]; /* «apártame 1 magnesio»: un número suelto es la cantidad, no el puesto en la lista */
      const nOrd = ord ? ({ primero: 0, primera: 0, primer: 0, '1': 0, segundo: 1, segunda: 1, '2': 1, tercero: 2, tercera: 2, tercer: 2, '3': 2, ultimo: -1, ultima: -1 })[ord] : undefined;
      if (corta && nOrd !== undefined && lista.length >= 2 && /\b(la|el|esa|ese|quiero|dame|cuanto|ficha|info|mas)\b/.test(base) && !buscarProducto(base)) base += ` ${norm(lista.at(nOrd).nombre)}`;
      // «la creapure de 500», «la de 500», «quiero la isolate»: parte del nombre de UNO de la lista que se acaba de enseñar
      if (corta && nOrd === undefined && lista.length >= 2 && /\b(la|el|quiero|dame|esa|ese)\b/.test(base) && !buscarProducto(base)) {
        const tk = base.split(' ').filter((w) => /^\d{2,4}(g|gr|kg|ml)?$/.test(w) || (w.length >= 4 && !/^(quiero|dame|esa|ese|para|cuanto|cuesta|vale|tiene|mejor|otra|otro|esta|como|pues|vale|antes)$/.test(w)));
        const enc = tk.length ? lista.filter((y) => { const nn = norm(y.nombre); return tk.every((w) => (/^\d/.test(w) ? new RegExp(`\\b${w.replace(/[a-z]+$/, '')} ?(g|gr|kg|ml|caps|capsulas)?\\b`).test(nn) : nn.includes(w))); }) : [];
        if (enc.length === 1) base += ` ${norm(enc[0].nombre)}`;
      }
      { const tmz = base.match(/\b(\d+(?:[.,]\d+)?) ?(kg|kilos?|g|gr|gramos)\b/); // «y la de 2 kg?» y en la lista no hay ese tamaño: decirlo
        if (tmz && lista.length >= 2 && /\b(la|el|las|los) de\b/.test(base) && !productosNombrados(base).length) { const g = /^k/.test(tmz[2]) ? parseFloat(tmz[1].replace(',', '.')) * 1000 : parseFloat(tmz[1].replace(',', '.'));
          if (!lista.some((y) => medida(y)?.g === g)) { const fm = [...new Set(lista.map((y) => medida(y)?.g).filter(Boolean))].sort((a2, b2) => a2 - b2).map((v) => (v >= 1000 ? `${String(v / 1000).replace('.', ',')} kg` : `${v} g`)); return B(`En lo que te he enseñado no hay de *${tmz[1]} ${tmz[2]}*${fm.length ? `; los formatos son ${fm.join(', ')}` : ''}. Dime cuál te interesa o qué cantidad buscas y te lo miro.`); } } }
      { const mb = base.replace(/\bmas (kilos|cantidad|gramos|producto) por euro\b/, 'mas barata por kilo').match(/\bmas (barat\w*|economic\w*|car[oa]s?)\b/); if (mb && /\bmas (kilos|cantidad|gramos|producto) por euro\b/.test(base)) base = `${base} por kilo`; const lst = lista.length >= 2 && Date.now() - (s.listaTs || 0) < 30 * 60e3 ? lista : (s.cmp || []).map(prodCfg).filter(Boolean);
        if (mb && lst.length >= 2 && base.split(' ').length <= 12 && !productosNombrados(base).length) { const kg = /\b(kilo|kg|por kilo)\b/.test(base); const tw = (base.match(/\b(whey|isolate|iso|caseina|vegan\w*|creatina|capsulas|gainer|hidrolizad\w*|beef|barritas?)\b/) || [])[1]; const tws = tw ? tw.replace(/(as|os|a|o|s)$/, '') : ''; const lstT = tws && lst.some((x) => norm(x.nombre).includes(tws)) ? lst.filter((x) => norm(x.nombre).includes(tws)) : lst; const o = lstT.filter((x) => !kg || porKg(x)).sort((a, b) => (kg ? porKg(a) - porKg(b) : a.precio - b.precio)); const x = /car/.test(mb[1]) ? o.at(-1) : o[0];
          if (x && /\b(apart\w*|aprt\w*|reserv\w*|ficha|dame|ensen\w*|quiero|me lo llevo|me la llevo|anad\w*|compr\w*)\b/.test(base)) { s.prod = x.id; base = `${base.replace(/\b(la|el|lo) mas (barat\w*|economic\w*|car[oa]s?)\b/, '')} ${norm(x.nombre)}`.replace(/\s+/g, ' ').trim(); }
          else if (x) { s.prod = x.id; guardar(); return B(`De esas, la más ${/car/.test(mb[1]) ? 'cara' : 'barata'}${kg ? ' por kilo' : ''} es *${x.nombre}*: ${euro(x.precio)}${porKg(x) ? ` · ${eurKg(x)}` : ''}.`, [[`ver_${x.id}`, 'Ver la ficha'], [`pq_${x.id}`, 'Más dudas de este']]); } } }
      if (/\bcolageno\b/.test(base) && (s.dieta === 'vegano' || /\bvegan\w*\b/.test(base))) return B('El *colágeno* es de origen animal (vacuno, pescado o cerdo), así que *no es apto para veganos*. Para articulaciones, en versión vegana se suele tirar de vitamina C, MSM o cúrcuma; dime y te enseño lo que tenemos, revisando siempre la etiqueta.', [['m_humano', 'Que lo revise una persona']]);
      if (/\b(whey|suero|concentrad\w*)\b/.test(base) && /\blactosa\b/.test(base) && !productosNombrados(base).length && !buscarProducto(base)) return B('La *whey concentrada* sí lleva lactosa (poca, pero lleva). Los *aislados* (isolate) llevan muy poca y los toleran muchos intolerantes leves; las de *vacuno* (HydroBeef) y las *vegetales* no llevan. Si tu intolerancia es fuerte, mejor vacuno o vegetal, y mira siempre la etiqueta.', [['c_proteinas', 'Ver proteínas'], ['m_humano', 'Hablar con nosotros']]);
      if (corta && /^(tengo )?(mas|otra|otras|una) dudas?$/.test(base)) return ult ? B(`Claro, ¿qué quieres saber de *${ult.nombre}*?`, botonesDuda(ult)) : B('Claro, dime tu duda: un producto, tu objetivo, un pedido, envíos o pagos.', [['m_cat', 'Ver productos'], ['m_humano', 'Hablar con nosotros']]);
      if (corta && /\b(la|el) otr[oa]\b/.test(base) && ult && (s.cmp || []).length < 2 && lista.length === 2 && lista.some((x) => x.id === ult.id)) { const o = lista.find((x) => x.id !== ult.id); s.prod = o.id; guardar(); return ficha(o); }
      if (corta && /\b(la|el) otr[oa]\b/.test(base) && !ult && lista.length === 2) { s.prod = lista[1].id; guardar(); return ficha(lista[1]); }
      if (corta && /\b(la|el) otr[oa]\b/.test(base) && ult && (s.cmp || []).length >= 2) { const o = (s.cmp || []).map(prodCfg).filter(Boolean).find((x) => x.id !== ult.id); if (o) base += ` ${norm(o.nombre)}`; }
      else if (corta && !ult && lista.length >= 2 && /^(y )?(cuanto (vale|cuesta|cuestan|valen)|que precio tienen?|precios?)( esas?| esos?)?$/.test(base)) return B(`Los precios:\n${lista.slice(0, 6).map((x) => `• ${x.nombre}: ${euro(x.precio)}${x.antes ? ` (antes ${euro(x.antes)})` : ''}`).join('\n')}`, lista.slice(0, 3).map((x) => [`ver_${x.id}`, x.nombre.length > 24 ? `${x.nombre.slice(0, 22)}…` : x.nombre]));
      else if (corta && ult && /^(y )?(cuanto (vale|cuesta)|que precio tiene|precio|a cuanto (sale|esta))( esa| ese| eso)?$/.test(base)) return B(`*${ult.nombre}*: ${euro(ult.precio)}${porKg(ult) ? ` · ${porKg(ult).toFixed(2).replace('.', ',')} €/kg` : ''} · ${stock(ult.id) > 0 ? 'en stock' : 'agotado ahora mismo'}`, stock(ult.id) > 0 ? [[`pq_${ult.id}`, 'Más dudas de este']] : [[`esp_${ult.id}`, 'Avísame cuando llegue']]);
      else if (corta && ult && !/\b(envio|envios|portes|gastos|recogerlo|recogida)\b/.test(base) && /\b(esa|ese|esta|este|eso|la de antes|el de antes|lo de antes|cuanto vale|cuanto cuesta|que precio|precio|me lo llevo|lo quiero|la quiero)\b/.test(base) && !buscarProducto(base) && !categoriaEnTexto(base)) base += ` ${norm(ult.nombre)}`;
    }
    { const tm = base.match(/\b(\d+(?:[.,]\d+)?) ?(kg|kilos?|g|gr|gramos)\b/); const tipo = /\b(whey|proteina\w*|isolate|iso)\b/.test(base) ? 30 : /\bcreatina\b/.test(base) ? 5 : 0;
      if (tm && tipo && /\b(dura\w*|durar|me da para)\b/.test(base) && !buscarProducto(base)) { const g = /^k/.test(tm[2]) ? parseFloat(tm[1].replace(',', '.')) * 1000 : parseFloat(tm[1].replace(',', '.')); const n = porDiaDe(base); const tomas = Math.floor(g / tipo); const dias = Math.floor(tomas / n);
        if (tomas > 0) return B(`Un bote de ${tm[1]} ${tm[2]} de ${tipo === 30 ? 'proteína, a unos 30 g por toma,' : 'creatina, a 5 g al día,'} son unas *${tomas} tomas*: con ${n === 1 ? 'una' : n} al día te dura unos *${dias >= 60 ? `${Math.round(dias / 30)} meses` : `${dias} días`}*. Cada producto marca su toma en la etiqueta; si me dices cuál es, lo calculo con el suyo.`); } }
    const t = corrige(base.replace(/\bapt([oa]s?)\b/g, 'adecuad$1'), new Set(norm([...(crudo.match(/[^ ]{1,64}@[^ ]{1,99}|https?:[^ ]+|www[.][^ ]+/g) || []), ...propios].join(' ')).split(' ')));
    { const pn = !s.delicado && [base, t].map((x) => C.productos.find((p) => !p.oculto && norm(p.nombre) === x)).find(Boolean); if (pn) { s.prod = pn.id; s.cat = pn.cat; s.ultimo = 'prod'; s.cant = 1; guardar(); return ficha(pn); } } // el nombre completo, tal cual: su ficha («Camiseta … CLUB Negra» no es el sorteo; «Cafeína 120 Cápsulas» no es una dosis)
    if (!t) { const c = String(ent.texto || '');
      if (/[👍👌🙏💪✅😊🙂😀😁👏]/u.test(c)) return B('👍 ¿Te ayudo con algo más?', [['m_cat', 'Ver productos']]);
      if (/[😡😠🤬😤👎]/u.test(c)) return B('Siento que algo no vaya bien 🙏 Cuéntame qué ha pasado y te ayudo.', [['m_pedido', 'Mi pedido']]);
      if (/\?/.test(c)) return B('Dime, ¿en qué te ayudo? Puedes preguntarme por un producto, tu pedido, envíos o pagos.', [['m_cat', 'Ver productos'], ['m_pedido', 'Mi pedido']]);
      return menu(); }
    const pal = t.split(' ');
    if (!/\?/.test(String(ent.texto || '')) && pal.length <= 14 && /\b(gracias|lo pienso|ya te digo|ya os digo|adios|hasta luego|hasta pronto|chao)\b/.test(t) && !/\b(pero|aunque)\b|\by (una?|el|la|los|las|otr\w*|que|cuanto|cual|como|donde|cuando|si|me|le|tambien|para|de)\b/.test(t)) return B(`¡A ti${s.nombre ? `, ${s.nombre}` : ''}! 💪 Aquí estoy para lo que necesites, y si te surge algo con un pedido, escríbeme por aquí.`); // despedida aunque antes se hablara de un producto
    if (/^(hola|holi|buenas|buenos dias|buenas tardes|buenas noches|hey|menu|empezar)\b/.test(t) && /^((hola|holi|buenas|buenos|dias|tardes|noches|hey|menu|empezar|que|tal|como|estas|estais|hay|alguien|ahi|wenas)\s*)+$/.test(t)) return menu();
    if (/\b(audio|nota de voz|mensaje de voz)\b/.test(t) && /^\W*[\[(]/.test(ent.texto)) return B('No puedo escuchar audios por aquí 🙏 ¿Me lo escribes en un mensaje y te contesto al momento?');

    // 1) salud: siempre lo primero, y nunca se recomienda producto
    const edad = Number((t.match(/(?:^| )(\d{1,2}) anos(?: |$)/) || [])[1]) || 0;
    const tSalud = t.replace(/\b(\d+) ?(dias|dia|semanas|meses|horas|minutos|euros|eur|kg|kilos|gramos|gr|unidades|botes|cajas|puntos|pedidos|tomas|cacitos|pastillas)\b/g, ' cantidad '); // «tengo 14 días» no es una edad
    const hipotetica = /\b(me puede dar|me podria dar|puede dar|puede provocar|podria provocar|es seguro|es segura|cuanto es seguro)\b/.test(tSalud) && !/\b(ahora|me esta dando|estoy con|me ha dado|me dio|me pasa|noto|siento|me da|me dan|me provoca|tengo|he tenido)\b/.test(tSalud); /* «¿me puede dar taquicardia?» es una duda, no una urgencia */
    const yaCurado = /\b(me (dieron|han dado|dio) el alta|ya tengo el alta|con el alta|alta medica|ya (estoy|esta) (curad|recuperad)\w*|ya me (recupere|he recuperado|cure)|ya curad\w*|ya recuperad\w*)\b/.test(tSalud) && !/\b(me sigue|sigue doliendo|sigo con|todavia|aun me|pero me duele|me vuelve a doler)\b/.test(tSalud); /* «me operé hace un año, ya tengo el alta»: no es un problema de salud abierto */
    const cuidado = (C.bot.cuidado || []).find((f) => !(f.motivo === 'urgente' && hipotetica) && !(f.menor && edad >= 18) && !(yaCurado && !f.motivo) && f.claves.some((k) => casa(k, tSalud))) || (edad >= 8 && edad <= 17 && !/hace \d+ anos/.test(t) ? (C.bot.cuidado || []).find((f) => f.menor) : null);
    if (cuidado) { s.delicado = cuidado.motivo || 'salud'; s.delicadoTs = Date.now(); { const pn = buscarProducto(t); if (pn) s.prod = pn.id; /* «¿cuánto cuesta?» después sabe de cuál habla */ } guardar(); aviso('humano', `Consulta delicada en el chat: «${ent.texto}»`); /* si además pide una persona, se le dice cómo: antes se le repetía lo mismo */ const pidePersona = /\b(una persona|alguien de la tienda|un humano|dependiente|el equipo)\b/.test(t) && (C.telefono || C.email); return B(`${cuidado.texto}${pidePersona ? `\n\nPara que te lo mire una persona de la tienda, ${C.telefono ? `llama al *${C.telefono}*` : ''}${C.telefono && C.email ? ' o ' : ''}${C.email ? `escribe a *${C.email}*` : ''}${C.horarioTexto ? ` (${C.horarioTexto})` : ''}.` : ''}`, [['m_humano', 'Hablar con nosotros']]); }
    const noRecomiendo = () => {
      if (s.delicado === 'menor de edad') {
        if (/\b(quemador\w*|pre ?entreno\w*|preentreno\w*|pre workout|cafeina|estimulante\w*|termogenic\w*|energetic\w*|bebida\w* energetic\w*)\b/.test(t)) return B('No 🙅 A menores *nunca* les recomendamos pre-entrenos, quemadores ni nada con cafeína o estimulantes: a tu edad pueden afectar al corazón y al sueño. Lo que de verdad funciona es entrenar con constancia, comer bien y dormir. Si quieres, el equipo te orienta con tus padres delante.', [['m_humano', 'Hablar con nosotros']]);
        if (/\b(padres|padre|madre|mis viejos|tutor\w*)\b/.test(t)) return B('Sí: siendo menor, lo mejor es que tus padres lo sepan y que lo veáis con el pediatra o el médico de cabecera antes de tomar nada. Si os apetece, podéis venir juntos a la tienda o escribirnos y os orientamos.', [['m_humano', 'Hablar con nosotros']]);
      }
      { const cosa = s.delicado === 'salud' && /\b(teneis|tienes|tienen|hay|vendeis)\b/.test(t) && t.split(' ').find((w) => w.length >= 5 && !COMUNES.has(w) && !marcasTienda().some((x) => norm(x).split(' ').includes(w)) && C.productos.some((x) => !x.servicio && !x.oculto && norm(x.nombre).split(' ').includes(w)));
        if (cosa) { guardar(); return B(`Sí, en la tienda hay productos de *${cosa === 'colageno' ? 'colágeno' : cosa}*: los ves escribiéndolo en el buscador. Si te conviene tomarlo con lo que me cuentas, eso tiene que decírtelo tu médico o tu farmacéutico, no yo 🙏`); } }
      if (!s.avisoDelicado) { s.avisoDelicado = 1; aviso('humano', `Sigue preguntando por productos tras una consulta delicada (${s.delicado}): «${ent.texto}»`); } guardar(); return B(C.bot.delicado || 'Por lo que me has contado, prefiero no recomendarte productos por este chat 🙏 Eso tiene que verlo antes tu médico, y el equipo ya tiene tu consulta para orientarte después.', [['m_humano', 'Hablar con nosotros']]); };
    if (s.delicado === 'menor de edad' && /\b(padres|padre|madre|mis viejos|tutor\w*|quemador\w*|pre ?entreno\w*|preentreno\w*|cafeina|estimulante\w*)\b/.test(t)) return noRecomiendo();
    if (s.delicado === 'menor de edad' && /\b(tribulus|aspartic\w*|daa|testosteron\w*|hormon\w*|anabol\w*|prohormon\w*|maca|zma|cuanta proteina|cuantos gramos|cuantos cacitos|dosis|cacitos?|cuanto tomo)\b/.test(t)) { if (!s.avisoDelicado) { s.avisoDelicado = 1; aviso('humano', `Menor pregunta por algo hormonal o por dosis: «${ent.texto}»`); } guardar(); return B('A tu edad no te vamos a recomendar nada hormonal (tribulus, D-aspártico, «potenciadores de testosterona») ni dosis de suplementos 🙏 Lo que de verdad funciona es entrenar con constancia, comer bien (la proteína se cubre con la comida) y dormir. Si quieres, el equipo os orienta a ti y a tus padres, mejor con el pediatra o el médico.', [['m_humano', 'Hablar con nosotros']]); } /* menores: nada hormonal ni dosis */
    if (s.delicado === 'alergia' && tipoDuda(t) === 'alerg' && !buscarProducto(t) && !prodCfg(s.prod)) return B('Te lo digo en general (compruébalo siempre en la etiqueta de cada producto):\n🥛 *Lactosa*: la whey concentrada lleva; los *aislados* (isolate) llevan muy poca, pero no cero; las de *vacuno* y las *vegetales* no llevan.\n🌾 *Gluten*: la avena, las galletas y las barritas pueden llevarlo; busca «sin gluten» en la etiqueta.\nSi me dices un producto concreto, te digo lo que sé de él.', [['m_humano', 'Que lo revise una persona']]);
    if (s.delicado && ((pal.length <= 12 && /\b(dosis|gramos al dia|cuantos gramos|cuantos cacitos|cuantas tomas|cuanto (le )?(doy|pongo|echo|tomo))\b/.test(t)) || pal.length <= 7) && /\b(lo compro|me lo tomo|lo tomo|puedo|entonces|igual|da igual|pasa algo|dosis|gramos al dia|cuantos gramos|cantidad|cuanto (le )?(doy|pongo|echo|tomo|toma)|cuantos cacitos|cuantas tomas)\b/.test(t)) return B('Eso te lo tiene que decir tu médico, no nosotros 🙏 Si te da el visto bueno, aquí te ayudamos a elegir. Mientras, el equipo ya tiene tu consulta.', [['m_humano', 'Hablar con nosotros']]);

    if (!s.delicado) { const nr = nutriConsulta(t, s); if (nr) return nr; } // calidad-precio, más proteína, menos azúcar, cacito, calorías…
    // 2) datos que da el cliente (nombre, teléfono, correo)
    const digitos = (x) => String(x || '').replace(/\D/g, '').slice(-9); const telTienda = new Set([C.telefono, C.whatsapp].map(digitos).filter(Boolean)); // el teléfono de la tienda no es el del cliente
    const telDado = [(ent.texto.match(/(?:\+34 ?)?[6789]\d{2}[ .]?\d{3}[ .]?\d{3}(?!\d)|[6789]\d{2}(?:[ .]?\d{2}){3}(?!\d)/) || [])[0]].find((x) => x && !telTienda.has(digitos(x)));
    const correo = (ent.texto.match(/[\w.+-]{1,64}@[\w-]{1,63}\.[\w.]{1,60}/) || [])[0];
    const nomDado = (ent.texto.match(/(?:[Ss]oy|[Mm]e llamo|[Aa] nombre de|[Mm]i nombre es|[Mm]i nombre,?|[Dd]e parte de)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?: [A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)/) || [])[1] || (s.apartado && !/^(vale|bueno|pues|mira|oye|hola|gracias|perfecto|genial|ok|okey|venga|vaya|claro|entonces|ahora|espera|perdona|madre|hombre|tio|tia)\s*,/i.test(ent.texto) && (ent.texto.match(/^([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,})\s*,/) || [])[1]);
    if (nomDado) { s.nombre = nomDado; yo.nombre = nomDado; for (const p of E.pedidos) if (p.cliente.canal === canalAct && p.origen === 'whatsapp') p.cliente.nombre = nomDado; }
    if (telDado) { s.tel = telDado; yo.tel = telDado; }
    if (correo) s.correo = correo;
    const contacto = [s.nombre, s.tel, s.correo].filter(Boolean).join(' · ');
    { const nombreSuelto = (ent.texto.match(/,\s*([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)\s*$/) || [])[1]; if ((telDado || correo) && nombreSuelto && !s.nombre) { s.nombre = nombreSuelto; yo.nombre = nombreSuelto; } }
    if ((telDado || correo) && s.esperaPend) { const pe = prodCfg(s.esperaPend); delete s.esperaPend; if (pe && !E.espera.some((e) => e.canal === canalAct && e.producto === pe.id)) E.espera.push({ ...yo, ...(correo ? { correo } : {}), producto: pe.id, ts: Date.now() }); guardar(); return B(`Apuntado 👍 En cuanto llegue *${pe?.nombre}* te aviso${telDado ? ` al ${telDado}` : ` en ${correo}`}.`, [['m_cat', 'Ver otros productos']]); }
    if ((telDado || correo) && /\b(avis\w*|cuando llegue|cuando vuelva|cuando haya|lista de espera|apunta\w*)\b/.test(t)) { const pe = (s.ultimo === 'prod' && prodCfg(s.prod)) || null; if (pe && stock(pe.id) <= 0) { if (!E.espera.some((e) => e.canal === canalAct && e.producto === pe.id)) E.espera.push({ ...yo, ...(correo ? { correo } : {}), producto: pe.id, ts: Date.now() }); guardar(); return B(`Apuntado 👍 En cuanto llegue *${pe.nombre}* te aviso${telDado ? ` al ${telDado}` : ` en ${correo}`}.`); } if (!pe && !s.pedia) { s.contactoAviso = true; guardar(); return B(`Apuntado tu contacto 👍 ¿De qué producto quieres que te avise cuando llegue? Dime el nombre.`); } }
    if ((telDado || correo) && pal.length <= 8 && !/\?/.test(ent.texto) && !buscarProducto(t)) { guardar(); return B(`Apuntado: ${[s.nombre, telDado || s.tel, correo || s.correo].filter(Boolean).join(' · ')} 👍 ¿En qué te ayudo?`); }

    if (/\b(que me llamen|que me llameis|llamadme|llamarme|me llamais|me podeis llamar|me llaman)\b/.test(t) && !/\b(antes|repartidor|mrw|mensajero|entrega\w*|al llegar|cuando llegue)\b/.test(t)) return B(`Este chat no hace llamadas: te ayudo yo por aquí al momento 🙂 Si aun así prefieres hablar con la tienda, ${C.telefono ? `llama al *${C.telefono}*` : ''}${C.telefono && C.email ? ' o ' : ''}${C.email ? `escribe a *${C.email}*` : ''}${C.horarioTexto ? ` (${C.horarioTexto})` : ''}.`);
    // 3) «avísame cuando vuelva»
    if (/\bavis\w*\b/.test(t) && /\b(vuelva|llegue|haya|repong\w*|stock|entre|tengais|este)\b/.test(t)) {
      const agot = (s.lista || []).map(prodCfg).filter((x) => x && stock(x.id) <= 0);
      const pr = buscarProducto(t) || (prodCfg(s.prod) && stock(s.prod) <= 0 ? prodCfg(s.prod) : null) || (agot.length === 1 ? agot[0] : null) || prodCfg(s.prod);
      if (pr && stock(pr.id) <= 0) return responder({ id: `esp_${pr.id}` });
      if (pr && stock(pr.id) > 0 && !agot.length) return B(`Buena noticia: *${pr.nombre}* está en stock ahora mismo, así que puedes pedirla ya 👍 Si buscas un sabor o un tamaño que no ves, dime cuál y lo miro.`);
      if (agot.length > 1) return B('¿De cuál te aviso?', agot.slice(0, 3).map((x) => [`esp_${x.id}`, `Avísame: ${x.nombre.length > 20 ? `${x.nombre.slice(0, 18)}…` : x.nombre}`]));
      { const vs = buscarProducto(t) ? [] : (porPalabra(t) || []).filter((x) => !x.servicio); if (vs.length >= 2 && vs.length <= 4) { const ag = vs.filter((x) => stock(x.id) <= 0); recuerdaLista(s, vs); guardar(); /* p. ej. «la hydrobeef»: dos tamaños */ if (!ag.length) return B(`Ahora mismo no está agotada, así que puedes pedirla ya 👍\n${vs.map(linea).join('\n')}`); return B('¿De cuál te aviso?', ag.slice(0, 3).map((x) => [`esp_${x.id}`, `Avísame: ${x.nombre.length > 20 ? `${x.nombre.slice(0, 18)}…` : x.nombre}`])); } }
      aviso('humano', `Quiere que le avisen cuando llegue un producto${s.pedia ? ` («${s.pedia}»)` : ''}${contacto ? `. Contacto: ${contacto}` : ''}.`); guardar();
      return B('Dime qué producto es y te digo si está en stock; si está agotado, en su ficha tienes el botón *Avísame* y te llega un aviso cuando vuelva.');
    }
    // 4) pedidos y reclamaciones
    const ordenApartar = /\b(apart\w*|reserv\w*)\b/.test(t) && !/\b(como|cuanto|cuantos|tiempo|dias|horas|hasta cuando|se puede|podeis|puedo)\b/.test(t); // «apártame ese»: es una orden, no una pregunta frecuente
    let faq = ordenApartar ? null : mejorFaq(t);
    // deja sus datos para que le hagamos el pedido por el chat: se le dice dónde se compra (y que aquí no hace falta mandarlos)
    if (!ordenApartar && daDatos(t) && /\b(calle|avda|avenida|plaza|paseo|bulevar|codigo postal)\b/.test(t) && !/\b(aj ?\d{3,}|mi pedido|avis\w+|factura|cambi\w+|al por mayor)\b/.test(t)) {
      const pe = buscarProducto(t) || (['prod', 'var'].includes(s.ultimo) ? prodCfg(s.prod) : null); if (pe) { s.prod = pe.id; s.ultimo = 'prod'; } guardar();
      return B(`Por el chat no hacemos pedidos, así que no hace falta que me mandes tus datos 🙂 Para comprar${pe ? ` *${pe.nombre}* (${euro(pe.precio)})` : ''}: pulsa «Añadir al carrito», abre el carrito (arriba) y dale a «Tramitar pedido». Ahí escribes tus datos y eliges envío a casa o recoger en la tienda, y cómo pagar${C.pagos.includes('reembolso') ? ' (también al recibirlo)' : ''}.`, pe && stock(pe.id) > 0 ? [[`ver_${pe.id}`, 'Ver el producto']] : undefined);
    }
    if (C.bot.envios && /\b(cuanto tarda|cuantos dias tarda|cuando llega|cuando me llega|plazo de envio|tarda el envio|tarda en llegar)\b/.test(t) && /\benvi(o|os|ar|armelo|armela)\b/.test(t) && !/\b(reembolso|devolucion|devolver|bizum|transferencia|notar\w*|efecto)\b/.test(t) && !/\b(aj ?\d{3,}|mi pedido|mi paquete|el pedido que hice|ya he pedido|ya pedi|ya lo pedi|lo pedi)\b/.test(t)) { /* con su pedido ya hecho va al seguimiento, no al plazo general */ const pe = buscarProducto(t); if (pe) { s.prod = pe.id; s.ultimo = 'prod'; } guardar(); return B(`${pe ? `*${pe.nombre}*: ${euro(pe.precio)} · ${stock(pe.id) > 0 ? 'en stock' : 'agotado ahora'}.\n\n` : ''}${C.bot.envios}`); } /* «me llevo X, ¿cuánto tarda el envío?»: el plazo, no la explicación del producto */
    { const my = t.replace(/\b(dos|tres|cuatro|cinco|seis)\b/g, (w) => ({ dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 })[w]).match(/^(?:y |y si son |y si fueran |y si fuesen |y si pido |y con |y para )?(\d{1,3})(?: unidades| botes| uds)?\s*\??$/); const pu = s.totalDe && Date.now() - (s.totalTs || 0) < 15 * 60e3 && prodCfg(s.totalDe);
      const ltot = !pu && my && (s.totalLista || []).length && Date.now() - (s.totalTs || 0) < 15 * 60e3 ? s.totalLista.map(prodCfg).filter(Boolean) : null; if (ltot && Number(my[1]) >= 1) { const n = Number(my[1]); s.totalTs = Date.now(); guardar(); return B(`${n} unidades, según cuál elijas:\n${ltot.map((x) => `• *${x.nombre}*: ${n} × ${euro(x.precio)} = *${euro(n * x.precio)}*`).join('\n')}\nEl envío es gratis desde 29,90 € (si no, 5,50 €).`); } /* «¿y 3?» después de un total: recalcula (C0913) */
      if (my && pu && Number(my[1]) >= 1) { const n = Number(my[1]); const tot = n * pu.precio; s.totalTs = Date.now(); guardar(); return B(`${n} × *${pu.nombre}* (${euro(pu.precio)}) = *${euro(tot)}*.${tot >= 29.9 ? ' Con eso el envío es gratis.' : ' Envío: 5,50 € (gratis desde 29,90 €).'}${stock(pu.id) < n ? ` Ojo: ahora quedan ${stock(pu.id)}.` : ''}`); } }
    { const mu = t.match(/\b(\d{1,2}|dos|tres|cuatro)\s*(unidades|botes|uds)?\s*de\s+([a-z]{4,})/); const cu = mu && /\b(cuanto|total|sale|cuesta|precio)\b/.test(t) && !buscarProducto(t) && categoriaEnTexto(t); /* «2 unidades de creatina, ¿cuánto sale?» sin decir cuál: el total de cada opción (C0913) */
      if (cu) { const n = Number(mu[1]) || ({ dos: 2, tres: 3, cuatro: 4 })[mu[1]]; const lc = C.productos.filter((x) => x.cat === cu.id && !x.servicio && stock(x.id) > 0).sort((x, y) => x.precio - y.precio).slice(0, 4); if (n >= 2 && n <= 9 && !/\b(volumen|mayor|mayorista|gimnasio|precio especial)\b/.test(t) && lc.length) { recuerdaLista(s, lc); s.totalLista = lc.map((x) => x.id); delete s.totalDe; s.totalTs = Date.now(); guardar(); return B(`${n} unidades, según cuál elijas:\n${lc.map((x) => `• *${x.nombre}*: ${n} × ${euro(x.precio)} = *${euro(n * x.precio)}*`).join('\n')}\nEl envío es gratis desde 29,90 € (si no, 5,50 €). Dime cuál y te lo preparo.`); } } }
    if (/\b(agotad\w*|sin stock|no (tienen|tiene|hay) stock|no quedan?|no teneis ahora|que no teneis|os falta\w*|no os queda\w*)\b/.test(t) && /\b(cual|cuales|que|qu[eé] productos)\b/.test(t) && !buscarProducto(t)) { const ca = categoriaEnTexto(t); const base = (s.ultimo === 'lista' && (s.lista || []).length ? s.lista.map(prodCfg) : C.productos).filter((x) => x && !x.servicio && (!ca || x.cat === ca.id)); const ag = base.filter((x) => stock(x.id) <= 0).slice(0, 8); guardar(); /* «¿cuál está agotado?» (C0917) */
      return B(ag.length ? `Agotados ahora mismo${ca ? ` en ${ca.nombre.toLowerCase()}` : ''}:\n${ag.map((x) => `• *${x.nombre}*`).join('\n')}\nSi quieres, te aviso cuando vuelva alguno.` : `Ahora mismo no hay nada agotado${ca ? ` en ${ca.nombre.toLowerCase()}` : ' de lo que te he enseñado'} 👍`); }
    if (/\b(tallas?|colou?res?|color)\b/.test(t) && /\b(que|cuales|de que|hay|teneis|tiene|es)\b/.test(t)) { const pr0 = buscarProducto(t); const lr = pr0 && pr0.cat === 'ropa' ? [pr0] : C.productos.filter((x) => x.cat === 'ropa' && !x.oculto && /\b(camiset\w*|sudader\w*|ropa|prenda\w*)\b/.test(t) && norm(x.nombre).includes((t.match(/\b(camiset|sudader)/) || [''])[0] || '§')); /* colores y tallas reales de la prenda (C1095) */
      if (lr.length) { guardar(); return B(lr.slice(0, 4).map((x) => `*${x.nombre}* (${euro(x.precio)}): ${x.variantes?.opciones?.length ? `${x.variantes.nombre.toLowerCase()} ${x.variantes.opciones.join(', ')}` : 'talla única'}${/\b(negr|blanc|gris|azul|roj|verde|ros)\w*/i.test(x.nombre) ? ` · color ${(x.nombre.match(/\b(negr|blanc|gris|azul|roj|verde|ros)\w*/i) || [''])[0].toLowerCase()}` : ''}${stock(x.id) > 0 ? '' : ' · agotada'}`).join('\n') + '\nOtros colores no hay ahora mismo.'); } }
    if ((s.cat === 'ropa' || (s.ultimo === 'lista' && (s.lista || []).length && s.lista.map(prodCfg).every((x) => x && x.cat === 'ropa'))) && /\b(mujer|chica|femenin\w*)\b/.test(t) && !/\b(proteina\w*|suplement\w*|vitamina\w*|creatina|rutinas?|planes)\b/.test(t) && !(buscarProducto(t) && buscarProducto(t).cat !== 'ropa')) { /* una rutina de mujer no es ropa */ const lr = C.productos.filter((x) => x.cat === 'ropa' && !x.oculto && stock(x.id) > 0); const lm = lr.filter((x) => /\b(mujer|woman|chica|fem)\w*/i.test(x.nombre)); guardar(); /* «¿y para mujer?» después de ver ropa: sigue en ropa (C0914) */
      return B(lm.length ? `De mujer en ropa hay:\n${lm.map((x) => `• *${x.nombre}*: ${euro(x.precio)}`).join('\n')}` : `En ropa no tenemos ahora ningún modelo específico de mujer 😕 Lo que hay:\n${lr.slice(0, 5).map((x) => `• *${x.nombre}*: ${euro(x.precio)}${x.variantes?.opciones?.length ? ` (${x.variantes.opciones.join(', ')})` : ''}`).join('\n')}`); }
    { const tq = t.replace(/\b(dos|tres|cuatro|cinco|seis)\b/g, (w) => ({ dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 })[w]); const mq = tq.match(/\b(?:total|en total|cuanto (?:seria|serian|sale|salen|me sale|me salen|es|son)|cuanto pagaria)\b[^\d]*\b(\d{1,3})\b/) || tq.match(/\b(\d{1,2})\b(?!\s*(?:g|gr|kg|ml|caps|capsulas|gramos|kilos?)\b)[^?]*?\b(?:en total|el total|cuanto (?:seria|serian|sale|salen|me sale|me salen|es|son|cuesta|cuestan|vale|valen))\b/); /* «quiero 2 de la Creapure 500G, ¿cuánto me sale?»: el 500G de en medio no estorba */ const pq = mq && (buscarProducto(t) || (/\b(la|el|esa|ese|las|los|esas|esos)\b/.test(t) ? prodCfg(s.prod) : null)); /* «total de 20 barritas» */
      const esTam = mq && new RegExp(`\\b${mq[1]}\\s*(capsulas?|caps|comprimidos?|tabletas?|gramos|gr|g|kg|kilos?|ml|litros?|l|viales?|servicios?|tomas|dosis|sobres?|meses|mes|semanas?|dias?|anos?|personas)\\b`).test(t); /* «el de 60 cápsulas»: es el tamaño, no 60 unidades */
      if (pq && !esTam && Number(mq[1]) >= 2 && !pq.servicio) { const n = Number(mq[1]); s.prod = pq.id; s.ultimo = 'prod'; s.totalDe = pq.id; delete s.totalLista; s.totalTs = Date.now(); guardar(); const tot = n * pq.precio; return B(`${n} × *${pq.nombre}* (${euro(pq.precio)}) = *${euro(tot)}*.${tot >= 29.9 ? ' Con eso el envío es gratis.' : ''}${stock(pq.id) < n ? ` Ojo: ahora quedan ${stock(pq.id)}.` : ''}${n >= 20 ? ' Para cantidades grandes, pregunta en la tienda (*949 028 282*) por si hay precio especial.' : ''}`); } }
    if (/\b(precio por kilo|por kilo|el kilo)\b/.test(t) && /\b(lista|todo|todas|todos|teneis|tienes|cuales)\b/.test(t)) { const ck = categoriaEnTexto(t); /* «lista de todas las creatinas con precio por kilo» */
      if (ck) { const extra = (t.match(/\b(monohidrato|creapure|isolate|hidrolizad\w*|vegan\w*|caseina)\b/) || [])[1]; const base = C.productos.filter((x) => x.cat === ck.id && !x.servicio && !x.oculto && stock(x.id) > 0 && porKg(x)); let lk = base.filter((x) => !extra || norm(x.nombre).includes(extra.slice(0, 6))); let todas = false; if (extra && lk.length < 2 && base.length > lk.length) { lk = base; todas = true; } lk.sort((x, y) => porKg(x) - porKg(y));
        if (lk.length) { recuerdaLista(s, lk); guardar(); return B(`*${ck.nombre}*${extra && !todas ? ` (${extra})` : ''}, de más barata a más cara por kilo${todas ? ` (todas: el nombre no siempre dice si es ${extra}, míralo en cada ficha)` : ''}:\n${lk.slice(0, 10).map((x) => `• *${x.nombre}*: ${euro(x.precio)} · *${euro(porKg(x))}/kg*`).join('\n')}${lk.length > 10 ? `\n…y ${lk.length - 10} más en la web.` : ''}`); } } }
    { const dv = (C.bot.dietas || []).find((d) => d.id === 'vegano'); /* «soy vegano, ¿qué proteína me sirve?»: lo vegano del catálogo, antes que la explicación general */
      if (dv && /\b(vegan[oa]s?)\b/.test(t) && /\bproteina\w*\b/.test(t) && s.dietaVista !== 'vegano') { const re = new RegExp(dv.busca); const lv = C.productos.filter((x) => re.test(norm(x.nombre)) && stock(x.id) > 0 && !x.servicio);
        if (lv.length) { s.dieta = 'vegano'; s.dietaVista = 'vegano'; if (lv.length === 1) { s.prod = lv[0].id; s.ultimo = 'prod'; } else recuerdaLista(s, lv); guardar(); const hay = lv.some((x) => /\b(prote\w*|whey|iso\w*|guisante|soja)\b/.test(norm(x.nombre)));
          return B(`${hay ? 'Para veganos tenemos:' : 'Proteína vegana en polvo no tenemos ahora mismo 😕 Lo único marcado como *vegano* es:'}\n${lv.slice(0, 5).map((x) => `• *${x.nombre}*: ${euro(x.precio)}`).join('\n')}${hay ? '' : '\nNo es una proteína en polvo: mira en su ficha qué lleva, o pregúntanos.'}`, [['m_humano', 'Hablar con nosotros']]); } } }
    if (/\bbcaa?s?\b/.test(t) && /\b(teneis|tienes|tienen|hay|vendeis|quiero|busco|want|buy|comprar|precio)\b/.test(t) && !/\b(sabor|dosis|como se toma|cuando|que es|para que|sirve)\b/.test(t) && !/\bbcaa?s? y (la|el|los|las) /.test(t)) { const lb = C.productos.filter((x) => !x.servicio && !x.oculto && /bcaa/.test(norm(x.nombre).replace(/\s+/g, ''))).sort((x, y) => (stock(y.id) > 0) - (stock(x.id) > 0) || x.precio - y.precio); /* «¿tenéis BCAA?»: los productos con BCAA, no la categoría entera (el nombre pone «BCAA'S» o «Bcaas») */
      if (lb.length) { recuerdaLista(s, lb); guardar(); return B(`Con *BCAA* tenemos:\n${lb.slice(0, 5).map(linea).join('\n')}\n\nDime cuál te interesa.`); } }
    { const lg = s.ultimo === 'lista' && Date.now() - (s.listaTs || 0) < 30 * 60e3 ? (s.lista || []).map(prodCfg).filter((x) => x && !x.servicio) : []; /* «me quedo con el grande» justo después de una lista (C1097) */
      if (lg.length >= 2 && /\b(el|la|con el|con la) (mas )?(grande|gordo|pequen[oa]|chic[oa])\b/.test(t) && !buscarProducto(t)) {
        if (lg.every((x) => x.cat === 'ropa')) { guardar(); return B(`¿Cuál de estas? ${lg.slice(0, 4).map((x) => `*${x.nombre}*`).join(' o ')}. Dime cuál y la talla, y te la preparo.`); }
        const ct = lg.filter((x) => medida(x)?.g); const peq = /pequen|chic/.test(t); const o2 = [...ct].sort((a2, b2) => peq ? medida(a2).g - medida(b2).g : medida(b2).g - medida(a2).g);
        if (o2.length >= 2 && medida(o2[0]).g !== medida(o2[1]).g) { const x = o2[0]; s.prod = x.id; s.cat = x.cat; s.ultimo = 'prod'; guardar(); const f = ficha(x); return { ...f, texto: `El ${peq ? 'más pequeño' : 'más grande'} de la lista es este 👇\n${f.texto}` }; }
        guardar(); return B(`Hay varios del mismo tamaño: ¿cuál de estos? ${lg.slice(0, 4).map((x) => `*${x.nombre}*`).join(', ')}.`); } }
    { const pn = buscarProducto(t); if (pn && !pn.servicio && !s.delicado && /\b(cuanto cuesta|cuanto vale|que precio|precio del|precio de la|a cuanto)\b/.test(t) && !/\b(envio|cupon|puntos|regalo|total|kilo|cada|mas barat\w*|mas car[oa]s?|pack|que la|que el|contiene|lleva)\b/.test(t)) { s.prod = pn.id; s.cat = pn.cat; s.ultimo = 'prod'; guardar(); return ficha(pn); } } /* «¿cuánto cuesta el shaker?»: su ficha, no el texto del regalo */
    { const pc = prodCfg(s.prod); /* «añádemelo al carrito» justo después de ver un producto */
      if (pc && hablaDeUno(s) && /\b(anademel[oa]s?|anadel[oa]s?|anadirl[oa]|metemel[oa]|echamel[oa]|ponmel[oa])\b/.test(t) && !pc.servicio && stock(pc.id) > 0 && /^(web|app)/.test(canalAct)) { const n = s.cant || 1; if (pc.variantes && s.sabor?.id !== pc.id) { s.pideCarro = pc.id; s.pideCant = s.cant || 1; guardar(); return B(`¿En qué ${pc.variantes.nombre.toLowerCase()} la quieres? ${pc.variantes.opciones.join(', ')}. Dímelo y la añado.`); } const v = s.sabor?.id === pc.id ? s.sabor.var : ''; guardar(); return { accion: { carro: { id: pc.id, cant: n, var: v } }, ...B(alCarroTxt(pc, n, v)) }; } }
    { const pr = (t.match(/\b(sudader\w*|capucha|leggings?|mallas|pantalon\w*|chandal\w*|gorras?|calcetin\w*|sujetador\w*|chaqueta\w*)\b/) || [])[1]; /* una prenda que no hay: decirlo y enseñar la ropa que sí hay */
      const ropa = C.productos.filter((x) => x.cat === 'ropa' && !x.oculto); if (pr && ropa.length && !ropa.some((x) => norm(x.nombre).includes(pr.slice(0, 5)))) { const nom = pr.replace(/^(\w)/, (m) => m.toUpperCase()); guardar(); return B(`${/s$/.test(pr) ? nom : `${nom}s`.replace(/ns$/, 'nes').replace(/zs$/, 'ces')} no tenemos ahora mismo 😕 En ropa y accesorios hay:\n${ropa.filter((x) => stock(x.id) > 0).slice(0, 6).map((x) => `• *${x.nombre}*: ${euro(x.precio)}`).join('\n')}`); } }
    { const mt = t.match(/\bde (\d{1,4})\s*(capsulas?|caps|perlas|comprimidos?|tabletas?|viales?)\b/); const ll = (s.lista || []).map(prodCfg).filter((x) => x && !x.servicio); /* «el de 60 cápsulas» y ninguna ficha lo dice: decirlo, sin inventar */
      if (mt && s.ultimo === 'lista' && ll.length >= 2 && !buscarProducto(t) && !ll.some((x) => new RegExp(`\\b${mt[1]}\\b`).test(norm(`${x.nombre} ${x.detalle || ''}`)))) { guardar(); return B(`Ninguna de estas fichas dice que traiga ${mt[1]} ${mt[2]} 😕 Te pongo las que hay con su precio; el número exacto está en la etiqueta:\n${ll.slice(0, 5).map((x) => `• *${x.nombre}*: ${euro(x.precio)}`).join('\n')}`); } }
    { const mc = t.match(/\b(?:es |sale |esta )?mas (barat[oa]s?|car[oa]s?) que (?:la |el |los |las )?(.+)$/); const pa = prodCfg(s.prod); /* «¿es más barata que la Vitamina D 3?» sobre el producto del que se habla */
      if (mc && pa && s.ultimo === 'prod') { const pb = buscarProducto(mc[2]); const cands = pb ? [] : (porPalabra(mc[2]) || []).filter((x) => !x.servicio && x.id !== pa.id).slice(0, 3); if (cands.length > 1) { guardar(); return B(`*${pa.nombre}*: ${euro(pa.precio)}\n${cands.map((x) => `• *${x.nombre}*: ${euro(x.precio)} → ${x.precio > pa.precio ? `esta sale ${euro(x.precio - pa.precio)} más barata` : x.precio < pa.precio ? `esta sale ${euro(pa.precio - x.precio)} más cara` : 'mismo precio'}`).join('\n')}`); } if (pb && pb.id !== pa.id) { const d = pa.precio - pb.precio; guardar(); return B(`*${pa.nombre}*: ${euro(pa.precio)}\n*${pb.nombre}*: ${euro(pb.precio)}\n${Math.abs(d) < 0.005 ? 'Cuestan lo mismo.' : d < 0 ? `Sí, la primera sale ${euro(-d)} más barata.` : `No: la primera sale ${euro(d)} más cara.`}`); } } }
    { const pf = prodCfg(s.prod); const dato = !/\b(al dia|a que hora|cuando|cuesta|cuestan|precio|vale|valen)\b/.test(t) ? (t.match(/\b(cafeina|viales?|capsulas?|comprimidos?)\b/) || [])[1] : null; /* «¿y cuánta cafeína lleva?», «¿cuántos viales trae?» sobre el producto del que se habla: de su ficha */
      const raiz = dato ? dato.replace(/(es|s)$/, '').slice(0, 6) : ''; const otroP = dato && buscarProducto(t); const nombraOtro = otroP && pf && otroP.id !== pf.id && norm(otroP.nombre).split(' ').some((w) => w.length > 3 && !w.startsWith(raiz) && new RegExp(`\\b${w}\\b`).test(t));
      const catOtra = dato ? categoriaEnTexto(t.replace(new RegExp(`\\b${dato}\\b`, 'g'), ' ')) : null; if (pf && dato && s.ultimo === 'prod' && /\b(cuant[oa]s?|cuanta|lleva|trae|tiene)\b/.test(t) && !nombraOtro && !(catOtra && catOtra.id !== pf.cat) && !/\b(que|cual|cuales)\b[^?]*\b(tiene|lleva)\b/.test(t) && !/\b(otr[oa]|mas barat\w*|compar\w*)\b/.test(t)) {
        const txt = `${pf.nombre}. ${pf.detalle || ''}`.replace(/\s[-–•]\s|\+/g, '; '); const rz = raiz.replace(/a/g, '[aá]').replace(/e/g, '[eé]').replace(/i/g, '[ií]').replace(/o/g, '[oó]').replace(/u/g, '[uú]');
        const re = new RegExp(`[^.;,()\\n]*\\d[^.;,()\\n]*${rz}[^.;,()\\n]*|[^.;,()\\n]*${rz}[^.;,()\\n]*\\d[^.;,()\\n]*`, 'gi'); const orig = [...new Set((txt.match(re) || []).map((x) => x.trim()).filter((x) => x.length <= 120))].slice(0, 2);
        guardar(); return B(orig.length ? `*${pf.nombre}*: ${orig.join(' · ')}.` : `La ficha de *${pf.nombre}* no dice ese dato 😕 Míralo en la etiqueta o pregúntanos (*949 028 282*).`); } }
    { /* hilo de la conversación: lo que se pide sobre lo que se acaba de hablar */
      const pPrev = prodCfg(s.prod); const pNom = buscarProducto(t); const enWeb = /^(web|app)/.test(canalAct); const cantN = Number((t.match(/\b(\d{1,2})\b/) || [])[1]) || ({ dos: 2, tres: 3, cuatro: 4 })[(t.match(/\b(dos|tres|cuatro)\b/) || [])[1]] || 1;
      if (s.cmp?.length && Date.now() - (s.cmpTs || 0) < 15 * 60e3 && /\b(lactosa|lacteos|me sienta mal la leche)\b/.test(t) && !pNom) return responder({ id: 'cmp_lact' });
      if (/\b(cual|cuales)\b/.test(t) && /\b(menos lactosa|poca lactosa)\b/.test(t) && (!pPrev || pPrev.cat === 'proteinas')) { guardar(); return B('De las de suero, la *ISO (aislado, Isolate)* es la que menos lactosa lleva; la *Whey (concentrado)* lleva algo. Si eres intolerante, mejor una ISO o una proteína vegetal, y mira siempre los alérgenos de la ficha. Si me dices cuál, te la enseño.'); } /* «¿cuál tiene menos lactosa?» después de comparar */
      if (enWeb && /\b(anad\w*|carrito|cesta|carro)\b/.test(t) && !/\?|\b(esta|hay|tengo|que)\b.*\b(carrito|cesta|carro)\b/.test(t) && pNom && !pNom.servicio && stock(pNom.id) > 0) { /* «añade la Premium Creatina al carrito»: con el nombre dicho */
        s.prod = pNom.id; s.ultimo = 'prod'; s.cant = cantN; const sbN = (pNom.variantes?.opciones || []).find((o) => new RegExp(`\\b${norm(o)}\\b`).test(t)); if (sbN) s.sabor = { id: pNom.id, var: sbN };
        if (pNom.variantes && !(s.sabor?.id === pNom.id)) { s.pideCarro = pNom.id; guardar(); return B(`¿En qué ${pNom.variantes.nombre.toLowerCase()} la quieres? ${pNom.variantes.opciones.join(', ')}. Dímelo y la añado.`); }
        const v = s.sabor?.id === pNom.id ? s.sabor.var : ''; guardar(); return { accion: { carro: { id: pNom.id, cant: cantN, var: v } }, ...B(alCarroTxt(pNom, cantN, v)) }; }
      if (pPrev && !pNom && !s.delicado) { const lw = (porPalabra(t) || []).filter((x) => !x.servicio); /* «quiero la Whey» justo después de hablar de una Whey concreta: es esa */
        const palP = norm(pPrev.nombre).split(/\s+/).filter((w) => w.length >= 4 && !/^(premium|nutrition|sabor|gramos|proteina|100)$/.test(w)); const nombraPrev = s.ultimo === 'prod' && palP.some((w) => new RegExp(`\\b${w}\\b`).test(t)) && /\b(quiero|me sale)\b/.test(t) && !/\b(kilo|cada|bote|gramos|\d+ ?g)\b/.test(t) && (lw.length > 1 || categoriaEnTexto(t));
        if (nombraPrev || (lw.length > 1 && lw.some((x) => x.id === pPrev.id) && s.ultimo === 'prod')) { s.prod = pPrev.id; guardar(); const f = ficha(pPrev); return { ...f, texto: `Te digo de la que hablábamos 👇\n${f.texto}` }; } } }
    { const fx = (k) => C.bot.faqs.find((q) => q.claves.includes(k));
      if (/\b([2-9]\d|\d{3,}) (botes|unidades|uds|cajas)\b/.test(t) && !/\b(apart\w*|guard\w*|reserv\w*|quedan|stock|hay)\b/.test(t) && fx('mayorista')) { guardar(); return B(fx('mayorista').texto); } /* «50 botes»: venta por volumen */
      if (/\b(sin sabor|sin saborizantes?|neutr[oa]s?)\b/.test(t) && /\b(whey|proteina\w*|caseina|isolate|aislado)\b/.test(t)) { const ln = C.productos.filter((x) => !x.servicio && stock(x.id) > 0 && /neutr/i.test(`${x.nombre} ${(x.variantes?.opciones || []).join(' ')}`)).slice(0, 4); recuerdaLista(s, ln); guardar(); return B(`Proteína sin sabor no tenemos: todas vienen con sabor 🙏${ln.length ? `\n\nSin sabor (*neutro*) hay esto:\n${ln.map(linea).join('\n')}` : ''}`); }
      const sbm = (/\b(hay|teneis|tienes|tienen|tenes|existe|existen|vendeis|venden|quiero|busco)\b/.test(t) || /^(la |el |una |un )?(whey|proteina\w*|caseina|isolate|creatina|batido)\b/.test(t)) && t.match(/\bsabor(?:es)? (?:a |de )?([a-zñ]{4,})/); if (sbm && !PALABRAS_VACIAS.has(sbm[1]) && !/^(neutro|neutra|ninguno|natural)$/.test(sbm[1])) { const w = sbm[1]; const existe = C.productos.some((x) => norm(`${x.nombre} ${(x.variantes?.opciones || []).join(' ')}`).includes(w)); /* «¿hay sabor tiramisú?» que no existe: decirlo y dar los que hay */
        if (!existe) { const cp = categoriaEnTexto(t) || (/\b(whey|proteina\w*|caseina|isolate|batido)\b/.test(t) ? { id: 'proteinas', nombre: 'Proteínas' } : null); const ops = [...new Set(C.productos.filter((x) => !x.servicio && stock(x.id) > 0 && (!cp || x.cat === cp.id)).flatMap((x) => x.variantes?.opciones || []))].slice(0, 10); guardar(); return B(`Sabor *${w}* no lo tenemos 😕${ops.length ? ` Los sabores que hay${cp ? ` en ${cp.nombre.toLowerCase()}` : ''}: ${ops.join(', ')}.` : ''} Dime cuál te gusta y te digo en qué producto está.`); } } }
    if (/\b(sin sabor|sin saborizantes?|sabor neutro|neutr[oa]s?)\b/.test(t) && !buscarProducto(t)) { const cn = categoriaEnTexto(t); const ln = C.productos.filter((x) => !x.servicio && stock(x.id) > 0 && (!cn || x.cat === cn.id) && /neutr/i.test(`${x.nombre} ${(x.variantes?.opciones || []).join(' ')}`)).slice(0, 6); /* «¿tenéis algo sin sabor?» */
      if (ln.length) { recuerdaLista(s, ln); guardar(); return B(`Sin sabor (*neutro*) tengo:\n${ln.map(linea).join('\n')}${!cn || cn.id === 'proteinas' ? '\n\nLas proteínas vienen todas con sabor.' : ''}`); } if (cn && !ln.length) { guardar(); return B(`De ${cn.nombre.toLowerCase()} no tengo ninguna sin sabor: todas vienen con sabor. Sin sabor (*neutro*) hay creatinas y aminoácidos; dime «algo sin sabor» y te los enseño.`); } }
    { // tema de la conversación: «¿caducan?» después de hablar de puntos se entiende como «¿caducan los puntos?»
      const TEMAS = ['creatina', 'proteina', 'puntos', 'cupon', 'envio', 'devolucion', 'cuenta', 'regalo', 'transferencia', 'bizum', 'reembolso'];
      const nom = TEMAS.find((x) => palabra(x).test(t)); const firmaCtx = `${s.prod || ''}|${s.listaTs || 0}`; // si después se abrió un producto o una lista, el tema ya no manda
      if (s.temaEspera) { s.temaFirma = firmaCtx; s.temaEspera = false; }
      if (!faq && !nom && s.tema && s.temaFirma === firmaCtx && Date.now() - (s.temaTs || 0) < 10 * 60e3 && t.split(' ').length <= 7) { const t2 = `${s.tema} ${t}`; let m = null, pts = 0; for (const q of C.bot.faqs) for (const k of q.claves) if (k.includes('+') && palabra(s.tema).test(norm(k)) && casa(k, t2)) { const v = norm(k).length; if (v > pts) { m = q; pts = v; } } if (m) { faq = m; s.temaTs = Date.now(); s.temaEspera = true; } }
      if (nom && faq) { s.tema = nom; s.temaTs = Date.now(); s.temaEspera = true; } else if (nom) s.tema = null;
    }
    const responderFaq = (f0) => {
      if (/\{(premios|porEuro)\}/.test(f0.texto) && !FID()) return B('Ahora mismo no hay un programa de puntos activo 🙏 Las ofertas del momento las tienes en la sección de ofertas.', [['m_cat', 'Ver productos']]);
      f0 = { ...f0, texto: rellenaFid(f0.texto) };
      const f = { ...f0, texto: rellena(f0.texto) };
      { const nombrados = productosNombrados(norm(f.texto.replace(/\S{1,64}@\S{1,99}|https?:\S+|@\w[\w.]*/g, ' ').replace(/\*/g, ' '))).filter((x) => x && !x.servicio); if (nombrados.length) { recuerdaLista(s, nombrados); if (nombrados.length === 1) s.prod = nombrados[0].id; guardar(); } } // «apúntame ese» después de una respuesta que nombra productos
      if (f.avisa) { aviso('humano', `${f.avisa}${contacto ? ` (${contacto})` : ''}: «${ent.texto}»`); s.pendiente = f.avisa.toLowerCase(); guardar(); } return B(f.texto , f.botones || []); };
    const numPed = new RegExp(`\\b${C.prefijo.toLowerCase()} ?\\d{3,6}\\b`).test(t);
    // puntos con cifras: «¿cuántos puntos me dan por 45 €?» y «¿qué canjeo con 120 puntos?» se contestan con la cuenta hecha
    if (FID() && /\bpuntos?\b/.test(t) && !numPed) {
      const pe = FID().porEuro || 1; const lp = premios().slice().sort((a, b) => a.puntos - b.puntos);
      const eu = t.match(/(\d+(?:[.,]\d+)?) ?(?:€|euros?|eur|pavos)\b/) || t.match(/(?:compra|pedido|gasto|compro|gastar|gastando) (?:de |por |unos |son )*(\d+(?:[.,]\d+)?)\b(?! ?puntos)/);
      const pt = t.match(/(\d+) ?(?:puntos|pts)\b/);
      const lista = (n) => lp.filter((x) => x.puntos <= n).map((x) => `*${x.nombre}* (${x.puntos})`).join(', ');
      if (eu && !pt && /\b(cuantos?|dan|dais|suma\w*|gano|ganare|ganaria|llevo|darian|acumul\w*|son)\b/.test(t)) {
        const e = Number(eu[1].replace(',', '.')); const n = Math.floor(e * pe); const sig = lp.find((x) => x.puntos > n);
        if (e > 0 && e < 100000) return B(`⭐ Una compra de *${euro(e)}* en productos te da *${n} ${n === 1 ? 'punto' : 'puntos'}* (${pe === 1 ? '1 punto por euro' : `${String(pe).replace('.', ',')} puntos por euro`}; el envío no cuenta).${lista(n) ? ` Con eso ya podrías canjear: ${lista(n)}.` : sig ? ` El primer premio, *${sig.nombre}*, son ${sig.puntos} puntos: te faltarían ${sig.puntos - n}.` : ''}`);
      }
      if (pt && /\b(con|tengo|llevo|canje\w*|puedo|alcanza|llega|llevar\w*|compensa|premio\w*|da para)\b/.test(t) && !/\b(caduc\w*|cuantos puntos (dais|dan|da)|por euro)\b/.test(t)) {
        const n = Number(pt[1]); const ok = lp.filter((x) => x.puntos <= n); const sig = lp.find((x) => x.puntos > n);
        if (n > 0 && lp.length) return B(ok.length ? `⭐ Con *${n} puntos* puedes canjear uno de estos (un premio por pedido): ${lista(n)}.${sig ? ` Para *${sig.nombre}* te faltan ${sig.puntos - n}.` : ''} Lo eliges en el carrito, con tu cuenta abierta.` : `⭐ Con *${n} puntos* todavía no llega para ningún premio: el primero es *${lp[0].nombre}*, con ${lp[0].puntos} puntos. Te faltan ${lp[0].puntos - n}.`);
      }
    }
    const queja = /\b(no (me )?ha llegado|no (me )?llega|no he recibido|sigue sin llegar|no ha llegado nada)\b/.test(t);
    { const misAp = E.pedidos.filter((x) => x.cliente.canal === canalAct && x.envio === 'tienda' && x.origen === 'whatsapp' && ['listo', 'pendiente'].includes(x.estado));
      if (misAp.length && !numPed && /\b(cancela\w*|anula\w*|ya no lo quiero|ya no la quiero|quita el apartado|borra el apartado)\b/.test(t)) { if (misAp.length === 1) return responder({ id: `can_${misAp[0].id}` }); return B(`Tienes ${misAp.length} apartados. ¿Cuál cancelo?\n${misAp.map((x) => `• *${x.id}*: ${x.lineas.map((l) => prodCfg(l.id)?.nombre).join(', ')}`).join('\n')}`, misAp.slice(0, 3).map((x) => [`can_${x.id}`, `Cancelar ${x.id}`])); }
      { const mios = !numPed && ANULA.test(t) && !/\b(cuenta|boletin|newsletter|suscripcion|correos?|cupon|codigo|puntos|cita|direccion|talla|sabor)\b/.test(t) ? E.pedidos.filter((x) => x.cliente.canal === canalAct && x.estado !== 'anulado' && Date.now() - x.ts < 45 * 864e5).slice(0, 4) : []; if (mios.length) return estadoDe(`${mios.map((x) => x.id).join(' y ')} anular`); }
      if (!numPed && /\b(que tengo pendiente|tengo algo pendiente|mis pedidos|que tengo apartado|lo que tengo apartado|tengo algo apartado)\b/.test(t) && !/\b(donde|como) (veo|ver|miro|estan|puedo ver|consulto)\b/.test(t) && !E.pedidos.some((x) => x.cliente.canal === canalAct)) return B(`No veo ningún pedido ni apartado hecho desde este número. Si compraste en la web con otro teléfono o correo, dime el número de pedido (empieza por *${C.prefijo}-*) y lo miro.`, [['m_cat', 'Ver productos']]); }
    if (s.delicado && /\b(compar\w*|vs|versus|frente a)\b/.test(t) && /\b(precio|kilo|kg|barat\w*|cuesta|tamano|grande|pequen\w*|\d+ ?(kg|g|gr))\b/.test(t)) { const nn = productosNombrados(corrige(norm(String(ent.texto || '').replace(/[,;+/]/g, ' y ')))); if (nn.length >= 2) { const o = [...nn].sort((x, y) => (porKg(x) ?? 999) - (porKg(y) ?? 999)); return B(`Solo en precio (qué te conviene tomar lo tiene que ver tu médico 🙏):\n${o.map((x) => `• ${x.nombre}: ${euro(x.precio)}${porKg(x) ? ` · ${eurKg(x)}` : ''}`).join('\n')}${porKg(o[0]) ? `\n\nPor kilo sale mejor *${o[0].nombre}*.` : ''}`, [['m_humano', 'Hablar con nosotros']]); } }
    if (!s.delicado && /\b(compar\w*|vs|versus|cual (me )?(conviene|es mejor|sale mejor|elijo|compro)|con cual me quedo)\b/.test(t)) { const nn = productosNombrados(corrige(norm(String(ent.texto || '').replace(/[,;+/]/g, ' y ')))); if (nn.length >= 2) return comparaVarios(nn, s); }
    { const m = String(ent.texto || '').match(/(\d{2,3}) ?(?:euros|eur|€|pavos)/i); if (m && /\b(regal\w*|presupuesto|tengo|gastar\w*|maximo|max|hasta|menos de|no mas de)\b/.test(t)) { s.tope = Number(m[1]); s.topeTs = Date.now(); guardar(); } } /* el presupuesto se recuerda aunque responda otra cosa (p. ej. la guía de regalos) */
    { const dm = !s.delicado && faq && !/\d{3,6}/.test(t) && t.match(/^(?:hola,? |buenas,? )?(?:tienes|teneis|tenes|tienen|hay|vendeis|os queda|os quedan) (.+?) y (.+)$/); /* «¿tienes creatina y cuánto es el envío?»: las dos cosas */
      if (dm && !mejorFaq(dm[1]) && mejorFaq(dm[2]) === faq) { const ct = dm[1].trim().split(/\s+/).length === 1 ? categoriaEnTexto(dm[1]) : null; /* solo «creatina» a secas: «proteína vegana» no puede salir como toda la categoría */ const lp = (porPalabra(dm[1]) || porClave(dm[1]) || (ct ? C.productos.filter((x) => x.cat === ct.id) : []) || []).filter((x) => !x.servicio && stock(x.id) > 0).slice(0, 3); if (lp.length) { const r = responderFaq(faq); recuerdaLista(s, lp); guardar(); return { ...r, texto: `${r.texto}\n\nY sí, de *${ct ? ct.nombre.toLowerCase() : dm[1]}* tengo:\n${lp.map(linea).join('\n')}` }; } } }
    if (faq && faq.prio && !numPed && !((s.ultimo === 'prod' || (s.ultimo === 'lista' && (s.lista || []).length === 1)) && prodCfg(s.prod) && !s.delicado && /\bcuanto\b/.test(t) && /\b(con (el |los )?(envio|gastos|portes)|precio final|todo junto|en total con)\b/.test(t))) return s.delicado && faq.consejo ? noRecomiendo() : responderFaq(faq);
    const dePedido = /\bpedido\b/.test(t) && /\b(cuando|sale|salio|salido|llega|llegado|estado|como va|confirm\w*|pague|pagado|buscad\w*|buscar\w*|numero|donde)\b/.test(t);
    if (numPed || queja || dePedido || /\b(mi pedido|donde esta mi pedido|como va (mi|el) pedido|seguimiento|cuando llega mi pedido|estado del pedido|que tengo pendiente|tengo algo pendiente|mis pedidos|mi apartado|que tengo apartado|lo que tengo apartado)\b/.test(t)) return estadoDe(`${ent.texto} ${t}`, queja);
    // 5) cortesía
    if (pal.length <= 6 && !/\?/.test(ent.texto) && !/\b(pero|aunque)\b|\by (una?|el|la|los|las|otr\w*|que|cuanto|cual|como|donde|cuando|si|me|le|tambien|para|de)\b/.test(t) && !/\b(anad\w*|carrito|cesta|dame|ponme|quiero|compro|llevo|pido|apart\w*)\b/.test(t) && /^(muchas gracias|gracias|vale|ok|okey|perfecto|genial|estupendo|de acuerdo|entendido|guay|adios|hasta luego|chao|nada mas)\b/.test(t) && !categoriaEnTexto(t) && !/\b(ensen\w*|muestra\w*|dame|ver|pasa\w*|apa?e?r?t\w*|reserv\w*|guarda\w*|pillo|compro|llevo|quiero|barat\w*|primer\w*|segund\w*|tercer\w*|ultim\w*|sabor|talla)\b/.test(t)) return B(/gracias/.test(t) ? '¡A ti! 🙌 Si necesitas algo más, aquí estoy.' : /adios|hasta luego|chao/.test(t) ? '¡Hasta pronto! 👋' : 'Perfecto 👍 ¿Te ayudo con algo más?');
    if (/\b(inutil|inutiles|idiota|idiotas|tonto|tontos|mierda|estafa|estafadores|verguenza|imbecil|imbeciles|payasos)\b/.test(t)) { aviso('humano', `Cliente molesto en el chat: «${ent.texto}»`); return B('Siento que estés molesto, de verdad. Cuéntame qué ha pasado y te ayudo a arreglarlo.', [['m_pedido', 'Mi pedido']]); }
    if (nomDado && s.apartado && !/\?/.test(ent.texto)) { aviso('humano', `Apartado ${s.apartado}: a nombre de ${nomDado}. «${ent.texto}»`); guardar(); return B(`Apuntado, a nombre de *${nomDado}* 👍 El pedido *${s.apartado}* te espera en tienda 48 h; si no se recoge en ese tiempo, las unidades vuelven a la venta.`); }
    { const ap = s.apartado && E.pedidos.find((x) => x.id === s.apartado && ['listo', 'pendiente'].includes(x.estado));
      const misAp = E.pedidos.filter((x) => x.cliente.canal === canalAct && x.envio === 'tienda' && x.origen === 'whatsapp' && ['listo', 'pendiente'].includes(x.estado));
      if (ap && /\b(hasta cuando|cuanto tiempo|cuantos dias|me lo guardais|me la guardais|lo guardais|la guardais|que pasa si no|y si no (vengo|voy|paso|lo recojo|la recojo)|no puedo ir|no llego)\b/.test(t)) { const hasta = new Date(ap.ts + 48 * 3600e3).toLocaleString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); if (/no puedo|no llego|que pasa si no|y si no/.test(t)) aviso('humano', `Apartado ${ap.id}: «${ent.texto}»`); return B(`Te lo guardamos *48 h*, hasta el ${hasta} (pedido *${ap.id}*). Si no puedes venir antes, dímelo y se lo anoto al equipo para que te lo mantengan; si no se recoge, las unidades vuelven a la tienda y no pagas nada.`, [['m_pedido', 'Mi pedido'], [`can_${ap.id}`, 'Cancelar el apartado']]); }
      if (misAp.length && /\b(cancela\w*|anula\w*|ya no lo quiero|ya no la quiero|no lo quiero|quita el apartado|borra el apartado)\b/.test(t)) { if (misAp.length === 1) return responder({ id: `can_${misAp[0].id}` }); return B(`Tienes ${misAp.length} apartados. ¿Cuál cancelo?\n${misAp.map((x) => `• *${x.id}*: ${x.lineas.map((l) => prodCfg(l.id)?.nombre).join(', ')}`).join('\n')}`, misAp.slice(0, 3).map((x) => [`can_${x.id}`, `Cancelar ${x.id}`])); }
      const sbC = saborEnTexto(t); if (ap && sbC && /\b(mejor|cambia\w*|en vez|en lugar|la otra|el otro|prefiero)\b/.test(t)) { const l0 = ap.lineas[0]; const pr = prodCfg(l0.id); const op = (pr?.variantes?.opciones || []).find((o) => norm(o).includes(sbC.n)); if (op) { l0.var = op; mover(`Apartado ${ap.id}: el cliente lo cambia a ${op}`); cambio(); return B(`Cambiado 👍 Tu apartado *${ap.id}* ahora es *${pr.nombre}* sabor *${op}*. Te lo guardamos igual, 48 h.`, [['m_pedido', 'Mi pedido']]); } } }
    if (s.apartado && /\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo|manana|pasado manana|la semana que viene)\b/.test(t) && /\b(paso|voy|recojo|ire|pasare|guardais|guardas|hasta cuando)\b/.test(t)) { aviso('humano', `Apartado ${s.apartado}: «${ent.texto}»`); return B(`Lo guardamos *48 h*. Le dejo anotado al equipo cuándo pasas (pedido *${s.apartado}*) para que te lo mantengan.`); }

    // 6) orientación con el peso (g de proteína al día)
    const kg = Number((t.match(/\b(\d{2,3}) ?(?:kg|kilos|kilo)\b/) || [])[1]) || 0;
    if (kg) { s.kg = kg; guardar(); }
    if (C.bot.proteinaKg && (kg || s.kg) && /\b(proteina|whey|caseina)\b/.test(t) && /\b(cuanta|cuanto|cuantos|necesito|tengo que tomar|al dia)\b/.test(t)) { const k = kg || s.kg; return B(`Como orientación general, entrenando fuerza se suele recomendar entre *1,6 y 2,2 g de proteína por kilo y día*: con ${k} kg, entre *${Math.round(k * 1.6)} y ${Math.round(k * 2.2)} g al día*, contando lo que ya comes.\nUn batido aporta unos 25 g: úsalo para completar lo que te falte, no para sustituir comidas. El tipo (whey, aislado o caseína) importa menos que llegar al total.`, [['c_proteinas', 'Ver proteínas'], ['m_humano', 'Plan a medida']].filter(([id]) => id === 'm_humano' || C.categorias.some((c) => `c_${c.id}` === id))); }

    // 7) preguntas frecuentes, producto, objetivo y categoría
    const quierePrecio = /\b(cuanto|precio|vale|cuesta|sale|apart\w*|reserv\w*|quiero|teneis|hay|queda|guarda\w*|stock)\b/.test(t);
    const p = ajustaTam(((x) => (x && x.servicio && !/\b(rutina\w*|plan|planes|entrenamiento|asesor\w*|dieta\w*|chechu)\b/.test(t) ? null : x))(buscarProducto(t)), t) || (/\b(apart\w*|aprt\w*|reserv\w*|guardame\w*)\b/.test(t) ? productosNombrados(t.replace(/\b\d{1,2} (botes?|unidades|uds)\b/g, ' ').replace(/\b(pues|apart\w*|aprt\w*|reserv\w*|guardame\w*|para recoger|en tienda|los|las|botes?|unidades)\b/g, ' ').replace(/\s+/g, ' ').trim())[0] || null : null);
    { const nm = (t.match(/\b(\d{1,2}|dos|tres|cuatro|cinco|seis) (botes?|unidades|uds|paquetes|cajas|de (la|el|esa|ese|esta|este|las|los))\b/) || [])[1]; const nc = Number({ dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 }[nm] || nm) || 0; const grande = Number((t.match(/\b(\d{2,6}) (botes?|unidades|uds|paquetes|cajas)\b/) || [])[1]) || 0;
      if (grande > 10 && (!(p || prodCfg(s.prod)) || grande <= stock((p || prodCfg(s.prod)).id)) && /\b(apart\w*|aprt\w*|reserv\w*|guardame\w*)\b/.test(t)) { aviso('humano', `Quiere apartar ${grande} unidades: «${String(ent.texto).slice(0, 80)}»`); return B(`Por este chat apartamos hasta *10 unidades* de un producto. Para ${grande}, el equipo te prepara un precio por cantidad y te confirma si hay stock: ya les he pasado tu mensaje.`, [['m_humano', 'Hablar con nosotros']]); } else if (grande > 10 && /\b(apart\w*|aprt\w*|reserv\w*|guardame\w*)\b/.test(t)) s.cant = grande; /* más de lo que hay: el apartado dice cuántas quedan y pregunta */ if (nc >= 1 && nc <= 50 && /\b(apart\w*|aprt\w*|reserv\w*|guardame\w*)\b/.test(t)) s.cant = nc; }
    { const mios = E.pedidos.filter((x) => x.cliente.canal === canalAct && x.envio === 'tienda' && ['listo', 'pendiente'].includes(x.estado));
      const linea2 = (x) => `• *${x.id}*: ${x.lineas.map((l) => `${l.cant} × ${nombreDe(l.id)}`).join(', ')} · ${euro(x.total)}`;
      { const m = t.match(/^(y )?(que sean|mejor|ponme|pon|cambialo a|cambia a) (\d{1,2}|dos|tres|cuatro|cinco|seis)( botes?| unidades)?/); const ult = mios.find((y) => y.id === s.apartado) || mios[0];
        if (m && ult && ult.lineas.length === 1) { const n = Number({ dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 }[m[3]] || m[3]); s.cant = n; s.prod = ult.lineas[0].id; guardar(); return B(`Para dejarlo en *${n}*, cancelo el apartado *${ult.id}* y te hago uno nuevo con ${n} × ${prodCfg(ult.lineas[0].id)?.nombre}. ¿Te parece?`, [[`can_${ult.id}`, '1) Cancelar el actual'], [`ap_${ult.lineas[0].id}`, `2) Apartar ${n}`]]); } }
      if (/\b(cuanto llevo|que llevo|lo que llevo|resum\w*|mis apartados|que tengo apartado|lo que tengo apartado)\b/.test(t)) return mios.length ? B(`Esto es lo que tienes apartado:\n${mios.map(linea2).join('\n')}\n\nEn total: *${euro(mios.reduce((a, x) => a + x.total, 0))}*. Te lo guardamos 48 h y pagas al recogerlo.`, mios.slice(0, 3).map((x) => [`can_${x.id}`, `Cancelar ${x.id}`])) : B('Ahora mismo no tienes nada apartado en la tienda. Si compras en la web, lo que llevas está en la bolsa (arriba a la derecha).', [['m_cat', 'Ver productos']]);
      if (/\b(quit\w*|cancel\w*|anul\w*|ya no (lo|la|las|los) quiero|no (lo|la|las|los) quiero)\b/.test(t) && !/\b(pedido online|envio|mrw)\b/.test(t)) {
        const nom = productosNombrados(t)[0] || buscarProducto(t); const pals = t.split(' ').filter((w) => w.length >= 5 && !/^(quita\w*|cancel\w*|anula\w*|quiero|apartado|apartados|pedido)$/.test(w));
        const porPal = mios.filter((y) => y.lineas.some((l) => pals.some((w) => norm(prodCfg(l.id)?.nombre || '').includes(w))));
        const x = nom && mios.find((y) => y.lineas.some((l) => l.id === nom.id)) || (porPal.length === 1 ? porPal[0] : null) || (mios.length === 1 ? mios[0] : null);
        if (x) return B(`¿Cancelo el apartado *${x.id}*? (${x.lineas.map((l) => `${l.cant} × ${nombreDe(l.id)}`).join(', ')})`, [[`can_${x.id}`, 'Sí, cancélalo'], ['m_pedido', 'No, déjalo']]);
        if (mios.length > 1) return B(`Tienes varios apartados. ¿Cuál cancelo?\n${mios.map(linea2).join('\n')}`, mios.slice(0, 3).map((y) => [`can_${y.id}`, `Cancelar ${y.id}`]));
        if (/\b(apartad\w*|reserva\w*)\b/.test(t) || nom) return B('Los apartados se guardan *48 h* y se cancelan desde este chat (dímelo o pulsa «Cancelar el apartado» en su mensaje). Ahora no veo nada apartado a tu nombre desde aquí. Si es un pedido de la web, dime su número (AJ-…) y te digo cómo anularlo; si lo llevas en la bolsa, quítalo con la papelera.', [['m_pedido', 'Mi pedido'], ['m_humano', 'Hablar con nosotros']]);
      }
    }
    const conComas = corrige(norm(String(ent.texto || '').replace(/[,;+/]/g, ' y ')));
    { const nn = productosNombrados(conComas); if (nn.length >= 2 && /\b(en total|el total|total\?|todo junto|cuanto (es|sale|seria|me sale|cuesta) (todo|en total|todo junto)|cuanto es|suma\w*)\b/.test(`${t}${/total\s*\?\s*$/i.test(String(ent.texto || '')) ? '?' : ''}`)) { const sub = nn.reduce((a, x) => a + x.precio, 0); const gratis = sub >= C.envio.gratisDesde; const reg = C.cuentas?.regaloDesde && sub >= C.cuentas.regaloDesde;
      return B(`Una unidad de cada:\n${nn.map((x) => `• ${x.nombre}: ${euro(x.precio)}${stock(x.id) > 0 ? '' : ' · *agotado ahora mismo*'}`).join('\n')}\n\nTotal: *${euro(sub)}*${gratis ? ' · *envío gratis*' : ` + ${euro(C.envio.coste)} de envío (gratis desde ${euro(C.envio.gratisDesde)})`}${reg ? `. Y con cuenta, *regalo* por llegar a ${euro(C.cuentas.regaloDesde)} 🎁` : ''}. Con un cupón, se descuenta en la bolsa.`, nn.slice(0, 3).map((x) => [`ver_${x.id}`, x.nombre.length > 24 ? `${x.nombre.slice(0, 22)}…` : x.nombre])); } }
    { const pp = p || prodCfg(s.prod); const o = pp && (pp.variantes?.opciones || []).filter((x) => new RegExp(`\\b${norm(x)}\\b`).test(t)).sort((a, b) => b.length - a.length)[0]; if (o) { s.sabor = { id: pp.id, var: o }; guardar(); if (s.pideCarro === pp.id && /^(web|app)/.test(canalAct)) { delete s.pideCarro; const cn = s.pideCant || s.cant || 1; delete s.pideCant; guardar(); return { accion: { carro: { id: pp.id, cant: cn, var: o } }, ...B(alCarroTxt(pp, cn, o)) }; } } }
    { const NUM = { una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 }; const mq = t.match(/^(?:no,? |vale,? |mejor,? )?(?:mejor|que sean|que sea|pon|ponme|ponlo a|cambialo a|cambia a|deja(?:lo)? en|solo|al final)\s+(\d{1,2}|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\b/); /* «mejor 2» justo después de apartar: se cambia la cantidad */
      const apq = mq && s.apartado && E.pedidos.find((x) => x.id === s.apartado && x.cliente.canal === canalAct && x.envio === 'tienda' && ['listo', 'pendiente'].includes(x.estado));
      if (apq && apq.lineas.length === 1) { const n = Number(mq[1]) || NUM[mq[1]]; const l0 = apq.lineas[0]; if (n >= 1 && n !== l0.cant) { responder({ id: `can_${apq.id}` }); s.cant = n; if (l0.var) s.sabor = { id: l0.id, var: l0.var }; const r = responder({ id: `ap_${l0.id}` }); return { ...r, texto: `Cambiado a ${n} 👍\n${r.texto}` }; } } }
    if (/\b(hasta el (lunes|martes|miercoles|jueves|viernes|sabado|domingo)|hasta el finde|hasta el fin de semana|la semana que viene|dentro de \w+ dias|el mes que viene)\b/.test(t)) s.apartaTarde = true; else if (s.apartaTarde && !s.apartar && !/\b(apart|guard|reserv)/.test(t)) delete s.apartaTarde;
    const aparta = !/\b(datos|informacion|contrasena|privacidad|politica|cancel\w*|anul\w*|quit\w*)\b/.test(t) && /\b(apart\w*|aprt\w*|apatr\w*|apa?e?r?t[ae]m\w*|apar\w*ame\w*|reserv\w*|guardame\w*|guardadme|reservadme|apartadme|me (lo|la|los|las) guarda(s|is)|guardarmel[oa]s?|guardais (el|la|uno|una|lo)\b|paso a por|me lo quedo|me la quedo|lo quiero en tienda|la quiero en tienda|lo recojo|la recojo|lo recogo|paso a recogerlo|paso a recogerla)\b/.test(t);
    const previo = prodCfg(s.prod);
    { // con un producto ya elegido: «¿es buena?», «¿cuánto es con el envío?»; y con una lista: «¿cuál está agotado?»
      const enProd = previo && (s.ultimo === 'prod' || (s.ultimo === 'lista' && (s.lista || []).length === 1)) && !s.delicado && !buscarProducto(t); /* una lista de uno se enseña como ficha */
      if (enProd && /^(y )?(es|esta|son) (muy )?(buen[ao]s?|recomendable)$|^(y )?que tal (es|esta|va|sale)$|^(y )?merece la pena$|^(me )?l[ao] recomiendas$|^(y )?es de calidad$/.test(t)) return { accion: { mira: previo.id }, ...B(`De *${previo.nombre}* te cuento lo que pone en su ficha, sin adornos: ${previo.detalle ? String(previo.detalle).slice(0, 320) : 'no tengo más descripción que la de la web.'}\n\nSi me dices para qué lo quieres (ganar músculo, definir, rendir más…), te digo si te encaja o si hay otra opción mejor para ti.`, [[`ver_${previo.id}`, 'Ver la ficha']]) };
      if (enProd && /\bcuanto\b/.test(t) && /\b(con (el |los )?(envio|gastos|portes)|precio final|todo junto|en total con)\b/.test(t)) { const g = previo.precio >= C.envio.gratisDesde ? 0 : C.envio.coste; return B(`*${previo.nombre}*: ${euro(previo.precio)}${g ? ` + ${euro(g)} de envío = *${euro(previo.precio + g)}*. El envío es gratis desde ${euro(C.envio.gratisDesde)}` : ` y el envío te sale *gratis* (pasa de ${euro(C.envio.gratisDesde)}): *${euro(previo.precio)}* en total`}${C.tiendaFisica ? '. Si lo recoges en la tienda, no hay gastos' : ''}.`); }
      if (enProd && /\b(mas|otro|otra) (grande|grandes|pequen[oa]s?|chic[oa]s?|tamano|formato)\b|\b(otro|otra|mas) (tamano|formato)s?\b|\bde mas (kilos|gramos|cantidad)\b|\bmenos cantidad\b/.test(t)) { // «¿hay una más grande / más pequeña?» del producto elegido
        const g0 = medida(previo)?.g; const raiz = (x) => norm(x.nombre).replace(/\b\d+([.,]\d+)? ?(kg|kilos?|g|gr|gramos|ml|l|caps|capsulas|tabs|uds)\b/g, ' ').replace(/[^a-z ]/g, ' ').split(' ').filter((w) => w.length >= 3).slice(0, 3).join(' ');
        const fam = C.productos.filter((x) => x.id !== previo.id && !x.servicio && x.cat === previo.cat && (x.marca || '') === (previo.marca || '') && raiz(x) === raiz(previo) && medida(x)?.g && stock(x.id) > 0);
        const peq = /\b(pequen|chic|menos)\w*/.test(t); const l2 = g0 ? fam.filter((x) => (peq ? medida(x).g < g0 : medida(x).g > g0)) : fam;
        if (l2.length) { return B(`Sí, de *${previo.nombre}* hay ${peq ? 'formato más pequeño' : 'formato más grande'}:\n${l2.map(linea).join('\n')}`); }
        return B(`De *${previo.nombre}* ahora mismo solo tenemos ${fam.length ? `${peq ? 'formatos más grandes' : 'formatos más pequeños'} que ese` : 'ese formato'}${fam.length ? `:\n${fam.map(linea).join('\n')}` : '.'}${fam.length ? '' : ' Si buscas otra cantidad, dime cuál y miro otras marcas.'}`);
      }
      const ls = (s.lista || []).map(prodCfg).filter(Boolean);
      if (ls.length >= 2 && /\b(cual(es)?|alguno|alguna|algun[oa]s?|hay algun[oa]?) (de (estos|esos|ellos|ellas) )?(esta|estan|hay|queda|quedan)?( )?(agotad\w*|sin stock|sin existencias)\b|\bcual(es)? no (hay|teneis|queda)\b/.test(t)) { const ag = ls.filter((x) => !x.servicio && stock(x.id) <= 0); return B(ag.length ? `De los que te he enseñado, ahora ${ag.length === 1 ? 'está agotado' : 'están agotados'}: ${ag.map((x) => `*${x.nombre}*`).join(', ')}. Si quieres, te aviso cuando ${ag.length === 1 ? 'vuelva' : 'vuelvan'}.` : 'De los que te he enseñado, ahora mismo *no hay ninguno agotado*: todos tienen stock.', ag.length === 1 ? [[`esp_${ag[0].id}`, 'Avísame cuando llegue']] : []); }
    }
    { // «¿cuánto cuestan 2 botes de X?» y después «¿y 3?»: la cuenta hecha, con el envío
      const NUM = { dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 }; const mq = t.match(/\b(\d{1,2}|dos|tres|cuatro|cinco|seis) (?:botes?|unidades|uds|cajas?|paquetes?|packs?|tarros?)\b/);
      const sq = s.cantTs && Date.now() - s.cantTs < 6e5 && t.match(/^(?:y )?(?:si son |si fueran |con |por )?(\d{1,2}|dos|tres|cuatro|cinco|seis)$/);
      if ((mq && /\b(cuanto|cuestan?|valen?|precio|sale|salen|total|serian?|son|es)\b/.test(t)) || sq) {
        const n = Number(NUM[(mq || sq)[1]] || (mq || sq)[1]); const uno = sq ? null : buscarProducto(t); const l0 = sq || uno ? null : (porPalabra(t) || porClave(t));
        const varios = (l0 || []).filter((x) => !x.servicio && stock(x.id) > 0 && (/\bpack\b/.test(t) || !/^pack/i.test(x.nombre)));
        if (!uno && !sq && varios.length > 1 && n >= 2 && n <= 50) { recuerdaLista(s, varios.slice(0, 4)); s.cantTs = Date.now(); guardar(); return B(`Tengo varios que encajan. Con ${n} unidades saldría así:\n${varios.slice(0, 4).map((x) => `• ${n} × *${x.nombre}* = *${euro(x.precio * n)}*`).join('\n')}\n\nDime cuál y te lo preparo. El envío es gratis desde ${euro(C.envio.gratisDesde)}.`); }
        const px = sq ? prodCfg(s.prod) : (uno || varios[0] || prodCfg(s.prod));
        if (px && !px.servicio && n >= 2 && n <= 50) {
          const hay = stock(px.id); const tot = Math.round(px.precio * n * 100) / 100; s.prod = px.id; s.ultimo = 'prod'; s.cantTs = Date.now(); guardar();
          if (hay < n) return B(`De *${px.nombre}* ${hay > 0 ? `ahora quedan ${hay} ${hay === 1 ? 'unidad' : 'unidades'}` : 'no queda stock ahora mismo'} 😕 ${hay > 0 ? `Con ${hay} serían ${euro(px.precio * hay)}.` : ''}`, hay > 0 ? [] : [[`esp_${px.id}`, 'Avísame cuando llegue']]);
          return { accion: { mira: px.id }, ...B(`${n} × *${px.nombre}* = *${euro(tot)}* (${euro(px.precio)} cada uno). ${tot >= C.envio.gratisDesde ? 'El envío te sale *gratis*' : `Envío a domicilio: ${euro(C.envio.coste)} (total ${euro(tot + C.envio.coste)}); gratis desde ${euro(C.envio.gratisDesde)}`}${C.tiendaFisica ? ', y recoger en tienda es gratis' : ''}.`) };
        }
      }
    }
    if (aparta && C.tiendaFisica && !s.delicado) { // varios productos a la vez, cada uno con su cantidad
      const NUM = { una: 1, un: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 };
      const trozos = norm(String(ent.texto || '').replace(/[,;+]/g, ' y ')).replace(/\s+/g, ' ').split(/ (?:y|tambien|ademas) /).map((x) => x.trim()).filter(Boolean);
      const items = []; for (const tr of trozos) { const q = (tr.match(/\b(\d{1,2}|una|un|uno|dos|tres|cuatro|cinco|seis)\b/) || [])[1]; const limpio = corrige(tr.replace(/\b(pues|apart\w*|aprt\w*|reserv\w*|guardame\w*|para recoger|en tienda|botes?|unidades|uds|\d{1,2}|una|un|uno|dos|tres|cuatro|cinco|seis|me|de|la|el|las|los)\b/g, ' ').replace(/\s+/g, ' ').trim()); const pr = limpio && ajustaTam(productosNombrados(limpio)[0] || buscarProducto(limpio), tr); if (pr && !pr.servicio && !items.some((x) => x.p.id === pr.id)) items.push({ p: pr, n: Math.min(10, Number(NUM[q] || q) || 1) }); }
      if (items.length >= 2) {
        const falta = items.filter((x) => stock(x.p.id) < x.n); if (falta.length) return B(`De ${falta.map((x) => `*${x.p.nombre}*`).join(' y ')} no hay tantas unidades (${falta.map((x) => `quedan ${stock(x.p.id)}`).join(', ')}). Dime cuántas quieres y te lo aparto.`, [['m_humano', 'Hablar con nosotros']]);
        const ped = crearPedido({ origen: 'whatsapp', cliente: yo, lineas: items.map((x) => ({ id: x.p.id, cant: x.n, precio: x.p.precio })), envio: 'tienda', pago: 'tienda' });
        if (ped) { s.apartado = ped.id; delete s.cant; guardar(); return B(`✅ *Apartado* · pedido *${ped.id}*\n${ped.lineas.map((l) => `${l.cant} × ${prodCfg(l.id).nombre}`).join('\n')}\nTotal: ${euro(ped.total)}. Te lo guardamos 48 h y pagas al recogerlo.\n📍 ${C.direccion}`, [['m_pedido', 'Mi pedido'], [`can_${ped.id}`, 'Cancelar el apartado']]); }
      }
    }
    // «2 botes de whey de chocolate, ¿los apartas?»: si nombra otro tipo de producto que el que se estaba viendo, se pregunta
    { const tipoTxt = (t.match(/\b(whey|isolate|creatina|proteina|gainer|preentreno|barrita\w*|bcaa|glutamina|omega|colageno|cafeina|vitamina\w*|shaker)\b/) || [])[1];
      if (!p && previo && aparta && tipoTxt && !norm(`${previo.nombre} ${previo.cat}`).includes(tipoTxt.replace(/s$/, '').replace(/^barrita.*/, 'barrita').slice(0, 6))) { const c = C.productos.filter((x) => !x.servicio && stock(x.id) > 0 && norm(x.nombre).includes(tipoTxt.slice(0, 6))).slice(0, 3);
        return B(`¿Cuál quieres que te aparte? Antes hablábamos de *${previo.nombre}*${c.length ? `; de ${tipoTxt} tengo:\n${c.map(linea).join('\n')}` : ''}`, c.map((x) => [`ap_${x.id}`, `Apartar ${x.nombre.length > 20 ? `${x.nombre.slice(0, 18)}…` : x.nombre}`])); } }
    if (!p && previo && aparta && C.tiendaFisica && !s.delicado) return pal.length <= 6 || /\b(la|lo|las|los|me la|me lo) (apart\w*|aprt\w*|guard\w*|reserv\w*|quedo)\b|\b(apart|aprt|guard|reserv)\w*(la|lo|las|los|melo|mela)\b/.test(t) ? responder({ id: `ap_${previo.id}` }) : B(`¿Te aparto *${previo.nombre}*${(s.cant || 1) > 1 ? ` (${s.cant} unidades)` : ''}? Si es otro, dime el nombre exacto.`, [[`ap_${previo.id}`, 'Sí, apártamelo'], ['m_cat', 'No, es otro']]);
    { const pa = p || (tipoDuda(t) === 'alerg' ? productosNombrados(t)[0] : null); if (pa && tipoDuda(t) === 'alerg' && !s.delicado) { const x = dudaProducto('alerg', pa, t); if (x) return x; } } // «¿la HydroBeef es sin lactosa?»: la de ese producto, no la lista general
    if (!p && !s.delicado && /\b(sin lactosa|sin leche|sin lacteos|vegan\w*)\b/.test(t) && /\b(solo una|dime una|una sola|una de verdad|cual me recomiendas|recomiendame una)\b/.test(t)) {
      const veg = /vegan/.test(t); const c = C.productos.filter((x) => x.cat === 'proteinas' && stock(x.id) > 0 && (veg ? tipoDe(x).vegan : tipoDe(x).beef || tipoDe(x).vegan)).sort((a, b) => (porKg(a) ?? 999) - (porKg(b) ?? 999));
      if (c.length) { s.prod = c[0].id; guardar(); return B(`Te diría *${c[0].nombre}* (${euro(c[0].precio)}${porKg(c[0]) ? ` · ${eurKg(c[0])}` : ''}): ${tipoDe(c[0]).beef ? 'es de vacuno, sin leche ni lactosa' : 'es vegetal, sin lácteos'}. Revisa siempre la etiqueta por las trazas.`, [[`ver_${c[0].id}`, 'Ver la ficha'], [`pq_${c[0].id}`, 'Más dudas de este']]); }
    }
    if (/\b(en oferta|ofertas|rebajad\w*|rebajas)\b/.test(t) && (categoriaEnTexto(t) || marcaEnTexto(t))) { const r = busquedaFiltrada(t, s); if (r) return r; }
    if (/\b(gainers?|ganador\w*)\b/.test(t) && /\b(definir|definicion|perder (peso|grasa)|adelgaz\w*|quemar|bajar (peso|grasa))\b/.test(t) && !s.delicado) return B('Para definir *no*: un gainer es justo lo contrario, aporta muchas calorías (sobre todo hidratos) para subir de peso. Para perder grasa lo que ayuda es una proteína aislada, que sacia con pocas calorías, y un déficit en la dieta.', [['c_proteinas', 'Ver proteínas']]);
    if (/\b(gainers?|ganador\w*)\b/.test(t) && /\b(engorda\w*|calorias|sirve|que es|merece|vale la pena|hace falta|necesito)\b/.test(t) && !s.delicado) { // «¿y el gainer?, ¿engorda mucho?»
      const g = C.productos.filter((x) => x.cat === 'gainers' && stock(x.id) > 0).sort((a, b) => (porKg(a) ?? 999) - (porKg(b) ?? 999)).slice(0, 3);
      s.lista = g.map((x) => x.id); s.ultimo = 'lista'; s.listaTs = Date.now(); guardar();
      return B(`Un *gainer* es un batido con muchas calorías (sobre todo hidratos + algo de proteína): sí, *sirve para subir de peso*, que es justo para lo que está. Es útil si te cuesta comer lo suficiente; si quieres ganar músculo sin coger grasa y ya comes bien, te basta con una proteína.${g.length ? `\n\nLos que tenemos:\n${g.map((x) => `• *${x.nombre}*: ${euro(x.precio)}${eurKg(x) ? ` · ${eurKg(x)}` : ''}`).join('\n')}` : ''}`, [['c_gainers', 'Ver gainers'], ['c_proteinas', 'Mejor una proteína']].filter(([id]) => C.categorias.some((c) => `c_${c.id}` === id)));
    }
    { const nombrados = productosNombrados(t); // «compara la Premium Whey con la Premium Isolate», «whey magnum vs iso american»
      if (nombrados.length >= 2 && (tipoDuda(t) === 'comp' || /\b(cual|que) (es )?(mejor|me conviene|me recomiendas|me quedo|elijo|compro)\b|\bvs\b|\bo (el|la)\b|\bdiferencia\w*\b/.test(t))) return comparaVarios(nombrados, s);
      const nuevo = nombrados.find((x) => !(s.cmp || []).includes(x.id));
      if (!nuevo) { const r = sobreComparacion(t, s); if (r) return r; } }
    { const td = tipoDuda(t); const busca = /\b(teneis|tienes|tienen|hay|busco|buscaba|algun\w*|algo|recomienda\w*|me recomiendas|cual me|que me|que tomo|que puedo tomar)\b/.test(t);
      const ctx = s.ultimo === 'prod' && previo ? previo : null;
      const GEN = new Set(['proteina', 'proteinas', 'creatina', 'whey', 'nutrition', 'premium', 'sabor', 'sabores', 'vitamina', 'vitaminas', 'capsulas', 'polvo', 'protein']);
      const fuerte = (x) => x && norm(x.nombre).split(' ').some((w) => w.length >= 4 && !GEN.has(w) && !/^\d/.test(w) && new RegExp(`\\b${w}`).test(t) && !(ctx && norm(ctx.nombre).split(' ').includes(w)));
      const otroN = td === 'comp' && ctx && !p ? (() => { const n = t.match(/\bcon (?:el|la|los|las) de (\d+[.,]?\d*)/); return n ? C.productos.find((x) => x.id !== ctx.id && x.cat === ctx.cat && (x.marca || '') === (ctx.marca || '') && norm(x.nombre).includes(n[1])) : null; })() : null;
      const mk = td === 'comp' && ctx && !otroN ? marcaEnTexto(t) : null; const parec = (x) => norm(x.nombre).split(' ').filter((w) => w.length >= 4 && norm(ctx.nombre).split(' ').includes(w)).length; const otroM = mk && mk !== ctx.marca ? C.productos.filter((x) => x.marca === mk && x.cat === ctx.cat && x.id !== ctx.id && stock(x.id) > 0).sort((a, b) => parec(b) - parec(a))[0] : null;
      if (otroM && !(p && fuerte(p))) { s.listaCmp = [otroM.id]; guardar(); const x = dudaProducto('comp', ctx, '__lista'); if (x) return x; }
      if (otroN) { s.listaCmp = [otroN.id]; guardar(); const x = dudaProducto('comp', ctx, '__lista'); if (x) return x; }
      if (td === 'comp' && ctx && p && p.id !== ctx.id && (fuerte(p) || /\bcon (el|la|los|las)\b/.test(t))) { s.listaCmp = [p.id]; guardar(); const x = dudaProducto('comp', ctx, '__lista'); if (x) return x; }
      const pd = p && !busca && (!ctx || p.id === ctx.id || fuerte(p)) ? p : (ctx && !busca && (!p || !fuerte(p)) && (!catNombrada(t) || catNombrada(t).id === ctx.cat) && (td !== 'obj' || /\b(sirve|sirven|vale|valen|va bien|bueno|buena|ayuda|recomendable|engorda\w*|esto|este|esta|eso|lo|la)\b/.test(t)) ? ctx : null);
      if (p && !td && saborEnTexto(t) && p.variantes?.opciones?.length > 1 && /\b(teneis|tienes|tienen|hay|queda|quedan|stock|viene|lo hay|la hay)\b/.test(t) && !norm(p.nombre).includes(norm(saborEnTexto(t).txt))) { // «¿la X de vainilla la tenéis?»: se mira el sabor, no solo el producto
        const sb = saborEnTexto(t).txt; const okL = p.variantes.opciones.filter((o) => palabra(norm(o)).test(t)); const ok = okL.length ? okL.join(' y ') : p.variantes.opciones.find((o) => norm(o).includes(norm(sb)) || norm(sb).includes(norm(o)));
        s.prod = p.id; s.cat = p.cat; s.ultimo = 'prod'; guardar(); const st = stock(p.id);
        return { accion: { mira: p.id }, ...B(ok ? `Sí 👍 *${p.nombre}* (${euro(p.precio)}) viene en sabor *${ok}*${st > 0 ? ' y ahora mismo hay stock' : ', pero ahora mismo está agotado'}. El sabor se elige en la ficha, antes de añadirlo a la bolsa.` : `*${p.nombre}* no viene en ${sb}. Sus sabores son: ${p.variantes.opciones.join(', ')}.`, botonesDuda(p, 'sab')) }; }
      if (ctx && !td && !busca && (!p || !fuerte(p)) && /\b(sabe|sabor|saben|viene|tiene|esta|lo hay|la hay)\b/.test(t) && saborEnTexto(t) && ctx.variantes?.opciones?.length) { // «¿sabe a fresa?» con un producto abierto
        const sb = saborEnTexto(t).txt; const okL = ctx.variantes.opciones.filter((o) => palabra(norm(o)).test(t)); const ok = okL.length ? okL.join(' y ') : ctx.variantes.opciones.find((o) => norm(o).includes(norm(sb)) || norm(sb).includes(norm(o)));
        return { accion: { mira: ctx.id }, ...B(ok ? `Sí 👍 *${ctx.nombre}* lo tienes en sabor *${ok}*.` : `*${ctx.nombre}* no viene en ${sb}. Sus sabores son: ${ctx.variantes.opciones.join(', ')}.`, botonesDuda(ctx, 'sab')) }; }
      if (td && pd && (!s.delicado || td !== 'obj') && !(td === 'alerg' && faq?.gana && !p && !/\b(este|esta|esto|el|la|lo)\b/.test(t))) { const x = dudaProducto(td, pd, t); if (x) return x; }
      if (/\b(cual|cuales)\b/.test(t) && /\b(menos lactosa|poca lactosa)\b/.test(t) && !p) { guardar(); return B('De las de suero, la *ISO (aislado, Isolate)* es la que menos lactosa lleva; la *Whey (concentrado)* lleva algo. Si eres intolerante, mejor una ISO o una proteína vegetal, y mira siempre los alérgenos de la ficha. Si me dices cuál, te la enseño.'); } /* «¿cuál tiene menos lactosa?» tras comparar tipos */
      if (td && td !== 'obj' && !busca && !pd && !p && !s.delicado && s.ultimo === 'lista' && s.lista?.length && Date.now() - (s.listaTs || 0) < 30 * 60e3 && !categoriaEnTexto(t)) { // «¿y cómo se toma?», «compáralos» justo después de una lista
        const l = s.lista.map(prodCfg).filter((x) => x && !x.servicio).slice(0, 3);
        if (l.length) { const lista = s.lista; if (td === 'comp' && l.length >= 2) { s.listaCmp = l.slice(1).map((x) => x.id); const x = dudaProducto('comp', l[0], '__lista'); s.lista = lista; s.ultimo = 'lista'; guardar(); if (x) return x; } else { const el = eligeDe(s.lista.map(prodCfg).filter((y) => y && !y.servicio), t); const x = dudaProducto(td, el || l[0], t); if (x) return el ? x : { ...x, texto: `Te lo digo del primero de la lista:\n${x.texto}` }; } } } }
    if (faq && (faq.gana || !p || !quierePrecio)) return s.delicado && faq.consejo ? noRecomiendo() : responderFaq(faq);
    if (/\b(hablar con|una persona|alguien|dependiente|humano|asesor)\b/.test(t)) return B(`Claro. Para hablar con una persona de la tienda, ${C.telefono ? `llama al *${C.telefono}*` : ''}${C.telefono && C.email ? ' o ' : ''}${C.email ? `escribe a *${C.email}*` : ''}${C.horarioTexto ? ` (${C.horarioTexto})` : ''}.`, ejemplosChat(t));
    if (s.delicado && s.delicadoTs && Date.now() - s.delicadoTs > 30 * 60e3) { delete s.delicado; delete s.delicadoTs; delete s.avisoDelicado; }
    const deRopa = /\b(ropa|camiset\w*|sudader\w*|tallas?|algodon|tejido|shaker\w*|botell\w*|toallas?|pantalon\w*|mallas?|leggings?|guantes|cinturon\w*|mochila\w*|gorras?)\b/.test(t) || p?.cat === 'ropa';
    if (s.delicado && p && !deRopa && !objetivoEnTexto(t) && !/\b(recomienda\w*|que tomo|que me tomo|me sirve|me va bien|es bueno|puedo tomar)\b/.test(t)) { s.prod = p.id; guardar(); const f = ficha(p); return { ...f, texto: `${f.texto}\n\nℹ️ Por lo que me contaste antes, consúltalo con tu médico antes de tomarlo.` }; }
    if (s.delicado === 'alergia' && tipoDuda(t) === 'alerg' && (p || previo)) { const x = dudaProducto('alerg', p || previo, t); if (x) return x; } // con alergias, lo que dice la etiqueta sí se cuenta (con cautela)
    const soloCompra = /\b(cuanto (cuesta|vale|sale|cuestan|valen)|precio\w*|teneis|tienes|hay)\b/.test(t) && !/\b(recomiend\w*|recomendais|me va bien|me conviene|puedo tomar|me sirve|dosis|cuanto tomo|me la tomo|me lo tomo|gramos al dia)\b/.test(t) && !/\b(para|pa)\b/.test(t);
    if (s.delicado && !deRopa && !soloCompra && (p || /\b(recomiend\w*|recomendais|que (me )?tomo|que me va|me sirve|me conviene)\b/.test(t) || objetivoEnTexto(t) || categoriaEnTexto(t) || (C.bot.dietas || []).some((d) => d.claves.some((k) => casa(k, t))))) return noRecomiendo();
    // «¿qué es…?», «¿para qué sirve…?», «¿gainer o proteína?»: se explica antes de enseñar precios
    const cats = C.categorias.filter((c) => c.explica && [c.nombre, ...(c.claves || [])].some((k) => palabra(k).test(t)));
    if (cats.length && (/\b(que es|que son|para que|sirve|sirven|que hace|que hacen|diferencia|cual es mejor|que es mejor|mejor|eso de)\b/.test(t) || (cats.length >= 2 && / (o|vs|u) /.test(` ${t} `)))) { s.cat = cats[0].id; guardar(); return B(`${cats.slice(0, 3).map((c) => `*${c.nombre}*: ${c.explica}`).join('\n\n')}\n\nSi me cuentas tu objetivo y cómo entrenas, te digo cuál te encaja.`, cats.slice(0, 2).map((c) => [`c_${c.id}`, `Ver ${c.nombre.toLowerCase()}`])); }
    { const r = variasCosas(t, s); if (r) return r; }
    // dietas y alergias: solo se enseña lo que encaja; si no hay, se dice
    const dieta = (C.bot.dietas || []).find((d) => d.claves.some((k) => casa(k, t))) || (!p && categoriaEnTexto(t) && !/\b(sabor\w*|me llevo|lo compro|me lo llevo|me quedo|pillo|precio|cuesta|cuanto vale|tamano|formato|kilos?|ingredientes|azucar|edulcorante)\b/.test(t) && (C.bot.dietas || []).find((d) => d.id === s.dieta)); // «¿y la isolate tiene sabores?» es otra pregunta, no repetir la lista de la dieta
    if (dieta && (!p || !quierePrecio)) {
      s.dieta = dieta.id; guardar();
      const re = new RegExp(dieta.busca); const cat = categoriaEnTexto(t);
      const sinLeche = /\b(no sea (de )?(proteina de )?leche|sin leche|sin lacteos|nada de leche|no (tomo|quiero) leche|no lacteos)\b/.test(t);
      const l = C.productos.filter((x) => re.test(norm(x.nombre)) && stock(x.id) > 0 && (!cat || x.cat === cat.id) && (!sinLeche || !tipoDe(x).leche)).sort((a, b) => a.precio - b.precio).slice(0, 5);
      if (!l.length && cat && !dieta.claves.some((k) => casa(k, t))) return B(`En *${cat.nombre.toLowerCase()}* no tengo nada marcado como ${dieta.nombre}. Esto es lo que hay; revisa los ingredientes en la ficha o pregúntanos antes de comprar:\n${C.productos.filter((x) => x.cat === cat.id && stock(x.id) > 0).slice(0, 6).map(linea).join('\n')}`, [[`web_${cat.id}`, 'Verlos en la web'], ['m_humano', 'Hablar con nosotros']]);
      if (!l.length) { aviso('humano', `Busca producto ${dieta.nombre} y no hay en el catálogo: «${ent.texto}»`); return B(`${dieta.sin}`, [['m_humano', 'Hablar con nosotros']]); }
      if (l.length && s.dietaVista !== dieta.id && /\bproteina\w*\b/.test(t) && !l.some((x) => /\b(prote\w*|whey|iso\w*|guisante|soja)\b/.test(norm(x.nombre)))) return B(`Proteína ${dieta.id === 'vegano' ? 'vegana' : dieta.nombre} en polvo no tenemos ahora mismo 😕 Lo único marcado como *${dieta.nombre}* es:\n${l.slice(0, 5).map((x) => `• *${x.nombre}*: ${euro(x.precio)}`).join('\n')}\nNo es una proteína en polvo: mira en su ficha qué lleva, o pregúntanos.`, [['m_humano', 'Hablar con nosotros']], (s.dietaVista = dieta.id, l.length === 1 ? (s.prod = l[0].id, s.ultimo = 'prod') : recuerdaLista(s, l), guardar())); /* «¿tienes proteína vegana?» y solo hay aminoácidos */
      if (s.dietaVista === dieta.id && /\b(mas|otra|otras|otro|otros|alguna mas|alguno mas|algo mas)\b/.test(t)) return B(`Ahora mismo eso es todo lo que tenemos marcado como *${dieta.nombre}* (${l.length === 1 ? `solo *${l[0].nombre}*` : `${l.length} productos`}). Si quieres, el equipo te avisa cuando entre algo nuevo.`, [['m_humano', 'Avisadme']]);
      s.dietaVista = dieta.id; guardar();
      return B(`${dieta.texto}\n\n${l.map(linea).join('\n')}\n\nSi dudas de un ingrediente, mira la etiqueta en la ficha o pregúntanos.`, [['m_humano', 'Hablar con nosotros']]);
    }
    const cant = Number((t.match(/\b(\d{1,2}) (?:unidades|uds?|botes|cajas|de )?/) || [])[1]) || 1;
    // «me llevo dos», «añade 3 al carrito», «ponme dos crealuxe en el carrito»: esa cantidad, no una (antes «añade dos» metía una sin decirlo)
    let otraCosa = false; { const NUM = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 }; const N = `(\\d{1,2}|${Object.keys(NUM).join('|')})`;
      const mv = t.match(new RegExp(`^(?:(?:vale|ok|pues|venga|y|si|perfecto|entonces) )*(?:me llevo|quiero|quiero llevarme|dame|pon(?:me)?|anade(?:me)?|anadir|mete(?:me)?|echa(?:me)?|compro)(?: (?:al|en el) (?:carrito|carro))? ${N}\\b(?! ?(?:g|gr|kg|kilos?|gramos|ml|euros?|caps|capsulas|proteinas?|creatinas?)\\b)(.*)$`)); const resto = mv ? mv[2].replace(/\b(unidades|botes?|uds?|mas|por favor|porfa|gracias|de (esos|esas|estos|estas|ese|esa|este|esta)|(en|al|a) (el |la |mi )?(carrito|carro|cesta|bolsa))\b/g, '').trim() : ''; const alCarro = /\b(carrito|carro|cesta|bolsa)\b/.test(t); const nombrado = mv && resto.length > 3 && alCarro ? (() => { const l = buscaTienda(resto, C.productos.filter((y) => !y.oculto)).l; return l.length === 1 ? l[0] : null; })() : null; const x = mv && (p || nombrado || (hablaDeUno(s) && !resto ? previo : null)); otraCosa = !!mv && !x && resto.length > 3; /* «añade dos camisetas» tras hablar de otra cosa: nunca se añade lo de antes */
      if (x && !x.servicio && !s.delicado && /^(web|app)/.test(canalAct) && (!p || alCarro) && stock(x.id) > 0) { const n = Number(mv[1]) || NUM[mv[1]]; const hay = stock(x.id); s.prod = x.id; s.cat = x.cat; s.ultimo = 'prod'; s.cant = Math.max(1, Math.min(n, hay)); guardar(); const op = x.variantes && (x.variantes.opciones || []).find((o) => palabra(norm(o)).test(t)); const v = op || (s.sabor?.id === x.id ? s.sabor.var : ''); const poco = n > hay ? `Solo quedan *${hay}*, así que te pongo ${hay}. ` : '';
        if (x.variantes && !v) { s.pideCarro = x.id; s.pideCant = s.cant; guardar(); return B(`${poco}¿En qué ${x.variantes.nombre.toLowerCase()} ${s.cant > 1 ? 'los quieres' : 'lo quieres'}? ${x.variantes.opciones.join(', ')}. Dímelo y lo añado.`); }
        const c2 = s.cant; s.cant = 1; guardar(); return { accion: { carro: { id: x.id, cant: c2, var: v } }, ...B(`${poco}${alCarroTxt(x, c2, v)}`) }; } }
    const pideVar = /\b(sabor|sabores|talla|tallas|formato|formatos|tamano|tamanos|colores)\b/.test(t);
    if (pideVar && !p && !previo && s.lista?.length) { const l = s.lista.map(prodCfg).filter(Boolean); return B(l.map((x) => `*${x.nombre}*: ${x.variantes ? x.variantes.opciones.join(', ') : 'un solo formato'}`).join('\n') + '\n\nDime cuál quieres y en qué sabor.'); }
    if (p && !p.variantes) { const tras = (t.match(/\bsabor(?:es)? (?:a |de )?(.+)$/) || [])[1] || ''; const donde = norm(`${p.nombre} ${p.descripcion || ''}`); const faltan = tras.split(/\s+/).filter((w) => w.length >= 4 && !PALABRAS_VACIAS.has(w) && !donde.includes(w)); /* «sabor pistacho con frambuesa» que no existe: decirlo, no colar otro */
      if (faltan.length) { s.prod = p.id; guardar(); return B(`Ese sabor no lo tenemos 😕 (${faltan.join(', ')}). Lo más parecido es *${p.nombre}* (${euro(p.precio)}). Si quieres, te enseño los sabores que hay de proteína.`, [[`web_${p.cat}`, 'Ver parecidos'], [`ver_${p.id}`, 'Ver la ficha']]); } }
    if (pideVar && (p || previo) && (p || !saborEnTexto(t))) { const x = p || previo; s.prod = x.id; s.ultimo = 'prod'; guardar(); return x.variantes ? { accion: { mira: x.id }, ...B(`*${x.nombre}* lo tenemos en ${x.variantes.nombre.toLowerCase()}: ${x.variantes.opciones.join(', ')}. ${euro(x.precio)} en todos. Lo eliges al añadirlo al carrito.`, [[`ver_${x.id}`, 'Verlo en la web'], ...(C.tiendaFisica ? [[`ap_${x.id}`, 'Apártamelo en tienda']] : [])]) } : B(`*${x.nombre}* viene en un solo formato (${euro(x.precio)}). Si buscas otro sabor o tamaño, te enseño los parecidos en la tienda.`, [[`web_${x.cat}`, 'Ver parecidos'], [`ver_${x.id}`, 'Ver la ficha']]); }
    if (p) s.ultimo = 'prod';
    if (!p && previo && s.ultimo === 'prod' && stock(previo.id) <= 0 && /\b(pillo|me lo llevo|me la llevo|lo compro|la compro|lo quiero|la quiero|me quedo|si la quiero|si lo quiero|apart\w*|anad\w*|al carrito|dame (esa|ese|una|uno))\b/.test(t)) return B(`*${previo.nombre}* está agotado ahora mismo 😕 ¿Te aviso en cuanto llegue?`, [[`esp_${previo.id}`, 'Avísame cuando llegue'], ['m_cat', 'Ver otros productos']]);
    if (!p && previo && !otraCosa && hablaDeUno(s) && /\b(pillo|me lo llevo|me la llevo|me llevo (una?|dos|tres|cuatro|\d{1,2})|lo compro|la compro|lo quiero|la quiero|me quedo|anad\w*|al carrito|a la cesta|a la bolsa|dame (esa|ese|una|uno|la|el)|ponme (esa|ese|una|uno)|me l[oa] pido|pidemel[oa])\b/.test(t) && !aparta) { s.cant = cant; guardar(); if ((/^web-/.test(canalAct) || (/\b(anad\w*|al carrito|a la cesta|a la bolsa|al carro)\b/.test(t) && /^(web|app)/.test(canalAct))) && !previo.servicio && stock(previo.id) > 0) { /* en la tienda, «me llevo dos» va directo al carrito */ if (previo.variantes && s.sabor?.id !== previo.id) { s.pideCarro = previo.id; s.pideCant = s.cant || 1; guardar(); return B(`¿En qué ${previo.variantes.nombre.toLowerCase()} la quieres? ${previo.variantes.opciones.join(', ')}. Dímelo y la añado.`); } const v = s.sabor?.id === previo.id ? s.sabor.var : ''; return { accion: { carro: { id: previo.id, cant, var: v } }, ...B(alCarroTxt(previo, cant, v)) }; } return { accion: { mira: previo.id }, ...B(`Perfecto: ${cant > 1 ? `${cant} × ` : ''}*${previo.nombre}*${cant > 1 ? ` = ${euro(previo.precio * cant)}` : ` · ${euro(previo.precio)}`}. Lo compras en la web (envío ${C.envio.plazo}, gratis desde ${euro(C.envio.gratisDesde)})${C.tiendaFisica ? ' o te lo aparto en la tienda y pagas al recogerlo' : ''}.`, [[`ver_${previo.id}`, 'Comprar en la web'], ...(C.tiendaFisica ? [[`ap_${previo.id}`, 'Apártamelo en tienda']] : [])]) }; }
    if (/\b(barat\w*|economic\w*|no sea (muy )?car[oa]|que no sea car[oa]|poco precio)\b/.test(t)) { const ws = pal.filter((w) => w.length >= 4 && !PALABRAS_VACIAS.has(w) && !COMUNES.has(w) && !/barat|economic|caro|cara/.test(w)).map(sing); const l = ws.length >= 2 ? C.productos.filter((x) => stock(x.id) > 0 && ws.every((w) => norm(x.nombre).split(' ').some((y) => sing(y) === w))).sort((a, b) => a.precio - b.precio) : []; if (l.length >= 2) { recuerdaLista(s, l); guardar(); return { accion: l.every((x) => x.cat === l[0].cat) ? { miraCat: l[0].cat } : null, ...B(`De más barato a más caro:\n${l.slice(0, 6).map(linea).join('\n')}\n\nDime cuál te interesa.`, l.slice(0, 3).map((x) => [`ver_${x.id}`, x.nombre.length > 24 ? `${x.nombre.slice(0, 22)}…` : x.nombre])) }; } }
    { const r = !p && sobreLista(t, s, pal, aparta, cant); if (r) return r; }
    if (p && aparta && C.tiendaFisica && previo && s.ultimo === 'prod' && p.id !== previo.id && norm(p.nombre).split(' ').filter((w) => w.length >= 4 && new RegExp(`\\b${w}\\b`).test(t)).every((w) => norm(previo.nombre).includes(w.slice(0, 6)))) { s.cant = cant; guardar(); return responder({ id: `ap_${previo.id}` }); } /* «apártame 1 magnesio» justo tras ver el magnesio: no otro producto que lo nombra en la descripción */
    if (p) { const pend = s.apartar; delete s.apartar; s.cant = pend && cant === 1 ? pend : cant; s.prod = p.id; s.cat = p.cat; guardar(); return (aparta || pend) && C.tiendaFisica ? responder({ id: `ap_${p.id}` }) : ficha(p); }
    { const c0 = categoriaEnTexto(t); if (aparta && c0 && C.tiendaFisica) { s.apartar = cant; s.cat = c0.id; guardar(); return B(`Te ${cant > 1 ? `aparto ${cant}` : 'lo aparto'} 👍 ¿Cuál exactamente? Dime el nombre y lo dejo guardado en tienda:\n${C.productos.filter((x) => x.cat === c0.id && stock(x.id) > 0).slice(0, 6).map(linea).join('\n')}\n\nEl sabor, si hay varios, lo eliges al recogerlo o me lo dices.`, [[`web_${c0.id}`, 'Verlos en la web']]); } }
    if (previo && !pal.includes('pedido') && pal.length <= 8 && !categoriaEnTexto(t) && !marcaEnTexto(t) && !porPalabra(t) && /\b(cuanto (sale|vale|cuesta|es)|que precio|precio|queda|quedan|hay stock)\b/.test(t)) return ficha(previo);
    { const sb = saborEnTexto(t); const ops = previo?.variantes?.opciones || [];
      const resto = sb ? pal.filter((w) => !PALABRAS_VACIAS.has(w) && !sb.n.split(' ').includes(w)) : [];
      if (sb && previo && s.ultimo !== 'lista' && !resto.length && !/\b(teneis|tienes|tenes|tienen|hay|algo|alguno|alguna|otros?|otras?|busco|algun)\b/.test(t) && !categoriaEnTexto(t) && !marcaEnTexto(t) && ops.some((o) => norm(o).includes(sb.n))) { s.prod = previo.id; const exacto = ops.find((o) => norm(o) === sb.n); const varios = ops.filter((o) => norm(o).includes(sb.n)); /* «chocolate» con dos sabores de chocolate: se pregunta, no se elige uno a ciegas */
        if (!exacto && varios.length > 1) { guardar(); return B(`De ${sb.n} hay ${varios.length}: ${varios.map((o) => `*${o}*`).join(', ')}. ¿Cuál quieres?`); }
        const elegido = exacto || varios[0]; s.sabor = { id: previo.id, var: elegido }; guardar();
        if (s.pideCarro === previo.id && /^(web|app)/.test(canalAct)) { delete s.pideCarro; const cn = s.pideCant || s.cant || 1; delete s.pideCant; guardar(); return { accion: { carro: { id: previo.id, cant: cn, var: elegido } }, ...B(alCarroTxt(previo, cn, elegido)) }; }
        return { accion: { mira: previo.id }, ...B(`Perfecto: *${previo.nombre}* en sabor *${elegido}*, ${euro(previo.precio)}. ${/^(web|app)/.test(canalAct) ? 'Si quieres, te la añado al carrito: dime «añádela».' : 'El sabor lo eliges al añadirlo al carrito.'}`, [[`ver_${previo.id}`, 'Verlo en la web'], ...(C.tiendaFisica ? [[`ap_${previo.id}`, 'Apártamelo en tienda']] : [])]) }; } }
    { const r = busquedaFiltrada(t, s); if (r) return r; }
    if (aparta && C.tiendaFisica && !s.delicado && !buscarProducto(t) && !(porPalabra(t) || []).length) { s.apartar = cant; guardar(); return B(`Claro, te lo guardamos en la tienda 48 h y pagas al recogerlo 👍 ¿Qué producto es? Dime el nombre (por ejemplo «${C.id === 'aj7' ? 'la premium whey' : C.productos[0].nombre}»)${cant > 1 ? ` y te aparto ${cant}` : ''}.`); } /* «apártame un bote» sin decir cuál */
    { const l0 = !dieta && (porPalabra(t) || porClave(t)); const l1 = l0 && (/\b(rutina\w*|plan|planes|entrenamiento|asesor\w*|dieta\w*)\b/.test(t) ? l0 : l0.filter((x) => !x.servicio)); const tpOk = s.tope && Date.now() - (s.topeTs || 0) < 15 * 60e3; const l = l1 && tpOk ? (l1.some((x) => x.precio <= s.tope) ? l1.filter((x) => x.precio <= s.tope) : null) : l1; /* con presupuesto dicho hace poco, no se enseña lo que se pasa */ if (l && !l.length) { /* solo salían rutinas: se sigue con lo demás */ } else if (l && l.length >= 2 && l.length <= 4 && /\b(compar\w*|vs|versus|frente a|contra|cual (es )?(mejor|me conviene|sale mejor)|cual me (conviene|quedo|llevo)|diferencia\w*)\b/.test(t)) { recuerdaLista(s, l); return comparaVarios(l, s); }
      if (l && l.length) { recuerdaLista(s, l); if (l.length === 1) { s.prod = l[0].id; s.cat = l[0].cat; guardar(); return ficha(l[0]); } guardar(); return { accion: l.every((x) => x.cat === l[0].cat) ? { miraCat: l[0].cat } : null, ...B(`Tengo estos:\n${l.map(linea).join('\n')}\n\nDime cuál te interesa y te doy el detalle.`, l.map((x) => [`ver_${x.id}`, x.nombre.length > 24 ? `${x.nombre.slice(0, 22)}…` : x.nombre]).slice(0, 3)) }; } }
    const cat = categoriaEnTexto(t) || (/\b(mas barat\w*|la barata|el barato|mas economic\w*)\b/.test(t) ? C.categorias.find((c) => c.id === s.cat) : null);
    if (cat && /\b(mas barat\w*|barat\w*|economic\w*)\b/.test(t) && /\b(kilo|kg|por kilo|el kilo)\b/.test(t)) { const lk = C.productos.filter((x) => x.cat === cat.id && !x.servicio && !x.oculto && stock(x.id) > 0 && porKg(x)).sort((x, y) => porKg(x) - porKg(y)).slice(0, 4); /* «la más económica por kilo»: por €/kg, no por precio del bote (C0631) */
      if (lk.length) { s.cat = cat.id; recuerdaLista(s, lk); guardar(); return B(`En *${cat.nombre.toLowerCase()}*, por precio por kilo, de más barata a más cara:\n${lk.map((x) => `• *${x.nombre}*: ${euro(x.precio)} · *${euro(porKg(x))}/kg*`).join('\n')}`); } }
    if (cat && /\b(mas barat\w*|barat\w*|economic\w*|poco dinero|poco presupuesto)\b/.test(t)) { s.cat = cat.id; guardar(); const l = afinaConcreto(C.productos.filter((x) => x.cat === cat.id && stock(x.id) > 0), t, new Set(norm(cat.nombre).split(' ').map(sing))).sort((a, b) => a.precio - b.precio).slice(0, 3); recuerdaLista(s, l); guardar(); return B(`Lo más económico en *${cat.nombre.toLowerCase()}* ahora mismo:\n${l.map(linea).join('\n')}\n\nOjo: el precio por bote no lo es todo; mira también el tamaño y las tomas en la ficha.`, [[`web_${cat.id}`, `Ver ${cat.nombre.toLowerCase()} en la web`]]); }
    { const seg = s.topeTxt && t.match(/^(?:y )?(?:con|por|si tengo|tengo|si son|si fueran|y si son) (\d{2,3})(?: (?:euros|eur|pavos))?$/); const tx = seg ? s.topeTxt.replace(/\d{2,3}/, seg[1]) : t; // «¿y con 25?» repite la consulta anterior con otro tope
      const tope = Number((tx.match(/(\d{2,3}) ?(?:euros|eur|pavos|pavitos|napos)/) || [])[1]) || (seg ? Number(seg[1]) : 0) || Number((String(ent.texto || '').match(/(\d{2,3}) ?€/) || [])[1]) || 0;
      if (tope && (seg || /\b(regal\w*|presupuesto|menos de|hasta|maximo|por unos|tengo|gastar\w*|barat\w*|con|al mes|me llevo|me compro|para|que hay|que puedo|que me (compro|recomiendas|llevo))\b/.test(tx))) {
        const ob = objetivoEnTexto(tx); s.tope = tope; s.topeTxt = tx; guardar(); const veg = s.dieta === 'vegano' || /\bvegan\w*\b/.test(tx);
        const base = C.productos.filter((x) => !x.servicio && x.precio <= tope && stock(x.id) > 0 && (!cat || x.cat === cat.id) && (!ob || (x.objetivos || []).includes(ob.id)) && (!veg || !(tipoDe(x).leche || tipoDe(x).beef)));
        const empieza = !cat && /\b(empezar|empiezo|empezando|principiante\w*|novat\w*|primera vez|para empezar|no se nada|no tengo ni idea)\b/.test(tx);
        const basico = empieza ? [...base.filter((x) => x.cat === 'creatinas' && /creapure|monohidrat/i.test(x.nombre)).sort((a, b) => (porKg(a) ?? 999) - (porKg(b) ?? 999)).slice(0, 1), ...base.filter((x) => x.cat === 'proteinas' && !/^pack/i.test(x.nombre)).sort((a, b) => (porKg(a) ?? 999) - (porKg(b) ?? 999)).slice(0, 2)] : [];
        const l = basico.length ? basico : [...base.filter((x) => x.destacado), ...base.filter((x) => !x.destacado).sort((a, b) => b.precio - a.precio)].slice(0, 4);
        if (empieza && l.length) { s.lista = l.map((x) => x.id); s.ultimo = 'lista'; s.listaTs = Date.now(); s.tope = tope; guardar(); return B(`Para empezar con ${tope} €, lo básico que más se nota es la *creatina* (3-5 g al día) y, si te cuesta llegar a la proteína con la comida, una *proteína*:\n${l.map(linea).join('\n')}\n\nCon ${tope} € te da para una de las dos: empieza por la creatina, que es lo más barato y lo que más se nota. Si me dices tu objetivo, afino.`, [['m_humano', 'Hablar con nosotros']]); }
        if (l.length) return B(`Con ${tope} € de tope${cat ? ` en ${cat.nombre.toLowerCase()}` : ''}, esto encaja:\n${l.map(linea).join('\n')}\n\n${/regal/.test(tx) ? 'Si es para regalar y no acierta, se puede cambiar sin abrir en 14 días. ' : ''}Si me dices para qué es o qué toma ya, afino.`, [['m_humano', 'Hablar con nosotros']]);
      } }
    { let varias = C.categorias.filter((c) => [c.nombre, ...(c.claves || [])].some((k) => palabra(k).test(t)));
      if (/\b(ropa|camiset\w*|sudader\w*|leggings?|mallas)\b/.test(t)) varias = varias.filter((c) => c.id === 'ropa'); // «ropa de mujer»: ropa, no suplementos «Especial mujer»
      if (varias.length >= 2) return B(`${varias.slice(0, 3).map((c) => `*${c.nombre}*\n${C.productos.filter((x) => x.cat === c.id && stock(x.id) > 0).slice(0, 2).map(linea).join('\n')}`).join('\n\n')}\n\nDime cuál te interesa y te doy el detalle${C.tiendaFisica ? ' o te lo aparto en tienda' : ''}. Para comprarlo ya, lo tienes en la web con envío en ${C.envio.plazo}.`, varias.slice(0, 2).map((c) => [`web_${c.id}`, `Ver ${c.nombre.toLowerCase()}`])); }
    const obj = objetivoEnTexto(t);
    if (obj) { const l0 = C.productos.filter((x) => (x.objetivos || []).includes(obj.id) && stock(x.id) > 0 && !(obj.id === 'musculo' && /\b(volumen|flaco|delgad\w*|ganar peso|subir de peso|engordar|coger peso)\b/.test(t) && /definici/.test(norm(x.nombre)))); /* para volumen no se ofrece un pack de definición */ const l1 = s.tope ? l0.filter((x) => x.precio <= s.tope) : l0; const l = (l1.length ? l1 : l0).slice(0, 4); recuerdaLista(s, l); guardar(); return { ...B(`${s.tope && l1.length ? obj.consejo.replace(/\s*[^.!]*:\s*$/, ` Dentro de tus ${s.tope} €, esto encaja:`) : obj.consejo}\n\n${l.map(linea).join('\n')}\n\n${s.tope ? (l1.length ? 'Todo en stock para pedirlo ya.' : `Con ${s.tope} € no llego a nada de esto; es lo más ajustado que tengo.`) : 'Si me dices algo más de ti (experiencia, presupuesto), afino.'}${C.productos.some((x) => x.servicio) ? ' Y si quieres una rutina hecha a tu medida, mira los *planes personalizados*.' : ''}`, [[`webobj_${obj.id}`, 'Verlos en la web']]) }; }
    if (cat) { s.cat = cat.id; recuerdaLista(s, C.productos.filter((x) => x.cat === cat.id && !x.oculto)); guardar(); return catalogo(cat); }
    if (/\b(que teneis|catalogo|productos|precios|que vendeis)\b/.test(t)) return catalogo();
    if (previo && pal.length <= 18 && /\b(lo|la|los|las|trae|lleva|llevan|tomas|dosis|se toma|tomarlo|tomarla|dura|rinde|en tienda)\b/.test(t)) {
      aviso('noentiendo', `Duda sobre ${previo.nombre} que el asistente no sabe: «${ent.texto}»`); s.pendiente = `tu duda sobre ${previo.nombre}`; guardar();
      const [c] = estadoStock(previo.id);
      return B(`Sobre *${previo.nombre}*: ${c === 'agotado' ? 'ahora mismo está agotado' : `lo tenemos ${c === 'bajo' ? `(quedan ${stock(previo.id)})` : 'en stock'}`}${previo.detalle ? `. ${previo.detalle}` : ''}\nEse detalle concreto no lo tengo aquí y no me lo voy a inventar: mira su ficha, que lleva la información de la etiqueta.`, [[`ver_${previo.id}`, 'Ver la ficha'], ...(C.tiendaFisica && c !== 'agotado' ? [[`ap_${previo.id}`, 'Apártamelo en tienda']] : [])]);
    }
    if ((telDado || correo) && pal.length <= 6) return B('Gracias 🙂 No hace falta que me dejes tus datos: te respondo yo por aquí. ¿Qué necesitas?', ejemplosChat(t));
    if (/\b(teneis|vendeis|hay|trabajais|os queda|os quedan|tendreis)\b/.test(t)) { s.pedia = ent.texto; aviso('noentiendo', `Preguntan por algo que no está en el catálogo: «${ent.texto}»`); return B('Eso no lo veo en nuestro catálogo ahora mismo 😕 Si me dices para qué lo quieres, te busco algo parecido de lo que sí tenemos. ', [['m_cat', 'Ver productos']]); }
    aviso('noentiendo', `El asistente no supo contestar: «${ent.texto}»`);
    if (!/\?/.test(ent.texto) && !/\b(pero|aunque)\b|\by (una?|el|la|los|las|otr\w*|que|cuanto|cual|como|donde|cuando|si|me|le|tambien|para|de)\b/.test(t) && /\b(gracias|adios|hasta luego|hasta pronto|chao|nos vemos|me voy|lo pienso|ya te digo|ya os digo)\b/.test(base) && (!buscarProducto(t) || (/\b(gracias|lo pienso|adios)\b/.test(base) && pal.length <= 7)) && pal.length <= 16) return B(`¡A ti${s.nombre ? `, ${s.nombre}` : ''}! 💪 Aquí estoy para lo que necesites, y si te surge algo con un pedido, escríbeme por aquí.`);
    if (/\b(eres (un )?(robot|bot|ia|maquina|humano|persona|real)|hablo con (un )?(robot|bot|una persona|alguien)|eres de verdad)\b/.test(base)) return B(`Soy el asistente virtual de ${C.nombre} 🤖 Te ayudo con productos, precios, envíos y pedidos al momento.`, [['m_cat', 'Ver productos']]);
    if (/\b(chiste|algo gracioso|hazme reir)\b/.test(base)) return B(`Ahí va uno 😄 ${DEPORTE ? '¿Por qué la mancuerna nunca discute? Porque siempre lleva el peso de la conversación.' : '¿Qué le dice un jaguar a otro jaguar? Jaguar you.'} ¿Te ayudo a buscar algo?`, [['m_cat', 'Ver productos']]);
    if (/^(ja|je|ji|xd|lol|jaja\w*|jeje\w*|jiji\w*)( |$)/.test(t) && pal.length <= 4) return B('😄 ¿Te ayudo con algo más?', [['m_cat', 'Ver productos']]);
    if (/\b(tonto|inutil|idiota|no sirves|eres malo|basura|una mierda|pesado)\b/.test(base)) return B('Siento no estar ayudándote como esperabas 🙏 Dímelo con otras palabras o prueba con una de estas:', ejemplosChat(t));
    if (/\b(que tiempo hace|va a llover|lluvia|futbol|real madrid|barca|atletico|politica|elecciones)\b/.test(t) && !buscarProducto(t)) return B(`De eso no sé mucho 😅 Lo mío son ${DEPORTE ? 'los suplementos' : 'los productos'} y tus pedidos de ${C.nombre}. ¿Buscas algo?`, [['m_cat', 'Ver productos']]);
    if (/\b(muestra|muestras|monodosis|probar antes)\b/.test(t)) return B('Muestras gratis no te puedo confirmar por aquí. Si quieres probar sin gastar mucho, mira los formatos pequeños y las monodosis del catálogo.', [['m_cat', 'Ver productos']]);
    if (s.delicado && /\b(le doy|darle|dame|damela|damelo|esa|ese|la mas barata|el mas barato|cual|entonces|y si|pues|toma|tomar|llevo|compro|quiero)\b/.test(t)) return noRecomiendo();
    return B(POSVENTA.test(t) ? `No he entendido bien tu pregunta 🙏 Si es sobre un pedido concreto, lo más rápido es llamar al *${C.telefono}*${C.email ? ` o escribir a *${C.email}*` : ''} con el número de pedido. Si no, elige una de estas:` : 'No he entendido bien tu pregunta 🙏 Prueba a decírmelo con otras palabras o elige una de estas:', ejemplosChat(t));
  }
  // ---- buscador de la tienda: primero todas las palabras tal cual; si no hay nada, con la falta corregida; después sin las que sobran («proteína en polvo»,
  // «mejor creatina»), por ofertas u objetivo («quemagrasas»), por la descripción y, por último, lo más parecido (y entonces se dice). Con dietas y alergias no se adivina.
  const SOBRAN = new Set('de del la el los las un una unos unas y e o para con en por a al que mas muy comprar compra quiero busco necesito mejor mejores buena buen bueno barata barato baratas baratos economica economico precio bote botes polvo marca tienda gramos gramo gr kg'.split(' '));
  const DIETA = /\b(sin|vegan\w*|vegetarian\w*|celiac\w*|alergi\w*|intoleran\w*|embaraz\w*|diabet\w*|lactancia)\b/; const EN_CAPS = /\b(caps\w*|barrit\w*|vial\w*|comprimid\w*|tablet\w*|perlas|shots?)\b/;
  function buscaTienda(q0, base) {
    const texto = (p) => norm(`${p.nombre} ${p.marca || ''} ${(p.claves || []).join(' ')} ${(p.variantes?.opciones || []).join(' ')} ${catDe(p)?.nombre || ''}`); const tx = new Map(base.map((p) => [p, texto(p)]));
    const tiene = (t, w) => t.includes(w) || t.includes(w.replace(/e?s$/, '')) || (w.length >= 6 && t.includes(w.replace(/(as|os|es|a|o|e|s)$/, ''))); const todas = (l) => (l.length ? base.filter((p) => l.every((w) => tiene(tx.get(p), w))) : []);
    const q = norm(q0); if (!q) return { l: base, q }; const literal = (x) => base.filter((p) => x.split(' ').every((w) => tx.get(p).includes(w.replace(/e?s$/, '')) || tx.get(p).includes(w)));
    let l = literal(q); if (l.length) return { l, q }; const qc = corrige(q); l = literal(qc); if (l.length) return { l, q: qc }; if (DIETA.test(q)) return { l: [], q, dieta: true };
    if (/\b(ofertas?|rebajas?|rebajad\w+|descuentos?|promo\w*)\b/.test(q) && q.split(' ').length <= 3) { l = base.filter((p) => p.antes); if (l.length) return { l, q }; }
    const barato = /\bbarat|\beconomic/.test(q); const polvo = /\bpolvo\b/.test(q); const fin = (x, mas = {}) => { const y = polvo ? x.filter((p) => !EN_CAPS.test(norm(p.nombre))) : x; return y.length ? { l: y, q, barato, ...mas } : null; };
    for (const t of [q, qc]) { const pal = t.replace(/\bsuero( de leche)?\b/g, 'whey').replace(/\bbeta alanina\b/g, 'betalanine').replace(/\bbarrit\w* (de )?(proteinas?|proteicas?)\b/g, 'barrita').replace(/\bganador(es)? de peso\b/g, 'gainer').split(' ').filter((w) => !SOBRAN.has(w) && !/^\d+(g|gr|kg)?$/.test(w));
      let r = fin(todas(pal)); if (r) return r;
      const ob = /\bquema ?grasas?\b|\badelgaza\w*|\bperder (peso|grasa)\b/.test(t) ? (C.objetivos || []).find((o) => /grasa/i.test(o.nombre)) : objetivoEnTexto(t); if (ob) { const pt = (p) => pal.filter((w) => tiene(tx.get(p), w)).length; r = fin(base.filter((p) => (p.objetivos || []).includes(ob.id)).sort((a, b) => pt(b) - pt(a)), { ordenado: pal.length > 0 && base.some(pt) }); if (r) return r; }
      if (pal.length) { r = fin(base.filter((p) => { const d = `${tx.get(p)} ${norm(p.detalle || '')}`; return pal.every((w) => w.length >= 4 && tiene(d, w)); }), { parecido: true }); if (r) return r; }
      if (pal.length > 1) { const pt = (p) => pal.filter((w) => w.length >= 4 && tiene(tx.get(p), w)).length; const max = Math.max(0, ...base.map(pt)); if (max) { r = fin(base.filter((p) => pt(p) === max), { parecido: true }); if (r) return r; } } }
    return { l: [], q };
  }
  // en WhatsApp no se puede mover la web: se comparte el enlace que abre justo eso (producto, categoría, objetivo o búsqueda)
  const enlaceTienda = () => (API && typeof location !== 'undefined' ? location.href.replace(/[?#].*$/, '').replace(/-gestion\/.*$/, '/').replace(/[^/]*$/, '') : C.urlWeb || ''); // con servidor, la tienda es esta misma, esté en el dominio que esté
  function enlaceWeb(a) {
    const base = enlaceTienda(); if (!base || !a) return '';
    const g = (cat) => (C.menu || []).find((x) => x.cats.includes(cat))?.id || cat;
    const h = new URLSearchParams(); const pid = a.producto || a.mira;
    if (pid) h.set('p', pid);
    else if (a.busca) { const f = a.busca; if (f.cat) h.set('cat', g(f.cat)); if (f.marca) h.set('marca', f.marca); if (f.sabor) h.set('sabor', f.saborTxt || f.sabor); if (f.min) h.set('min', f.min); if (f.max) h.set('max', f.max); if (f.oferta) h.set('oferta', '1'); if (![...h.keys()].length) return ''; }
    else if (a.cat || a.miraCat) h.set('cat', g(a.cat || a.miraCat));
    else if (a.objetivo || a.miraObj) h.set('obj', a.objetivo || a.miraObj);
    else return '';
    return `${base}#${h.toString()}`;
  }
  function conEnlace(r, canal) {
    if (/^web-/.test(canal) && r.botones) r = { ...r, botones: r.botones.map(([id, tx]) => [id, tx === 'Verlo en la web' ? 'Ver la ficha' : tx]) }; // ya está en la web
    if (/^(web|app)(-|$)/.test(canal) || !r.accion) return r; // con servidor el canal es «web-…»: el cliente acababa en otra dirección al pulsarlo
    const u = enlaceWeb(r.accion); if (!u) return r;
    const uno = !!(r.accion.producto || r.accion.mira);
    const texto = r.texto.replace('Te lo abro en la tienda 👇', 'Aquí lo tienes 👇').replace('Te los enseño en la tienda 👇', 'Aquí los tienes 👇');
    return { ...r, texto: `${texto}\n\n👉 ${uno ? 'Ver y comprar en la web' : 'Verlos en la web'}: ${u}`, botones: (r.botones || []).filter(([id]) => !/^(ver_|web_|webobj_|webbusca)/.test(id)) };
  }
  const botEnPausa = (canal) => (E.pausas?.[canal] || 0) > Date.now();
  function pausaBot(canal, ms) { E.pausas = E.pausas || {}; if (ms) E.pausas[canal] = Date.now() + ms; else delete E.pausas[canal]; mover(ms ? `Asistente en pausa en un chat: responde una persona` : 'Asistente reactivado en un chat'); cambio(); }
  // tarjetas, CVV, IBAN, DNI/NIE y contraseñas escritas en el chat: se guardan tapadas
  const SENSIBLE = { tarjeta: /\b(?:\d[ -]?){13,19}\b/g, cvv: /\b(cvv|cvc|codigo de seguridad)\W{0,3}\d{3,4}\b/gi, iban: /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){3,7}\b/gi, dni: /\b(\d{8}|[XYZ]\d{7})[- ]?[A-Z]\b/gi, clave: /\b(contraseña|contrasena|password|clave|pin)( es| :|:)\s*\S+/gi };
  const tapa = (txt) => String(txt || '').replace(SENSIBLE.clave, (m, a, b) => `${a}${b} ••••••`).replace(SENSIBLE.cvv, (m, a) => `${a} •••`).replace(SENSIBLE.iban, (m) => `${m.slice(0, 4)} •••• (oculto)`).replace(SENSIBLE.tarjeta, (m) => `•••• ${m.replace(/\D/g, '').slice(-4)} (oculto)`).replace(SENSIBLE.dni, '•••••••• (oculto)');
  const traeSensible = (txt) => Object.values(SENSIBLE).some((re) => { re.lastIndex = 0; const x = re.test(String(txt || '')); re.lastIndex = 0; return x; });
  // URGENCIAS, en todas las tiendas y antes que nada: alguien que no respira, que se ha tragado algo o que piensa en hacerse daño. Sin esto, «mi hija se ha
  // tragado medio bote de pastillas de cafeína» sacaba la ficha del producto para comprarlo y «no respira» era «no he entendido tu pregunta» (26-12-2026).
  // Teléfonos comprobados: 112; Información Toxicológica 91 562 04 20, 24 h (Ministerio de Justicia); 024, gratis y 24 h (Ministerio de Sanidad).
  const U_CHICO = /\b(mi|mis|el|la|un|una|los|las) (hij[oa]s?|nin[oa]s?|bebes?|niet[oa]s?|sobrin[oa]s?|peque\w*|perr[oa]s?|gat[oa]s?|mascota|cachorro)\b/;
  const U_QUIEN = /\b(mi (padre|madre|marido|mujer|pareja|novi[oa]|amig[oa]|herman[oa]|abuel[oa]|companer[oa]|compi|prim[oa]|cunad[oa]|suegr[oa])|(un|el) (chico|senor|hombre|chaval)|(una|la) (chica|senora|mujer)|alguien|labios)\b/;
  function urgencia(t) {
    if (/\b(suicid\w*|(quitar(me|se)|quitarle) la vida|acabar con (mi|su) vida|no quier[oe] (seguir )?(vivir|viviendo)|hacerme dano a mi mism[oa]|autolesion\w*|cortarme las venas)\b/.test(t) || (/\b((me )?quiero (morir|morirme|matarme)|ganas de (morir|morirme|matarme))\b(?! de\b)/.test(t) && !/\b(pedido|talla|bote|paquete|agujetas|verguenza|risa|calor|hambre|sueno|gym|gimnasio|entren\w*|precio\w*|envio)\b/.test(t))) return 'vida';
    const mucho = /\b((el|un|medio|todo el) (bote|frasco|tarro)|(la|una|media|toda la) (botella|caja)|(bote|frasco|tarro) enter[oa]|(todas|un monton de|muchas) (las )?(pastillas|capsulas)|de golpe|por error|sin querer|sin darse cuenta)\b/.test(t);
    const cosa = /\b(pastillas?|capsulas?|comprimidos?|cafeina|pre ?entreno\w*|quemador\w*|energetic\w*|estimulante\w*|creatina|colonia|perfume|crema|jabon|gel|desodorante|champu|locion|serum|aceite esencial|ambientador|mikado|lejia|alcohol|medicament\w*|bolsita|botone?s?|pilas?|iman\w*|envase|tapon)\b/.test(t); const contento = /\b(encant\w*|gust\w*|quieren? mas|repon\w*|ric[oa]s?|buenisim\w*|genial|muy bien)\b/.test(t);
    if (/\b(intoxicad\w*|(tiene|tengo|es|una|por) intoxicacion|envenena\w*|sobredosis)\b/.test(t) || (U_CHICO.test(t) && !contento && (/\b(ha|han) (tragado|ingerido|chupado)\b/.test(t) || (/\b(ha|han) (comido|bebido|tomado)\b/.test(t) && (mucho || cosa || /\b(perr|gat|mascot|cachorr)/.test(t))))) || (/\b(me he|se ha|nos hemos) (tragado|ingerido|bebido)\b/.test(t) && cosa && !contento && !/\b(pre ?entreno\w*|creatina)\b/.test(t)) || (/\b(me he|se ha) (tomado|comido|bebido)\b/.test(t) && mucho && !contento) || /\bme he pasado (con|de) (el |la |los |las )?(dosis|pre ?entreno\w*|cafeina|pastillas|capsulas|cacitos)\b/.test(t)) return 'toxico';
    if (/\b((le|me) cuesta (mucho )?respirar|(se|me) (esta|estoy) ahogando|se ahoga|(se|me) (ha|he|esta|estoy) (atragantad\w*|atragantando)|convulsiona\w*|(tiene|teniendo|dado|dando) (una |unas )?convulsion\w*|(esta|quedado|quedo|encontrado) inconsciente|perdido (el conocimiento|la conciencia)|se (ha desmayado|desmayo|acaba de desmayar)|paro cardiaco|(le|me) (ha|esta) (dado|dando) un (infarto|ictus|ataque al corazon)|shock anafilactico|(hincha\w*|cerrando|cierra) (la )?(garganta|lengua)|(garganta|lengua) (se )?(me |le )?(esta )?(hincha\w*|cierra|cerrando)|vomit\w* (con )?(mucha )?sangre|no (para|deja) de sangrar|(sangra|sangrando) mucho|(llam\w*|necesit\w*|pid\w*|pedir|mand\w*|envi\w*) (a )?(una |la )?ambulancia|(emergencia|urgencia) medica)\b/.test(t)
      || (/\b(no (puede |puedo |esta |estoy )?respir\w*|respira (mal|fatal|raro|con dificultad))\b/.test(t) && !/\b(tela|tejido|camiset\w*|zapat\w*|prenda\w*|algodon|poliester|pantalon\w*|material|ropa|sudader\w*|leggin\w*|calcetin\w*|poros?)\b/.test(t)) || (/\bpuesto (muy )?(azul|morad[oa]|gris)\b/.test(t) && (U_CHICO.test(t) || U_QUIEN.test(t))) || (/\bno (reacciona|se despierta|despierta)\b/.test(t) && (U_CHICO.test(t) || U_QUIEN.test(t)))) return 'ya';
    if (/\b(can t breathe|cannot breathe|not breathing|unconscious|overdose|poisoned|suicide|kill myself|heart attack|choking)\b/.test(t)) return 'ingles';
    if (/\b(dado|dando|tenido|tengo|tuve|dio|provocado|causado|hecho) (una )?reaccion( alergica)?\b|\b(ha|han) (salido|provocado|causado|dado) (una |un |unas |unos )?(alergia|ronchas|sarpullido|urticaria|habones|erupcion)\b|\bse (me|le) (ha |han |esta |estan )?hinchad?\w* (la |los |el )?(cara|labios|ojos?)\b/.test(t) || ((C.bot.cuidado || []).length && ((/\b(ha|han) sentado (muy |fatal|mal|regular)/.test(t) && !/\bsentado (muy |fatal|mal|regular)( mal)? que\b/.test(t)) || /\b((he|ha|hemos) vomitado|(estoy|esta|paro de|para de|dejo de|deja de) vomitar?(ndo)?|(tengo|tiene|con) vomitos)\b/.test(t)))) return 'mal';
    return null;
  }
  const U_TXT = {
    vida: 'Siento mucho que estés pasando por algo así 💙 No tienes por qué llevarlo a solas: llama ahora al *024* (atención a la conducta suicida: gratis, confidencial y a cualquier hora). Si hay peligro ya, al *112*. Si puedes, quédate con alguien de confianza. Yo soy un asistente automático y no puedo ayudarte con esto; ellos sí.',
    toxico: '⚠️ Llama ahora al *91 562 04 20* (Información Toxicológica, 24 horas): te dicen qué hacer según lo que sea y la cantidad. Si le cuesta respirar, no responde o está muy mal, al *112*. Ten el envase a mano y no provoques el vómito si no te lo dicen ellos. Si es un animal, llama a un veterinario de urgencias. Yo soy un asistente automático: no esperes a que te contesten por aquí.',
    ya: '🚨 Llama ahora mismo al *112*. Diles qué pasa y dónde estás, y haz lo que te digan: te guían por teléfono hasta que llegue la ayuda. Yo soy un asistente automático: no esperes a que te contesten por aquí.',
    ingles: '🚨 Call *112* now (emergency number in Spain). Tell them where you are and do what they say. For poisoning you can also call *+34 91 562 04 20* (24 h). I am an automatic assistant: please do not wait for an answer here.',
    mal: 'Siento que te haya pasado 🙏 Deja de usarlo y guarda el envase, con el número de lote. ⚠️ Si te cuesta respirar, se te hincha la cara o la garganta, o te mareas, llama ahora al *112*. Si no, que lo vea hoy tu médico o pregunta en tu farmacia. Cuéntaselo también a la tienda, para que revisen ese lote',
  };
  function atiendeUrgencia(u) { if (C.bot.delicado) { const s = (E.sesion[canalAct] ||= {}); s.delicado = 'salud'; s.delicadoTs = Date.now(); /* en ese chat ya no se recomienda nada */ }
    return B(u === 'mal' ? `${U_TXT.mal}${[C.telefono && ` llama al *${C.telefono}*`, C.email && ` escribe a *${C.email}*`].filter(Boolean).join(' o').replace(/^ /, ': ') || ''}.` : U_TXT[u]); }
  function recibir(ent, titulo, canal = canalWeb) {
    const sensible = !ent.id && traeSensible(ent.texto); if (sensible) ent = { ...ent, texto: tapa(ent.texto), sensible: true };
    usaCanal(canal); canalAct = canal; chatDe(canal).push({ dir: 'in', txt: titulo || ent.texto, ts: Date.now() });
    const urge = ent.id ? null : urgencia(norm(ent.texto));
    let r; try { r = urge ? atiendeUrgencia(urge) : ent.id?.startsWith('webobj_') ? { ...B('Te los enseño en la tienda 👇'), accion: { objetivo: ent.id.slice(7) } } : responder(ent); }
    catch (e) { try { console.error('asistente:', e); } catch { /* nada */ } aviso('humano', `El asistente falló con: «${String(ent.texto || ent.id || '').slice(0, 100)}»`); r = B('Perdona, no he podido responder a eso 🙏 Prueba a decírmelo con otras palabras o elige una de estas:', ejemplosChat('')); } // un fallo nunca deja el chat colgado
    if (r && (!r.accion || (r.accion.mira && !r.accion.marca)) && /\n• \*/.test(r.texto)) { const ids = [...new Set([...r.texto.matchAll(/\n• \*([^*\n]+)\*/g)].map((m) => (C.todos || C.productos).find((p) => p.nombre === m[1] && !p.oculto)?.id).filter(Boolean))]; if (ids.length >= 2) r = { ...r, accion: { marca: ids }, botones: (r.botones || []).filter(([id]) => id !== 'm_humano') }; else if (ids.length === 1 && !r.accion) r = { ...r, accion: { mira: ids[0] } }; } // lista de productos: los marca todos y lleva al primero, sin «hablar con nosotros»
    if (r && !urge && (E.sesion[canal] || {}).delicado === 'salud' && /\n• \*?/.test(r.texto) && /€/.test(r.texto) && !/médico/.test(r.texto) && [...r.texto.matchAll(/\n• \*?([^*\n]+?)\*?: /g)].some((m) => { const x = C.productos.find((p) => p.nombre === m[1]); return x && x.cat !== 'ropa' && !x.servicio; })) r = { ...r, texto: `${r.texto}\n\nℹ️ Por lo que me contaste antes, consúltalo con tu médico antes de tomar nada.` };
    { const dd = norm(String(ent.texto || '')).match(/\bhace (\d+) dias\b/); if (dd && +dd[1] > 14 && /devol|devuelv/.test(norm(String(ent.texto))) && r.texto.includes('14 días')) r = { ...r, texto: `${r.texto}\n\nOjo: el plazo es de 14 días desde que lo recibes; con ${dd[1]} días ya ha pasado, salvo que el producto tenga un defecto.` }; }
    { const tx0 = String(ent.texto || ''); const npal = tx0.split(/\s+/).length; var varias = ent.texto && ((tx0.match(/\?/g) || []).length >= 2 || npal >= 20 || (/ y si | y cuanto | y cuánto /i.test(tx0) && npal >= 8) || (npal >= 9 && /\?/.test(tx0) && (tx0.match(/[,;]| y (?:el|la|los|las|de|si|cuanto|cuánto|a que|a qué|se puede|puedo|me) /gi) || []).length >= 1)); } /* varias preguntas en un mensaje, también separadas por comas o «y» */
    if (varias && !urge && !(E.sesion[canal] || {}).delicado) {
      const extra = [];
      for (const fr of String(ent.texto).split(/[?¿.!\n;,:]+| tambien | también | ademas | además | y si | y cuanto | y cuánto | y a que | y a qué | y se puede | y puedo /i).map((x) => x.trim()).filter((x) => x.split(/\s+/).length >= 2 && !/^(sin |que no |no |soy |pero |para ir |aunque |porque |es que )/i.test(x))) { /* los trozos que solo matizan («sin lactosa», «soy vegano») no son otra pregunta */
        const tf = corrige(norm(fr).replace(/\b(la |el )?crea\b/g, '$1creatina').replace(/\b(el|un) pre\b/g, '$1 preentreno')); const fq = mejorFaq(tf); const f = fq && { ...fq, texto: rellena(fq.texto) }; // con las formas de pago y los precios ya puestos
        if (f && !f.avisa && !f.consejo && !r.texto.includes(f.texto.slice(0, 40)) && !extra.some((x) => x.startsWith(f.texto.slice(0, 30)))) { if (!/\{(premios|porEuro)\}/.test(f.texto) || FID()) extra.push(rellenaFid(f.texto)); continue; }
        const conDieta = !!(E.sesion[canal] || {}).dieta; /* con una dieta (vegano, sin lactosa) no se añaden productos que quizá no le valen */
        if (!conDieta) { const pf = buscarProducto(tf); if (pf && !pf.servicio && !r.texto.includes(pf.nombre) && !extra.some((x) => x.includes(pf.nombre))) { extra.push(`*${pf.nombre}*: ${euro(pf.precio)} · ${stock(pf.id) > 0 ? 'en stock' : 'agotado ahora'}`); continue; }
          if (!pf) { const palF = tf.split(' ').filter((w) => w.length >= 5 && !/^(teneis|tienes|tienen|quiero|cuanto|cuanta|precio|sabor|sabores|chocolate|vainilla|fresa|comprar|cuesta|cuestan|stock)$/.test(w)); const lp = (porPalabra(tf) || []).filter((x) => !x.servicio && !x.oculto); if (lp.length && lp.length <= 3 && lp.every((x) => palF.some((w) => norm(x.nombre).includes(w.slice(0, 6)))) && !lp.some((x) => r.texto.includes(`*${x.nombre}*`)) && !extra.some((x) => lp.some((y) => x.includes(y.nombre)))) { extra.push(lp.map(linea).join('\n')); continue; } } } /* «¿tenéis carnitina?» dentro de un mensaje largo: los productos por palabra */ /* un producto nombrado en otra parte del mensaje: su precio y stock */
        const c = !conDieta && categoriaEnTexto(tf); if (c && !r.texto.includes(c.nombre) && !C.productos.some((x) => x.cat === c.id && r.texto.includes(`*${x.nombre}*`))) { /* si la respuesta ya enseña productos de esa categoría, no se repite */ const l = C.productos.filter((x) => x.cat === c.id && stock(x.id) > 0).slice(0, 2); if (l.length) extra.push(`*${c.nombre}*\n${l.map(linea).join('\n')}`); }
      }
      if (daDatos(norm(ent.texto)) && /Tramitar pedido/.test(r.texto)) extra.length = 0; // ya se le ha dicho cómo se compra: el resto del mensaje son sus datos
      if (extra.length) r = { ...r, texto: `${r.texto}\n\nY sobre lo demás que me preguntas:\n${extra.slice(0, 3).join('\n\n')}` };
    }
    { const ss = E.sesion[canal] || {}; if (ss.ingles && Date.now() - ss.ingles < 2000) r = { ...r, texto: `🇬🇧 Sorry, I can only reply in Spanish:\n\n${r.texto}` }; }
    r = conEnlace(r, canal);
    chatDe(canal).push({ dir: 'out', txt: r.texto, botones: r.botones, ts: Date.now() });
    cambio();
    return r.accion || null;
  }
  function responderDesdePanel(txt, canal = E.canal || 'web', quien = quienSoy()) { chatDe(canal).push({ dir: 'out', txt, persona: true, ...(quien ? { quien } : {}), ts: Date.now() }); for (const a of E.avisos) if (a.tipo !== 'stock') a.hecho = true; mover('Respuesta de una persona en el chat de la web'); cambio(); }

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
  const imagen = (p, grande = false) => (p.img || C.sinFoto ? `<img src="${esc((grande && p.grande) || p.img || C.sinFoto)}" alt="${esc(p.nombre)}" loading="lazy" decoding="async" width="250" height="250">` : envase(p));

  window.TO = { C, campoClave, nutriDe: NU, E: () => E, EN_LINEA, claveNueva, preparaPedido, porQueNo, sinEfectivo, apuntaIntento, FID, puntosDe, premios, esc, norm, euro, hora, fechaCorta, fmt, DIA, PAGOS, ESTADOS, nombrePago, nombreEstado, nombreLinea, nombreDe, sinRed, dicho, faltaElegir, porCobrar, cuandoPaga, prodCfg, catDe, stock, estadoStock, crearPedido, estadoPedido, seguimientoPedido, entrada, ajuste, recibir, responderDesdePanel, chatDe, alCambiar, cambio, guardar, imagen, envase, aviso,
    esExterno: () => externo, controlPedidos, huellaDe, botEnPausa, pausaBot, ultimaLectura: () => ultimaLectura, enlaceWeb, corrige, tieneSabor, alCaducar, ponerStock, guardarProducto, borrarProducto, rebaja, aplicaCatalogo, cupones, hayCupones, buscaCupon, validarCupon, guardarCupon, borrarCupon, enlaceTienda, buscaTienda,
    reiniciar() { E = inicial(); aplicaCatalogo(); if (API) fetch(`${API}/estado`, { method: 'DELETE', headers: { 'X-Reiniciar': 'si' } }).then(() => { ver = 0; vista = 0; tras = []; copiaBase = null; marcaSync(true); cambio(); }).catch(() => cambio()); else cambio(); },
    servidor: () => ({ api: API, version: ver, ...conectado, sesion: !!fichaSes }),
    canalWeb: () => canalWeb, usaCanal,
    async claveServidor(email, clave) { // con servidor la contraseña está sellada allí (scrypt): se comprueba en el servidor: true, false o { msg } si no se ha podido comprobar; null = no hay servidor
      if (!API) return null; try { const r = await fetch(`${API}/entrar`, { method: 'POST', headers: cabeceras(), body: JSON.stringify({ email, clave }) }); if (r.ok || r.status === 401) return r.ok; const d = await r.json().catch(() => ({})); return { msg: d.error || SIN_TIENDA.msg }; /* frenado por muchos intentos o reiniciándose: no es que la contraseña esté mal */ } catch { return { msg: SIN_TIENDA.msg }; }
    },
    // ---- comprar con servidor: el pedido lo crea, lo numera y lo guarda el servidor, y aquí solo se da por hecho con su respuesta
    // qué formas de pago tiene la tienda ahora mismo ({ real, pruebas, pagos }); null = no contesta
    async cobros() { if (!API) return { real: false, pagos: C.pagos }; if (cobrosCache) return cobrosCache; try { const d = await (await fetch(`${API}/salud`, { cache: 'no-store' })).json(); cobrosCache = { real: !!d.pagoReal, pruebas: !!d.pagoPruebas, pagos: Array.isArray(d.pagos) ? C.pagos.filter((k) => d.pagos.includes(k)) : C.pagos }; } catch { return null; } return cobrosCache; },
    async pedidoDeEnlace(tk) { // el pedido que abre el enlace del correo
      if (!API) return { msg: 'Sin servidor no se puede abrir.' }; try { const r = await fetch(`${API}/pedido-ver`, { method: 'POST', headers: cabeceras(), body: JSON.stringify({ tk }) }); const d = await r.json().catch(() => ({})); return r.ok && d.ped ? { ped: d.ped } : { msg: d.error || 'No se ha podido abrir. Inténtalo de nuevo en un momento.', red: r.status >= 500 }; } catch { return { msg: 'No hay conexión con la tienda.', red: true }; }
    },
    async compraServidor(ruta, datos, extra = {}) { // ruta: «pedido» (contra reembolso, transferencia…) o «pago» (en la página del banco)
      if (!API) return { ok: false, msg: 'Sin servidor no se puede comprar.' }; const pr = preparaPedido(datos); if (!pr) return { ok: false, revisa: true, msg: porQueNo(datos) || 'No se ha podido hacer el pedido: revisa tu bolsa.' };
      try { await subeYa(); const r = await fetch(`${API}/${ruta}`, { method: 'POST', headers: cabeceras(), body: JSON.stringify({ pedido: pr.ped, ...extra }) }); const d = await r.json().catch(() => ({}));
        if (!r.ok) { cobrosCache = null; if (r.status === 409) await bajaYa().catch(() => {}); return { ok: false, revisa: r.status === 409, msg: d.error || 'La tienda no ha podido hacer el pedido. Inténtalo de nuevo en un momento.' }; }
        if (d.id) { await bajaYa().catch(() => {}); return { ok: true, id: d.id, ped: E.pedidos.find((x) => x.id === d.id) || { ...pr.ped, id: d.id } }; } return { ok: true, ...d };
      } catch { return { ok: false, red: true, msg: 'No hay conexión con la tienda. No sabemos si el pedido ha llegado: vuelve a pulsar y, si ya había entrado, no se repite.' }; }
    },
    // al volver del banco: se le pasa al servidor lo que ha dicho el banco (va firmado) y se pregunta hasta saber en qué ha quedado
    async trasElBanco(clave, firmado, cancela, segundos = 20) {
      const post = async (ruta, cuerpo, form) => { const r = await fetch(`${API}/${ruta}`, { method: 'POST', headers: form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : cabeceras(), body: form ? new URLSearchParams(form) : JSON.stringify(cuerpo) }); return { s: r.status, d: await r.json().catch(() => ({})) }; };
      if (firmado?.Ds_Signature) await post('pago-redsys', null, firmado).catch(() => {}); if (cancela) await post('pago-cancela', { clave }).catch(() => {});
      for (const t0 = Date.now(); ;) { const r = await post('pago-estado', { clave }).catch(() => null); if (r?.s === 200 && r.d.estado !== 'abierto') { if (r.d.id) await bajaYa().catch(() => {}); return { ...r.d, ped: r.d.id && E.pedidos.find((x) => x.id === r.d.id) }; } if (r?.s === 404) return { estado: 'nose' }; if (Date.now() - t0 > segundos * 1000) return { estado: r ? 'abierto' : 'red' }; await new Promise((ok) => setTimeout(ok, 1500)); }
    },
    // devolver dinero de un pedido pagado con PayPal. «op» identifica esta devolución: repetirla por un corte no devuelve dos veces
    async devuelvePaypal(id, importe, op) { if (!API) return { ok: false, msg: 'Sin servidor.' }; try { await subeYa(); const r = await fetch(`${API}/devuelve-paypal`, { method: 'POST', headers: cabeceras(), body: JSON.stringify({ id, importe, op }) }); const d = await r.json().catch(() => ({})); await bajaYa().catch(() => {}); return r.ok ? d : { ok: false, msg: d.error || 'No se ha podido devolver.' }; } catch { return { ok: false, msg: 'Sin conexión con el servidor. Vuelve a intentarlo: si ya se había hecho, no se repite.' }; } },
    // el portal ha comprobado en el banco que ese pago sí se cobró
    async confirmaPago(num) { if (!API) return { ok: false, msg: 'Sin servidor.' }; try { await subeYa(); const r = await fetch(`${API}/pago-confirma`, { method: 'POST', headers: cabeceras(), body: JSON.stringify({ num }) }); const d = await r.json().catch(() => ({})); await bajaYa(); return r.ok ? { ok: true, id: d.id } : { ok: false, msg: d.error || 'No se ha podido.' }; } catch { return { ok: false, msg: 'Sin conexión con el servidor.' }; } },
    async subeFoto(datos) { // con servidor, las fotos del portal se guardan como archivos y el estado solo lleva su dirección
      if (!API) return null; try { const r = await fetch(`${API}/foto`, { method: 'POST', headers: cabeceras(), body: JSON.stringify({ datos }) }); const d = await r.json().catch(() => ({})); return r.ok && d.url ? d.url : null; } catch { return null; }
    },
    // restaurar una copia: con servidor, se restaura EN el servidor (si no, al recargar volverían los datos de allí)
    async restauraServidor(txt, fecha) { if (!API) return { ok: true, local: true }; try { const r = await fetch(`${API}/restaura`, { method: 'POST', headers: cabeceras(), body: JSON.stringify({ E: JSON.parse(txt), fecha }) }); const d = await r.json().catch(() => ({})); return r.ok ? { ok: true } : { ok: false, msg: d.error || 'El servidor no ha aceptado la copia.' }; } catch { return { ok: false, msg: 'Sin conexión con el servidor: no se ha restaurado nada.' }; } },
    entrarServidor: (email, clave) => sesionServidor('entrar', { email, clave }), // cuenta de cliente
    // «¿olvidaste la contraseña?»: el servidor manda un enlace de un solo uso (sin servidor no se puede)
    async olvidoServidor(email) { if (!API) return { ok: false, sinServidor: true }; try { const r = await fetch(`${API}/olvido`, { method: 'POST', headers: cabeceras(), body: JSON.stringify({ email }) }); const d = await r.json().catch(() => ({})); return r.ok ? { ok: true } : { ok: false, msg: d.error || 'No se ha podido enviar. Inténtalo de nuevo en un momento.' }; } catch { return { ok: false, msg: 'Sin conexión con la tienda. Inténtalo de nuevo en un momento.' }; } },
    async restablecerServidor(token, clave) { if (!API) return { ok: false, msg: 'Sin conexión con la tienda.' }; try { const r = await fetch(`${API}/restablecer`, { method: 'POST', headers: cabeceras(), body: JSON.stringify({ token, clave }) }); const d = await r.json().catch(() => ({})); if (!r.ok || !d.ficha) return { ok: false, msg: d.error || 'No se ha podido cambiar.' }; otraSesion(d.ficha); await bajaYa(true); return { ok: true, email: d.email }; } catch { return { ok: false, msg: 'Sin conexión con la tienda. Inténtalo de nuevo en un momento.' }; } },
    googleServidor: (credential) => sesionServidor('google', { credential }), // cuenta de cliente con Google (el servidor comprueba el token con Google)
    async googleId() { if (!API) return ''; try { const d = await (await fetch(`${API}/salud`, { cache: 'no-store' })).json(); return d.google || ''; } catch { return ''; } },
    // portal con cuentas y dos pasos: {correo, clave} → {paso2, enviadoA}; {paso2, codigo} → sesión con su rol
    async portalServidor(cuerpo) { if (!API) return { ok: false, msg: 'Sin servidor.' };
      try { let r = await fetch(`${API}/gestor`, { method: 'POST', headers: cabeceras(), body: JSON.stringify(cuerpo) }); let d = await r.json().catch(() => ({}));
        if (r.status === 428 && d.humano) { const tok = await tokenHumano(d.humano); if (!tok) return { ok: false, msg: 'No se ha podido comprobar que eres una persona. Inténtalo de nuevo.' }; r = await fetch(`${API}/gestor`, { method: 'POST', headers: cabeceras(), body: JSON.stringify({ ...cuerpo, turnstile: tok }) }); d = await r.json().catch(() => ({})); }
        if (r.ok && d.paso2) return { ok: true, paso2: d.paso2, enviadoA: d.enviadoA, minutos: d.minutos };
        if (r.status >= 500 && !d.error) return SIN_TIENDA; if (!r.ok || !d.ficha) return { ok: false, msg: d.error || 'No se ha podido entrar.' };
        otraSesion(d.ficha); await bajaYa(true); await terminaLoDeAntes(); return { ok: true, rol: d.rol || 'admin', nombre: d.nombre, correo: d.correo };
      } catch { return { ok: false, msg: 'Sin conexión con la tienda. Inténtalo de nuevo en un momento.' }; } },
    async dosPasos() { if (!API) return false; try { return !!(await (await fetch(`${API}/salud`, { cache: 'no-store' })).json()).dosPasos; } catch { return false; } },
    gestorServidor: (clave, invitado) => sesionServidor('gestor', { clave, ...(invitado ? { invitado: true } : {}) }), // portal de gestión (invitado: solo si el servidor está en modo de prueba)
    async modoPrueba() { if (!API) return false; try { return !!(await (await fetch(`${API}/salud`, { cache: 'no-store' })).json()).prueba; } catch { return false; } },
    async subidoTodo() { if (!API) return true; await subeYa().catch(() => {}); return conectado.ok && !sync.sucio; }, // ¿ha llegado al servidor lo último que se ha hecho aquí?
    async salirServidor() { if (!API || !fichaSes) return;
      // Lo primero, limpiar este equipo: el pase y los datos de los clientes se borran ya, sin esperar al servidor (con la conexión atascada se
      // quedaban aquí, con la pantalla diciendo que se había salido). Lo que faltaba por subir y el aviso de salida van después, con el pase de antes.
      const cab = cabeceras(); const queda = !E.soloLectura && (tSubida || enVuelo || sync.sucio) ? paraSubir(claveNueva(), tras, true) : null; const manda = (ruta, metodo, cuerpo) => fetch(`${API}/${ruta}`, { method: metodo, headers: cab, body: cuerpo, keepalive: !cuerpo || cuerpo.length < 6e4 });
      vaciaEquipo();
      const despide = (async () => { for (const t0 = Date.now(); enVuelo && Date.now() - t0 < 12e3;) await new Promise((r) => { setTimeout(r, 50); }); /* lo que ya iba en camino, primero */ if (queda) await manda('estado', 'PUT', queda).catch(() => {}); await manda('salir', 'POST').catch(() => {}); /* sin conexión: caducará sola */ })();
      await Promise.race([despide, new Promise((r) => { setTimeout(r, 4000); })]); try { await bajaYa(true); } catch { /* ya está limpio */ } },
    cuentaLog(txt, meta = {}) { mover(txt, { tipo: 'cuenta', ...meta }); guardar(); }, // registros, inicios de sesión y cambios de cuenta (web y app)
    ESTADOS_PLAN: { pago: 'Pendiente de pago', nuevo: 'Por escribirle', contacto: 'Hablando', entregado: 'Plan entregado', anulado: 'Anulado' },
    estadoPlan(id, estado) { const pl = (E.planes || []).find((x) => x.id === id); if (!pl || pl.estado === estado) return; pl.estado = estado; pl[`ts_${estado}`] = Date.now(); mover(`Plan ${pl.nombre} (${pl.cliente.nombre}): ${({ nuevo: 'por escribirle', contacto: 'ya hablando con el cliente', entregado: 'plan entregado' })[estado] || estado}`, { tipo: 'estado', pedido: pl.pedido }); cambio(); },
    notaPlan(id, txt) { const pl = (E.planes || []).find((x) => x.id === id); if (!pl) return; pl.notas = String(txt).slice(0, 2000); guardar(); } };
})();
