/* Visor de las plantillas (plantillas.html): vídeo con mandos propios, vista previa al pasar por la barra,
   luz ambiente que sale del vídeo hacia la página, modo cine al reproducir y tira de oficios.
   Miniaturas: video/miniaturas/<vídeo>.jpg, una cada 3 s en mosaico de 10 columnas de 192×108 (se rehacen con ffmpeg, ver README). */
(() => {
  const v = $('plVideo'); if (!v) return;
  const panel = $('plPanel'), cine = $('cine'), ficha = $('plFicha'), tira = $('plTabs');
  const PASO = 3, COLS = 10;
  const FOTOS = { academia: 21, autoescuela: 24, clinica: 21, dental: 21, 'escuela-infantil': 21, estetica: 21, fisioterapia: 21, gimnasio: 19, optica: 21, peluqueria: 21, restaurante: 24, taller: 21, veterinaria: 21 };
  /* coloca el fotograma i del mosaico de un vídeo como fondo de un elemento (escala libre) */
  function fotograma(el, video, i) {
    const n = FOTOS[video] || 30, filas = Math.ceil(n / COLS); i = Math.max(0, Math.min(n - 1, i));
    el.style.backgroundImage = `url(video/miniaturas/${video}.jpg)`; el.style.backgroundSize = `${COLS * 100}% ${filas * 100}%`;
    el.style.backgroundPosition = `${(i % COLS) / (COLS - 1) * 100}% ${filas > 1 ? Math.floor(i / COLS) / (filas - 1) * 100 : 0}%`;
  }
  let actual = 'gym';
  const t2s = (t) => { t = Math.max(0, Math.floor(t || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

  // ---------- la tira de oficios ----------
  tira.innerHTML = ORDEN.map((k) => {
    const p = PLANTILLAS[k];
    return `<button class="tira-c" role="tab" id="pl-${k}" aria-controls="plPanel" aria-selected="${k === 'gym'}" tabindex="${k === 'gym' ? 0 : -1}" data-k="${k}" style="--k:var(${p.color})">
      <span class="tira-img"><img src="video/${p.video}.jpg" alt="" loading="lazy" width="1120" height="630"></span>
      <span class="tira-t">${ic(p.icono)}<b>${p.nombre}</b><small>${p.dur}</small></span></button>`;
  }).join('');

  function ponFicha(k) {
    const p = PLANTILLAS[k];
    ficha.style.setProperty('--k', `var(${p.color})`);
    ficha.innerHTML = `${ic(p.icono, 'marca-f')}<div class="cambia"><span class="quien">${esc(p.quien)}</span><h3>${p.nombre}</h3></div>
      <ul>${p.puntos.map(([i, x]) => `<li class="cambia">${ic(i)}${esc(x)}</li>`).join('')}</ul>
      <div class="pie-f cambia"><span>En el vídeo: ${esc(p.que)} · ${p.dur}</span></div>
      <div class="acciones-f cambia">${p.web ? `<a class="probar" href="${p.web}" target="_blank" rel="noopener">Probarla en vivo<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>` : ''}<a class="ver" href="contacto.html?negocio=${encodeURIComponent(p.nombre)}">${ic('h01-05')}Quiero esta</a></div>`;
  }

  function elige(k, sinVideo) {
    const p = PLANTILLAS[k]; actual = k;
    tira.querySelectorAll('.tira-c').forEach((b) => { const si = b.dataset.k === k; b.setAttribute('aria-selected', String(si)); b.tabIndex = si ? 0 : -1; });
    const b = tira.querySelector(`[data-k="${k}"]`); // solo se mueve la tira, nunca la página
    if (b) tira.scrollTo({ left: b.offsetLeft - (tira.clientWidth - b.offsetWidth) / 2, behavior: reducido ? 'auto' : 'smooth' });
    colorActivo(k);
    for (const el of [cine, panel]) el.style.setProperty('--k', `var(${p.color})`);
    panel.setAttribute('aria-labelledby', `pl-${k}`);
    ponFicha(k);
    $('plSello').innerHTML = `${ic(p.icono)}${p.nombre} · ${p.dur}`;
    $('plPlayTxt').textContent = `Ver el vídeo de ${p.nombre.toLowerCase()}`;
    v.setAttribute('aria-label', `Vídeo de la plantilla de ${p.nombre.toLowerCase()}, ${p.dur}`);
    $('tPreviaImg').style.backgroundImage = `url(video/miniaturas/${p.video}.jpg)`;
    document.dispatchEvent(new CustomEvent('plantilla', { detail: k })); // la previa de la web (js/previa.js) sigue al oficio
    if (sinVideo) return;
    panel.classList.remove('barre', 'salto'); void panel.offsetWidth; panel.classList.add('barre', 'cambia', 'salto');
    setTimeout(() => panel.classList.remove('salto'), 650);
    setTimeout(() => {
      v.pause(); $('plAviso').hidden = true; panel.classList.remove('suena');
      delete v.dataset.memoria; v.poster = `video/${p.video}.jpg`; v.src = `video/${p.video}.mp4`;
      panel.classList.remove('cambia'); pintaPoster(); pintaTiempo();
    }, 260);
  }
  window.eligePlantilla = (k) => { if (k !== actual) elige(k); };
  // flechas y degradado: avisan de que la tira sigue (en escritorio se ven 7 de 13)
  const caja = document.getElementById('plCaja'), ant = document.getElementById('plAnt'), sig = document.getElementById('plSig');
  const bordes = () => {
    const max = tira.scrollWidth - tira.clientWidth - 2;
    const hayAnt = tira.scrollLeft > 2, haySig = tira.scrollLeft < max;
    ant.hidden = !hayAnt; sig.hidden = !haySig;
    caja.classList.toggle('con-ant', hayAnt); caja.classList.toggle('con-sig', haySig);
  };
  const paso = (d) => tira.scrollBy({ left: d * tira.clientWidth * 0.8, behavior: reducido ? 'auto' : 'smooth' });
  ant.addEventListener('click', () => paso(-1)); sig.addEventListener('click', () => paso(1));
  tira.addEventListener('scroll', bordes, { passive: true }); addEventListener('resize', bordes); bordes();
  tira.addEventListener('click', (e) => { const b = e.target.closest('.tira-c'); if (b) elige(b.dataset.k); });
  tira.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return; e.preventDefault();
    const i = ORDEN.indexOf(actual); const n = ORDEN[(i + (e.key === 'ArrowRight' ? 1 : ORDEN.length - 1)) % ORDEN.length];
    $(`pl-${n}`).focus(); elige(n);
  });

  // ---------- reproducir ----------
  /* El iPhone pide los vídeos por trozos; si el alojamiento no los da así, se descarga entero y se reproduce desde memoria. */
  let memoria = null;
  async function desdeMemoria() {
    if (v.dataset.memoria === v.getAttribute('src')) return;
    const aviso = $('plAviso'); aviso.textContent = 'Cargando el vídeo…'; aviso.hidden = false;
    try {
      const r = await fetch(v.getAttribute('src')); if (!r.ok) throw 0;
      const b = await r.blob(); if (memoria) URL.revokeObjectURL(memoria);
      memoria = URL.createObjectURL(b.type ? b : new Blob([b], { type: 'video/mp4' }));
      const original = v.getAttribute('src'); v.src = memoria; v.dataset.memoria = original;
      aviso.textContent = 'Listo: pulsa ▶ para verlo.'; await v.play().catch(() => {}); if (!v.paused) aviso.hidden = true;
    } catch { aviso.textContent = 'Este visor no deja reproducir el vídeo. Abre el enlace en Safari o Chrome (no dentro de WhatsApp o Instagram).'; }
  }
  const play = () => { panel.classList.add('suena'); v.play().catch((e) => { if (e && e.name !== 'NotAllowedError' && e.name !== 'AbortError') desdeMemoria(); }); };
  const alterna = () => (v.paused ? play() : v.pause());
  $('plPlay').addEventListener('click', play);
  $('mPlay').addEventListener('click', alterna);
  v.addEventListener('click', alterna);
  v.addEventListener('error', () => { if (panel.classList.contains('suena') && !v.src.startsWith('blob:')) desdeMemoria(); });
  v.addEventListener('play', () => { panel.classList.add('suena', 'en-marcha'); document.body.classList.add('modo-cine'); $('mPlay').setAttribute('aria-label', 'Pausar'); ambiente(); });
  v.addEventListener('pause', () => { panel.classList.remove('en-marcha'); document.body.classList.remove('modo-cine'); $('mPlay').setAttribute('aria-label', 'Reproducir'); });
  v.addEventListener('ended', () => { panel.classList.remove('suena'); });
  v.addEventListener('playing', () => { $('plAviso').hidden = true; });
  $('mSon').addEventListener('click', () => { v.muted = !v.muted; panel.classList.toggle('mudo', v.muted); $('mSon').setAttribute('aria-label', v.muted ? 'Poner el sonido' : 'Quitar el sonido'); });
  $('mGrande').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (panel.requestFullscreen) panel.requestFullscreen().catch(() => {});
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  });
  panel.addEventListener('keydown', (e) => {
    if (e.target.closest('.tira')) return;
    if (e.key === ' ' && e.target === panel) { e.preventDefault(); alterna(); }
  });

  // ---------- barra de avance con vista previa ----------
  const linea = $('lineaT');
  function pintaTiempo() {
    const d = v.duration || 0, t = v.currentTime || 0;
    $('tHecho').style.transform = `scaleX(${d ? t / d : 0})`; $('tCabezal').style.left = `${d ? t / d * 100 : 0}%`;
    $('tTiempo').textContent = `${t2s(t)} / ${t2s(d)}`;
    linea.setAttribute('aria-valuenow', d ? Math.round(t / d * 100) : 0); linea.setAttribute('aria-valuetext', t2s(t));
    if (v.buffered.length && d) $('tCargado').style.transform = `scaleX(${v.buffered.end(v.buffered.length - 1) / d})`;
  }
  ['timeupdate', 'loadedmetadata', 'progress', 'durationchange'].forEach((ev) => v.addEventListener(ev, pintaTiempo));
  const fraccion = (e) => { const r = linea.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  function previa(e) {
    const f = fraccion(e), d = v.duration || 0; if (!d) return;
    const t = f * d, i = Math.min(Math.floor(t / PASO), Math.ceil(d / PASO) - 1);
    const pv = $('tPrevia'); pv.style.left = `${f * 100}%`; pv.classList.add('visible');
    $('tPreviaImg').style.backgroundPosition = `${-(i % COLS) * 192}px ${-Math.floor(i / COLS) * 108}px`;
    $('tPreviaT').textContent = t2s(t);
  }
  let arrastra = false;
  linea.addEventListener('pointermove', (e) => { previa(e); if (arrastra && v.duration) v.currentTime = fraccion(e) * v.duration; });
  linea.addEventListener('pointerleave', () => { if (!arrastra) $('tPrevia').classList.remove('visible'); });
  linea.addEventListener('pointerdown', (e) => { if (!v.duration) { play(); return; } arrastra = true; linea.setPointerCapture(e.pointerId); v.currentTime = fraccion(e) * v.duration; panel.classList.add('suena'); });
  linea.addEventListener('pointerup', () => { arrastra = false; $('tPrevia').classList.remove('visible'); });
  linea.addEventListener('keydown', (e) => {
    const paso = { ArrowRight: 5, ArrowLeft: -5, PageUp: 30, PageDown: -30 }[e.key]; if (paso === undefined || !v.duration) return;
    e.preventDefault(); v.currentTime = Math.min(v.duration, Math.max(0, v.currentTime + paso));
  });

  // ---------- luz ambiente: los colores del vídeo se derraman alrededor ----------
  const amb = $('ambiente'), cx = amb.getContext('2d');
  const poster = new Image();
  const refl = $('reflejo'), rx = refl.getContext('2d');
  function espejo(fuente) { try { rx.save(); rx.setTransform(1, 0, 0, -1, 0, refl.height); rx.drawImage(fuente, 0, 0, refl.width, refl.height); rx.restore(); } catch {} }
  function pintaPoster() { poster.onload = () => { try { cx.drawImage(poster, 0, 0, amb.width, amb.height); } catch {} espejo(poster); }; poster.src = v.poster; }
  function ambiente() {
    if (v.paused || v.ended) return;
    try { cx.drawImage(v, 0, 0, amb.width, amb.height); } catch {}
    espejo(v);
    if (!reducido) setTimeout(() => requestAnimationFrame(ambiente), 90);
  }

  // ---------- el escenario se inclina un poco hacia el ratón cuando el vídeo está parado ----------
  if (fino && !reducido) {
    const esc = $('escenarioV');
    esc.addEventListener('pointermove', (e) => {
      if (!v.paused) return; const r = esc.getBoundingClientRect();
      esc.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5).toFixed(3)); esc.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5).toFixed(3));
    });
    esc.addEventListener('pointerleave', () => { esc.style.setProperty('--rx', 0); esc.style.setProperty('--ry', 0); });
  }


  // ---------- velocidad ----------
  const VEL = [1, 1.5, 2];
  $('mVel').addEventListener('click', () => {
    const n = VEL[(VEL.indexOf(v.playbackRate) + 1) % VEL.length] || 1; v.playbackRate = n;
    $('mVel').textContent = `${String(n).replace('.', ',')}×`; $('mVel').setAttribute('aria-label', `Velocidad: ${n === 1 ? 'normal' : `${n} veces`}`);
  });
  v.addEventListener('loadstart', () => { v.playbackRate = 1; $('mVel').textContent = '1×'; });

  // ---------- hojear: con el vídeo sin empezar, pasar el ratón por encima enseña lo que hay dentro ----------
  const hoja = $('hojear'), hojaImg = hoja.querySelector('.hojear-img');
  if (fino) {
    panel.addEventListener('pointermove', (e) => {
      if (!v.paused || v.currentTime > 0.2 || e.target.closest('.mandos')) { hoja.classList.remove('visible'); return; }
      const r = panel.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const vid = PLANTILLAS[actual].video, n = FOTOS[vid] || 30;
      fotograma(hojaImg, vid, Math.floor(f * n)); hoja.style.setProperty('--x', `${f * 100}%`); hoja.classList.add('visible');
    });
    panel.addEventListener('pointerleave', () => hoja.classList.remove('visible'));
    v.addEventListener('play', () => hoja.classList.remove('visible'));
  }

  // ---------- la tira: cada tarjeta se anima como un folioscopio al pasar por encima ----------
  tira.querySelectorAll('.tira-c').forEach((b) => {
    const vid = PLANTILLAS[b.dataset.k].video, n = FOTOS[vid] || 30;
    const anim = document.createElement('span'); anim.className = 'tira-anim'; b.querySelector('.tira-img').append(anim);
    let i = 0, reloj = 0;
    b.addEventListener('pointerenter', () => {
      if (reducido) return; clearInterval(reloj); i = 0; fotograma(anim, vid, 0); b.classList.add('hojea');
      reloj = setInterval(() => { i = (i + 1) % n; fotograma(anim, vid, i); }, 140);
    });
    b.addEventListener('pointerleave', () => { clearInterval(reloj); b.classList.remove('hojea'); });
  });

  // ---------- arranque: plantilla del enlace (#taller, #veterinaria…) o la del gimnasio ----------
  function delEnlace() {
    const h = decodeURIComponent(location.hash.slice(1)); if (h === 'panel') return false;
    const k = ORDEN.find((x) => PLANTILLAS[x].video === h || x === h); if (!k) return false;
    elige(k); return true;
  }
  elige('gym', true); pintaPoster(); pintaTiempo();
  delEnlace(); addEventListener('hashchange', delEnlace);
})();
