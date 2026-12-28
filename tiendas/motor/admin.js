/* Gestión de productos para el panel: buscar, crear, editar (precio, rebaja, foto, descripción, sabores o tallas,
   stock, visible o no), rebajas por categoría o marca y eliminar. Lo que se guarda aquí se ve al momento en la
   tienda online y lo usa el asistente de la web. En la versión real va detrás de un acceso con contraseña. */
(() => {
  const TO = window.TO; const { C, esc, euro, imagen, norm, estadoStock } = TO;
  const E = () => TO.E();
  const $ = (id) => document.getElementById(id);
  let q = ''; let filtro = 'todos'; let fCat = ''; let fMarca = ''; let orden = 'recientes'; let limite = 60; let corregida = '';
  const reb = { ambito: '', pct: 10 }; /* lo elegido en «Rebajar un grupo»: al repintar volvía solo a «Todo el catálogo, 10 %» */
  const pct = (p) => (p.antes ? Math.round((1 - p.precio / p.antes) * 100) : 0);
  const nombreCat = (id) => C.categorias.find((c) => c.id === id)?.nombre || '';
  const marcas = () => [...new Set(C.todos.map((p) => p.marca).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const toast = (t) => { const el = $('toast'); if (!el) return; el.textContent = TO.dicho(t); el.classList.add('ver'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('ver'), 4000); };
  const sinFoto = (p) => !p.img || p.img === C.sinFoto;

  // precios escritos a mano: «24,90», «24.90», «1.234,50» o «24,90 €». El campo es de texto porque uno de tipo número depende del idioma del
  // navegador y en algunos se come la coma (24,90 acababa en 2490). Vacío = null; si no es un precio, NaN
  const leeEuros = (v) => { let s = String(v ?? '').replace(/[\s€]/g, ''); if (!s) return null; if (s.includes(',')) s = /^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(',', '.'); else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return /^\d+(\.\d{0,2})?$/.test(s) ? Number(s) : NaN; };
  const ponEuros = (n) => (n ? Number(n).toFixed(2).replace('.', ',') : '');

  // ---------------------------------------------------------------- cupones (en la pestaña Ofertas)
  let cupEdit = null;
  const fechaC = (f) => (f ? new Date(`${f}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  function panelCupones() {
    const l = TO.cupones(); const c = (cupEdit && l.find((x) => x.codigo === cupEdit)) || {};
    const caducado = (x) => x.caduca && Date.now() > new Date(`${x.caduca}T23:59:59`).getTime();
    return `<div class="bloque adm-cup"><div class="cup-cab"><div><h3>Códigos de descuento</h3><p class="intro">El cliente los escribe en el carrito. Vale uno por pedido.</p></div></div>
      <form id="fCuponAdm" class="cup-form" data-borrador="cupon" novalidate>
        <h4 class="cup-tit">${cupEdit ? `Cambiar el código ${esc(cupEdit)}` : 'Código nuevo'}</h4>
        <label>Código<input name="codigo" value="${esc(c.codigo || '')}" maxlength="24" autocomplete="off" placeholder="VERANO10" required></label>
        <label>Descuento<span class="con-ud"><input name="pct" type="number" min="1" max="90" step="1" value="${esc(c.pct ?? '')}" placeholder="10" inputmode="numeric"><span>%</span></span></label>
        <label>Solo para <small>(correo o teléfono, opcional)</small><input name="para" value="${esc(c.para || '')}" autocomplete="off" placeholder="Cualquier cliente"></label>
        <label>Usos máximos<input name="max" type="number" min="1" step="1" value="${esc(c.max || '')}" placeholder="Sin límite" inputmode="numeric"></label>
        <label>Caduca<input name="caduca" type="date" value="${esc(c.caduca || '')}"></label>
        <label>Pedido mínimo<span class="con-ud"><input name="minimo" type="text" maxlength="12" autocomplete="off" value="${esc(ponEuros(c.minimo))}" placeholder="Sin mínimo" inputmode="decimal"><span>€</span></span></label>
        <label class="chk cup-chk"><input type="checkbox" name="acumulable" ${c.acumulable ? 'checked' : ''}><span>También en productos de oferta</span></label>
        <label class="cup-nota">Nota interna<input name="nota" value="${esc(c.nota || '')}" maxlength="80" autocomplete="off" placeholder="Para quién es o por qué"></label>
        <p class="error" id="cupErr" role="alert" hidden></p>
        <div class="cup-acc"><button class="p">${cupEdit ? 'Guardar cambios' : 'Crear código'}</button>${cupEdit ? '<button type="button" data-adm="cup-nuevo">Cancelar</button>' : ''}</div>
      </form>
      ${l.length ? `<div class="tabla"><table class="cup-t"><thead><tr><th>Código</th><th class="n">Descuento</th><th>Condiciones</th><th class="n">Usado</th><th>Activo</th><th></th></tr></thead><tbody>
      ${l.map((x) => `<tr class="${!x.activo || caducado(x) ? 'oculto' : ''}"><td><b class="cod">${esc(x.codigo)}</b>${x.nota ? `<small>${esc(x.nota)}</small>` : ''}</td><td class="n"><b>−${x.pct} %</b></td>
        <td><small>${[x.para ? `Solo ${esc(x.para)}` : 'Cualquier cliente', x.acumulable ? 'se suma a ofertas' : 'no se suma a ofertas', x.minimo ? `desde ${euro(x.minimo)}` : '', x.caduca ? `${caducado(x) ? 'caducó' : 'hasta'} el ${fechaC(x.caduca)}` : ''].filter(Boolean).join(' · ')}</small></td>
        <td class="n">${x.usos}${x.max ? ` / ${x.max}` : ''}</td>
        <td><button class="interr" role="switch" aria-checked="${!!x.activo}" data-adm="cup-activo" data-cod="${esc(x.codigo)}" aria-label="${x.activo ? 'Desactivar' : 'Activar'} ${esc(x.codigo)}"><i></i><span>${x.activo ? 'Activo' : 'Apagado'}</span></button></td>
        <td class="acc"><button data-adm="cup-editar" data-cod="${esc(x.codigo)}">Editar</button><button data-adm="cup-borrar" data-cod="${esc(x.codigo)}">Borrar</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="vacio">Todavía no hay códigos.</div>'}</div>`;
  }
  function guardaCupon(f) {
    if (Number.isNaN(leeEuros(f.minimo.value))) { const e = $('cupErr'); e.textContent = 'El pedido mínimo no es un importe válido. Escríbelo así: 30 o 29,90.'; e.hidden = false; return; }
    const d = { codigo: f.codigo.value, pct: Math.round(Number(f.pct.value)), para: f.para.value.trim(), max: f.max.value ? Math.round(Number(f.max.value)) : null, caduca: f.caduca.value || null, minimo: leeEuros(f.minimo.value) || 0, acumulable: f.acumulable.checked, nota: f.nota.value.trim() };
    if (!f.pct.value) { const e = $('cupErr'); e.textContent = f.codigo.value.trim() ? 'Escribe cuánto descuento hace, por ejemplo 10.' : 'Escribe el código y cuánto descuento hace.'; e.hidden = false; (f.codigo.value.trim() ? f.pct : f.codigo).focus(); return; }
    delete f.dataset.sucio; const err = TO.guardarCupon(d, cupEdit); if (err) { f.dataset.sucio = '1'; const e = $('cupErr'); e.textContent = err; e.hidden = false; return; }
    // se repite lo guardado: así se ve al momento si algo no era lo que se quería
    const pide = [`−${d.pct} %`, d.minimo ? `desde ${euro(d.minimo)}` : '', d.max ? `${d.max} ${d.max === 1 ? 'uso' : 'usos'}` : '', d.caduca ? `hasta el ${fechaC(d.caduca)}` : '', d.para ? `solo ${d.para}` : ''].filter(Boolean).join(', ');
    toast(`${d.codigo.toUpperCase()} ${cupEdit ? 'guardado' : 'creado'}: ${pide}.`); cupEdit = null; window.ADMIN.repinta();
  }

  // búsqueda: nombre, marca, categoría, sabores/tallas, palabras clave, descripción y referencia; aguanta faltas («protiena», «saucero»)
  const textoDe = (p) => norm(`${p.nombre} ${p.marca || ''} ${nombreCat(p.cat)} ${(p.variantes?.todas || p.variantes?.opciones || []).join(' ')} ${(p.claves || []).join(' ')} ${p.id}`);
  const conDetalle = (p) => `${textoDe(p)} ${norm(p.detalle || '')}`;
  const bajo = (p) => !p.servicio && TO.stock(p.id) <= (TO.E().productos[p.id]?.minimo ?? 0);
  function lista() {
    const base = C.todos.filter((p) => !p.servicio || filtro === 'todos')
      .filter((p) => !fCat || p.cat === fCat)
      .filter((p) => !fMarca || p.marca === fMarca)
      .filter((p) => filtro === 'todos' || (filtro === 'oferta' ? p.antes : filtro === 'ocultos' ? p.oculto : filtro === 'nuevos' ? p.nuevo : filtro === 'sinfoto' ? sinFoto(p) : filtro === 'agotados' ? !p.servicio && TO.stock(p.id) <= 0 : filtro === 'bajo' ? bajo(p) : true));
    const busca = (w, tx = textoDe) => base.filter((p) => !w || w.split(' ').every((x) => tx(p).includes(x) || tx(p).includes(x.replace(/e?s$/, ''))));
    let w = norm(q); let l = busca(w); corregida = '';
    if (w && !l.length) l = busca(w, conDetalle); // si no sale por nombre, marca, sabor o referencia, se mira la descripción
    if (w && !l.length && TO.corrige) { const c = TO.corrige(w); if (c !== w) { corregida = c; l = busca(c); } }
    const nom = (p) => norm(p.nombre);
    const peso = (p) => (w && nom(p).startsWith(norm(corregida || w)) ? 0 : 1); // lo que empieza por lo buscado, primero
    return l.sort((a, b) => orden === 'nombre' ? nom(a).localeCompare(nom(b)) : orden === 'precio' ? a.precio - b.precio : orden === 'precio-desc' ? b.precio - a.precio : orden === 'stock' ? TO.stock(a.id) - TO.stock(b.id)
      : peso(a) - peso(b) || (b.creado || 0) - (a.creado || 0)); // por defecto: lo recién creado, arriba
  }
  function ambitos() {
    return [['todo', 'Todo el catálogo'], ...C.categorias.filter((c) => C.todos.some((p) => p.cat === c.id && !p.servicio)).map((c) => [`cat:${c.id}`, `Categoría: ${c.nombre}`]), ...marcas().map((m) => [`marca:${m}`, `Marca: ${m}`])];
  }
  const filtroAmbito = (a) => (p) => !p.servicio && !p.oculto && (a === 'todo' || (a.startsWith('cat:') ? p.cat === a.slice(4) : p.marca === a.slice(6)));

  function vista() {
    const l = lista(); const T = C.todos;
    const nOfe = T.filter((p) => p.antes).length; const nOc = T.filter((p) => p.oculto).length;
    const chips = [['todos', `Todos (${T.length})`], ['oferta', `En oferta (${nOfe})`], ['nuevos', 'Novedades'], ['bajo', `Stock bajo (${T.filter(bajo).length})`], ['agotados', 'Agotados'], ['sinfoto', 'Sin foto'], ['ocultos', `Ocultos (${nOc})`]];
    return `${window.ACCESO?.revisor?.() ? '<p class="intro">Esta cuenta es de solo lectura: puedes verlo todo, pero no cambiar nada.</p>' : ''}
      <div class="adm-barra"><button class="p" data-adm="nuevo">+ Nuevo producto</button>
        <span class="busca-c"><input class="buscar" id="qProd" type="search" placeholder="Buscar por nombre, marca o sabor…" value="${esc(q)}" aria-label="Buscar producto" autocomplete="off"></span>
        <select id="fMarcaProd" class="sel-c" aria-label="Marca"><option value="">Todas las marcas</option>${marcas().map((m) => `<option ${fMarca === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>
        <select id="ordenProd" class="sel-c" aria-label="Ordenar">${[['recientes', 'Recientes primero'], ['nombre', 'Nombre (A-Z)'], ['precio', 'Precio: de menor a mayor'], ['precio-desc', 'Precio: de mayor a menor'], ['stock', 'Menos stock primero']].map(([k, t]) => `<option value="${k}" ${orden === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <select id="fCatProd" class="sel-c" aria-label="Categoría"><option value="">Todas las categorías</option>${C.categorias.map((c) => `<option value="${esc(c.id)}" ${fCat === c.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></div>
      <div class="filtros">${chips.map(([k, t]) => `<button class="chip ${filtro === k ? 'sel' : ''}" data-fprod="${k}">${t}</button>`).join('')}</div>
      <p class="res-busca" aria-live="polite">${q || fMarca || fCat || filtro !== 'todos' ? `<b>${l.length}</b> ${l.length === 1 ? 'producto' : 'productos'}${q ? ` para «${esc(q)}»` : ''}${corregida ? ` · buscando «<b>${esc(corregida)}</b>» (corregido)` : ''} <button class="enl-limpia" data-adm="limpia-busca">Quitar filtros</button>${!q && filtro === 'todos' && !!fCat !== !!fMarca ? ' <button class="enl-limpia" data-adm="rebaja-grupo">Rebajarlos todos</button>' : ''}` : `${T.length} productos en el catálogo`}</p>
      ${l.length ? `<div class="tabla"><table class="adm-t"><thead><tr><th>Producto</th><th class="n">Precio</th><th class="n">Stock</th><th>En la tienda</th><th></th></tr></thead><tbody>
      ${l.slice(0, limite).map(fila).join('')}</tbody></table></div>${l.length > limite ? `<p class="mas-p"><button data-adm="mas">Ver ${Math.min(60, l.length - limite)} más (quedan ${l.length - limite})</button></p>` : ''}`
      : `<div class="vacio">No hay productos con ese filtro.${q ? ' Prueba con otra palabra.' : ''}</div>`}`;
  }
  function fila(p) {
    const [c, tx] = estadoStock(p.id); const s = E().productos[p.id] || { stock: 0 };
    return `<tr class="${p.oculto ? 'oculto' : ''}"><td class="con-img"><span class="mini">${imagen(p)}</span><span><b>${esc(p.nombre)}</b><small>${esc([p.marca, nombreCat(p.cat)].filter(Boolean).join(' · '))}${p.nuevo ? ' · <em class="et">Novedad</em>' : ''}${p.destacado ? ' · <em class="et">Destacado</em>' : ''}${sinFoto(p) ? ' · <em class="et aviso">Sin foto</em>' : ''}</small></span></td>
      <td class="n"><b>${euro(p.precio)}</b>${p.antes ? `<small><s>${euro(p.antes)}</s> <span class="pill s-oferta">−${pct(p)} %</span></small>` : ''}</td>
      <td class="n">${p.servicio ? '<small>Servicio</small>' : `<span class="uds-c"><button class="uds-b" data-a="menos" data-id="${esc(p.id)}" aria-label="Una menos de ${esc(p.nombre)}">−</button><input class="uds" type="number" min="0" step="1" inputmode="numeric" value="${s.stock}" data-uds="${esc(p.id)}" aria-label="Unidades de ${esc(p.nombre)}"><button class="uds-b" data-a="mas" data-id="${esc(p.id)}" aria-label="Una más de ${esc(p.nombre)}">+</button></span>${!p.servicio && c !== 'ok' ? '' : `<button class="uds-ll" data-a="llega" data-id="${esc(p.id)}" aria-label="Han llegado unidades de ${esc(p.nombre)}">Ha llegado…</button>`}<div class="medidor ${c}"><i style="width:${Math.min(100, (s.stock / Math.max((s.minimo || 1) * 3, 1)) * 100)}%"></i></div><small class="st-${c}">${c === 'ok' ? 'en stock' : c === 'bajo' ? 'bajo mínimo' : tx.toLowerCase()} · aviso al quedar ${s.minimo ?? 0}${(() => { const n = E().espera.filter((x) => x.producto === p.id).length; return n ? ` · <b>${n} ${n === 1 ? 'espera' : 'esperan'}</b>` : ''; })()}</small>${s.stock > 0 ? `<button class="sin-st" data-adm="sin-stock" data-id="${esc(p.id)}" title="Dejar a 0 unidades">Poner sin stock</button>` : ''}`}</td>
      <td><button class="interr" role="switch" aria-checked="${!p.oculto}" data-adm="visible" data-id="${esc(p.id)}" aria-label="${p.oculto ? 'Mostrar' : 'Ocultar'} ${esc(p.nombre)} en la tienda"><i></i><span>${p.oculto ? 'Oculto' : 'Visible'}</span></button></td>
      <td class="acc">${!p.servicio && c !== 'ok' ? `<button class="llega" data-a="llega" data-id="${esc(p.id)}">Ha llegado</button>` : ''}<a class="enl" href="${C._tienda || './'}#p=${encodeURIComponent(p.id)}" target="_blank" rel="noopener" ${p.oculto ? 'hidden' : ''}>Ver</a><button class="p" data-adm="editar" data-id="${esc(p.id)}">Editar</button></td></tr>`;
  }
  // pestaña «Ofertas»: rebajas por grupo, códigos de descuento y lo que está rebajado ahora mismo
  function vistaOfertas() {
    const l = C.todos.filter((p) => (p.antes && p.antes > p.precio) || p.previo).sort((a, b) => pct(b) - pct(a));
    return `${panelRebajas()}${panelCupones()}<div class="bloque of-b"><h3>En oferta ahora <span class="cuenta">${l.length}</span></h3>${l.length ? `<ul class="of-l">${l.map((p) => `<li><span class="mini">${imagen(p)}</span><span><b>${esc(p.nombre)}</b><small>${euro(p.precio)} ${p.antes ? `<s>${euro(p.antes)}</s> · −${pct(p)} %` : `· normal ${euro(p.previo?.antes || p.previo?.precio)} · sin tachado: ya estuvo a este precio en los últimos 30 días`}${p.oculto ? ' · oculto' : ''}</small></span><button class="b2" data-adm="editar" data-id="${esc(p.id)}">Editar</button><button class="b2" data-adm="quita-oferta" data-id="${esc(p.id)}">Quitar oferta</button></li>`).join('')}</ul>` : '<div class="vacio">Ningún producto está rebajado.</div>'}</div>`;
  }
  function panelRebajas() {
    return `<form id="fRebaja" class="bloque adm-reb" data-borrador="rebaja"><div><h3>Rebajar un grupo de productos</h3><p class="intro">Baja el precio de una categoría o una marca entera. Al quitar la rebaja vuelven los precios de antes. Para un solo producto, pulsa «Editar» en Productos.</p></div>
      <label>Aplicar a<select name="ambito">${ambitos().map(([k, t]) => `<option value="${esc(k)}"${k === reb.ambito ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label>Descuento<span class="con-ud"><input name="pct" type="number" min="1" max="90" step="1" value="${esc(String(reb.pct))}" inputmode="numeric"><span>%</span></span></label>
      <p class="reb-cuenta" id="rebCuenta" aria-live="polite"></p>
      <div class="reb-acc"><button class="p">Aplicar rebaja</button><button type="button" data-adm="quitar-rebajas">Quitar las rebajas de este grupo</button></div></form>`;
  }
  function cuentaRebaja() {
    const f = $('fRebaja'); if (!f) return; reb.ambito = f.ambito.value; reb.pct = f.pct.value; const a = f.ambito.value; const n = Number(f.pct.value);
    const l = C.todos.filter(filtroAmbito(a)); const conOferta = l.filter((p) => p.antes).length;
    const cr = `${l.length} ${l.length === 1 ? 'producto' : 'productos'}`; // «143 productos: un 10 % menos» se leía como una rebaja ya puesta
    $('rebCuenta').textContent = n > 0 && n < 91 ? `Al aplicarla, ${cr} ${l.length === 1 ? 'pasará' : 'pasarán'} a costar un ${n} % menos que su precio normal${conOferta ? `, ${conOferta === 1 ? 'incluido 1 que ya tiene' : `incluidos ${conOferta} que ya tienen`} oferta` : ''}.` : `${cr}.`;
  }

  // ---------------------------------------------------------------- editor (panel lateral)
  let dlg; let actual = null; let foto = ''; let fotoIni = ''; let fotosIni = {}; let etiq = null; let etiqIni = null; let subiendo = 0;
  let vars = []; // opciones en edición: { n: nombre, foto, info, ag: agotada }
  const NOMBRES_VAR = ['Sabor', 'Talla', 'Tamaño', 'Formato', 'Color'];
  const FILAS_NU = [['kcal', 'Energía (kcal)'], ['grasas', 'Grasas (g)'], ['saturadas', 'Saturadas (g)'], ['hidratos', 'Hidratos (g)'], ['azucares', 'Azúcares (g)'], ['fibra', 'Fibra (g)'], ['proteinas', 'Proteínas (g)'], ['sal', 'Sal (g)']];
  function montaEditor() {
    if (dlg) return;
    dlg = document.createElement('dialog'); dlg.className = 'editor'; dlg.setAttribute('aria-labelledby', 'edTit');
    const objetivos = (C.objetivos || []).map((o) => `<label class="chk"><input type="checkbox" name="obj" value="${esc(o.id)}"><span>${esc(o.nombre)}</span></label>`).join('');
    dlg.innerHTML = `<form id="fProd" novalidate>
      <header class="ed-cab"><div><h2 id="edTit">Producto</h2><p id="edSub" class="sec"></p></div><button type="button" class="cerrar" data-adm="cerrar" aria-label="Cerrar sin guardar">✕</button></header>
      <div class="ed-cuerpo">
        <div class="ed-campos">
          <label class="campo">Nombre del producto<input name="nombre" required maxlength="120" autocomplete="off" placeholder="Ej.: Creatina Creapure 500 g"></label>
          <div class="dos"><label class="campo">Marca<input name="marca" list="dlMarcas" maxlength="40" autocomplete="off"><datalist id="dlMarcas"></datalist></label>
            <label class="campo">Categoría<select name="cat"></select></label></div>
          <label class="campo" id="edCatNueva" hidden>Nombre de la categoría nueva<input name="catNueva" maxlength="40" autocomplete="off" placeholder="Ej.: Snacks"></label>
          <fieldset class="grupo"><legend>Precio</legend>
            <div class="dos"><label class="campo">Precio de venta<span class="con-ud"><input name="precio" type="text" maxlength="12" autocomplete="off" inputmode="decimal" placeholder="0,00" required><span>€</span></span></label>
              <label class="campo"><span>Precio anterior <small>(si está rebajado: el más bajo de los últimos 30 días; si pones más, se ajusta solo)</small></span><span class="con-ud"><input name="antes" type="text" maxlength="12" autocomplete="off" inputmode="decimal" placeholder="Sin rebaja"><span>€</span></span></label></div>
            <div class="rapidos" role="group" aria-label="Rebaja rápida"><span class="sec">Rebaja rápida:</span>${[10, 15, 20, 25].map((n) => `<button type="button" data-rapida="${n}">−${n} %</button>`).join('')}<button type="button" data-rapida="0">Quitar rebaja</button></div>
          </fieldset>
          <fieldset class="grupo"><legend>Stock</legend><div class="dos"><label class="campo">Unidades en tienda<input name="stock" type="number" min="0" step="1" inputmode="numeric"></label>
            <label class="campo">Avisarme cuando queden<input name="minimo" type="number" min="0" step="1" inputmode="numeric"></label></div></fieldset>
          <label class="campo"><span>Descripción <small>(la ve el cliente y la usa el asistente)</small></span><textarea name="detalle" rows="4" maxlength="900" placeholder="Para qué sirve, cómo se toma, cuántas tomas trae…"></textarea></label>
          <fieldset class="grupo" id="edOpc"><legend>Sabores, tallas o formatos</legend>
            <label class="campo">¿Qué elige el cliente?<select name="varNombre"></select></label>
            <div id="edVarsC" hidden><ul class="ed-vars" id="edVars"></ul>
              <label class="ed-mas-t" for="edOps" id="edOpsT">¿Qué sabores hay?</label><div class="ed-mas"><input id="edOps" name="varOps" autocomplete="off" placeholder="Escribe uno, o varios separados por comas"><button type="button" data-adm="var-mas">Añadir</button></div></div>
          </fieldset>
          <details class="grupo ed-det"><summary>Más información del producto</summary>
            <label class="campo">Cómo se toma o se usa<textarea name="uso" rows="2" maxlength="700" placeholder="Ej.: 1 cacito con 250 ml de agua, después de entrenar"></textarea></label>
            <label class="campo">Ingredientes y alérgenos<textarea name="ingredientes" rows="3" maxlength="1500" placeholder="Copia aquí los de la etiqueta"></textarea></label>
            <div class="campo">Foto de la etiqueta<div class="ed-etq"><span class="ed-etq-f" id="edEtq"></span><label class="btn-f">Subir foto<input type="file" name="archivoEtq" accept="image/*" class="vh-i"></label><button type="button" data-adm="quitar-etq">Quitar</button></div></div>
          </details>
          <details class="grupo ed-det" id="edNutri"><summary>Información nutricional</summary>
            <div class="dos"><label class="campo">Una ración es<input name="nuRacion" maxlength="60" autocomplete="off" placeholder="Ej.: 30 g (1 cacito)"></label>
              <label class="campo">La tabla va por<select name="nuBase"><option>100 g</option><option>100 ml</option></select></label></div>
            <table class="ed-nu"><thead><tr><th></th><th>Por 100</th><th>Por ración</th></tr></thead><tbody>${FILAS_NU.map(([k, t]) => `<tr><th scope="row">${t}</th><td><input name="nu100_${k}" inputmode="decimal" autocomplete="off" maxlength="8" aria-label="${t} por 100"></td><td><input name="nuRac_${k}" inputmode="decimal" autocomplete="off" maxlength="8" aria-label="${t} por ración"></td></tr>`).join('')}</tbody></table>
            <label class="campo"><span>Otros componentes por ración <small>(uno por línea: nombre; cantidad; % VRN)</small></span><textarea name="nuActivos" rows="3" maxlength="2500" placeholder="Vitamina D; 25 µg; 500 %"></textarea></label>
          </details>
          ${objetivos ? `<fieldset class="grupo"><legend>Sale en «¿Qué tomar según tu meta?»</legend><div class="chks">${objetivos}</div></fieldset>` : ''}
          <fieldset class="grupo"><legend>En la tienda</legend><div class="chks">
            <label class="chk"><input type="checkbox" name="visible"><span>Visible en la tienda</span></label>
            <label class="chk"><input type="checkbox" name="destacado"><span>Destacado en portada</span></label>
            <label class="chk"><input type="checkbox" name="nuevo"><span>Marcar como novedad</span></label></div></fieldset>
        </div>
        <aside class="ed-lado">
          <div class="campo">Foto<div class="ed-foto" id="edFoto"></div>
            <div class="foto-acc"><label class="btn-f">Subir foto<input type="file" name="archivo" accept="image/*" class="vh-i"></label><button type="button" data-adm="quitar-foto">Quitar</button></div>
            <input name="url" type="url" placeholder="…o pega el enlace de una imagen" autocomplete="off" aria-label="Enlace de la imagen"></div>
          <div class="campo">Así se verá en la tienda<div class="ed-prev" id="edPrev" aria-live="polite"></div></div>
        </aside>
      </div>
      <p class="error" id="edErr" role="alert" hidden></p>
      <footer class="ed-pie"><button type="button" class="peligro" data-adm="borrar">Eliminar</button><button type="button" data-adm="duplicar">Duplicar</button><span class="hueco"></span>
        <button type="button" data-adm="cerrar">Cancelar</button><button class="p" type="submit">Guardar</button></footer></form>`;
    document.body.append(dlg);
    dlg.addEventListener('input', (e) => { $('edErr').hidden = true; if (/^nu/.test(e.target.name)) $('edNutri').dataset.tocada = '1'; const li = e.target.closest('[data-var]'); if (li) leeVar(li); previa(); });
    dlg.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || !e.target.matches('[name=varOps],[data-v=n]')) return; e.preventDefault(); if (e.target.name === 'varOps') masVars(); }); /* Intro añade la opción, no guarda el producto a medias */
    dlg.addEventListener('change', (e) => { if (e.target.name === 'archivo') subeFoto(e.target.files[0], 900, () => foto, (u) => { foto = u; $('fProd').url.value = ''; });
      if (e.target.name === 'archivoEtq') subeFoto(e.target.files[0], 1400, () => etiq, (u) => { etiq = u; pintaEtq(); });
      if (e.target.dataset.v === 'foto') { const v = vars[Number(e.target.closest('[data-var]').dataset.var)]; subeFoto(e.target.files[0], 900, () => v.foto, (u) => { v.foto = u; pintaVars(); }); }
      if (e.target.name === 'cat') $('edCatNueva').hidden = e.target.value !== '+'; if (e.target.name === 'cat' && e.target.value === '+') $('fProd').catNueva.focus();
      if (e.target.name === 'varNombre') { pintaVars(); if (e.target.value && !vars.length) $('fProd').varOps.focus(); }
      if (e.target.type === 'file') e.target.value = ''; /* para poder elegir otra vez la misma foto */ if (e.target.name === 'url') { foto = e.target.value.trim(); previa(); } });
    dlg.addEventListener('submit', (e) => { e.preventDefault(); guarda(); });
    dlg.addEventListener('cancel', (e) => { if (e.target !== dlg || !dlg.dataset.sucio) return; e.preventDefault(); cierra(); }); // Escape con cambios a medias
    // «actual» solo se fija al abrir: el aviso de cierre del navegador llega con retraso y podía borrar el producto en edición
  }
  function leeVar(li) { const v = vars[Number(li.dataset.var)]; if (!v) return; v.n = li.querySelector('[data-v=n]').value; v.info = li.querySelector('[data-v=info]').value; v.ag = !li.querySelector('[data-v=hay]').checked; li.classList.toggle('agot', v.ag); }
  function pintaVars() {
    const f = $('fProd'); const t = f.varNombre.value; $('edVarsC').hidden = !t; if (!t) return; const min = t.toLowerCase(); { const l = /[aeiou]$/.test(min) ? `${min}s` : `${min}es`; $('edOpsT').textContent = vars.length ? `Añadir más ${l}` : `¿Qué ${l} hay?`; }
    $('edVars').innerHTML = vars.map((v, i) => `<li data-var="${i}" class="${v.ag ? 'agot' : ''}">
      <label class="ev-foto" title="Foto de este ${esc(min)}">${v.foto ? `<img src="${esc(v.foto)}" alt="">` : '<span>+ foto</span>'}<input type="file" data-v="foto" accept="image/*" class="vh-i" aria-label="Foto de ${esc(v.n || min)}"></label>
      <div class="ev-c"><input data-v="n" value="${esc(v.n)}" maxlength="60" autocomplete="off" aria-label="Nombre">
        <textarea data-v="info" rows="1" maxlength="600" placeholder="Información solo de este ${esc(min)} (opcional)" aria-label="Información de ${esc(v.n || min)}">${esc(v.info)}</textarea>
        <div class="ev-a"><label class="chk"><input type="checkbox" data-v="hay" aria-label="${esc(v.n || min)}: disponible" ${v.ag ? '' : 'checked'}><span>Disponible</span></label>${i ? `<button type="button" data-adm="var-sube" data-i="${i}" aria-label="Mover ${esc(v.n)} hacia arriba">Mover arriba</button>` : ''}${v.foto ? `<button type="button" data-adm="var-sinfoto" data-i="${i}">Quitar foto</button>` : ''}<button type="button" data-adm="var-quita" data-i="${i}" aria-label="Quitar ${esc(v.n)}">Quitar</button></div></div></li>`).join('');
  }
  function masVars() { const f = $('fProd'); let rep = ''; for (const n of f.varOps.value.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean)) { if (vars.some((v) => norm(v.n) === norm(n))) { rep = n; continue; } vars.push({ n: n.slice(0, 60), foto: '', info: '', ag: false }); } f.varOps.value = ''; pintaVars(); previa(); if (rep) error(`«${rep}» ya estaba en la lista.`); }
  function pintaEtq() { $('edEtq').innerHTML = etiq ? `<img src="${esc(etiq)}" alt="Etiqueta">` : '<small>Sin foto</small>'; $('fProd').querySelector('[data-adm=quitar-etq]').hidden = !etiq; }
  // tabla nutricional: solo se guarda si se ha tocado (si no, sigue valiendo la que ya tenía)
  const numNu = (t) => { const s = String(t || '').trim().replace(',', '.'); if (!s) return null; if (/^\d+(\.\d+)?$/.test(s)) return Number(s); return /^[<~]\s*\d+(\.\d+)?$/.test(s) ? s.replace('.', ',') : NaN; };
  function ponNutri(p) {
    const f = $('fProd'); const n = TO.nutriDe(p) || {}; f.nuRacion.value = n.racion || ''; f.nuBase.value = /ml/.test(n.base || '') ? '100 ml' : '100 g'; const v = (x) => (x == null ? '' : String(x).replace('.', ','));
    for (const [k] of FILAS_NU) { f[`nu100_${k}`].value = v(n.p100?.[k]); f[`nuRac_${k}`].value = v(n.prac?.[k]); }
    f.nuActivos.value = (n.activos || []).map((a) => [a.n, a.c, a.vrn].filter(Boolean).join('; ')).join('\n'); delete $('edNutri').dataset.tocada; $('edNutri').hidden = !!p.servicio || n.tipo === 'pack';
  }
  function leeNutri() {
    const f = $('fProd'); const col = (pre) => { const o = {}; for (const [k] of FILAS_NU) { const x = numNu(f[`${pre}_${k}`].value); if (x != null) o[k] = x; } if (typeof o.kcal === 'number') o.kj = Math.round(o.kcal * 4.184); return Object.keys(o).length ? o : null; };
    const p100 = col('nu100'); const prac = col('nuRac'); const activos = f.nuActivos.value.split('\n').map((l) => l.split(';').map((x) => x.trim())).filter((x) => x[0]).map(([n, c, vrn]) => ({ n, c: c || '', vrn: vrn || null }));
    if (!p100 && !prac && !activos.length) return null; const base = f.nuBase.value; const g = Number((f.nuRacion.value.match(/(\d+(?:[.,]\d+)?)\s*(?:g|ml)\b/) || [])[1]?.replace(',', '.')) || undefined;
    return { tipo: p100 || prac ? 'macros' : 'dosis', racion: f.nuRacion.value.trim(), base, ud: /ml/.test(base) ? 'ml' : 'g', ...(g ? { g } : {}), p100, prac, activos, fuente: 'equipo' };
  }
  function abre(id, copiaDe) {
    montaEditor(); const f = $('fProd'); f.reset(); $('edErr').hidden = true;
    const p = id ? TO.prodCfg(id) : copiaDe ? { ...TO.prodCfg(copiaDe), nombre: `${TO.prodCfg(copiaDe).nombre} (copia)`, id: null } : { cat: fCat || C.categorias[0].id, objetivos: [] };
    actual = id || null; const s = id ? E().productos[id] : { stock: copiaDe ? 0 : 10, minimo: 3 };
    $('dlMarcas').innerHTML = marcas().map((m) => `<option value="${esc(m)}">`).join('');
    $('edTit').textContent = id ? 'Editar producto' : copiaDe ? 'Duplicar producto' : 'Nuevo producto';
    $('edSub').textContent = id ? `${nombreCat(p.cat)} · ref. ${p.id}` : 'Rellena lo básico: nombre, precio y categoría (y mejor con foto). Lo demás puedes completarlo después.';
    f.nombre.value = p.nombre || ''; f.marca.value = p.marca || ''; f.cat.value = p.cat; f.precio.value = ponEuros(p.precio); f.antes.value = ponEuros(p.antes);
    f.stock.value = s?.stock ?? 0; f.stock.dataset.abierto = f.stock.value; /* para saber si se tocó */ f.minimo.value = s?.minimo ?? 3; f.detalle.value = p.detalle || ''; { const gs = f.stock.closest('fieldset'); if (gs) gs.hidden = !!p.servicio; } /* un plan no tiene unidades: el stock no se enseña */
    f.cat.innerHTML = C.categorias.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('') + '<option value="+">+ Categoría nueva…</option>'; f.cat.value = p.cat; $('edCatNueva').hidden = true;
    { const v = p.variantes; const nv = v?.nombre || ''; f.varNombre.innerHTML = `<option value="">Nada: es un producto único</option>${[...new Set([...NOMBRES_VAR, nv].filter(Boolean))].map((x) => `<option>${esc(x)}</option>`).join('')}`; f.varNombre.value = nv;
      vars = (v?.todas || v?.opciones || []).map((o) => ({ n: o, foto: v.fotos?.[o] || '', info: v.info?.[o] || '', ag: (v.agotadas || []).includes(o) })); pintaVars(); $('edOpc').hidden = !!p.servicio; }
    f.uso.value = p.uso || ''; f.ingredientes.value = p.ingredientes || ''; etiq = p.etiqueta !== undefined ? p.etiqueta : C.etiquetas?.[id || copiaDe] || null; etiqIni = id ? etiq : null; pintaEtq(); ponNutri(p); if (copiaDe && TO.nutriDe(TO.prodCfg(copiaDe))) { ponNutri(TO.prodCfg(copiaDe)); $('edNutri').dataset.tocada = '1'; } /* la copia lleva su propia tabla */
    dlg.querySelectorAll('.ed-det').forEach((x) => { x.open = false; }); subiendo = 0;
    f.querySelectorAll('[name=obj]').forEach((x) => { x.checked = (p.objetivos || []).includes(x.value); });
    f.visible.checked = !p.oculto; f.destacado.checked = !!p.destacado; f.nuevo.checked = id ? !!p.nuevo : true;
    foto = sinFoto(p) ? '' : (p.grande || p.img || ''); fotoIni = foto; fotosIni = { img: p.img || null, grande: p.grande || p.img || null }; f.url.value = /^https?:/.test(foto) ? foto : ''; /* la ruta interna de la foto no se enseña */
    f.querySelector('[data-adm=borrar]').hidden = !id; f.querySelector('[data-adm=duplicar]').hidden = !id;
    f.querySelector('[data-adm=borrar]').textContent = 'Eliminar'; delete f.querySelector('[data-adm=borrar]').dataset.seguro;
    previa(); delete dlg.dataset.sucio; dlg.showModal(); dlg.querySelector('.ed-cuerpo').scrollTop = 0; inicial = id ? leer() : null; (id ? f.precio : f.nombre).focus();
  }
  // Se guarda solo lo que se ha tocado: con la ficha abierta, otra persona del equipo puede haber cambiado el precio y no hay que devolverlo al de antes
  let inicial = null;
  function tocado(d) {
    if (!inicial) return d; const igual = (k) => JSON.stringify(d[k] ?? null) === JSON.stringify(inicial[k] ?? null); const r = {};
    for (const l of [['nombre'], ['marca'], ['cat'], ['precio', 'antes'], ['minimo'], ['detalle'], ['variantes'], ['objetivos'], ['oculto'], ['destacado'], ['nuevo'], ['img', 'grande']]) if (!l.every(igual)) for (const k of l) r[k] = d[k]; // el precio y el anterior van juntos
    if ('stock' in d) { r.stock = d.stock; r.stockDe = Number($('fProd').stock.dataset.abierto); } return r;
  }
  function leer() {
    const f = $('fProd'); const vs = vars.map((v) => ({ ...v, n: v.n.trim(), info: v.info.trim() })).filter((v) => v.n); const dic = (k) => { const o = {}; for (const v of vs) if (v[k]) o[v.n] = v[k]; return Object.keys(o).length ? o : null; }; const fotos = dic('foto'); const info = dic('info'); const agotadas = vs.filter((v) => v.ag).map((v) => v.n);
    const variantes = f.varNombre.value && vs.length ? { nombre: f.varNombre.value, opciones: vs.map((v) => v.n), ...(fotos ? { fotos } : {}), ...(info ? { info } : {}), ...(agotadas.length ? { agotadas } : {}) } : null;
    return { nombre: f.nombre.value.trim(), marca: f.marca.value.trim(), ...(f.cat.value === '+' ? { catNueva: f.catNueva.value.trim() } : { cat: f.cat.value }), precio: leeEuros(f.precio.value), antes: leeEuros(f.antes.value),
      // el stock solo se envía si se cambió en el editor: si entra una venta mientras está abierto, no se pisa con el valor de antes
      ...(f.stock.value !== f.stock.dataset.abierto || !actual ? { stock: f.stock.value === '' ? 0 : Number(f.stock.value) } : {}), minimo: f.minimo.value === '' ? 3 : Number(f.minimo.value), detalle: f.detalle.value.trim(),
      variantes, uso: f.uso.value.trim(), ingredientes: f.ingredientes.value.trim(), ...(etiq !== etiqIni ? { etiqueta: etiq } : {}), ...($('edNutri').dataset.tocada ? { nutri: leeNutri() } : {}), objetivos: [...f.querySelectorAll('[name=obj]:checked')].map((x) => x.value),
      oculto: !f.visible.checked, destacado: f.destacado.checked, nuevo: f.nuevo.checked, ...(foto === fotoIni ? (actual ? {} : fotosIni) : { img: foto || null, grande: foto || null }) }; /* sin foto nueva no se toca: la miniatura y la grande pueden ser distintas */
  }
  // cerrar con cambios sin guardar los tiraba sin decir nada: ahora se pregunta
  async function cierra() { if (!dlg.dataset.sucio || await window.PIDE({ titulo: '¿Salir sin guardar?', texto: 'Has cambiado cosas de este producto y no se han guardado.', ok: 'Salir sin guardar' })) dlg.close(); }
  function previa() {
    if (dlg) dlg.dataset.sucio = '1'; // todo lo que cambia algo pasa por aquí
    const d = leer(); if (d.stock == null) d.stock = Number($('fProd').stock.value) || 0; /* leer() no manda el stock si no se tocó: la vista previa lo necesita igual */ const img = foto || C.sinFoto;
    $('edFoto').innerHTML = img ? `<img src="${esc(img)}" alt="">` : '<span class="sec">Sin foto</span>';
    $('edFoto').classList.toggle('vacia', !foto);
    const p = d.antes && d.antes > d.precio ? Math.round((1 - d.precio / d.antes) * 100) : 0;
    $('edPrev').innerHTML = `<div class="tarj-p">${p ? `<span class="badge">−${p} %</span>` : d.nuevo ? '<span class="badge nv">Nuevo</span>' : ''}<span class="tp-img">${img ? `<img src="${esc(img)}" alt="">` : ''}</span>
      <small>${esc(d.marca)}</small><b>${esc(d.nombre || 'Nombre del producto')}</b><span class="tp-precio">${d.precio > 0 ? euro(d.precio) : '— €'}${p ? ` <s>${euro(d.antes)}</s>` : ''}</span>
      <span class="tp-stock">${d.oculto ? 'Oculto: no sale en la tienda' : d.stock > d.minimo ? 'En stock' : d.stock > 0 ? 'Últimas unidades' : 'Agotado (se puede pedir aviso)'}</span>${d.variantes ? `<span class="tp-var">${esc(d.variantes.nombre)}: ${esc(d.variantes.opciones.join(' · '))}</span>` : ''}</div>`;
  }
  // reduce la foto y, con servidor, la sube como archivo. «lee» y «pon» dicen dónde va (producto, sabor o etiqueta); si falla, se queda la de antes
  function subeFoto(file, lado, lee, pon) {
    if (!file) return; if (!file.type.startsWith('image/')) { error('Ese archivo no es una imagen.'); return; }
    const antes = lee(); const lector = new FileReader(); lector.onerror = () => error('No se ha podido leer la imagen.');
    lector.onload = () => { const im = new Image(); im.onerror = () => error('No se ha podido leer la imagen. Prueba con una foto JPG o PNG.');
      im.onload = async () => { const k = Math.min(1, lado / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
        const local = cv.toDataURL('image/jpeg', 0.85); pon(local); previa(); if (!TO.servidor?.().api) return;
        subiendo++; try { const url = await TO.subeFoto(local); if (lee() !== local) return; if (url) pon(url); else { pon(antes); error('No se ha podido subir la foto. Prueba otra vez.'); } previa(); } finally { subiendo = Math.max(0, subiendo - 1); } };
      im.src = lector.result; };
    lector.readAsDataURL(file);
  }
  function error(t) { const e = $('edErr'); e.textContent = t; e.hidden = false; }
  function guarda() {
    if (!dlg.open) return; // nunca se guarda desde un editor cerrado
    const f = $('fProd'); if (f.varNombre.value && f.varOps.value.trim()) masVars(); /* lo escrito sin pulsar «Añadir» también cuenta */
    if (subiendo) return error('Espera un momento: la foto todavía se está subiendo.');
    const d = leer();
    if ('catNueva' in d && !d.catNueva) return error('Escribe el nombre de la categoría nueva.');
    if (f.varNombre.value) { const ns = vars.map((v) => norm(v.n)); if (!ns.filter(Boolean).length) return error(`Añade al menos una opción de ${f.varNombre.value.toLowerCase()}, o elige «Nada».`); if (ns.some((x) => !x)) return error('Hay una opción sin nombre: escríbelo o quítala.'); const rep = vars.find((v, i) => ns.indexOf(norm(v.n)) !== i); if (rep) return error(`«${rep.n}» está repetido.`); if (d.variantes.agotadas?.length === d.variantes.opciones.length) return error('Todas las opciones están sin marcar como disponibles. Si no queda nada, deja las disponibles y pon el stock a 0.'); }
    if ($('edNutri').dataset.tocada && FILAS_NU.some(([k]) => ['nu100', 'nuRac'].some((c) => Number.isNaN(numNu(f[`${c}_${k}`].value))))) { $('edNutri').open = true; return error('En la tabla nutricional solo van números (por ejemplo 7,5 o <0,5).'); }
    if (!d.nombre) return error('Ponle un nombre al producto.');
    if (Number.isNaN(d.precio)) return error('El precio no es un importe válido. Escríbelo así: 24,90.');
    if (Number.isNaN(d.antes)) return error('El precio anterior no es un importe válido. Escríbelo así: 29,90 (o déjalo vacío).');
    if (!(d.precio > 0)) return error('El precio tiene que ser mayor que 0.');
    if (d.antes != null && d.antes <= d.precio) return error('El precio anterior tiene que ser mayor que el de venta (o déjalo vacío si no está rebajado).');
    if (d.stock < 0 || d.minimo < 0) return error('El stock no puede ser negativo.');
    const nuevo = !actual; const c = nuevo ? d : tocado(d); const habia = actual ? E().productos[actual]?.stock : 0; const id = TO.guardarProducto({ ...c, id: actual });
    const movido = c.stockDe != null && habia !== c.stockDe ? ` Mientras lo editabas las unidades han pasado de ${c.stockDe} a ${habia}: quedan ${E().productos[id].stock}.` : '';
    dlg.close(); toast(nuevo ? `«${d.nombre}» añadido${d.oculto ? ' (oculto)' : ': ya está en la tienda'}.` : `Guardado. ${d.oculto ? 'El producto está oculto en la tienda.' : 'La tienda ya lo muestra así.'}${movido}`);
    const fila = document.querySelector(`[data-adm=editar][data-id="${CSS.escape(id)}"]`)?.closest('tr'); if (fila) { fila.classList.add('recien'); fila.scrollIntoView({ block: 'nearest' }); }
  }

  // ---------------------------------------------------------------- eventos (los llama el panel)
  function click(b, d) {
    if (d.adm === 'limpia-busca') { q = ''; fCat = ''; fMarca = ''; filtro = 'todos'; limite = 60; window.ADMIN.repinta(); return true; }
    if (d.fprod) { filtro = d.fprod; limite = 60; window.ADMIN.repinta(); return true; }
    if (d.rapida != null) { const f = $('fProd'); const n = Number(d.rapida); const base = leeEuros(f.antes.value) || leeEuros(f.precio.value); if (!(base > 0)) return true;
      if (n) { f.antes.value = ponEuros(base); f.precio.value = ponEuros(Math.round(base * (1 - n / 100) * 100) / 100); } else if (f.antes.value) { f.precio.value = ponEuros(leeEuros(f.antes.value)); f.antes.value = ''; } previa(); return true; }
    if (d.adm === 'rebaja-grupo') { const g = fCat ? `cat:${fCat}` : `marca:${fMarca}`; document.querySelector('#pest [data-p="ofertas"]')?.click(); const f = $('fRebaja'); if (f && [...f.ambito.options].some((o) => o.value === g)) { f.ambito.value = g; cuentaRebaja(); f.scrollIntoView({ block: 'center' }); f.pct.focus(); f.pct.select?.(); } return true; }
    if (!d.adm) return false;
    const a = d.adm;
    if (a === 'var-mas') { masVars(); $('fProd').varOps.focus(); return true; }
    if (a === 'var-quita') { vars.splice(Number(d.i), 1); pintaVars(); previa(); return true; }
    if (a === 'var-sube') { const i = Number(d.i); [vars[i - 1], vars[i]] = [vars[i], vars[i - 1]]; pintaVars(); previa(); return true; }
    if (a === 'var-sinfoto') { vars[Number(d.i)].foto = ''; pintaVars(); return true; }
    if (a === 'quitar-etq') { etiq = null; pintaEtq(); return true; }
    if (a === 'quita-oferta') { const p = TO.prodCfg(d.id); TO.rebaja((x) => x.id === d.id, 0, p.nombre); toast(`«${p.nombre}» vuelve a ${euro(TO.prodCfg(d.id).precio)}.`); return true; }
    if (a === 'cup-nuevo') { cupEdit = null; window.ADMIN.repinta(); return true; }
    if (a === 'cup-editar') { cupEdit = d.cod; window.ADMIN.repinta(); document.querySelector('#fCuponAdm [name=codigo]')?.focus(); return true; }
    if (a === 'cup-activo') { const x = TO.cupones().find((c) => c.codigo === d.cod); TO.guardarCupon({ ...x, activo: !x.activo }, x.codigo); toast(x.activo ? `Cupón ${x.codigo} desactivado.` : `Cupón ${x.codigo} activo.`); return true; }
    if (a === 'cup-borrar') { if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = '¿Seguro?'; return true; } TO.borrarCupon(d.cod); toast(`Cupón ${d.cod} borrado.`); return true; }
    if (a === 'sin-stock') { const p = TO.prodCfg(d.id); TO.ponerStock(d.id, 0); toast(`«${p.nombre}» sin stock: en la tienda sale agotado y se puede pedir aviso.${p.variantes ? ` Si solo falta un ${p.variantes.nombre.toLowerCase()}, pulsa «Editar» y quítale «Disponible».` : ''}`); return true; }
    if (a === 'nuevo') abre(null);
    else if (a === 'editar') abre(d.id);
    else if (a === 'cerrar') cierra();
    else if (a === 'duplicar') { const id = actual; dlg.close(); abre(null, id); toast('Copia lista para editar: el stock no se copia, pon sus unidades antes de guardar.'); }
    else if (a === 'borrar') { if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Pulsa otra vez'; return true; } const p = TO.prodCfg(actual); TO.borrarProducto(actual); dlg.close(); toast(`«${p.nombre}» eliminado de la tienda.`); }
    else if (a === 'quitar-foto') { foto = ''; $('fProd').url.value = ''; previa(); }
    else if (a === 'visible') { const p = TO.prodCfg(d.id); const estaba = !!p.oculto; /* los productos creados en el panel cambian en el mismo objeto: se mira antes de guardar */ TO.guardarProducto({ id: d.id, oculto: !estaba }); toast(estaba ? `«${p.nombre}» vuelve a verse en la tienda.` : `«${p.nombre}» oculto: ya no sale en la tienda ni lo ofrece el asistente.`); }
    else if (a === 'mas') { limite += 60; window.ADMIN.repinta(); }
    else if (a === 'quitar-rebajas') { const f = $('fRebaja'); const n = TO.rebaja(filtroAmbito(f.ambito.value), 0, f.ambito.selectedOptions[0]?.textContent || ''); toast(n ? `Rebaja quitada de ${n} productos.` : 'Ese grupo no tenía rebajas.'); }
    return true;
  }
  document.addEventListener('submit', (e) => { if (e.target.id === 'fCuponAdm') { e.preventDefault(); guardaCupon(e.target); } });
  document.addEventListener('change', (e) => {
    const i = e.target.closest?.('[data-uds]'); if (!i) return; const p = TO.prodCfg(i.dataset.uds); const n = Number(i.value);
    if (!(n >= 0) || i.value === '') { i.value = i.defaultValue; return; }
    const de = Number(i.defaultValue); const habia = E().productos[p.id].stock; const av = TO.ponerStock(p.id, n, i.defaultValue) || []; toast(`«${p.nombre}»: ${E().productos[p.id].stock} unidades${habia !== de ? ` (mientras lo cambiabas pasaron de ${de} a ${habia})` : ''}.${av.length ? ` Avisados${window.TIENDA.contactoWhatsapp ? ' por correo' : ' por WhatsApp'}: ${av.join(', ')}.` : ''}`);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches?.('[data-uds]')) { e.preventDefault(); e.target.blur(); } });
  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'fRebaja') return; e.preventDefault(); const f = e.target; const n = Math.round(Number(f.pct.value));
    if (!(n >= 1 && n <= 90)) { $('rebCuenta').textContent = 'Pon un descuento entre 1 y 90 %.'; return; }
    const amb = f.ambito.value; { const cuantos = C.todos.filter(filtroAmbito(amb)).length; if (cuantos > 40 && !(await window.PIDE({ titulo: `¿Rebajar ${cuantos} productos de golpe?`, texto: `Se aplica un ${n} % a todos. Puedes quitar la rebaja después y los precios vuelven a como estaban.`, ok: `Rebajar un ${n} %` }))) return; } const k = TO.rebaja(filtroAmbito(amb), n, f.ambito.selectedOptions[0]?.textContent || ''); toast(k ? `Rebaja del ${n} % aplicada a ${k} productos.${C.todos.some((p) => p.previo && !p.antes) ? ' Los que ya tuvieron este precio hace menos de 30 días van sin tachado: lo pide la ley.' : ' Ya salen en «Ofertas».'}` : `Ese grupo ya tenía una rebaja del ${n} %: no ha cambiado nada.`);
    const g = $('fRebaja'); if (g) { g.ambito.value = amb; g.pct.value = n; cuentaRebaja(); }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'qProd') { q = e.target.value; limite = 60; window.ADMIN.repinta(); }
    if (e.target.closest?.('#fRebaja')) cuentaRebaja();
  });
  document.addEventListener('keydown', (e) => { if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') && document.getElementById('qProd')) { e.preventDefault(); document.getElementById('qProd').focus(); } });
  document.addEventListener('change', (e) => { if (e.target.id === 'fMarcaProd') { fMarca = e.target.value; limite = 60; window.ADMIN.repinta(); } if (e.target.id === 'ordenProd') { orden = e.target.value; window.ADMIN.repinta(); } if (e.target.id === 'fCatProd') { fCat = e.target.value; limite = 60; window.ADMIN.repinta(); } if (e.target.closest?.('#fRebaja')) cuentaRebaja(); });

  window.ADMIN = { vista, vistaOfertas, click, repinta() {}, despues: cuentaRebaja, get editando() { return actual; } };
})();
