/* La luz de ambiente de los modelos 3D (js/movil3d.js y js/objeto3d.js), preparada sin parar la página.
   Los programas gráficos se compilan en segundo plano; si no, el primer dibujo bloquea la página hasta que acaban (medido en la
   portada con el equipo cargado: 1,4 s). Los del entorno se piden sin tono y contra una textura, que es como los usa
   PMREMGenerator: así se encuentra hechos los mismos. Una por lienzo: no se puede compartir entre contextos de WebGL. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export async function entorno(gl) {
  const cuarto = new RoomEnvironment(), camara = new THREE.PerspectiveCamera(), tono = gl.toneMapping;
  const papel = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const fondo = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ side: THREE.BackSide }));
  gl.toneMapping = THREE.NoToneMapping; gl.setRenderTarget(papel);
  const hechos = [gl.compileAsync(cuarto, camara), gl.compileAsync(fondo, camara, cuarto)];
  gl.setRenderTarget(null); gl.toneMapping = tono; await Promise.all(hechos); papel.dispose();
  return new THREE.PMREMGenerator(gl).fromScene(cuarto, 0.04).texture;
}
