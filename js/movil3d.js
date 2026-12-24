/* Móvil 3D de la portada: el modelo de Blender (3d/movil.glb, hecho con 3d/movil.py) con la conversación
   de WhatsApp en HTML encima de su pantalla. Se gira arrastrando (ratón o dedo), con inercia; doble clic: una vuelta entera.
   Si el navegador no tiene WebGL o no carga three.js, se queda el móvil dibujado con CSS de siempre. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { entorno } from './entorno3d.js';

const escenario = document.getElementById('escenario');
const movil = document.getElementById('movil');
const pantalla = movil?.querySelector('.pantalla');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

function hayWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

async function arranca() {
  if (!escenario || !pantalla || !hayWebGL()) return;
  const gltf = await new GLTFLoader().loadAsync('3d/movil.glb');

  // ---------- capas: WebGL (el móvil) y CSS3D (la pantalla en HTML) ----------
  const lienzo = document.createElement('div'); lienzo.className = 'lienzo3d';
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth <= 720 ? 1.5 : 2));   // en el móvil, menos píxeles: va más suelto y no se nota
  gl.outputColorSpace = THREE.SRGBColorSpace;
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
  const css = new CSS3DRenderer(); css.domElement.className = 'capa-css3d';
  lienzo.append(gl.domElement, css.domElement);

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(24, 1, 1, 400);
  escena.environment = await entorno(gl);
  const clave = new THREE.DirectionalLight(0xffffff, 1.6); clave.position.set(12, 18, 30); escena.add(clave);
  const borde = new THREE.PointLight(0x9d4dff, 900, 0, 2); borde.position.set(-14, 6, -6); escena.add(borde);
  const borde2 = new THREE.PointLight(0x25d366, 500, 0, 2); borde2.position.set(14, -8, -4); escena.add(borde2);

  const raiz = new THREE.Group(); escena.add(raiz);
  const modelo = gltf.scene; raiz.add(modelo);
  // la espalda es vidrio mate: sin esto el reflejo del entorno la deja gris
  modelo.traverse((o) => { if (o.isMesh && /trasera|modulo/i.test(o.material?.name || '')) o.material.envMapIntensity = 0.4; });
  modelo.updateMatrixWorld(true);
  const caja = new THREE.Box3().setFromObject(modelo); const centro = caja.getCenter(new THREE.Vector3());
  modelo.position.sub(centro); modelo.updateMatrixWorld(true);

  // la pantalla del modelo: su tamaño manda el del HTML
  let malla = null; modelo.traverse((o) => { if (!malla && /pantalla/i.test(o.name) && o.isMesh) malla = o; });
  const cajaP = new THREE.Box3().setFromObject(malla || modelo);
  const anchoP = cajaP.max.x - cajaP.min.x, altoP = cajaP.max.y - cajaP.min.y;
  const ANCHO_PX = 300, ALTO_PX = Math.round(ANCHO_PX * altoP / anchoP);
  const ALTO_MOVIL = caja.max.y - caja.min.y;

  await gl.compileAsync(escena, camara);   // sin parar la página, como en js/entorno3d.js
  // la pantalla cambia de medida y de sitio aquí, ya con el modelo listo: antes de la espera se veía descolocada sobre el móvil de CSS
  pantalla.style.width = ANCHO_PX + 'px'; pantalla.style.height = ALTO_PX + 'px';
  pantalla.style.borderRadius = Math.round(ANCHO_PX * 0.112) + 'px';
  const obj = new CSS3DObject(pantalla);
  obj.position.set((cajaP.min.x + cajaP.max.x) / 2, (cajaP.min.y + cajaP.max.y) / 2, cajaP.max.z + 0.01);
  obj.scale.setScalar(anchoP / ANCHO_PX);
  raiz.add(obj);
  escenario.prepend(lienzo); escenario.classList.add('en3d');

  // ---------- tamaño: el móvil ocupa lo mismo que ocupaba el de CSS ----------
  function mide() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return;
    gl.setSize(w, h); css.setSize(w, h);
    camara.aspect = w / h;
    const objetivo = Math.min(movil.offsetHeight || 560, h * 0.86); // píxeles de alto del móvil
    const visible = ALTO_MOVIL * h / objetivo;
    camara.position.set(0, 0, visible / 2 / Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)));
    camara.updateProjectionMatrix(); pinta();
  }
  new ResizeObserver(mide).observe(lienzo);

  // ---------- girar: arrastrar con inercia, inclinarse hacia el ratón, volver a su sitio ----------
  let giroY = 0, giroX = 0, velY = 0, arrastrando = false, ultimoX = 0, ultimoY = 0, quietoDesde = performance.now();
  let miraX = 0, miraY = 0, vuelta = 0;
  const pista = document.getElementById('pistaGiro'); if (pista) pista.hidden = false;
  lienzo.addEventListener('pointerdown', (e) => {
    arrastrando = true; ultimoX = e.clientX; ultimoY = e.clientY; velY = 0; lienzo.setPointerCapture(e.pointerId);
    lienzo.classList.add('agarrado'); pista?.classList.add('usada'); despierta();
  });
  lienzo.addEventListener('pointermove', (e) => {
    const r = lienzo.getBoundingClientRect();
    miraX = ((e.clientX - r.left) / r.width - .5); miraY = ((e.clientY - r.top) / r.height - .5);
    if (!arrastrando) { despierta(); return; }
    const dx = e.clientX - ultimoX, dy = e.clientY - ultimoY; ultimoX = e.clientX; ultimoY = e.clientY;
    velY = dx * 0.012; giroY += velY; giroX = THREE.MathUtils.clamp(giroX + dy * 0.006, -0.5, 0.5);
  });
  const suelta = () => { if (!arrastrando) return; arrastrando = false; quietoDesde = performance.now(); lienzo.classList.remove('agarrado'); };
  lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
  lienzo.addEventListener('pointerleave', () => { miraX = 0; miraY = 0; });
  lienzo.addEventListener('dblclick', () => { vuelta = Math.PI * 2; despierta(); });
  pista?.addEventListener('click', () => { vuelta = Math.PI * 2; pista.classList.add('usada'); despierta(); });

  // ---------- bucle: solo mientras se ve ----------
  let visible = true, corriendo = false, t0 = performance.now();
  const colorBorde = new THREE.Color();
  function paso(ahora) {
    if (!visible || document.hidden) { corriendo = false; return; }
    // en modo ahorro (aparato justo) se dibuja a 30 fotogramas por segundo
    if (window.ritmo && window.ritmo.nivel && !arrastrando && ahora - ultimaPinta < 30) { requestAnimationFrame(paso); return; }
    ultimaPinta = ahora;
    const t = (ahora - t0) / 1000;
    if (!arrastrando) {
      giroY += velY; velY *= 0.94;
      if (vuelta > 0.001) { const d = vuelta * 0.06; giroY += d; vuelta -= d; }
      if (performance.now() - quietoDesde > 1800 && Math.abs(velY) < 0.002 && vuelta < 0.01) {
        const casa = Math.round(giroY / (Math.PI * 2)) * Math.PI * 2; // vuelve de frente por el camino corto
        giroY += (casa - giroY) * 0.05; giroX += (0 - giroX) * 0.05;
        if (Math.abs(casa - giroY) < 0.001) { giroY = 0; }
      }
    }
    const balanceo = quieto ? 0 : Math.sin(t * 0.55) * 0.22;
    raiz.rotation.y = giroY + balanceo + miraX * 0.35;
    raiz.rotation.x = giroX + (quieto ? 0 : Math.sin(t * 0.4) * 0.05) + miraY * 0.18;
    raiz.rotation.z = quieto ? 0 : Math.sin(t * 0.33) * 0.025;
    raiz.position.y = quieto ? 0 : Math.sin(t * 0.8) * 0.18;
    // la luz de borde toma el color de la plantilla que se está viendo
    if (typeof colorFondo === 'string' && colorFondo) { try { colorBorde.set(colorFondo); borde.color.lerp(colorBorde, 0.06); } catch {} }
    pinta(); vigila(ahora);
    requestAnimationFrame(paso);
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
  // la pantalla es HTML y no tiene profundidad: al dar la vuelta se vería del revés a través del móvil, así que se apaga de espaldas
  const normal = new THREE.Vector3(), haciaCam = new THREE.Vector3(), posP = new THREE.Vector3(); let caraAntes = -1;
  function pinta() {
    raiz.updateMatrixWorld(true);
    normal.set(0, 0, 1).transformDirection(raiz.matrixWorld); obj.getWorldPosition(posP); haciaCam.copy(camara.position).sub(posP).normalize();
    const cara = THREE.MathUtils.smoothstep(normal.dot(haciaCam), 0.03, 0.2);
    if (Math.abs(cara - caraAntes) > 0.004) { caraAntes = cara; pantalla.style.opacity = cara.toFixed(3); pantalla.style.visibility = cara < 0.01 ? 'hidden' : ''; pantalla.style.pointerEvents = cara < 0.9 ? 'none' : ''; }
    gl.render(escena, camara); css.render(escena, camara);
  }
  function despierta() { if (!corriendo && visible && !document.hidden) { corriendo = true; requestAnimationFrame(paso); } }
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) despierta(); }).observe(lienzo);
  document.addEventListener('visibilitychange', despierta);
  mide(); despierta();
}

arranca().catch((e) => { console.warn('Móvil 3D no disponible, se queda el de CSS:', e); });
