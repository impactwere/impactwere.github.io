/* Objetos 3D animados (hechos en Blender con 3d/objetos.py y 3d/renders.py). Uso en el HTML:
     <div class="obj3d" data-3d="3d/escudo.glb"></div>
   Opciones (todas opcionales):
   - data-una-vez          la animación se reproduce una vez al verse y se queda al final (el portátil).
   - data-pantalla="a.jpg" imagen para la malla «Pantalla» del modelo.
   - data-pantallas="a.jpg|Nombre;b.jpg|Nombre"  varias: van pasando solas, se eligen con los botones que se crean
                           debajo (si la caja está dentro de un .obj-col) y al tocar el modelo pasa a la siguiente.
   - data-fija             con varias pantallas, no pasan solas ni al tocar: las elige otro script con caja.obj3d.pantalla(i).
   - data-mira="Cabeza"    ese nodo del modelo gira hacia el cursor (el robot te sigue con la cabeza).
   - data-partes="Burbuja=Asistente de WhatsApp|#srv-whatsapp;Bolsa=Tienda online|#srv-tienda"
                           piezas que se pueden senalar: crecen al pasar, sale su nombre y al tocarlas se va a su ancla.
                           Fuera de la caja, cualquier elemento con data-parte="Burbuja" resalta esa pieza al pasar por él.
   - data-clic="saludo"    al tocarlo repite su animación (por defecto da un salto y una vuelta).
   - data-ritmo-scroll     la animación se acelera al hacer scroll (los engranajes).
   - data-angulo, data-alto, data-zoom  encuadre.
   Se gira arrastrando y vuelve solo a su sitio. Se carga al acercarse a la pantalla y solo se dibuja mientras se ve.
   Al tocarlo lanza el evento «obj3d:clic» (y «obj3d:listo» cuando termina de cargar).
   Desde otro script: caja.obj3d = { resalta(nombre|null), pantalla(indice), impulso(), saluda(), luz(color), ritmo(v) }.
   Si no hay WebGL o falla la carga, se queda lo que haya dentro del div (una imagen de respaldo, si se pone). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cargador = new GLTFLoader();

// el cursor, en toda la ventana (para que los modelos lo miren aunque no esté encima)
const cursor = { x: null, y: null };
addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { cursor.x = e.clientX; cursor.y = e.clientY; } }, { passive: true });
document.addEventListener('pointerleave', () => { cursor.x = null; });
let velScroll = 0, ultimoScroll = scrollY;
addEventListener('scroll', () => { velScroll = scrollY - ultimoScroll; ultimoScroll = scrollY; }, { passive: true });

function hayWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
const lista = (txt) => (txt || '').split(';').map((s) => s.trim()).filter(Boolean);

async function monta(caja) {
  const gltf = await cargador.loadAsync(caja.dataset['3d']);
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth <= 720 ? 1.5 : 2));   // en el móvil, menos píxeles: va más suelto y no se nota
  gl.outputColorSpace = THREE.SRGBColorSpace;
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.1;
  const escena = new THREE.Scene();
  escena.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture;   // una por lienzo: no se puede compartir entre contextos de WebGL
  const luz = new THREE.DirectionalLight(0xffffff, 1.4); luz.position.set(10, 16, 20); escena.add(luz);
  const tono = getComputedStyle(caja).getPropertyValue('--k').trim() || '#9d4dff';
  const borde = new THREE.PointLight(new THREE.Color(tono), 600, 0, 2); borde.position.set(-12, 4, -6); escena.add(borde);
  const colorLuz = new THREE.Color(tono);

  const raiz = new THREE.Group(); escena.add(raiz);
  const modelo = gltf.scene; raiz.add(modelo);
  const mezcla = new THREE.AnimationMixer(modelo);
  const unaVez = 'unaVez' in caja.dataset, fija = 'fija' in caja.dataset;
  const acciones = gltf.animations.map((c) => {
    const a = mezcla.clipAction(c);
    if (unaVez) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    return a;
  });
  acciones.forEach((a) => a.play()); mezcla.update(0);

  // ---- la pantalla del portátil: una o varias capturas de verdad
  const pantallas = caja.dataset.pantallas ? lista(caja.dataset.pantallas).map((p) => { const [url, nombre] = p.split('|'); return { url, nombre: nombre || '', tex: null }; })
    : caja.dataset.pantalla ? [{ url: caja.dataset.pantalla, nombre: '', tex: null }] : [];
  let matPantalla = null, pantallaActual = 0, fundido = 1, pantallaSiguiente = -1, ultimoCambio = performance.now(), botones = [];
  async function textura(i) {
    const p = pantallas[i]; if (p.tex) return p.tex;
    const tex = await new THREE.TextureLoader().loadAsync(p.url).catch(() => null);
    if (tex) { tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 8; tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; } // la malla de Blender sale con la imagen en espejo
    p.tex = tex; return tex;
  }
  if (pantallas.length) {
    const tex = await textura(0);
    if (tex) {
      matPantalla = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide });
      modelo.traverse((o) => { if (o.isMesh && /pantalla/i.test(o.name)) o.material = matPantalla; });
    }
  }
  function marcaBoton() { botones.forEach((b, i) => { b.classList.toggle('activa', i === pantallaActual); b.setAttribute('aria-pressed', i === pantallaActual); }); }
  async function ponPantalla(i, manual) {
    if (!matPantalla || !pantallas.length) return;
    i = ((i % pantallas.length) + pantallas.length) % pantallas.length;
    if (manual) ultimoCambio = performance.now() + 6000;   // si la eliges tú, tarda más en volver a pasar sola
    if (i === pantallaActual && pantallaSiguiente < 0) return;
    if (!(await textura(i))) return;
    pantallaSiguiente = i; despierta();
  }
  if (pantallas.length > 1 && matPantalla && caja.parentElement.classList.contains('obj-col')) {
    const sel = document.createElement('div'); sel.className = 'obj-pantallas'; sel.setAttribute('role', 'group'); sel.setAttribute('aria-label', 'Qué proyecto se ve en la pantalla');
    pantallas.forEach((p, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'obj-pant'; b.title = p.nombre; b.setAttribute('aria-label', `Ver ${p.nombre} en la pantalla`);
      b.innerHTML = `<img src="${p.url}" alt="" loading="lazy" decoding="async"><span>${p.nombre}</span>`;
      b.addEventListener('click', () => ponPantalla(i, true)); b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') ponPantalla(i, true); });
      sel.append(b); botones.push(b);
    });
    caja.after(sel); marcaBoton();
  }

  // ---- el nodo que mira al cursor
  const nodoMira = caja.dataset.mira ? modelo.getObjectByName(caja.dataset.mira) : null;
  const qMira = new THREE.Quaternion(), eMira = new THREE.Euler();

  // ---- piezas que se pueden senalar
  const partes = lista(caja.dataset.partes).map((p) => {
    const [nombre, resto = ''] = p.split('='); const [texto, ancla = ''] = resto.split('|');
    const nodo = modelo.getObjectByName(nombre.trim());
    return nodo ? { nombre: nombre.trim(), texto: texto.trim(), ancla: ancla.trim(), nodo, base: nodo.scale.clone(), k: 0 } : null;
  }).filter(Boolean);
  let parteCursor = null, parteFuera = null, chip = null;
  const rayo = new THREE.Raycaster(), puntero = new THREE.Vector2();
  if (partes.length) {
    chip = document.createElement('span'); chip.className = 'obj-chip'; caja.append(chip);
    partes.forEach((p) => p.nodo.traverse((o) => { o.userData.parte = o.userData.parte || p; }));
    document.querySelectorAll('[data-parte]').forEach((el) => {
      const p = partes.find((x) => x.nombre === el.dataset.parte); if (!p) return;
      const pon = () => { parteFuera = p; despierta(); }, quita = () => { if (parteFuera === p) parteFuera = null; };
      el.addEventListener('pointerenter', pon); el.addEventListener('focusin', pon); el.addEventListener('pointerleave', quita); el.addEventListener('focusout', quita);
    });
  }
  function busca(e) {
    const r = caja.getBoundingClientRect(); puntero.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayo.setFromCamera(puntero, camara);
    const toque = rayo.intersectObject(modelo, true).find((x) => x.object.userData.parte);
    const p = toque ? toque.object.userData.parte : null;
    if (p !== parteCursor) {
      parteCursor = p; caja.classList.toggle('senala', !!p);
      if (p) { chip.textContent = p.texto; chip.classList.add('visible'); } else chip.classList.remove('visible');
    }
    if (p) chip.style.transform = `translate(${Math.round(e.clientX - r.left)}px,${Math.round(e.clientY - r.top)}px) translate(-50%,-150%)`;
  }
  function irA(p) {
    if (!p.ancla) return;
    const destino = document.querySelector(p.ancla); if (!destino) return;
    destino.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'center' });
    destino.classList.add('senalada'); setTimeout(() => destino.classList.remove('senalada'), 2200);
  }

  // ---- encuadre: el modelo (en su último fotograma si se queda quieto) centrado y entero
  if (unaVez) { mezcla.setTime(Math.max(...gltf.animations.map((c) => c.duration), 0)); }
  modelo.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(modelo), centro = bb.getCenter(new THREE.Vector3()), tam = bb.getSize(new THREE.Vector3());
  modelo.position.sub(centro);
  // con «reducir movimiento» no hay animación de entrada: se queda ya en su postura final (el portátil, abierto)
  if (unaVez && !quieto) { mezcla.setTime(0); acciones.forEach((a) => a.reset().play()); mezcla.update(0); }
  const radio = Math.max(tam.x, tam.y, tam.z) * 0.62;
  const camara = new THREE.PerspectiveCamera(28, 1, 0.1, 500);
  const alto = Number(caja.dataset.alto || 0.12);
  camara.position.set(0, radio * alto * 2.2, radio / Math.tan(THREE.MathUtils.degToRad(14)) * 1.02); camara.lookAt(0, 0, 0);
  const anguloBase = Number(caja.dataset.angulo || 0);

  caja.prepend(gl.domElement); caja.classList.add('en3d');
  function mide() {
    const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return;
    gl.setSize(w, h, false); camara.aspect = w / h;
    // si la caja es estrecha, la cámara se aleja para que quepa a lo ancho
    const ajuste = Math.max(1, (tam.x * 0.62 / radio) / camara.aspect * 1.0);
    camara.zoom = Number(caja.dataset.zoom || 1) / ajuste; camara.updateProjectionMatrix(); pinta();
  }
  new ResizeObserver(mide).observe(caja);

  // ---- girar arrastrando; un toque corto es un clic
  let giroY = 0, giroX = 0, vel = 0, arrastra = false, ux = 0, uy = 0, soltado = 0, miraX = 0, miraY = 0;
  let bajadaX = 0, bajadaY = 0, bajadaT = 0, salto = -1, ritmo = 1, ritmoExtra = 0;
  caja.addEventListener('pointerdown', (e) => {
    arrastra = true; ux = bajadaX = e.clientX; uy = bajadaY = e.clientY; bajadaT = performance.now(); vel = 0;
    caja.setPointerCapture(e.pointerId); caja.classList.add('agarrado'); despierta();
  });
  caja.addEventListener('pointermove', (e) => {
    if (!arrastra) { if (partes.length && e.pointerType !== 'touch') busca(e); despierta(); return; }
    const dx = e.clientX - ux, dy = e.clientY - uy; ux = e.clientX; uy = e.clientY;
    vel = dx * 0.012; giroY += vel; giroX = THREE.MathUtils.clamp(giroX + dy * 0.006, -0.5, 0.5);
  });
  function impulso() { salto = performance.now(); despierta(); }
  function clic(e) {
    caja.dispatchEvent(new CustomEvent('obj3d:clic', { bubbles: true }));
    if (partes.length) { busca(e); if (parteCursor) { irA(parteCursor); impulso(); return; } }
    if (pantallas.length > 1 && !fija) { ponPantalla(pantallaActual + 1, true); return; }
    impulso();
    if (caja.dataset.clic === 'saludo') acciones.forEach((a) => a.reset().play()); else if (!unaVez) vel += 0.42;
  }
  const suelta = (e) => {
    if (!arrastra) return;
    arrastra = false; soltado = performance.now(); caja.classList.remove('agarrado');
    if (e.type === 'pointerup' && Math.hypot(e.clientX - bajadaX, e.clientY - bajadaY) < 7 && soltado - bajadaT < 400) clic(e);
  };
  caja.addEventListener('pointerup', suelta); caja.addEventListener('pointercancel', suelta);
  caja.addEventListener('pointerleave', () => { if (parteCursor) { parteCursor = null; caja.classList.remove('senala'); chip.classList.remove('visible'); } });

  let visible = false, corriendo = false, antes = performance.now(), empezado = false;
  const reloj = performance.now();
  function paso(ahora) {
    if (!visible || document.hidden) { corriendo = false; return; }
    // en modo ahorro (aparato justo) se dibuja a 30 fotogramas por segundo
    if (window.ritmo && window.ritmo.nivel &&  ahora - ultimaPinta < 30) { requestAnimationFrame(paso); return; }
    ultimaPinta = ahora;
    const dt = Math.min(0.05, Math.max(0, (ahora - antes) / 1000)); antes = ahora; const t = (ahora - reloj) / 1000;

    // ritmo de la animación (los engranajes corren más al hacer scroll)
    if ('ritmoScroll' in caja.dataset) { ritmoExtra += (Math.min(9, Math.abs(velScroll) * 0.12) * Math.sign(velScroll || 1) - ritmoExtra) * 0.12; velScroll *= 0.9; }
    mezcla.timeScale = ritmo + ritmoExtra;
    mezcla.update(quieto ? 0 : dt);

    // hacia dónde está el cursor, visto desde la caja
    let ox = 0, oy = 0;
    if (cursor.x !== null && !quieto) {
      const r = caja.getBoundingClientRect();
      ox = THREE.MathUtils.clamp((cursor.x - (r.left + r.width / 2)) / (innerWidth * 0.5), -1, 1);
      oy = THREE.MathUtils.clamp((cursor.y - (r.top + r.height / 2)) / (innerHeight * 0.5), -1, 1);
    }
    miraX += (ox - miraX) * 0.08; miraY += (oy - miraY) * 0.08;
    if (nodoMira) { eMira.set(miraY * 0.34, miraX * 0.6, 0, 'YXZ'); nodoMira.quaternion.multiply(qMira.setFromEuler(eMira)); }

    // piezas senaladas
    const senalada = parteCursor || parteFuera;
    for (const p of partes) { p.k += ((p === senalada ? 1 : 0) - p.k) * 0.16; p.nodo.scale.copy(p.base).multiplyScalar(1 + p.k * 0.3); }

    // cambio de pantalla con un fundido corto; si hay varias, pasan solas
    if (pantallaSiguiente >= 0) {
      fundido -= dt * 5;
      if (fundido <= 0) { matPantalla.map = pantallas[pantallaSiguiente].tex; pantallaActual = pantallaSiguiente; pantallaSiguiente = -1; marcaBoton(); if (ultimoCambio < ahora) ultimoCambio = ahora; }
    } else if (fundido < 1) fundido = Math.min(1, fundido + dt * 4);
    if (matPantalla) matPantalla.color.setScalar(Math.max(0.04, fundido));
    if (pantallas.length > 1 && !fija && !quieto && pantallaSiguiente < 0 && ahora - ultimoCambio > 4200 && empezado) { ultimoCambio = ahora; ponPantalla(pantallaActual + 1); }

    if (!arrastra) {
      giroY += vel; vel *= 0.93;
      if (performance.now() - soltado > 1500 && Math.abs(vel) < 0.002) {
        const casa = Math.round(giroY / (Math.PI * 2)) * Math.PI * 2;
        giroY += (casa - giroY) * 0.05; giroX *= 0.95;
      }
    }
    // salto al hacer clic
    let sube = 0, aprieta = 1;
    if (salto >= 0) { const u = (ahora - salto) / 520; if (u >= 1) salto = -1; else { sube = Math.sin(Math.PI * u) * radio * 0.1; aprieta = 1 + Math.sin(Math.PI * 2 * u) * 0.06; } }
    borde.color.lerp(colorLuz, 0.08);

    const balanceo = quieto ? 0 : Math.sin(t * 0.6) * 0.16;
    const sigue = nodoMira ? 0.14 : 0.3;   // si ya gira la cabeza, el cuerpo acompaña menos
    raiz.rotation.y = anguloBase + giroY + balanceo + miraX * sigue;
    raiz.rotation.x = giroX + miraY * sigue * 0.5;
    raiz.position.y = (quieto ? 0 : Math.sin(t * 0.9) * radio * 0.02) + sube;
    raiz.scale.set(1 / aprieta, aprieta, 1 / aprieta);
    pinta(); vigila(ahora); requestAnimationFrame(paso);
  }
  // si el dispositivo va justo (más de ~26 ms por fotograma de media), se dibuja con menos píxeles en vez de dar tirones
  let cuadros = 0, suma = 0, ultimoCuadro = 0, bajado = false;
  let ultimaPinta = 0;
  if (window.ritmo) window.ritmo.alCambiar(() => { if (gl.getPixelRatio() > 1) { gl.setPixelRatio(1); bajado = true; mide(); } });
  function vigila(ahora) {
    if (bajado) return; const d = ahora - ultimoCuadro; ultimoCuadro = ahora; if (d <= 0 || d > 200) return;
    suma += d; if (++cuadros < 45) return;
    if (suma / cuadros > 26 && gl.getPixelRatio() > 1) { gl.setPixelRatio(1); bajado = true; mide(); }
    cuadros = 0; suma = 0;
  }
  function pinta() { gl.render(escena, camara); }
  function despierta() { if (!corriendo && visible && !document.hidden) { corriendo = true; antes = performance.now(); requestAnimationFrame(paso); } }
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !empezado) { empezado = true; ultimoCambio = performance.now(); if (!quieto) acciones.forEach((a) => a.reset().play()); }
    if (visible) despierta();
  }, { threshold: 0.25 }).observe(caja);
  document.addEventListener('visibilitychange', despierta);

  caja.obj3d = {
    resalta(nombre) { parteFuera = partes.find((p) => p.nombre === nombre) || null; despierta(); },
    pantalla(i) { ponPantalla(i, true); },
    impulso,
    saluda() { acciones.forEach((x) => x.reset().play()); impulso(); },
    luz(color) { try { colorLuz.set(color); } catch { /* color no válido: se queda el que había */ } despierta(); },
    ritmo(v) { ritmo = v; },
  };
  caja.dispatchEvent(new CustomEvent('obj3d:listo', { bubbles: true }));
  mide();
}

// se monta al acercarse a la pantalla (no antes: cada modelo es un contexto de WebGL)
if (hayWebGL()) {
  const cerca = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) {
      cerca.unobserve(e.target);
      monta(e.target).catch((err) => console.warn('Objeto 3D no disponible:', e.target.dataset['3d'], err));
    }
  }, { rootMargin: '500px 0px' });
  document.querySelectorAll('[data-3d]').forEach((c) => cerca.observe(c));
}
