/* NightWere, al final de Seguridad y de Calidad: la ronda se hace sola una vez, al llegar, y otra al pulsar el botón. Aquí solo se ponen los estados
   (qué puerta, si está bien o falla, si ya es de día) y la línea de debajo, que sale del propio informe: lo demás es css/nightwere.css.
   Sin este guion, o con movimiento reducido, se ve la mañana con el informe entero. */
(() => {
  const calle = $('sCalle'); if (!calle || reducido) return;
  const puertas = [...calle.querySelectorAll('.s-puerta')], filas = [...document.querySelectorAll('.s-parte li')], dice = $('sDice'), boton = $('sYa'), alFinal = dice.innerHTML;
  const arreglo = document.querySelector('.s-arreglo'), rota = puertas.findIndex((p) => p.classList.contains('falla'));
  let turno = 0;
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const pose = (p) => { calle.classList.toggle('anda-ya', p === 'anda'); calle.classList.toggle('mira-ya', p === 'mira'); };
  const di = (html) => { dice.innerHTML = html; dice.classList.remove('cambia'); void dice.offsetWidth; dice.classList.add('cambia'); };
  const linea = (p) => { const [hora, txt] = p.children, b = txt.querySelector('b'); return `${hora.outerHTML} ${b ? `<b>${b.textContent}.</b> ` : ''}${txt.lastChild.textContent}`; };
  const ve = (n) => calle.style.setProperty('--en', n);

  function prepara() {
    calle.classList.remove('ronda', 'amanece'); calle.classList.add('espera'); pose('anda'); ve(-.62);
    puertas.forEach((p) => p.classList.remove('hecha', 'mal'));
    di('Es de noche. NightWere empieza la ronda.');
    void calle.offsetWidth;
  }
  // si se vuelve a pulsar a medias, la ronda anterior se para sola: su turno ya no es el último
  async function ronda() {
    const yo = ++turno, sigue = async (ms) => { await espera(ms); return yo === turno; };
    prepara();
    if (!await sigue(250)) return;
    calle.classList.replace('espera', 'ronda');
    for (let i = 0; i < puertas.length; i++) {
      pose('anda'); ve(i);
      if (!await sigue(950)) return;
      pose('mira'); di(linea(filas[i].children[0]));
      if (!await sigue(420)) return;
      puertas[i].classList.add(i === rota ? 'mal' : 'hecha');
      if (!await sigue(i === rota ? 1700 : 1000)) return;
    }
    // amanece: se arregla lo que falló y vuelve a pasar por esa puerta
    pose('anda'); calle.classList.add('amanece'); ve(rota); di('Ya es de día. Arreglamos lo que ha fallado.');
    if (!await sigue(1500)) return;
    pose('mira'); di(linea(arreglo));
    if (!await sigue(1500)) return;
    puertas[rota].classList.replace('mal', 'hecha');
    if (!await sigue(900)) return;
    di(alFinal); calle.classList.remove('ronda', 'amanece'); pose('');
  }
  prepara();
  new IntersectionObserver((es, obs) => { if (es[0].isIntersecting) { obs.disconnect(); boton.hidden = false; ronda(); } }, { threshold: .45 }).observe(calle);
  boton.addEventListener('click', () => { calle.scrollIntoView({ block: 'center', behavior: 'smooth' }); ronda(); });
})();
