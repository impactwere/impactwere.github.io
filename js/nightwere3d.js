/* NightWere en vivo: el robot de la casa con gorra, farol y llaves (3d/nightwere.glb, hecho con 3d/nightwere-glb.py).
   Aquí está el muñeco (articulaciones, posturas y luz del farol) y su caja en la página. El mismo muñeco sale en el vídeo
   (Marca/videos/nightwere), por eso todo se calcula a partir del tiempo que se le pasa y no hay nada al azar.
     <div class="sr-3d" data-nightwere></div>   →   caja.nightwere = { pon('mira'), mira(elemento|null), gesto('si'|'no'|'saluda') } */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { entorno } from './entorno3d.js';

/* cada postura son ángulos en grados: giro del cuerpo, inclinación, cabeza (izquierda-derecha, arriba-abajo, ladeada),
   brazo del farol y brazo libre (hacia delante, hacia fuera), ojos (1 abiertos) y farol (0 a 1) */
export const POSTURAS = {
  quieto: { giro: 14, inclina: 0, cabY: 0, cabX: 0, cabZ: 0, farolA: 34, farolL: 10, libreA: 4, libreL: 8, ojos: 1, luz: .55 },
  anda: { giro: 58, inclina: 7, cabY: -14, cabX: 2, cabZ: 0, farolA: 66, farolL: 8, libreA: -16, libreL: 8, ojos: 1, luz: .7 },
  mira: { giro: 34, inclina: 5, cabY: 12, cabX: 5, cabZ: 5, farolA: 92, farolL: 4, libreA: 10, libreL: 10, ojos: .82, luz: 1 },
  halla: { giro: 26, inclina: 12, cabY: 14, cabX: 10, cabZ: -9, farolA: 104, farolL: 0, libreA: 26, libreL: 22, ojos: 1.16, luz: 1 },
  bien: { giro: 6, inclina: -2, cabY: 0, cabX: -4, cabZ: 4, farolA: 30, farolL: 12, libreA: 118, libreL: 26, ojos: .55, luz: .7 },
  frente: { giro: 0, inclina: 0, cabY: 0, cabX: 0, cabZ: 0, farolA: 58, farolL: 26, libreA: 2, libreL: 10, ojos: 1, luz: .85 },
};
const g = THREE.MathUtils.degToRad, claves = Object.keys(POSTURAS.quieto);
export const mezcla = (a, b, k) => Object.fromEntries(claves.map((c) => [c, a[c] + (b[c] - a[c]) * k]));

export function muneco(modelo) {
  const n = (x) => modelo.getObjectByName(x), cuerpo = new THREE.Group(), cab = n('Cabeza'), hD = n('HombroD'), hI = n('HombroI'), farol = n('Farol'), llaves = n('Llaves'), ojos = [n('OjoD'), n('OjoI')];
  cuerpo.add(modelo); cuerpo.name = 'NightWereCuerpo';
  const llama = []; farol.traverse((o) => { if (o.isMesh && /llama/i.test(o.material.name)) { o.material = o.material.clone(); o.material.color.set('#E8A24A'); o.material.emissive.set('#FF9A35'); llama.push(o.material); } });
  const luz = new THREE.PointLight(0xffb65c, 0, 0, 2); luz.position.set(0, -1.65, 0); farol.add(luz);
  const base = ojos.map((o) => o.scale.clone()), llBase = llaves.quaternion.clone(), cabBase = cab.quaternion.clone(), e = new THREE.Euler(), q = new THREE.Quaternion(), qp = new THREE.Quaternion();
  return {
    cuerpo, luz, farol,
    /* p: la postura (o la mezcla de dos); t: segundos; x: extras de ese instante (saludo, sí, no, mirada) */
    pon(p, t, x = {}) {
      const va = x.anda || 0, resp = Math.sin(t * 1.7), pasos = Math.sin(t * 7.2);
      cuerpo.rotation.set(g(p.inclina), g(p.giro) + (x.giro || 0), g(pasos * 2.2 * va), 'YXZ');
      cuerpo.position.y = resp * .07 + Math.abs(pasos) * .22 * va + (x.sube || 0);
      const s = 1 + resp * .006 + (x.aprieta || 0); cuerpo.scale.set(2 - s, s, 2 - s);
      e.set(g(p.cabX) + (x.cabX || 0), g(p.cabY) + (x.cabY || 0), g(p.cabZ + Math.sin(t * .9) * 1.2), 'YXZ'); cab.quaternion.copy(cabBase).multiply(q.setFromEuler(e));
      hD.rotation.set(-g(p.farolA + resp * 1.2 + pasos * 3 * va), 0, g(p.farolL), 'ZXY');
      hI.rotation.set(-g(p.libreA + (x.saluda || 0) * 0 - pasos * 9 * va), 0, -g(p.libreL + (x.saluda || 0)), 'ZXY');
      // el farol cuelga a plomo, con un balanceo que llega un poco después que el brazo
      modelo.updateWorldMatrix(true, true); hD.getWorldQuaternion(qp).invert(); e.set(Math.sin(t * 1.7 - .9) * .05 + pasos * .09 * va + (x.farol || 0), g(p.giro), Math.sin(t * 1.3) * .05); farol.quaternion.copy(qp).multiply(q.setFromEuler(e));
      e.set(Math.sin(t * 1.9) * .05, 0, Math.sin(t * 1.5) * .06 + pasos * .16 * va); llaves.quaternion.copy(llBase).multiply(q.setFromEuler(e));
      // parpadea cada pocos segundos, siempre en los mismos momentos
      const u = t % 4.3, cierra = u < .16 ? Math.sin((u / .16) * Math.PI) : 0;
      ojos.forEach((o, i) => o.scale.set(base[i].x * (1 + (p.ojos - 1) * -.25), base[i].y * Math.max(.08, p.ojos * (1 - cierra)), base[i].z));
      const tiembla = 1 + Math.sin(t * 11) * .03 + Math.sin(t * 17.3) * .02, v = Math.max(0, p.luz + (x.luz || 0)) * tiembla;
      luz.intensity = 95 * v; llama.forEach((m) => { m.emissiveIntensity = .25 + .85 * v; });
    },
  };
}

