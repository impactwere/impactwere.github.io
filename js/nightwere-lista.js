/* La lista que repasa NightWere, en nightwere.html (#nightwere-lista): dos listas, seguridad y calidad, con su botón (#sDos). Los casos llegan de casos/*.json al acercarse; en la página ya está
   escrito el primer apartado, repasado, que es lo que se ve sin guion. Al llegar, NightWere (js/nightwere3d.js) va caso por caso: mira la fila, la
   repasa y asiente. Se para con el botón, al pulsar un caso o al salir de la pantalla. Con movimiento reducido no avanza solo. */
(() => {
  const caja = $('nightwere-lista'); if (!caja) return;
  const lista = $('sCasos'), ficha = $('sFicha'), cuenta = $('sCuenta'), para = $('sPara'), vivo = caja.querySelector('[data-nightwere]'), fila = caja.querySelector('.s-tabs'), dos = $('sDos'), datos = {};
  let cual = 'seguridad';
  const tabs = () => [...fila.children], cal = () => cual === 'calidad', fre = (n) => (cal() ? ['Pasa a menudo', 'Pasa a veces', 'Pasa poco'] : ['Ataque muy frecuente', 'Ataque habitual', 'Ataque poco común'])[n];
  const V = lista.querySelector('svg').outerHTML, PASO = 2600;
  let D = null, g = null, en = -1, anda = false, reloj = 0, dentro = false;
  const hechos = {};      // lo repasado en cada apartado, para que se conserve al volver
  const nodo = (t, txt, clase) => { const e = document.createElement(t); if (txt) e.textContent = txt; if (clase) e.className = clase; return e; };
  const filas = () => [...lista.children];

  function pintaFicha(c) {
    const h = nodo('h4', c[0]), a = nodo('p'), b = nodo('p'); a.append(nodo('b', cal() ? 'Qué pasaría' : 'El truco'), c[1]); b.append(nodo('b', c[4] ? 'Qué se revisa' : 'Cómo lo pruebo'), c[2]);
    ficha.replaceChildren(h, a, b, nodo('p', fre(c[3]) + (c[4] ? '. Lo mira una persona, y yo aviso cuando toca.' : '.'), 's-fre'));
  }
  function pintaCuenta() { const n = hechos[g.id].size; cuenta.textContent = n >= g.c.length ? `${g.n}: ${n} de ${g.c.length}, repasado` : `${g.n}: ${n} de ${g.c.length}`; }
  function pintaGrupo(id) {
    g = D.grupos.find((x) => x.id === id) || D.grupos[0]; hechos[g.id] ||= new Set(); en = -1;
    for (const t of tabs()) { const es = t.dataset.g === g.id; t.setAttribute('aria-pressed', String(es)); if (es) { const f = t.parentElement; f.scrollLeft = t.offsetLeft - f.offsetLeft - (f.clientWidth - t.offsetWidth) / 2; } }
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

  const trae = async (x) => { if (!datos[x]) { const r = await fetch(`casos/${x}.json`); if (!r.ok) throw r; datos[x] = await r.json(); } return datos[x]; };
  let turno = 0;   // si se pulsan las dos listas seguidas, manda la última
  async function carga(x, id) {
    const t = ++turno; let d; try { d = await trae(x); } catch { return; } if (t !== turno) return;
    clearTimeout(reloj); cual = x; D = d;
    for (const b of dos.children) b.setAttribute('aria-pressed', String(b.dataset.lista === x));
    fila.replaceChildren(...D.grupos.map((g) => { const b = nodo('button', `${g.n} `); b.type = 'button'; b.dataset.g = g.id; b.append(nodo('span', String(g.c.length))); return b; }));
    if (reducido) for (const g of D.grupos) hechos[g.id] = new Set(g.c.keys());
    pintaGrupo(id || D.grupos[0].id);
    if (reducido) pintaFicha(g.c[0]); else { para.hidden = false; pon(true); }
  }
  let pedido = null;   // el apartado pulsado antes de que lleguen los casos
  fila.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; if (!D) { pedido = b.dataset.g; return; } pintaGrupo(b.dataset.g); if (!reducido) pon(true); });
  dos.hidden = false; dos.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b && (!D || b.dataset.lista !== cual)) carga(b.dataset.lista); });
  lista.addEventListener('click', (ev) => { const li = ev.target.closest('li'); if (!li || !D) return; const i = filas().indexOf(li); pon(false); mira(i); if (!hechos[g.id].has(i)) setTimeout(() => { if (en === i) hecho(i); }, 500); });
  para.addEventListener('click', () => pon(!anda));
  document.addEventListener('visibilitychange', sigue);
  new IntersectionObserver((es, o) => { if (es.some((x) => x.isIntersecting)) { o.disconnect(); if (!turno) carga(cual).then(() => { if (pedido && !cal()) pintaGrupo(pedido); }); } }, { rootMargin: '700px 0px' }).observe(caja);
  new IntersectionObserver((es) => { dentro = es.at(-1).isIntersecting; if (dentro) sigue(); else clearTimeout(reloj); }, { threshold: .15 }).observe(caja.querySelector('.s-mesa'));
})();
