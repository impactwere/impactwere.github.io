/* Gestión de productos para el panel: buscar, crear, editar (precio, rebaja, foto, descripción, sabores o tallas,
   stock, visible o no), rebajas por categoría o marca y eliminar. Lo que se guarda aquí se ve al momento en la
   tienda online y lo usa el asistente de la web. En la versión real va detrás de un acceso con contraseña. */
(() => {
  const TO = window.TO; const { C, esc, euro, imagen, norm, estadoStock } = TO;
  const E = () => TO.E();
  const $ = (id) => document.getElementById(id);
  let q = ''; let filtro = 'todos'; let fCat = ''; let fMarca = ''; let orden = 'recientes'; let limite = 60; let rebajasAbierto = false; let corregida = '';
  const pct = (p) => (p.antes ? Math.round((1 - p.precio / p.antes) * 100) : 0);
  const nombreCat = (id) => C.categorias.find((c) => c.id === id)?.nombre || '';
  const marcas = () => [...new Set(C.todos.map((p) => p.marca).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const toast = (t) => { const el = $('toast'); if (!el) return; el.textContent = t; el.classList.add('ver'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('ver'), 4000); };
  const sinFoto = (p) => !p.img || p.img === C.sinFoto;

  // ---------------------------------------------------------------- cupones (en la pestaña Productos)
  let cuponesAbierto = false; let cupEdit = null;
  const fechaC = (f) => (f ? new Date(`${f}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  function panelCupones() {
    const l = TO.cupones(); const c = (cupEdit && l.find((x) => x.codigo === cupEdit)) || {};
    const caducado = (x) => x.caduca && Date.now() > new Date(`${x.caduca}T23:59:59`).getTime();
    return `<div class="bloque adm-cup"><div class="cup-cab"><div><h3>Cupones de descuento</h3><p class="intro">Códigos que el cliente escribe en el carrito. Solo vale uno por pedido y, salvo que lo marques, no se suma a productos que ya están de oferta.</p></div></div>
      <form id="fCuponAdm" class="cup-form" novalidate>
        <label>Código<input name="codigo" value="${esc(c.codigo || '')}" maxlength="24" autocomplete="off" placeholder="VERANO10" required></label>
        <label>Descuento<span class="con-ud"><input name="pct" type="number" min="1" max="90" step="1" value="${esc(c.pct ?? 10)}" inputmode="numeric"><span>%</span></span></label>
        <label>Solo para <small>(correo o teléfono, opcional)</small><input name="para" value="${esc(c.para || '')}" autocomplete="off" placeholder="Cualquier cliente"></label>
        <label>Usos máximos<input name="max" type="number" min="1" step="1" value="${esc(c.max || '')}" placeholder="Sin límite" inputmode="numeric"></label>
        <label>Caduca<input name="caduca" type="date" value="${esc(c.caduca || '')}"></label>
        <label>Pedido mínimo<span class="con-ud"><input name="minimo" type="number" min="0" step="0.01" value="${esc(c.minimo || '')}" placeholder="Sin mínimo" inputmode="decimal"><span>€</span></span></label>
        <label class="chk cup-chk"><input type="checkbox" name="acumulable" ${c.acumulable ? 'checked' : ''}><span>También en productos de oferta</span></label>
        <label class="cup-nota">Nota interna<input name="nota" value="${esc(c.nota || '')}" maxlength="80" autocomplete="off" placeholder="Para quién es o por qué"></label>
        <p class="error" id="cupErr" role="alert" hidden></p>
        <div class="cup-acc"><button class="p">${cupEdit ? 'Guardar cambios' : 'Crear cupón'}</button>${cupEdit ? '<button type="button" data-adm="cup-nuevo">Cancelar</button>' : ''}</div>
      </form>
      ${l.length ? `<div class="tabla"><table class="cup-t"><thead><tr><th>Código</th><th class="n">Descuento</th><th>Condiciones</th><th class="n">Usado</th><th>Activo</th><th></th></tr></thead><tbody>
      ${l.map((x) => `<tr class="${!x.activo || caducado(x) ? 'oculto' : ''}"><td><b class="cod">${esc(x.codigo)}</b>${x.nota ? `<small>${esc(x.nota)}</small>` : ''}</td><td class="n"><b>−${x.pct} %</b></td>
        <td><small>${[x.para ? `Solo ${esc(x.para)}` : 'Cualquier cliente', x.acumulable ? 'se suma a ofertas' : 'no se suma a ofertas', x.minimo ? `desde ${euro(x.minimo)}` : '', x.caduca ? `${caducado(x) ? 'caducó' : 'hasta'} el ${fechaC(x.caduca)}` : ''].filter(Boolean).join(' · ')}</small></td>
        <td class="n">${x.usos}${x.max ? ` / ${x.max}` : ''}</td>
        <td><button class="interr" role="switch" aria-checked="${!!x.activo}" data-adm="cup-activo" data-cod="${esc(x.codigo)}" aria-label="${x.activo ? 'Desactivar' : 'Activar'} ${esc(x.codigo)}"><i></i><span>${x.activo ? 'Activo' : 'Apagado'}</span></button></td>
        <td class="acc"><button data-adm="cup-editar" data-cod="${esc(x.codigo)}">Editar</button><button data-adm="cup-borrar" data-cod="${esc(x.codigo)}">Borrar</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="vacio">Todavía no hay cupones.</div>'}</div>`;
  }
  function guardaCupon(f) {
    const d = { codigo: f.codigo.value, pct: Math.round(Number(f.pct.value)), para: f.para.value.trim(), max: f.max.value ? Math.round(Number(f.max.value)) : null, caduca: f.caduca.value || null, minimo: f.minimo.value ? Number(f.minimo.value) : 0, acumulable: f.acumulable.checked, nota: f.nota.value.trim() };
    const err = TO.guardarCupon(d, cupEdit); if (err) { const e = $('cupErr'); e.textContent = err; e.hidden = false; return; }
    toast(cupEdit ? `Cupón ${d.codigo.toUpperCase()} guardado.` : `Cupón ${d.codigo.toUpperCase()} creado: ya se puede usar en la tienda.`); cupEdit = null; window.ADMIN.repinta();
  }

  // búsqueda: nombre, marca, categoría, sabores/tallas, palabras clave, descripción y referencia; aguanta faltas («protiena», «saucero»)
  const textoDe = (p) => norm(`${p.nombre} ${p.marca || ''} ${nombreCat(p.cat)} ${(p.variantes?.opciones || []).join(' ')} ${(p.claves || []).join(' ')} ${p.id}`);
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
    return `${window.ACCESO?.revisor?.() ? '<p class="intro">Esta cuenta es de solo lectura: puedes verlo todo, pero no cambiar nada.</p>' : `<p class="intro">Lo que cambies aquí sale al momento en la web y en el chat de la tienda.</p>`}
      <div class="adm-barra"><button class="p" data-adm="nuevo">+ Nuevo producto</button><button class="sec-b ${rebajasAbierto ? 'sel' : ''}" data-adm="rebajas" aria-expanded="${rebajasAbierto}">Rebajas</button><button class="sec-b ${cuponesAbierto ? 'sel' : ''}" data-adm="cupones" aria-expanded="${cuponesAbierto}">Cupones (${TO.cupones().filter((x) => x.activo).length})</button>
        <span class="busca-c"><input class="buscar" id="qProd" type="search" placeholder="${matchMedia('(max-width:600px)').matches ? 'Buscar producto…' : 'Buscar: nombre, marca, sabor, referencia… (tecla /)'}" value="${esc(q)}" aria-label="Buscar producto" autocomplete="off"></span>
        <select id="fMarcaProd" class="sel-c" aria-label="Marca"><option value="">Todas las marcas</option>${marcas().map((m) => `<option ${fMarca === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>
        <select id="ordenProd" class="sel-c" aria-label="Ordenar">${[['recientes', 'Recientes primero'], ['nombre', 'Nombre (A-Z)'], ['precio', 'Precio: de menor a mayor'], ['precio-desc', 'Precio: de mayor a menor'], ['stock', 'Menos stock primero']].map(([k, t]) => `<option value="${k}" ${orden === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <select id="fCatProd" class="sel-c" aria-label="Categoría"><option value="">Todas las categorías</option>${C.categorias.map((c) => `<option value="${esc(c.id)}" ${fCat === c.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></div>
      ${rebajasAbierto ? panelRebajas() : ''}${cuponesAbierto ? panelCupones() : ''}
      <div class="filtros">${chips.map(([k, t]) => `<button class="chip ${filtro === k ? 'sel' : ''}" data-fprod="${k}">${t}</button>`).join('')}</div>
      <p class="res-busca" aria-live="polite">${q || fMarca || fCat || filtro !== 'todos' ? `<b>${l.length}</b> ${l.length === 1 ? 'producto' : 'productos'}${q ? ` para «${esc(q)}»` : ''}${corregida ? ` · buscando «<b>${esc(corregida)}</b>» (corregido)` : ''} <button class="enl-limpia" data-adm="limpia-busca">Quitar filtros</button>` : `${T.length} productos en el catálogo`}</p>
      ${l.length ? `<div class="tabla"><table class="adm-t"><thead><tr><th>Producto</th><th class="n">Precio</th><th class="n">Stock</th><th>En la tienda</th><th></th></tr></thead><tbody>
      ${l.slice(0, limite).map(fila).join('')}</tbody></table></div>${l.length > limite ? `<p class="mas-p"><button data-adm="mas">Ver ${Math.min(60, l.length - limite)} más (quedan ${l.length - limite})</button></p>` : ''}`
      : `<div class="vacio">No hay productos con ese filtro.${q ? ' Prueba con otra palabra.' : ''}</div>`}`;
  }
  function fila(p) {
    const [c, tx] = estadoStock(p.id); const s = E().productos[p.id] || { stock: 0 };
    return `<tr class="${p.oculto ? 'oculto' : ''}"><td class="con-img"><span class="mini">${imagen(p)}</span><span><b>${esc(p.nombre)}</b><small>${esc([p.marca, nombreCat(p.cat)].filter(Boolean).join(' · '))}${p.nuevo ? ' · <em class="et">Novedad</em>' : ''}${p.destacado ? ' · <em class="et">Destacado</em>' : ''}${sinFoto(p) ? ' · <em class="et aviso">Sin foto</em>' : ''}</small></span></td>
      <td class="n"><b>${euro(p.precio)}</b>${p.antes ? `<small><s>${euro(p.antes)}</s> <span class="pill s-oferta">−${pct(p)} %</span></small>` : ''}</td>
      <td class="n">${p.servicio ? '<small>Servicio</small>' : `<span class="uds-c"><button class="uds-b" data-a="menos" data-id="${esc(p.id)}" aria-label="Una menos de ${esc(p.nombre)}">−</button><input class="uds" type="number" min="0" step="1" inputmode="numeric" value="${s.stock}" data-uds="${esc(p.id)}" aria-label="Unidades de ${esc(p.nombre)}"><button class="uds-b" data-a="mas" data-id="${esc(p.id)}" aria-label="Una más de ${esc(p.nombre)}">+</button></span><div class="medidor ${c}"><i style="width:${Math.min(100, (s.stock / Math.max((s.minimo || 1) * 3, 1)) * 100)}%"></i></div><small class="st-${c}">${c === 'ok' ? 'en stock' : c === 'bajo' ? 'bajo mínimo' : tx.toLowerCase()} · aviso al quedar ${s.minimo ?? 0}${(() => { const n = E().espera.filter((x) => x.producto === p.id).length; return n ? ` · <b>${n} ${n === 1 ? 'espera' : 'esperan'}</b>` : ''; })()}</small>${s.stock > 0 ? `<button class="sin-st" data-adm="sin-stock" data-id="${esc(p.id)}" title="Dejar a 0 unidades">Poner sin stock</button>` : ''}`}</td>
      <td><button class="interr" role="switch" aria-checked="${!p.oculto}" data-adm="visible" data-id="${esc(p.id)}" aria-label="${p.oculto ? 'Mostrar' : 'Ocultar'} ${esc(p.nombre)} en la tienda"><i></i><span>${p.oculto ? 'Oculto' : 'Visible'}</span></button></td>
      <td class="acc">${!p.servicio && c !== 'ok' ? `<button class="llega" data-a="llega" data-id="${esc(p.id)}">Ha llegado</button>` : ''}<a class="enl" href="${C._tienda || './'}#p=${encodeURIComponent(p.id)}" target="_blank" rel="noopener" ${p.oculto ? 'hidden' : ''}>Ver</a><button class="p" data-adm="editar" data-id="${esc(p.id)}">Editar</button></td></tr>`;
  }
  function panelRebajas() {
    return `<form id="fRebaja" class="bloque adm-reb"><div><h3>Rebajas</h3><p class="intro">Baja un porcentaje a todo un grupo de golpe. En la tienda sale el precio anterior tachado y el producto entra en «Ofertas». Quitar la rebaja vuelve al precio de antes.</p></div>
      <label>Aplicar a<select name="ambito">${ambitos().map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join('')}</select></label>
      <label>Descuento<span class="con-ud"><input name="pct" type="number" min="1" max="90" step="1" value="10" inputmode="numeric"><span>%</span></span></label>
      <p class="reb-cuenta" id="rebCuenta" aria-live="polite"></p>
      <div class="reb-acc"><button class="p">Aplicar rebaja</button><button type="button" data-adm="quitar-rebajas">Quitar las rebajas de este grupo</button></div></form>`;
  }
  function cuentaRebaja() {
    const f = $('fRebaja'); if (!f) return; const a = f.ambito.value; const n = Number(f.pct.value);
    const l = C.todos.filter(filtroAmbito(a)); const conOferta = l.filter((p) => p.antes).length;
    $('rebCuenta').textContent = `${l.length} productos${n > 0 && n < 91 ? `: un ${n} % menos sobre su precio normal` : ''}${conOferta ? ` · ${conOferta} ya tienen oferta (se recalcula sobre el precio normal)` : ''}.`;
  }

  // ---------------------------------------------------------------- editor (panel lateral)
  let dlg; let actual = null; let foto = '';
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
            <label class="campo">Categoría<select name="cat">${C.categorias.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('')}</select></label></div>
          <fieldset class="grupo"><legend>Precio</legend>
            <div class="dos"><label class="campo">Precio de venta<span class="con-ud"><input name="precio" type="number" min="0.01" step="0.01" inputmode="decimal" required><span>€</span></span></label>
              <label class="campo"><span>Precio anterior <small>(si está rebajado: el más bajo de los últimos 30 días; si pones más, se ajusta solo)</small></span><span class="con-ud"><input name="antes" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Sin rebaja"><span>€</span></span></label></div>
            <div class="rapidos" role="group" aria-label="Rebaja rápida"><span class="sec">Rebaja rápida:</span>${[10, 15, 20, 25].map((n) => `<button type="button" data-rapida="${n}">−${n} %</button>`).join('')}<button type="button" data-rapida="0">Quitar rebaja</button></div>
          </fieldset>
          <fieldset class="grupo"><legend>Stock</legend><div class="dos"><label class="campo">Unidades en tienda<input name="stock" type="number" min="0" step="1" inputmode="numeric"></label>
            <label class="campo">Avisarme cuando queden<input name="minimo" type="number" min="0" step="1" inputmode="numeric"></label></div></fieldset>
          <label class="campo"><span>Descripción <small>(la ve el cliente y la usa el asistente)</small></span><textarea name="detalle" rows="4" maxlength="900" placeholder="Para qué sirve, cómo se toma, cuántas tomas trae…"></textarea></label>
          <div class="dos var"><label class="campo">Opciones<select name="varNombre"><option value="">Sin opciones</option><option>Sabor</option><option>Talla</option><option>Formato</option><option>Color</option></select></label>
            <label class="campo">Separadas por comas<input name="varOps" placeholder="Chocolate, Vainilla, Fresa" autocomplete="off"></label></div>
          ${objetivos ? `<fieldset class="grupo"><legend>Sale en «¿Qué tomar según tu meta?»</legend><div class="chks">${objetivos}</div></fieldset>` : ''}
          <fieldset class="grupo"><legend>En la tienda</legend><div class="chks">
            <label class="chk"><input type="checkbox" name="visible"><span>Visible en la tienda</span></label>
            <label class="chk"><input type="checkbox" name="destacado"><span>Destacado en portada</span></label>
            <label class="chk"><input type="checkbox" name="nuevo"><span>Marcar como novedad</span></label></div></fieldset>
        </div>
        <aside class="ed-lado">
          <div class="campo">Foto<div class="ed-foto" id="edFoto"></div>
            <div class="foto-acc"><label class="btn-f">Subir foto<input type="file" name="archivo" accept="image/*" hidden></label><button type="button" data-adm="quitar-foto">Quitar</button></div>
            <input name="url" type="url" placeholder="…o pega el enlace de una imagen" autocomplete="off" aria-label="Enlace de la imagen"></div>
          <div class="campo">Así se verá en la tienda<div class="ed-prev" id="edPrev" aria-live="polite"></div></div>
        </aside>
      </div>
      <p class="error" id="edErr" role="alert" hidden></p>
      <footer class="ed-pie"><button type="button" class="peligro" data-adm="borrar">Eliminar</button><button type="button" data-adm="duplicar">Duplicar</button><span class="hueco"></span>
        <button type="button" data-adm="cerrar">Cancelar</button><button class="p" type="submit">Guardar</button></footer></form>`;
    document.body.append(dlg);
    dlg.addEventListener('input', () => { $('edErr').hidden = true; previa(); });
    dlg.addEventListener('change', (e) => { if (e.target.name === 'archivo') subeFoto(e.target.files[0]); if (e.target.name === 'url') { foto = e.target.value.trim(); previa(); } });
    dlg.addEventListener('submit', (e) => { e.preventDefault(); guarda(); });
    // «actual» solo se fija al abrir: el aviso de cierre del navegador llega con retraso y podía borrar el producto en edición
  }
  function abre(id, copiaDe) {
    montaEditor(); const f = $('fProd'); f.reset(); $('edErr').hidden = true;
    const p = id ? TO.prodCfg(id) : copiaDe ? { ...TO.prodCfg(copiaDe), nombre: `${TO.prodCfg(copiaDe).nombre} (copia)`, id: null } : { cat: fCat || C.categorias[0].id, objetivos: [] };
    actual = id || null; const s = id ? E().productos[id] : { stock: copiaDe ? 0 : 10, minimo: 3 };
    $('dlMarcas').innerHTML = marcas().map((m) => `<option value="${esc(m)}">`).join('');
    $('edTit').textContent = id ? 'Editar producto' : copiaDe ? 'Duplicar producto' : 'Nuevo producto';
    $('edSub').textContent = id ? `${nombreCat(p.cat)} · ref. ${p.id}` : 'Rellena lo básico: nombre, precio y categoría (y mejor con foto). Lo demás puedes completarlo después.';
    f.nombre.value = p.nombre || ''; f.marca.value = p.marca || ''; f.cat.value = p.cat; f.precio.value = p.precio != null ? Number(p.precio).toFixed(2) : ''; f.antes.value = p.antes || '';
    f.stock.value = s?.stock ?? 0; f.stock.dataset.abierto = f.stock.value; /* para saber si se tocó */ f.minimo.value = s?.minimo ?? 3; f.detalle.value = p.detalle || ''; { const gs = f.stock.closest('fieldset'); if (gs) gs.hidden = !!p.servicio; } /* un plan no tiene unidades: el stock no se enseña */
    f.varNombre.value = p.variantes?.nombre || ''; f.varOps.value = (p.variantes?.opciones || []).join(', ');
    f.querySelectorAll('[name=obj]').forEach((x) => { x.checked = (p.objetivos || []).includes(x.value); });
    f.visible.checked = !p.oculto; f.destacado.checked = !!p.destacado; f.nuevo.checked = id ? !!p.nuevo : true;
    foto = sinFoto(p) ? '' : (p.grande || p.img || ''); f.url.value = /^https?:/.test(foto) ? foto : ''; /* la ruta interna de la foto no se enseña */
    f.querySelector('[data-adm=borrar]').hidden = !id; f.querySelector('[data-adm=duplicar]').hidden = !id;
    f.querySelector('[data-adm=borrar]').textContent = 'Eliminar'; delete f.querySelector('[data-adm=borrar]').dataset.seguro;
    previa(); dlg.showModal(); inicial = id ? leer() : null; (id ? f.precio : f.nombre).focus();
  }
  // Se guarda solo lo que se ha tocado: con la ficha abierta, otra persona del equipo puede haber cambiado el precio y no hay que devolverlo al de antes
  let inicial = null;
  function tocado(d) {
    if (!inicial) return d; const igual = (k) => JSON.stringify(d[k] ?? null) === JSON.stringify(inicial[k] ?? null); const r = {};
    for (const l of [['nombre'], ['marca'], ['cat'], ['precio', 'antes'], ['minimo'], ['detalle'], ['variantes'], ['objetivos'], ['oculto'], ['destacado'], ['nuevo'], ['img', 'grande']]) if (!l.every(igual)) for (const k of l) r[k] = d[k]; // el precio y el anterior van juntos
    if ('stock' in d) { r.stock = d.stock; r.stockDe = Number($('fProd').stock.dataset.abierto); } return r;
  }
  function leer() {
    const f = $('fProd'); const ops = f.varOps.value.split(',').map((x) => x.trim()).filter(Boolean);
    return { nombre: f.nombre.value.trim(), marca: f.marca.value.trim(), cat: f.cat.value, precio: Number(f.precio.value), antes: f.antes.value ? Number(f.antes.value) : null,
      // el stock solo se envía si se cambió en el editor: si entra una venta mientras está abierto, no se pisa con el valor de antes
      ...(f.stock.value !== f.stock.dataset.abierto || !actual ? { stock: f.stock.value === '' ? 0 : Number(f.stock.value) } : {}), minimo: f.minimo.value === '' ? 3 : Number(f.minimo.value), detalle: f.detalle.value.trim(),
      variantes: f.varNombre.value && ops.length ? { nombre: f.varNombre.value, opciones: ops } : null, objetivos: [...f.querySelectorAll('[name=obj]:checked')].map((x) => x.value),
      oculto: !f.visible.checked, destacado: f.destacado.checked, nuevo: f.nuevo.checked, img: foto || null, grande: foto || null };
  }
  function previa() {
    const d = leer(); if (d.stock == null) d.stock = Number($('fProd').stock.value) || 0; /* leer() no manda el stock si no se tocó: la vista previa lo necesita igual */ const img = d.img || C.sinFoto;
    $('edFoto').innerHTML = img ? `<img src="${esc(img)}" alt="">` : '<span class="sec">Sin foto</span>';
    $('edFoto').classList.toggle('vacia', !d.img);
    const p = d.antes && d.antes > d.precio ? Math.round((1 - d.precio / d.antes) * 100) : 0;
    $('edPrev').innerHTML = `<div class="tarj-p">${p ? `<span class="badge">−${p} %</span>` : d.nuevo ? '<span class="badge nv">Nuevo</span>' : ''}<span class="tp-img">${img ? `<img src="${esc(img)}" alt="">` : ''}</span>
      <small>${esc(d.marca)}</small><b>${esc(d.nombre || 'Nombre del producto')}</b><span class="tp-precio">${d.precio > 0 ? euro(d.precio) : '— €'}${p ? ` <s>${euro(d.antes)}</s>` : ''}</span>
      <span class="tp-stock">${d.oculto ? 'Oculto: no sale en la tienda' : d.stock > d.minimo ? 'En stock' : d.stock > 0 ? 'Últimas unidades' : 'Agotado (se puede pedir aviso)'}</span>${d.variantes ? `<span class="tp-var">${esc(d.variantes.nombre)}: ${esc(d.variantes.opciones.join(' · '))}</span>` : ''}</div>`;
  }
  function subeFoto(file) {
    if (!file) return; if (!file.type.startsWith('image/')) { error('Ese archivo no es una imagen.'); return; }
    const lector = new FileReader();
    lector.onload = () => { const im = new Image(); im.onload = () => { const lado = 700; const k = Math.min(1, lado / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height); foto = cv.toDataURL('image/jpeg', 0.85); $('fProd').url.value = ''; previa();
      if (window.TO.servidor?.().api) { const local = foto; window.TO.subeFoto(local).then((url) => { if (url && foto === local) { foto = url; previa(); } else if (!url) error('No se ha podido subir la foto al servidor. Prueba otra vez.'); }); } }; im.onerror = () => error('No se ha podido leer la imagen.'); im.src = lector.result; };
    lector.readAsDataURL(file);
  }
  function error(t) { const e = $('edErr'); e.textContent = t; e.hidden = false; }
  function guarda() {
    if (!dlg.open) return; // nunca se guarda desde un editor cerrado
    const d = leer();
    if (!d.nombre) return error('Ponle un nombre al producto.');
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
    if (d.rapida != null) { const f = $('fProd'); const n = Number(d.rapida); const base = Number(f.antes.value) || Number(f.precio.value); if (!(base > 0)) return true;
      if (n) { f.antes.value = base.toFixed(2); f.precio.value = (Math.round(base * (1 - n / 100) * 100) / 100).toFixed(2); } else if (f.antes.value) { f.precio.value = Number(f.antes.value).toFixed(2); f.antes.value = ''; } previa(); return true; }
    if (!d.adm) return false;
    const a = d.adm;
    if (a === 'cupones') { cuponesAbierto = !cuponesAbierto; cupEdit = null; window.ADMIN.repinta(); return true; }
    if (a === 'cup-nuevo') { cupEdit = null; window.ADMIN.repinta(); return true; }
    if (a === 'cup-editar') { cupEdit = d.cod; window.ADMIN.repinta(); document.querySelector('#fCuponAdm [name=codigo]')?.focus(); return true; }
    if (a === 'cup-activo') { const x = TO.cupones().find((c) => c.codigo === d.cod); TO.guardarCupon({ ...x, activo: !x.activo }, x.codigo); toast(x.activo ? `Cupón ${x.codigo} desactivado.` : `Cupón ${x.codigo} activo.`); return true; }
    if (a === 'cup-borrar') { if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = '¿Seguro?'; return true; } TO.borrarCupon(d.cod); toast(`Cupón ${d.cod} borrado.`); return true; }
    if (a === 'sin-stock') { const p = TO.prodCfg(d.id); TO.ponerStock(d.id, 0); toast(`«${p.nombre}» sin stock: en la tienda sale agotado y se puede pedir aviso.`); return true; }
    if (a === 'nuevo') abre(null);
    else if (a === 'editar') abre(d.id);
    else if (a === 'cerrar') dlg.close();
    else if (a === 'duplicar') { const id = actual; dlg.close(); abre(null, id); toast('Copia lista para editar: el stock no se copia, pon sus unidades antes de guardar.'); }
    else if (a === 'borrar') { if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Pulsa otra vez'; return true; } const p = TO.prodCfg(actual); TO.borrarProducto(actual); dlg.close(); toast(`«${p.nombre}» eliminado de la tienda.`); }
    else if (a === 'quitar-foto') { foto = ''; $('fProd').url.value = ''; previa(); }
    else if (a === 'visible') { const p = TO.prodCfg(d.id); TO.guardarProducto({ id: d.id, oculto: !p.oculto }); toast(p.oculto ? `«${p.nombre}» vuelve a verse en la tienda.` : `«${p.nombre}» oculto: ya no sale en la tienda ni lo ofrece el asistente.`); }
    else if (a === 'rebajas') { rebajasAbierto = !rebajasAbierto; window.ADMIN.repinta(); cuentaRebaja(); }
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
    const amb = f.ambito.value; { const cuantos = C.todos.filter(filtroAmbito(amb)).length; if (cuantos > 40 && !(await window.PIDE({ titulo: `¿Rebajar ${cuantos} productos de golpe?`, texto: `Se aplica un ${n} % a todos. Puedes quitar la rebaja después y los precios vuelven a como estaban.`, ok: `Rebajar un ${n} %` }))) return; } const k = TO.rebaja(filtroAmbito(amb), n, f.ambito.selectedOptions[0]?.textContent || ''); toast(k ? `Rebaja del ${n} % aplicada a ${k} productos. Ya salen en «Ofertas».` : `Ese grupo ya tenía una rebaja del ${n} %: no ha cambiado nada.`);
    const g = $('fRebaja'); if (g) { g.ambito.value = amb; g.pct.value = n; cuentaRebaja(); }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'qProd') { q = e.target.value; limite = 60; window.ADMIN.repinta(); }
    if (e.target.closest?.('#fRebaja')) cuentaRebaja();
  });
  document.addEventListener('keydown', (e) => { if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') && document.getElementById('qProd')) { e.preventDefault(); document.getElementById('qProd').focus(); } });
  document.addEventListener('change', (e) => { if (e.target.id === 'fMarcaProd') { fMarca = e.target.value; limite = 60; window.ADMIN.repinta(); } if (e.target.id === 'ordenProd') { orden = e.target.value; window.ADMIN.repinta(); } if (e.target.id === 'fCatProd') { fCat = e.target.value; limite = 60; window.ADMIN.repinta(); } if (e.target.closest?.('#fRebaja')) cuentaRebaja(); });

  window.ADMIN = { vista, click, repinta() {}, despues: cuentaRebaja, get editando() { return actual; } };
})();
