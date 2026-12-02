/* Página de demostración del asistente, como la de los demás bots: a la izquierda quién escribe y su móvil,
   a la derecha el panel de la tienda (panel.js). Las conversaciones son las mismas que ve el panel en «Atención». */
(() => {
  const { C, esc, fmt, hora, recibir, chatDe, alCambiar, prodCfg } = window.TO;
  const E = () => window.TO.E();
  const $ = (id) => document.getElementById(id);
  const PERSONAS = { ...(C.personas || {}), web: { nombre: 'Chat de la web', nota: 'Lo que se escribe en la tienda online' } };
  let canal = localStorage.getItem(`demo-canal-${C.id}`) || Object.keys(C.personas || { web: 1 })[0];
  if (!PERSONAS[canal]) canal = 'web';
  const iniciales = (n) => n.split(' ').filter((w) => /^[A-Za-zÁÉÍÓÚÑ]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  function pinta() {
    $('contactos').innerHTML = Object.entries(PERSONAS).map(([k, p]) => { const l = chatDe(k); const u = l.at(-1);
      return `<button class="contacto ${k === canal ? 'sel' : ''}" data-canal-demo="${esc(k)}"><span class="avatar">${k === 'web' ? 'W' : esc(iniciales(p.nombre))}</span><span class="txt"><b>${esc(p.nombre)}</b><small>${esc(u ? u.txt.replace(/\*/g, '').replace(/\n/g, ' ').slice(0, 44) : p.nota || '')}</small></span>${u && u.dir === 'out' && Date.now() - u.ts < 5000 && k !== canal ? '<i class="punto"></i>' : ''}</button>`; }).join('');
    $('quien').textContent = canal === 'web' ? 'Conversación de la tienda online' : `Escribes como ${PERSONAS[canal].nombre}${PERSONAS[canal].tel ? ` · +34 ${PERSONAS[canal].tel}` : ''}`;
    const l = chatDe(canal);
    $('chat').innerHTML = l.length ? l.map((m, i) => `<div class="m ${m.dir}"><div class="b">${m.persona ? '<span class="quien">Una persona del equipo</span>' : ''}${fmt(m.txt)}<span class="h">${hora(m.ts)}</span></div>${m.botones?.length && i === l.length - 1 ? `<div class="bts">${m.botones.map(([id, t]) => `<button data-bot="${esc(id)}">${esc(t)}</button>`).join('')}</div>` : ''}</div>`).join('')
      : `<div class="chat-vacio"><p>Escribe algo o prueba una de estas frases:</p>${C.bot.sugerencias.map((s) => `<button data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
    $('chat').scrollTop = 1e9;
  }
  function dice(ent, titulo) {
    const a = recibir(ent, titulo, canal);
    if (a && (a.producto || a.cat || a.objetivo)) { const txt = a.producto ? `En la tienda se abriría la ficha de «${prodCfg(a.producto)?.nombre}».` : 'En la tienda se abriría esa sección del catálogo.'; const t = $('toast'); t.textContent = txt; t.classList.add('ver'); setTimeout(() => t.classList.remove('ver'), 3500); }
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.canalDemo) { canal = d.canalDemo; localStorage.setItem(`demo-canal-${C.id}`, canal); E().canal = canal; window.TO.guardar(); pinta(); $('texto').focus(); }
    else if (d.bot && b.closest('#chat')) dice({ id: d.bot }, b.textContent);
    else if (d.sug) dice({ texto: d.sug });
    else if (b.id === 'soloPanel') { const s = document.body.classList.toggle('solo-panel'); b.textContent = s ? 'Ver el móvil' : 'Solo panel'; }
  });
  $('fMovil').addEventListener('submit', (ev) => { ev.preventDefault(); const t = $('texto').value.trim(); if (!t) return; $('texto').value = ''; dice({ texto: t }); });
  alCambiar(pinta);
  pinta();
})();
