/* Servicios · «Qué web te hacemos»: las pestañas y las cinco maquetas que funcionan (carta, citas, tienda, zona de clientes
   y tarifas). Todo es de demostración: nada se envía ni se guarda. Sin JavaScript se ven las cinco, una debajo de otra. */
(() => {
  const caja = document.getElementById('websCaja'); if (!caja) return;
  const tabs = [...caja.querySelectorAll('.web-tab')], paneles = [...caja.querySelectorAll('.web-p')];
  caja.classList.add('con-js');

  // ---------- pestañas (flechas, Inicio y Fin como manda el patrón de pestañas) ----------
  let tocado = false;
  function elige(n, foco) {
    tabs.forEach((t, i) => { const si = i === n; t.setAttribute('aria-selected', String(si)); t.tabIndex = si ? 0 : -1; paneles[i].classList.toggle('activa', si); });
    if (foco) tabs[n].focus();
    tabs[n].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    try { history.replaceState(null, '', `#web-${tabs[n].id.slice(3)}`); } catch { /* sin historial */ }
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { tocado = true; elige(i); });
    t.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); tocado = true; elige((i + d + tabs.length) % tabs.length, true); }
      else if (e.key === 'Home') { e.preventDefault(); tocado = true; elige(0, true); }
      else if (e.key === 'End') { e.preventDefault(); tocado = true; elige(tabs.length - 1, true); }
    });
  });
  // enlace directo a un tipo: servicios.html#web-tienda
  const pide = tabs.findIndex((t) => `#web-${t.id.slice(3)}` === location.hash);
  if (pide >= 0) { tabs.forEach((t, i) => { const si = i === pide; t.setAttribute('aria-selected', String(si)); t.tabIndex = si ? 0 : -1; paneles[i].classList.toggle('activa', si); }); requestAnimationFrame(() => caja.scrollIntoView({ block: 'center', behavior: 'instant' })); }

  const euros = (n) => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const el = (id) => document.getElementById(id);

  // ---------- 1 · carta: cambiar de parte ----------
  const CARTA = [
    [['Croquetas caseras', 'Jamón ibérico, 6 unidades', 8.5], ['Bravas de la casa', 'Con alioli suave', 6], ['Ensaladilla', 'Receta de siempre', 7.5]],
    [['Entrecot a la brasa', 'Con patatas y pimientos', 19.5], ['Pollo de corral', 'Medio, al carbón', 12], ['Verduras a la parrilla', 'De temporada', 9.5]],
    [['Tarta de queso', 'Al horno, de la casa', 5.5], ['Torrija caramelizada', 'Con helado de vainilla', 6], ['Fruta de temporada', 'Cortada al momento', 4]],
  ];
  const lista = el('mcLista');
  caja.querySelectorAll('.mc-cat button').forEach((b) => b.addEventListener('click', () => {
    caja.querySelectorAll('.mc-cat button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    lista.innerHTML = CARTA[Number(b.dataset.cat)].map(([n, d, p]) => `<li><span><b>${n}</b><small>${d}</small></span><i>${euros(p)}</i></li>`).join('');
    lista.classList.remove('cambia'); void lista.offsetWidth; lista.classList.add('cambia');
  }));

  // ---------- 2 · citas: elegir día y hora ----------
  const dias = [...caja.querySelectorAll('.mq-dias button')], horas = el('mqHoras'), ok = el('mqOk');
  const NOMBRES = ['hoy', 'mañana', 'el jueves', 'el viernes'];
  const OCUPADAS = [[0, 2, 5], [1, 2, 6], [0, 3, 4, 7], [2, 5]];
  let dia = 0;
  function pintaDia(n) {
    dia = n; dias.forEach((d, i) => { d.classList.toggle('on', i === n); d.setAttribute('aria-pressed', String(i === n)); });
    [...horas.children].forEach((h, i) => { h.disabled = OCUPADAS[n].includes(i); h.classList.remove('on'); });
    ok.classList.remove('hecho'); ok.textContent = 'Toca una hora libre para reservarla.';
  }
  dias.forEach((d, i) => d.addEventListener('click', () => pintaDia(i)));
  horas.addEventListener('click', (e) => {
    const h = e.target.closest('button'); if (!h || h.disabled) return;
    [...horas.children].forEach((x) => x.classList.toggle('on', x === h));
    ok.classList.add('hecho'); ok.textContent = `Cita apuntada ${NOMBRES[dia]} a las ${h.textContent}. Te llega la confirmación al momento.`;
  });

  // ---------- 3 · tienda: añadir al carrito ----------
  const carro = el('mtCarro'), total = el('mtTotal'); let cuantos = 0, suma = 0;
  el('mtRejilla').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const quita = b.classList.contains('dentro');
    b.classList.toggle('dentro', !quita); b.textContent = quita ? 'Añadir' : 'En el carrito ✓';
    cuantos += quita ? -1 : 1; suma += (quita ? -1 : 1) * Number(b.dataset.precio);
    carro.querySelector('em').textContent = cuantos; carro.setAttribute('aria-label', cuantos ? `${cuantos} en el carrito` : 'Carrito vacío');
    carro.classList.remove('salta'); void carro.offsetWidth; carro.classList.add('salta');
    total.textContent = cuantos ? `${cuantos} ${cuantos === 1 ? 'artículo' : 'artículos'} · ${euros(suma)}` : 'Envío a casa o recogida en tienda';
  });

  // ---------- 4 · zona de clientes: entrar y salir ----------
  const cuerpo = el('muCuerpo');
  el('muEntrar').addEventListener('click', () => { cuerpo.classList.add('dentro'); el('muSalir').focus({ preventScroll: true }); });
  el('muSalir').addEventListener('click', () => { cuerpo.classList.remove('dentro'); el('muEntrar').focus({ preventScroll: true }); });

  // ---------- 5 · tarifas: calculadora ----------
  let clases = 20; const PRECIO = 28, FIJO = 190 + 140;
  function calcula(d) {
    clases = Math.min(40, Math.max(10, clases + d));
    el('mfN').textContent = `${clases} clases`; el('mfClases').textContent = `${clases * PRECIO} €`;
    const t = el('mfTotal'); t.textContent = `${FIJO + clases * PRECIO} €`; t.classList.remove('sube'); void t.offsetWidth; t.classList.add('sube');
    el('mfMenos').disabled = clases <= 10; el('mfMas').disabled = clases >= 40;
  }
  el('mfMenos').addEventListener('click', () => calcula(-5));
  el('mfMas').addEventListener('click', () => calcula(5));
})();
