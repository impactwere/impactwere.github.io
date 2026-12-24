/* «Pon la tienda en tu móvil»: un icono en la pantalla de inicio que abre la web. No es una app ni guarda la tienda en el móvil.
   Android (Chrome, Edge, Samsung): el navegador avisa con «beforeinstallprompt» y el botón abre su propia ventana.
   iPhone: Apple no deja abrirla desde la web, así que se explican los pasos. Solo sale en móviles y tabletas. */
(() => {
  const s = document.currentScript; const id = s.dataset.id; const nombre = s.dataset.nombre; const icono = s.dataset.icono;
  const CLAVE = `movil-${id}`; const ESPERA = 90 * 864e5; // si dice «Ahora no», no se le vuelve a ofrecer en 90 días
  const ua = navigator.userAgent; const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); const android = /Android/.test(ua);
  const dentro = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|; wv\)/.test(ua); // navegador de dentro de otra app: ahí no se puede
  const puesta = navigator.standalone === true || ['standalone', 'minimal-ui', 'fullscreen'].some((m) => matchMedia(`(display-mode: ${m})`).matches);
  let pide = null; // el aviso del navegador (Android)
  window.addEventListener('beforeinstallprompt', (e) => { if (!iOS && !android) return; e.preventDefault(); pide = e; });
  const fin = () => document.getElementById('avisoMovil')?.remove();
  const apunta = (v) => { try { localStorage.setItem(CLAVE, JSON.stringify({ v, ts: Date.now() })); } catch { /* sin almacenamiento */ } };
  window.addEventListener('appinstalled', () => { apunta('puesto'); fin(); });
  if ((!iOS && !android) || puesta) return;
  document.querySelectorAll('[data-movil]').forEach((b) => { (b.closest('p') || b).hidden = false; });

  const leido = () => { try { const x = JSON.parse(localStorage.getItem(CLAVE)); return !!x && (x.v === 'puesto' || Date.now() - x.ts < ESPERA); } catch { return false; } };
  const COMPARTIR = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>';
  const pasos = () => (dentro ? `<li>Abre el menú de esta ventana y elige <b>Abrir en ${iOS ? 'Safari' : 'el navegador'}</b></li><li>Vuelve a pulsar «Añadir al móvil», abajo del todo de la web</li>`
    : iOS ? `<li>Pulsa <b>Compartir</b> ${COMPARTIR} en tu navegador (puede estar dentro del menú <b>···</b>)</li><li>Elige <b>Añadir a pantalla de inicio</b></li><li>Pulsa <b>Añadir</b></li>`
      : '<li>Abre el menú del navegador</li><li>Elige <b>Añadir a pantalla de inicio</b> o <b>Instalar</b></li>');
  function tarjeta(conPasos) {
    fin(); const d = document.createElement('div'); d.id = 'avisoMovil'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Añadir la tienda al móvil'); d.tabIndex = -1;
    d.innerHTML = `<img src="${icono}" alt="" width="52" height="52"><div><b>${nombre} en tu móvil</b>${conPasos ? `<ol>${pasos()}</ol>` : '<p>Pon un icono en tu pantalla para entrar a la tienda de un toque.</p>'}</div>
      <div class="mv-bt"><button type="button" data-movil-no>${conPasos ? 'Cerrar' : 'Ahora no'}</button>${conPasos ? '' : '<button type="button" class="mv-si" data-movil-si>Añadir</button>'}</div>`;
    document.body.append(d); return d;
  }
  async function anade() {
    if (!pide) return tarjeta(true).focus();
    const p = pide; pide = null; fin(); p.prompt(); // solo se puede usar una vez
    const r = await p.userChoice.catch(() => null); apunta(r?.outcome === 'accepted' ? 'puesto' : 'no');
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-movil-no]')) { apunta('no'); fin(); } else if (e.target.closest('[data-movil],[data-movil-si]')) anade();
  });
  // Se ofrece al entrar, pero nunca encima de otra cosa: espera a que se conteste el aviso de cookies y a que no haya nada abierto.
  // Quien vuelve del banco está a otra cosa: en esa visita no sale.
  if (leido() || dentro || /[?&]pago=/.test(location.search)) return;
  const libre = () => !document.getElementById('avisoCookies') && !document.querySelector('#modal.ver, #carro.ver, #chat.ver, #carro.abierto, #chat.abierto, dialog[open]') && !document.hidden;
  let bien = 0; const reloj = setInterval(() => {
    if (document.getElementById('avisoMovil') || leido()) return clearInterval(reloj);
    bien = libre() && (pide || iOS) ? bien + 1 : 0; if (bien < 3) return;
    clearInterval(reloj); tarjeta(false);
  }, 700);
})();
