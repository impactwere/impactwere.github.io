/* Portal de gestión: a la izquierda los chats, en el centro el WhatsApp de la tienda visto desde la tienda
   (el cliente a la izquierda, nosotros a la derecha) y a la derecha el panel (panel.js).
   El asistente contesta solo y al momento; una persona del equipo puede escribir ella misma: entonces el asistente
   se queda en pausa en ese chat (30 min) para no contestar por encima. Cada mensaje enseña su estado de entrega. */
(() => {
  if (!document.getElementById('fMovil')) return; // portal sin el WhatsApp de demostración (solo panel): nada que montar
  const { C, esc, fmt, hora, recibir, chatDe, alCambiar } = window.TO;
  const E = () => window.TO.E();
  const $ = (id) => document.getElementById(id);
  const PAUSA = 30 * 60e3;
  const PERSONAS = { ...(C.personas || {}), web: { nombre: 'Chat de la web', nota: 'Lo que se escribe en la tienda online' } };
  let canal = localStorage.getItem(`demo-canal-${C.id}`) || Object.keys(C.personas || { web: 1 })[0];
  if (!PERSONAS[canal]) canal = 'web';
  let escribe = 'cliente'; // quién escribe en la caja de abajo: el cliente (para probar el asistente) o el equipo
  const invitado = () => !!window.ACCESO?.invitado?.();
  const iniciales = (n) => n.split(' ').filter((w) => /^[A-Za-zÁÉÍÓÚÑ]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  const tel = (p) => (p.tel ? (invitado() ? `+34 ${p.tel.slice(0, 3)} ··· ···` : `+34 ${p.tel}`) : '');
  const yo = () => { try { return JSON.parse(sessionStorage.getItem(`acceso-panel-${C.id}`) || localStorage.getItem(`acceso-panel-${C.id}`) || 'null')?.nombre || 'Equipo'; } catch { return 'Equipo'; } };
  // estado de entrega (como los ticks de WhatsApp): enviado → entregado → leído
  const ticks = (m) => { const t = Date.now() - m.ts; return t < 1200 ? '<i class="tk" title="Enviado">✓</i>' : t < 4000 ? '<i class="tk" title="Entregado">✓✓</i>' : '<i class="tk leido" title="Leído">✓✓</i>'; };
  function pinta() {
    $('contactos').innerHTML = Object.entries(PERSONAS).map(([k, p]) => { const l = chatDe(k); const u = l.at(-1); const sinLeer = u && u.dir === 'in' && k !== canal;
      return `<button class="contacto ${k === canal ? 'sel' : ''}" data-canal-demo="${esc(k)}"><span class="avatar">${k === 'web' ? 'W' : esc(iniciales(p.nombre))}</span><span class="txt"><b>${esc(p.nombre)}</b><small>${window.TO.botEnPausa(k) ? '⏸ Lo atiende el equipo · ' : ''}${esc(u ? u.txt.replace(/\*/g, '').replace(/\n/g, ' ').slice(0, 44) : p.nota || '')}</small></span>${sinLeer ? '<i class="punto" aria-label="Mensaje sin leer"></i>' : ''}</button>`; }).join('');
    const p = PERSONAS[canal]; const pausa = window.TO.botEnPausa(canal);
    $('quien').innerHTML = `${esc(p.nombre)}${tel(p) ? ` · ${esc(tel(p))}` : ''}`;
    $('botEstado').className = `bot-estado ${pausa ? 'pausa' : 'activo'}`;
    $('botEstado').innerHTML = pausa ? '⏸ Asistente en pausa · respondes tú' : '🤖 Asistente activo';
    $('botEstado').title = pausa ? 'Pulsa para que el asistente vuelva a contestar solo' : 'Pulsa para contestar tú y que el asistente no conteste en este chat (30 min)';
    const l = chatDe(canal);
    $('chat').innerHTML = l.length ? l.map((m, i) => {
      const nuestro = m.dir === 'out';
      const etq = nuestro ? (m.persona ? `<span class="quien">👤 ${esc(m.quien || 'Equipo')}</span>` : '<span class="quien bot">🤖 Respuesta automática</span>') : '';
      const bts = m.botones?.length && i === l.length - 1 ? `<div class="bts" role="group" aria-label="Botones que ve el cliente">${m.botones.map(([id, t]) => `<button data-bot="${esc(id)}" title="Simular que el cliente lo pulsa">${esc(t)}</button>`).join('')}</div>` : '';
      return `<div class="m ${nuestro ? 'nos' : 'cli'}"><div class="b">${etq}${fmt(m.txt)}<span class="h">${hora(m.ts)}${nuestro ? ticks(m) : ''}</span></div>${bts}</div>`;
    }).join('') : `<div class="chat-vacio"><p>Aún no hay mensajes. Escribe como el cliente o prueba una de estas frases:</p>${C.bot.sugerencias.map((s) => `<button data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
    $('chat').scrollTop = 1e9;
    pintaCaja();
  }
  function pintaCaja() {
    const nos = escribe === 'equipo';
    $('fMovil').classList.toggle('como-equipo', nos);
    document.querySelectorAll('[data-escribe]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.escribe === escribe)));
    $('texto').placeholder = nos ? (invitado() ? 'En modo invitado no se puede escribir' : `Escribe como ${C.marcaCorta || C.nombre} (${yo()})…`) : `Escribe como ${PERSONAS[canal].nombre} (cliente)…`;
    $('texto').disabled = nos && invitado();
  }
  function dice(ent, titulo) {
    const a = recibir(ent, titulo, canal);
    if (a && (a.producto || a.mira || a.cat || a.miraCat || a.objetivo || a.busca) && canal === 'web') { const t = $('toast'); t.textContent = 'En la tienda, la página se movería a lo que pide el cliente.'; t.classList.add('ver'); setTimeout(() => t.classList.remove('ver'), 3500); }
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.canalDemo) { canal = d.canalDemo; localStorage.setItem(`demo-canal-${C.id}`, canal); E().canal = canal; window.TO.guardar(); pinta(); $('texto').focus(); }
    else if (d.bot && b.closest('#chat')) dice({ id: d.bot }, b.textContent);
    else if (d.sug) dice({ texto: d.sug });
    else if (d.escribe) { escribe = d.escribe; pintaCaja(); $('texto').focus(); }
    else if (b.id === 'botEstado') { if (invitado()) return; window.TO.pausaBot(canal, window.TO.botEnPausa(canal) ? 0 : PAUSA); }
    else if (b.id === 'soloPanel') { const s = document.body.classList.toggle('solo-panel'); b.textContent = s ? 'Ver el WhatsApp' : 'Solo panel'; }
  });
  $('fMovil').addEventListener('submit', (ev) => {
    ev.preventDefault(); const t = $('texto').value.trim(); if (!t) return;
    if (escribe === 'equipo') { if (invitado()) return; $('texto').value = ''; window.TO.responderDesdePanel(t, canal, yo()); if (!window.TO.botEnPausa(canal)) window.TO.pausaBot(canal, PAUSA); return; }
    $('texto').value = ''; dice({ texto: t });
  });
  // en el ordenador se abre solo el panel, que es lo que se viene a ver: con los chats al lado, la lista de productos se quedaba sin sitio para los nombres
  if (innerWidth > 1100 && !document.body.classList.contains('solo-panel')) $('soloPanel')?.click();
  alCambiar(pinta);
  setInterval(() => { if (!document.hidden && chatDe(canal).some((m) => m.dir === 'out' && Date.now() - m.ts < 5000)) pinta(); }, 1500); // los ticks avanzan
  pinta();
})();
