/* Gestión de productos para el panel: buscar, crear, editar (precio, rebaja, foto, descripción, sabores o tallas,
   stock, visible o no), rebajas por categoría o marca y eliminar. Lo que se guarda aquí se ve al momento en la
   tienda online y lo usa el asistente de WhatsApp. En la versión real va detrás de un acceso con contraseña. */
(() => {
  const TO = window.TO; const { C, esc, euro, imagen, norm, estadoStock } = TO;
  const E = () => TO.E();
  const $ = (id) => document.getElementById(id);
  let q = ''; let filtro = 'todos'; let fCat = ''; let limite = 60; let rebajasAbierto = false;
  const pct = (p) => (p.antes ? Math.round((1 - p.precio / p.antes) * 100) : 0);
  const nombreCat = (id) => C.categorias.find((c) => c.id === id)?.nombre || '';
  const marcas = () => [...new Set(C.todos.map((p) => p.marca).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const toast = (t) => { const el = $('toast'); if (!el) return; el.textContent = t; el.classList.add('ver'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('ver'), 4000); };
  const sinFoto = (p) => !p.img || p.img === C.sinFoto;

  function lista() {
    const w = norm(q);
    return C.todos.filter((p) => !p.servicio || filtro === 'todos')
      .filter((p) => !fCat || p.cat === fCat)
      .filter((p) => filtro === 'todos' || (filtro === 'oferta' ? p.antes : filtro === 'ocultos' ? p.oculto : filtro === 'nuevos' ? p.nuevo : filtro === 'sinfoto' ? sinFoto(p) : filtro === 'agotados' ? !p.servicio && TO.stock(p.id) <= 0 : true))
      .filter((p) => !w || w.split(' ').every((x) => norm(`${p.nombre} ${p.marca || ''} ${nombreCat(p.cat)}`).includes(x)))
      .sort((a, b) => (b.creado || 0) - (a.creado || 0)); // lo recién creado, arriba
  }
  function ambitos() {
    return [['todo', 'Todo el catálogo'], ...C.categorias.filter((c) => C.todos.some((p) => p.cat === c.id && !p.servicio)).map((c) => [`cat:${c.id}`, `Categoría: ${c.nombre}`]), ...marcas().map((m) => [`marca:${m}`, `Marca: ${m}`])];
  }
  const filtroAmbito = (a) => (p) => !p.servicio && !p.oculto && (a === 'todo' || (a.startsWith('cat:') ? p.cat === a.slice(4) : p.marca === a.slice(6)));

  function vista() {
    const l = lista(); const T = C.todos;
    const nOfe = T.filter((p) => p.antes).length; const nOc = T.filter((p) => p.oculto).length;
    const chips = [['todos', `Todos (${T.length})`], ['oferta', `En oferta (${nOfe})`], ['nuevos', 'Novedades'], ['agotados', 'Agotados'], ['sinfoto', 'Sin foto'], ['ocultos', `Ocultos (${nOc})`]];
    return `<p class="intro">Aquí cambias lo que se ve en la tienda: precios, rebajas, fotos, descripciones, sabores y productos nuevos. Al guardar, la web y el asistente de WhatsApp lo usan al momento.</p>
      <div class="adm-barra"><button class="p" data-adm="nuevo">+ Nuevo producto</button><button class="sec-b ${rebajasAbierto ? 'sel' : ''}" data-adm="rebajas" aria-expanded="${rebajasAbierto}">Rebajas</button>
        <input class="buscar" id="qProd" placeholder="Buscar por nombre, marca o categoría…" value="${esc(q)}" aria-label="Buscar producto">
        <select id="fCatProd" class="sel-c" aria-label="Categoría"><option value="">Todas las categorías</option>${C.categorias.map((c) => `<option value="${esc(c.id)}" ${fCat === c.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></div>
      ${rebajasAbierto ? panelRebajas() : ''}
      <div class="filtros">${chips.map(([k, t]) => `<button class="chip ${filtro === k ? 'sel' : ''}" data-fprod="${k}">${t}</button>`).join('')}</div>
      ${l.length ? `<div class="tabla"><table class="adm-t"><thead><tr><th>Producto</th><th class="n">Precio</th><th class="n">Stock</th><th>En la tienda</th><th></th></tr></thead><tbody>
      ${l.slice(0, limite).map(fila).join('')}</tbody></table></div>${l.length > limite ? `<p class="mas-p"><button data-adm="mas">Ver ${Math.min(60, l.length - limite)} más (quedan ${l.length - limite})</button></p>` : ''}`
      : `<div class="vacio">No hay productos con ese filtro.${q ? ' Prueba con otra palabra.' : ''}</div>`}`;
  }
  function fila(p) {
    const [c, tx] = estadoStock(p.id); const s = E().productos[p.id] || { stock: 0 };
    return `<tr class="${p.oculto ? 'oculto' : ''}"><td class="con-img"><span class="mini">${imagen(p)}</span><span><b>${esc(p.nombre)}</b><small>${esc([p.marca, nombreCat(p.cat)].filter(Boolean).join(' · '))}${p.nuevo ? ' · <em class="et">Novedad</em>' : ''}${p.destacado ? ' · <em class="et">Destacado</em>' : ''}${sinFoto(p) ? ' · <em class="et aviso">Sin foto</em>' : ''}</small></span></td>
      <td class="n"><b>${euro(p.precio)}</b>${p.antes ? `<small><s>${euro(p.antes)}</s> <span class="pill s-oferta">−${pct(p)} %</span></small>` : ''}</td>
      <td class="n">${p.servicio ? '<small>Servicio</small>' : `<b>${s.stock}</b><small class="st-${c}">${c === 'ok' ? 'en stock' : tx.toLowerCase()}</small>`}</td>
      <td><button class="interr" role="switch" aria-checked="${!p.oculto}" data-adm="visible" data-id="${esc(p.id)}" aria-label="${p.oculto ? 'Mostrar' : 'Ocultar'} ${esc(p.nombre)} en la tienda"><i></i><span>${p.oculto ? 'Oculto' : 'Visible'}</span></button></td>
      <td class="acc"><a class="enl" href="./#p=${encodeURIComponent(p.id)}" target="_blank" rel="noopener" ${p.oculto ? 'hidden' : ''}>Ver</a><button class="p" data-adm="editar" data-id="${esc(p.id)}">Editar</button></td></tr>`;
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
              <label class="campo"><span>Precio anterior <small>(si está rebajado)</small></span><span class="con-ud"><input name="antes" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Sin rebaja"><span>€</span></span></label></div>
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
    dlg.addEventListener('close', () => { actual = null; });
  }
  function abre(id, copiaDe) {
    montaEditor(); const f = $('fProd'); f.reset(); $('edErr').hidden = true;
    const p = id ? TO.prodCfg(id) : copiaDe ? { ...TO.prodCfg(copiaDe), nombre: `${TO.prodCfg(copiaDe).nombre} (copia)`, id: null } : { cat: fCat || C.categorias[0].id, objetivos: [] };
    actual = id || null; const s = id ? E().productos[id] : { stock: copiaDe ? 0 : 10, minimo: 3 };
    $('dlMarcas').innerHTML = marcas().map((m) => `<option value="${esc(m)}">`).join('');
    $('edTit').textContent = id ? 'Editar producto' : copiaDe ? 'Duplicar producto' : 'Nuevo producto';
    $('edSub').textContent = id ? `${nombreCat(p.cat)} · ref. ${p.id}` : 'Rellena lo básico: nombre, precio y foto. Lo demás puedes completarlo después.';
    f.nombre.value = p.nombre || ''; f.marca.value = p.marca || ''; f.cat.value = p.cat; f.precio.value = p.precio ?? ''; f.antes.value = p.antes || '';
    f.stock.value = s?.stock ?? 0; f.minimo.value = s?.minimo ?? 3; f.detalle.value = p.detalle || '';
    f.varNombre.value = p.variantes?.nombre || ''; f.varOps.value = (p.variantes?.opciones || []).join(', ');
    f.querySelectorAll('[name=obj]').forEach((x) => { x.checked = (p.objetivos || []).includes(x.value); });
    f.visible.checked = !p.oculto; f.destacado.checked = !!p.destacado; f.nuevo.checked = id ? !!p.nuevo : true;
    foto = sinFoto(p) ? '' : (p.grande || p.img || ''); f.url.value = foto.startsWith('data:') ? '' : foto;
    f.querySelector('[data-adm=borrar]').hidden = !id; f.querySelector('[data-adm=duplicar]').hidden = !id;
    f.querySelector('[data-adm=borrar]').textContent = 'Eliminar'; delete f.querySelector('[data-adm=borrar]').dataset.seguro;
    previa(); dlg.showModal(); (id ? f.precio : f.nombre).focus();
  }
  function leer() {
    const f = $('fProd'); const ops = f.varOps.value.split(',').map((x) => x.trim()).filter(Boolean);
    return { nombre: f.nombre.value.trim(), marca: f.marca.value.trim(), cat: f.cat.value, precio: Number(f.precio.value), antes: f.antes.value ? Number(f.antes.value) : null,
      stock: f.stock.value === '' ? 0 : Number(f.stock.value), minimo: f.minimo.value === '' ? 3 : Number(f.minimo.value), detalle: f.detalle.value.trim(),
      variantes: f.varNombre.value && ops.length ? { nombre: f.varNombre.value, opciones: ops } : null, objetivos: [...f.querySelectorAll('[name=obj]:checked')].map((x) => x.value),
      oculto: !f.visible.checked, destacado: f.destacado.checked, nuevo: f.nuevo.checked, img: foto || null, grande: foto || null };
  }
  function previa() {
    const d = leer(); const img = d.img || C.sinFoto;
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
    lector.onload = () => { const im = new Image(); im.onload = () => { const lado = 700; const k = Math.min(1, lado / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height); foto = cv.toDataURL('image/jpeg', 0.85); $('fProd').url.value = ''; previa(); }; im.onerror = () => error('No se ha podido leer la imagen.'); im.src = lector.result; };
    lector.readAsDataURL(file);
  }
  function error(t) { const e = $('edErr'); e.textContent = t; e.hidden = false; }
  function guarda() {
    const d = leer();
    if (!d.nombre) return error('Ponle un nombre al producto.');
    if (!(d.precio > 0)) return error('El precio tiene que ser mayor que 0.');
    if (d.antes != null && d.antes <= d.precio) return error('El precio anterior tiene que ser mayor que el de venta (o déjalo vacío si no está rebajado).');
    if (d.stock < 0 || d.minimo < 0) return error('El stock no puede ser negativo.');
    const nuevo = !actual; const id = TO.guardarProducto({ ...d, id: actual });
    dlg.close(); toast(nuevo ? `«${d.nombre}» añadido${d.oculto ? ' (oculto)' : ': ya está en la tienda'}.` : `Guardado. ${d.oculto ? 'El producto está oculto en la tienda.' : 'La tienda ya lo muestra así.'}`);
    const fila = document.querySelector(`[data-adm=editar][data-id="${CSS.escape(id)}"]`)?.closest('tr'); if (fila) { fila.classList.add('recien'); fila.scrollIntoView({ block: 'nearest' }); }
  }

  // ---------------------------------------------------------------- eventos (los llama el panel)
  function click(b, d) {
    if (d.fprod) { filtro = d.fprod; limite = 60; window.ADMIN.repinta(); return true; }
    if (d.rapida != null) { const f = $('fProd'); const n = Number(d.rapida); const base = Number(f.antes.value) || Number(f.precio.value); if (!(base > 0)) return true;
      if (n) { f.antes.value = base.toFixed(2); f.precio.value = (Math.round(base * (1 - n / 100) * 100) / 100).toFixed(2); } else if (f.antes.value) { f.precio.value = Number(f.antes.value).toFixed(2); f.antes.value = ''; } previa(); return true; }
    if (!d.adm) return false;
    const a = d.adm;
    if (a === 'nuevo') abre(null);
    else if (a === 'editar') abre(d.id);
    else if (a === 'cerrar') dlg.close();
    else if (a === 'duplicar') { const id = actual; dlg.close(); abre(null, id); }
    else if (a === 'borrar') { if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Pulsa otra vez'; return true; } const p = TO.prodCfg(actual); TO.borrarProducto(actual); dlg.close(); toast(`«${p.nombre}» eliminado de la tienda.`); }
    else if (a === 'quitar-foto') { foto = ''; $('fProd').url.value = ''; previa(); }
    else if (a === 'visible') { const p = TO.prodCfg(d.id); TO.guardarProducto({ id: d.id, oculto: !p.oculto }); toast(p.oculto ? `«${p.nombre}» vuelve a verse en la tienda.` : `«${p.nombre}» oculto: ya no sale en la tienda ni lo ofrece el asistente.`); }
    else if (a === 'rebajas') { rebajasAbierto = !rebajasAbierto; window.ADMIN.repinta(); cuentaRebaja(); }
    else if (a === 'mas') { limite += 60; window.ADMIN.repinta(); }
    else if (a === 'quitar-rebajas') { const f = $('fRebaja'); const n = TO.rebaja(filtroAmbito(f.ambito.value), 0); toast(n ? `Rebaja quitada de ${n} productos.` : 'Ese grupo no tenía rebajas.'); }
    return true;
  }
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'fRebaja') return; e.preventDefault(); const f = e.target; const n = Math.round(Number(f.pct.value));
    if (!(n >= 1 && n <= 90)) { $('rebCuenta').textContent = 'Pon un descuento entre 1 y 90 %.'; return; }
    const amb = f.ambito.value; const k = TO.rebaja(filtroAmbito(amb), n); toast(`Rebaja del ${n} % aplicada a ${k} productos. Ya salen en «Ofertas».`);
    const g = $('fRebaja'); if (g) { g.ambito.value = amb; g.pct.value = n; cuentaRebaja(); }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'qProd') { q = e.target.value; limite = 60; window.ADMIN.repinta(); }
    if (e.target.closest?.('#fRebaja')) cuentaRebaja();
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'fCatProd') { fCat = e.target.value; limite = 60; window.ADMIN.repinta(); } if (e.target.closest?.('#fRebaja')) cuentaRebaja(); });

  window.ADMIN = { vista, click, repinta() {}, despues: cuentaRebaja };
})();
