/* Objetos 3D animados (hechos en Blender con 3d/objetos.py). Uso en el HTML:
     <div class="obj3d" data-3d="3d/escudo.glb" [data-una-vez] [data-pantalla="trabajos/x.jpg"] [data-angulo="-0.35"]></div>
   - La animación del .glb se repite en bucle (data-una-vez: se reproduce una vez al verse y se queda al final).
   - data-pantalla: imagen para la malla «Pantalla» del modelo (el portátil).
   - Se gira arrastrando con el ratón o el dedo y vuelve solo a su sitio. Solo se dibuja mientras se ve.
   - Si no hay WebGL o falla la carga, se queda lo que haya dentro del div (una imagen de respaldo, si se pone). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cargador = new GLTFLoader();
let entorno = null;

function hayWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

async function monta(caja) {
  const gltf = await cargador.loadAsync(caja.dataset['3d']);
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.outputColorSpace = THREE.SRGBColorSpace;
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.1;
  const escena = new THREE.Scene();
  if (!entorno) entorno = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environment = entorno;
  const luz = new THREE.DirectionalLight(0xffffff, 1.4); luz.position.set(10, 16, 20); escena.add(luz);
  const tono = getComputedStyle(caja).getPropertyValue('--k').trim() || '#9d4dff';
  const borde = new THREE.PointLight(new THREE.Color(tono), 600, 0, 2); borde.position.set(-12, 4, -6); escena.add(borde);

  const raiz = new THREE.Group(); escena.add(raiz);
  const modelo = gltf.scene; raiz.add(modelo);
  const mezcla = new THREE.AnimationMixer(modelo);
  const unaVez = 'unaVez' in caja.dataset;
  const acciones = gltf.animations.map((c) => {
    const a = mezcla.clipAction(c);
    if (unaVez) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    return a;
  });
  acciones.forEach((a) => a.play()); mezcla.update(0);

  // la pantalla del portátil: una captura de verdad
  if (caja.dataset.pantalla) {
    const tex = await new THREE.TextureLoader().loadAsync(caja.dataset.pantalla).catch(() => null);
    if (tex) {
      tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 8;
      tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; // la malla de Blender sale con la imagen en espejo
      modelo.traverse((o) => { if (o.isMesh && /pantalla/i.test(o.name)) o.material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }); });
    }
  }

  // encuadre: el modelo (en su último fotograma si se queda quieto) centrado y entero
  if (unaVez) { mezcla.setTime(Math.max(...gltf.animations.map((c) => c.duration), 0)); }
  modelo.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(modelo), centro = bb.getCenter(new THREE.Vector3()), tam = bb.getSize(new THREE.Vector3());
  modelo.position.sub(centro);
  if (unaVez) { mezcla.setTime(0); acciones.forEach((a) => a.reset().play()); mezcla.update(0); }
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

  // girar arrastrando
  let giroY = 0, giroX = 0, vel = 0, arrastra = false, ux = 0, uy = 0, soltado = 0, miraX = 0, miraY = 0;
  caja.addEventListener('pointerdown', (e) => { arrastra = true; ux = e.clientX; uy = e.clientY; vel = 0; caja.setPointerCapture(e.pointerId); caja.classList.add('agarrado'); despierta(); });
  caja.addEventListener('pointermove', (e) => {
    const r = caja.getBoundingClientRect(); miraX = (e.clientX - r.left) / r.width - .5; miraY = (e.clientY - r.top) / r.height - .5;
    if (!arrastra) { despierta(); return; }
    const dx = e.clientX - ux, dy = e.clientY - uy; ux = e.clientX; uy = e.clientY;
    vel = dx * 0.012; giroY += vel; giroX = THREE.MathUtils.clamp(giroX + dy * 0.006, -0.5, 0.5);
  });
  const suelta = () => { if (arrastra) { arrastra = false; soltado = performance.now(); caja.classList.remove('agarrado'); } };
  caja.addEventListener('pointerup', suelta); caja.addEventListener('pointercancel', suelta);
  caja.addEventListener('pointerleave', () => { miraX = 0; miraY = 0; });

  let visible = false, corriendo = false, antes = performance.now(), empezado = false;
  const reloj = performance.now();
  function paso(ahora) {
    if (!visible || document.hidden) { corriendo = false; return; }
    const dt = Math.min(0.05, Math.max(0, (ahora - antes) / 1000)); antes = ahora; const t = (ahora - reloj) / 1000;
    if (!quieto) mezcla.update(dt);
    if (!arrastra) {
      giroY += vel; vel *= 0.93;
      if (performance.now() - soltado > 1500 && Math.abs(vel) < 0.002) {
        const casa = Math.round(giroY / (Math.PI * 2)) * Math.PI * 2;
        giroY += (casa - giroY) * 0.05; giroX *= 0.95;
      }
    }
    const balanceo = quieto ? 0 : Math.sin(t * 0.6) * 0.16;
    raiz.rotation.y = anguloBase + giroY + balanceo + miraX * 0.3;
    raiz.rotation.x = giroX + miraY * 0.15;
    raiz.position.y = quieto ? 0 : Math.sin(t * 0.9) * radio * 0.02;
    pinta(); requestAnimationFrame(paso);
  }
  function pinta() { gl.render(escena, camara); }
  function despierta() { if (!corriendo && visible && !document.hidden) { corriendo = true; antes = performance.now(); requestAnimationFrame(paso); } }
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !empezado) { empezado = true; acciones.forEach((a) => a.reset().play()); }
    if (visible) despierta();
  }, { threshold: 0.25 }).observe(caja);
  document.addEventListener('visibilitychange', despierta);
  mide();
}

if (hayWebGL()) document.querySelectorAll('[data-3d]').forEach((c) => monta(c).catch((e) => console.warn('Objeto 3D no disponible:', c.dataset['3d'], e)));
