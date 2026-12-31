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
  const NOMBRE = { reservas: 'reservas', tienda: 'tienda', cuentas: 'cuentas de cliente', asistente: 'asistente', panel: 'panel del equipo', bonos: 'bonos y tarjetas regalo', app: 'app para el móvil' };
  const lista = new Intl.ListFormat('es', { type: 'conjunction' }), pan = $('montaPan');
  function cuenta(e) {
    const l = [...monta.querySelectorAll('input:checked')].map((x) => x.dataset.b);
    $('montaTxt').innerHTML = `Tu web lleva <b>${lista.format(['lo básico', ...l.map((x) => NOMBRE[x])])}</b>`;
    $('montaVa').href = `nosotros.html#contacto${l.length ? `?monta=${l.join(',')}` : ''}`;
    $('montaAviso').textContent = l.includes('reservas') ? 'Dos citas nuevas para mañana' : l.includes('tienda') ? 'Pedido nuevo: un lote grande' : 'Una consulta nueva desde la web';
    // lo recién encendido queda justo debajo del toldo; el asistente, que flota, se enseña al final, donde no tapa nada
    const cual = e?.target.checked && e.target.dataset.b, trozo = cual && pan.querySelector(`[data-b="${cual}"]`), alFinal = pan.scrollTop > 0 && pan.scrollHeight - pan.clientHeight - pan.scrollTop < 8;
    if (trozo || cual === 'asistente' || alFinal) setTimeout(() => pan.scrollTo({ top: trozo ? trozo.offsetTop - pan.querySelector('.tel-cab').offsetHeight - 14 : pan.scrollHeight, behavior: reducido ? 'instant' : 'smooth' }), trozo ? 320 : 440);
  }
  monta.addEventListener('change', cuenta); cuenta();   // al volver atrás, el navegador recuerda lo encendido
})();

/* Rescate de webs: la línea que separa la web vieja de la nueva. Es un control de verdad: con ratón, con el dedo o con las flechas */
(() => {
  const r = $('antesR'); if (!r) return;
  const pinta = () => $('antes').style.setProperty('--x', `${r.value}%`);
  r.addEventListener('input', pinta); pinta();
})();

/* La app: un móvil que se toca. Tres pasos: la web en el navegador, el icono en la pantalla y la app abierta (css/paginas.css, .p-app) */
(() => {
  const caja = $('pApp'); if (!caja) return;
  const DICE = { web: 'La web de Malva, en el navegador, pregunta si la quieres instalar.', inicio: 'Instalada. El icono de Malva está en la pantalla de inicio: tócalo para abrirla.', app: 'Malva abierta como una app, a pantalla completa.' };
  const abre = $('apAbre'), otra = $('apOtra');
  const va = (paso, foco) => {
    caja.dataset.paso = paso; $('apDice').textContent = DICE[paso]; otra.hidden = paso === 'web'; abre.tabIndex = paso === 'inicio' ? 0 : -1;
    foco?.focus({ preventScroll: true });   // el botón que se acaba de pulsar desaparece: el foco pasa al siguiente
  };
  $('apPon').addEventListener('click', () => va('inicio', abre));
  abre.addEventListener('click', () => va('app', otra));
  otra.addEventListener('click', () => va('web', $('apPon')));
})();
