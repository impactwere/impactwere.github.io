/* La lista que repasa NightWere, en Seguridad y en Calidad (#nightwere-lista). Los casos llegan de casos/*.json al acercarse; en la página ya está
   escrito el primer apartado, repasado, que es lo que se ve sin guion. Al llegar, NightWere (js/nightwere3d.js) va caso por caso: mira la fila, la
   repasa y asiente. Se para con el botón, al pulsar un caso o al salir de la pantalla. Con movimiento reducido no avanza solo. */
(() => {
  const caja = $('nightwere-lista'); if (!caja) return;
  const lista = $('sCasos'), ficha = $('sFicha'), cuenta = $('sCuenta'), para = $('sPara'), vivo = caja.querySelector('[data-nightwere]'), tabs = [...caja.querySelectorAll('.s-tabs button')];
  const CALIDAD = caja.dataset.casos.includes('calidad'), QUE = CALIDAD ? 'Qué pasaría' : 'Qué intenta', FRE = CALIDAD ? ['Pasa a menudo', 'Pasa a veces', 'Pasa poco'] : ['Ataque muy frecuente', 'Ataque habitual', 'Ataque poco común'];
  const V = lista.querySelector('svg').outerHTML, PASO = 2600;
  let D = null, g = null, en = -1, anda = false, reloj = 0, dentro = false;
  const hechos = {};      // lo repasado en cada apartado, para que se conserve al volver
  const nodo = (t, txt, clase) => { const e = document.createElement(t); if (txt) e.textContent = txt; if (clase) e.className = clase; return e; };
  const filas = () => [...lista.children];

  function pintaFicha(c) {
    const h = nodo('h4', c[0]), a = nodo('p'), b = nodo('p'); a.append(nodo('b', QUE), c[1]); b.append(nodo('b', c[4] ? 'Qué se revisa' : 'Qué hace NightWere'), c[2]);
    ficha.replaceChildren(h, a, b, nodo('p', FRE[c[3]] + (c[4] ? '. Lo mira una persona, y NightWere avisa cuando toca.' : '.'), 's-fre'));
  }
  function pintaCuenta() { const n = hechos[g.id].size; cuenta.textContent = n >= g.c.length ? `${g.n}: ${n} de ${g.c.length}, repasado` : `${g.n}: ${n} de ${g.c.length}`; }
  function pintaGrupo(id) {
    g = D.grupos.find((x) => x.id === id) || D.grupos[0]; hechos[g.id] ||= new Set(); en = -1;
    for (const t of tabs) { const es = t.dataset.g === g.id; t.setAttribute('aria-pressed', String(es)); if (es) { const f = t.parentElement; f.scrollLeft = t.offsetLeft - f.offsetLeft - (f.clientWidth - t.offsetWidth) / 2; } }
    lista.replaceChildren(...g.c.map((c, i) => { const li = nodo('li'), b = nodo('button'), m = nodo('i'); b.type = 'button'; m.innerHTML = V; b.append(m, nodo('span', c[0])); li.append(b); li.classList.toggle('hecho', hechos[g.id].has(i)); li.classList.toggle('mano', !!c[4]); return li; }));
    lista.scrollTop = 0; pintaCuenta();
  }
  // la fila que toca, siempre a la vista dentro de la lista (sin mover la página)
  function mira(i) {
    en = i; const l = filas(), f = l[i]; if (!f) return;
    for (const x of l) x.firstChild.removeAttribute('aria-current'); f.firstChild.setAttribute('aria-current', 'true');
    const arriba = f.offsetTop - lista.offsetTop, hasta = arriba - lista.clientHeight * .36; lista.scrollTo({ top: Math.max(0, hasta), behavior: reducido ? 'auto' : 'smooth' });
    pintaFicha(g.c[i]); vivo.nightwere?.pon('mira'); vivo.nightwere?.mira(f);
  }
  function hecho(i) { hechos[g.id].add(i); filas()[i]?.classList.add('hecho'); vivo.nightwere?.gesto('si'); pintaCuenta(); }

  const sigue = () => { clearTimeout(reloj); if (anda && dentro && !document.hidden) reloj = setTimeout(paso, en < 0 ? 300 : PASO * .55); };
  function paso() {
    const i = g.c.findIndex((_, k) => k > en && !hechos[g.id].has(k)), q = i < 0 ? g.c.findIndex((_, k) => !hechos[g.id].has(k)) : i;
    if (q < 0) { const k = D.grupos.findIndex((x) => x.id === g.id), otro = D.grupos.slice(k + 1).concat(D.grupos.slice(0, k)).find((x) => (hechos[x.id]?.size || 0) < x.c.length); if (!otro) { pon(false); vivo.nightwere?.pon('bien'); return; } pintaGrupo(otro.id); return sigue(); }
    mira(q); clearTimeout(reloj); reloj = setTimeout(() => { hecho(q); sigue(); }, PASO * .45);
  }
  function pon(si) { anda = si; para.textContent = si ? 'Parar' : 'Seguir'; ficha.setAttribute('aria-live', si ? 'off' : 'polite'); if (si) sigue(); else { clearTimeout(reloj); vivo.nightwere?.pon('quieto'); } }

  async function empieza() {
    try { const r = await fetch(caja.dataset.casos); if (!r.ok) return; D = await r.json(); } catch { return; }
    if (reducido) { for (const x of D.grupos) hechos[x.id] = new Set(x.c.keys()); pintaGrupo(D.grupos[0].id); return; }
    pintaGrupo(D.grupos[0].id); para.hidden = false; pon(true);
  }
  // si se ha llegado desde el «Verlos» de un apartado, se abre ese
  let pedido = null; const abre = (id) => { if (!D) { pedido = id; return; } pintaGrupo(id); if (!reducido) pon(true); };
  for (const a of document.querySelectorAll('a[data-grupo]')) a.addEventListener('click', (ev) => {
    abre(a.dataset.grupo); if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    // a los apartados, no al título: en el teléfono la lista quedaba fuera de la pantalla
    ev.preventDefault(); history.pushState(null, '', a.hash); caja.querySelector('.s-tabs').scrollIntoView({ block: 'start' }); tabs.find((t) => t.dataset.g === a.dataset.grupo)?.focus({ preventScroll: true });
  });
  for (const t of tabs) t.addEventListener('click', () => abre(t.dataset.g));
  lista.addEventListener('click', (ev) => { const li = ev.target.closest('li'); if (!li || !D) return; const i = filas().indexOf(li); pon(false); mira(i); if (!hechos[g.id].has(i)) setTimeout(() => { if (en === i) hecho(i); }, 500); });
  para.addEventListener('click', () => pon(!anda));
  document.addEventListener('visibilitychange', sigue);
  new IntersectionObserver((es, o) => { if (es.some((x) => x.isIntersecting)) { o.disconnect(); empieza().then(() => { if (pedido) abre(pedido); }); } }, { rootMargin: '700px 0px' }).observe(caja);
  new IntersectionObserver((es) => { dentro = es.at(-1).isIntersecting; if (dentro) sigue(); else clearTimeout(reloj); }, { threshold: .15 }).observe(caja.querySelector('.s-mesa'));
})();
