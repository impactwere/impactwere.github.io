/* Mantenimiento: el día de vigilancia se llena hora a hora al llegar a él, y otra vez al pulsar el botón (css/paginas.css, .p-dia). */
(() => {
  const dia = $('monitor'); if (!dia || reducido) return;
  const corre = () => { dia.classList.remove('corre'); void dia.offsetWidth; dia.classList.add('corre'); };
  dia.classList.add('espera');
  new IntersectionObserver((es, obs) => { if (es[0].isIntersecting) { obs.disconnect(); dia.classList.remove('espera'); corre(); } }, { threshold: .4 }).observe(dia);
  $('monYa').addEventListener('click', corre);
})();

/* Servicios, «Monta tu web»: el resumen, el enlace con lo elegido (tras la almohadilla: no sale del navegador) y, en el móvil de muestra, bajar hasta lo que se acaba de encender. */
(() => {
  const monta = $('monta'); if (!monta) return;
  const NOMBRE = { reservas: 'reservas', tienda: 'tienda', cuentas: 'cuentas de cliente', asistente: 'asistente', panel: 'panel del equipo' };
  const lista = new Intl.ListFormat('es', { type: 'conjunction' }), pan = $('montaPan');
  function cuenta(e) {
    const l = [...monta.querySelectorAll('input:checked')].map((x) => x.dataset.b);
    $('montaTxt').innerHTML = `Tu web lleva <b>${lista.format(['lo básico', ...l.map((x) => NOMBRE[x])])}</b>`;
    $('montaVa').href = `nosotros.html#contacto${l.length ? `?monta=${l.join(',')}` : ''}`;
    const trozo = e?.target.checked && pan.querySelector(`[data-b="${e.target.dataset.b}"]`);
    if (trozo) setTimeout(() => pan.scrollTo({ top: trozo.offsetTop - pan.clientHeight * .4, behavior: reducido ? 'instant' : 'smooth' }), 180);
  }
  monta.addEventListener('change', cuenta); cuenta();   // al volver atrás, el navegador recuerda lo encendido
})();

/* Calidad, «con ruido y sin él»: la línea sigue al dedo; al llegar se pasea una vez, para que se vea que se mueve. */
(() => {
  const caja = $('compara'); if (!caja) return;
  const r = caja.querySelector('input');
  const pon = () => { caja.classList.remove('saluda'); caja.style.setProperty('--corte', `${r.value}%`); r.setAttribute('aria-valuetext', `${r.value} % con ruido`); };
  r.addEventListener('input', pon); if (r.value !== '50') pon();
  if (!reducido) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); caja.classList.add('saluda'); } }, { threshold: .6 }).observe(caja);
})();
