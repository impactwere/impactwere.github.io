/* La tienda como app del móvil: un icono en la pantalla de inicio que la abre a pantalla completa. Es la misma web (mismos precios, cuenta y pago), así que
   cada cambio publicado sale también en la app. Solo se ofrece en móviles y tabletas.
   Android (Chrome, Edge, Samsung): el navegador avisa con «beforeinstallprompt» y el botón abre su propia ventana.
   iPhone: Apple no deja abrirla desde la web, así que se explican los pasos. */
(() => {
  const s = document.currentScript; const id = s.dataset.id; const nombre = s.dataset.nombre; const icono = s.dataset.icono;
  const CLAVE = `movil-${id}`; const ESPERA = 90 * 864e5; // si dice «Ahora no», no se le vuelve a ofrecer en 90 días (el botón de la cabecera sigue)
  const ua = navigator.userAgent; const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); const android = /Android/.test(ua);
  const dentro = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|; wv\)/.test(ua); // navegador de dentro de otra app: ahí no se puede
  const puesta = navigator.standalone === true || ['standalone', 'minimal-ui', 'fullscreen'].some((m) => matchMedia(`(display-mode: ${m})`).matches);
  if (!iOS && !android) { document.querySelector('link[rel=manifest]')?.remove(); return; } // en el ordenador no se ofrece, tampoco desde la barra del navegador
  if (!dentro) navigator.serviceWorker?.register('sw.js').catch(() => { /* sin él, la tienda va igual */ });
  const libre = () => !document.getElementById('avisoCookies') && !document.querySelector('#modal.ver, #carro.ver, #chat.ver, #carro.abierto, #chat.abierto, dialog[open]') && !document.hidden;
  if (puesta) return enApp();

  let pide = null; // el aviso del navegador (Android)
  const botones = (si) => document.querySelectorAll('[data-movil]').forEach((b) => { (b.closest('p') || b).hidden = !si; });
  const lee = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } };
  const apunta = (v) => { try { localStorage.setItem(CLAVE, JSON.stringify({ v, ts: Date.now() })); } catch { /* sin almacenamiento */ } };
  const fin = () => document.getElementById('avisoMovil')?.remove();
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pide = e; if (lee()?.v === 'puesto') try { localStorage.removeItem(CLAVE); } catch { /* nada */ } botones(true); }); // si el navegador la ofrece, es que no está (o se quitó)
  window.addEventListener('appinstalled', () => { apunta('puesto'); botones(false); tarjeta('hecho'); });
  botones(lee()?.v !== 'puesto');

  const leido = () => { const x = lee(); return !!x && (x.v === 'puesto' || Date.now() - x.ts < ESPERA); };
  const COMPARTIR = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>';
  const pasos = () => (dentro ? `<ol><li>Abre el menú de esta ventana y elige <b>Abrir en ${iOS ? 'Safari' : 'el navegador'}</b></li><li>Pulsa <b>App</b>, arriba en la tienda</li></ol>`
    : iOS ? `<ol><li>Pulsa <b>Compartir</b> ${COMPARTIR} en tu navegador (puede estar dentro del menú <b>···</b>)</li><li>Elige <b>Añadir a pantalla de inicio</b></li><li>Pulsa <b>Añadir</b>. Si sale «Abrir como app web», déjalo activado</li></ol><p>La primera vez que la abras, entra en tu cuenta: el iPhone no la pasa desde el navegador.</p>`
      : '<ol><li>Abre el menú del navegador</li><li>Elige <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b></li></ol>');
  const TEXTO = { ofrece: ['en una app', '<ul><li>Se abre a pantalla completa desde su icono</li><li>Siempre con los precios y las ofertas de hoy</li><li>Ocupa muy poco y la quitas cuando quieras</li></ul>'], pasos: ['en una app', ''], hecho: ['ya está en tu móvil', '<p>Ábrela desde su icono, en la pantalla de inicio o con tus otras aplicaciones.</p>'] };
  function tarjeta(cual) {
    fin(); const d = document.createElement('div'); d.id = 'avisoMovil'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'La tienda como app en tu móvil'); d.tabIndex = -1; const [tit, txt] = TEXTO[cual]; const ofrece = cual === 'ofrece';
    d.innerHTML = `<img src="${icono}" alt="" width="52" height="52"><div><b>${nombre} ${tit}</b>${cual === 'pasos' ? pasos() : txt}</div>
      <div class="mv-bt"><button type="button" data-movil-no>${ofrece ? 'Ahora no' : 'Cerrar'}</button>${ofrece ? '<button type="button" class="mv-si" data-movil-si>Instalar</button>' : ''}</div>`;
    document.body.append(d); return d;
  }
  async function anade() {
    if (!pide) return tarjeta('pasos').focus();
    const p = pide; pide = null; fin(); p.prompt(); // solo se puede usar una vez
    await p.userChoice.catch(() => null); if (lee()?.v !== 'puesto') apunta('no'); // no se le insiste; que está puesta lo dice «appinstalled», y solo entonces se quita el botón
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-movil-no]')) { if (lee()?.v !== 'puesto') apunta('no'); fin(); } else if (e.target.closest('[data-movil],[data-movil-si]')) anade();
  });
  // Se ofrece al entrar, pero nunca encima de otra cosa: espera a que se conteste el aviso de cookies y a que no haya nada abierto.
  // Quien vuelve del banco está a otra cosa: en esa visita no sale.
  if (leido() || dentro || /[?&]pago=/.test(location.search)) return;
  let bien = 0; const reloj = setInterval(() => {
    if (document.getElementById('avisoMovil') || leido()) return clearInterval(reloj);
    bien = libre() && (pide || iOS) ? bien + 1 : 0; if (bien < 3) return;
    clearInterval(reloj); tarjeta('ofrece');
  }, 700);

  // Dentro de la app. El móvil la deja abierta días: al volver a ella se mira si se ha publicado algo y, si no hay nada a medias, se recarga.
  function enApp() {
    document.documentElement.classList.add('en-app');
    if (navigator.standalone) { const v = document.querySelector('meta[name=viewport]'); v.content += ',viewport-fit=cover'; } // iPhone: la barra de abajo llega al borde (los huecos ya están en el CSS)
    const marca = async (cache) => { const r = await fetch(location.pathname, { cache }); return r.ok ? (r.headers.get('etag') || r.headers.get('last-modified') || '').replace(/^W\//, '') : ''; };
    let mia = ''; marca('force-cache').then((x) => { mia = x; }).catch(() => { /* se mira la próxima vez */ }); let ultima = Date.now();
    document.addEventListener('visibilitychange', async () => {
      if (document.hidden || Date.now() - ultima < 6e4) return; ultima = Date.now();
      const x = await marca('no-cache').catch(() => ''); if (!x || !mia) { mia ||= x; return; }
      const escribe = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || ''); if (x !== mia && libre() && !escribe) location.reload();
    });
  }
})();