export async function carga(url = '3d/nightwere.glb') { return muneco((await new GLTFLoader().loadAsync(url)).scene); }

/* ---- la caja en la página ---- */
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cursor = { x: null, y: null };
addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { cursor.x = e.clientX; cursor.y = e.clientY; } }, { passive: true });
document.addEventListener('pointerleave', () => { cursor.x = null; });

export async function monta(caja) {
  const m = await carga(caja.dataset.nightwere || undefined), gl = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth <= 720 ? 1.5 : 2)); gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.02;
  const escena = new THREE.Scene(); escena.environment = await entorno(gl); escena.environmentIntensity = .62; escena.add(m.cuerpo);
  const luna = new THREE.DirectionalLight(0xc9ccff, 1.5); luna.position.set(-9, 14, 16); escena.add(luna);
  const canto = new THREE.PointLight(0x9d4dff, 420, 0, 2); canto.position.set(-10, 5, -8); escena.add(canto);
  const cam = new THREE.PerspectiveCamera(26, 1, .1, 200); cam.position.set(.6, 2.7, 27); cam.lookAt(.6, 2.35, 0);   // de pie sobre el borde de abajo, con sitio para saludar
  let de = POSTURAS.quieto, a = de, k = 1, ahora_ = de, gesto = null, t0 = 0, objetivo = null, mx = 0, my = 0, visible = false, corre = false, t = 1, antes = 0;
  m.pon(de, t); await gl.compileAsync(escena, cam);
  caja.prepend(gl.domElement); caja.classList.add('en3d');
  const pinta = () => gl.render(escena, cam);
  new ResizeObserver(() => { const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.zoom = cam.aspect > 1.1 ? 1.5 : Math.min(1.2, 1.72 * cam.aspect); /* en el teléfono la hoja le tapa las piernas */ cam.updateProjectionMatrix(); pinta(); }).observe(caja);
  function paso(ms) {
    if (!visible || document.hidden) { corre = false; return; }
    if (window.ritmo?.nivel && ms - antes < 30) { requestAnimationFrame(paso); return; }
    const dt = Math.min(.05, Math.max(0, (ms - antes) / 1000)); antes = ms; t += dt; k = Math.min(1, k + dt / .5);
    const s = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; ahora_ = mezcla(de, a, s);
    // a quién mira: a la fila que toca o, si no, al ratón
    let ox = 0, oy = 0; const r = caja.getBoundingClientRect(), donde = objetivo?.getBoundingClientRect(), x = donde ? donde.left + 40 : cursor.x, y = donde ? donde.top + donde.height / 2 : cursor.y;
    if (x !== null && x !== undefined) { ox = THREE.MathUtils.clamp((x - (r.left + r.width / 2)) / (innerWidth * .5), -1, 1); oy = THREE.MathUtils.clamp((y - (r.top + r.height * .42)) / (innerHeight * .5), -1, 1); }
    mx += (ox - mx) * Math.min(1, dt * 6); my += (oy - my) * Math.min(1, dt * 6);
    const ex = { cabY: mx * .5, cabX: my * .32, giro: mx * .16 };
    if (gesto) { const u = (t - t0) / gesto.dura; if (u >= 1) gesto = null; else { const c = Math.sin(Math.PI * u);
      if (gesto.que === 'si') ex.cabX += Math.sin(u * Math.PI * 4) * .16 * c;
      if (gesto.que === 'no') { ex.cabY += Math.sin(u * Math.PI * 5) * .24 * c; ex.luz = c * .5; }
      if (gesto.que === 'saluda') { ex.saluda = 128 * Math.min(1, c * 2.2) + Math.sin(u * Math.PI * 8) * 14 * c; ex.sube = c * .25; } } }
    m.pon(ahora_, t, ex); pinta(); requestAnimationFrame(paso);
  }
  const despierta = () => { if (!corre && visible && !document.hidden && !quieto) { corre = true; antes = performance.now(); requestAnimationFrame(paso); } };
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; despierta(); }, { threshold: .1 }).observe(caja);
  document.addEventListener('visibilitychange', despierta);
  caja.addEventListener('click', () => caja.nightwere.gesto('saluda'));
  caja.nightwere = {
    pon(nombre) { const p = POSTURAS[nombre]; if (!p || p === a) return; de = ahora_; a = p; k = 0; if (quieto) { m.pon(p, 1); pinta(); } },
    mira(el) { objetivo = el || null; }, gesto(que) { gesto = { que, dura: que === 'saluda' ? 1.8 : que === 'si' ? .7 : 1 }; t0 = t; },
  };
  caja.dispatchEvent(new CustomEvent('nightwere:listo', { bubbles: true })); return m;
}
if (typeof document !== 'undefined') for (const caja of document.querySelectorAll('[data-nightwere]')) monta(caja).catch(() => { /* sin WebGL se queda la imagen */ });
