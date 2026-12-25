/* El panel de ejemplo: llegan avisos y se resuelven (solo en plantillas.html). */
if ($('ventana')) {
// ---------- el panel: llegan avisos; el cursor los resuelve, o el visitante con sus clics ----------
let TAREAS = [
  ['--gym', 'h03-01', 'Pago por confirmar', 'Lucía · cuota de diciembre · dice que hizo el Bizum', 'Confirmar pago', 'Lucía recibe: «Pago confirmado ✅ ¡Gracias!»'],
  ['--rest', 'h01-02', 'Quiere hablar con una persona', 'Nuria · reserva del viernes, pregunta por alergias', 'Contestar', 'Le contestas desde aquí y le llega por el mismo chat'],
  ['--pelu', 'h01-11', 'Se ha liberado un hueco', 'Jueves 16:30 con Sara · hay 2 en lista de espera', 'Avisar al siguiente', 'Aviso enviado a la primera de la lista'],
  ['--auto', 'h01-16', 'Pregunta que el bot no supo', '«¿puedo llevar mi coche al examen?» · 3 veces esta semana', 'Enseñar respuesta', 'Hecho: la próxima vez contesta él solo'],
  ['--gym', 'h02-15', 'Clase que no se da', 'Pilates del sábado · la monitora no puede', 'Avisar a los 8 apuntados', '8 avisos enviados; la clase ya no se ofrece'],
];
let iTarea = 0; let panelVivo = false; let hechos = 0; let encima = false;
const alDedo = matchMedia('(hover: none)').matches;   // con el dedo no hay cursor que lo haga solo: la lista espera quieta a que la toquen
function nuevaTarea(animada, enLugarDe) {
  const [c, f, tipo, txt, btn, toast] = TAREAS[iTarea++ % TAREAS.length];
  const el = document.createElement('div'); el.className = 'tarea' + (animada ? ' nueva' : ''); el.style.setProperty('--k', `var(${c})`); el.dataset.toast = toast; el.dataset.ico = f;
  el.innerHTML = `<span class="cuadro">${ic(f)}</span><small>${esc(tipo)}</small><p>${esc(txt)}</p><button type="button">${esc(btn)}</button>`;
  if (enLugarDe) { el.style.minHeight = `${enLugarDe.offsetHeight}px`; enLugarDe.replaceWith(el); }   // del mismo alto: lo de debajo no sube
  else $('pLista').prepend(el);
  cuenta();
}
function cuenta() { const n = $('pLista').querySelectorAll('.tarea:not(.hecha)').length; const e = $('pCuenta'); if (e.textContent !== String(n)) { e.textContent = n; e.classList.add('salta'); setTimeout(() => e.classList.remove('salta'), 260); } }
function estallido(b, f, color) {
  if (reducido) return; const v = $('ventana').getBoundingClientRect(); const r = b.getBoundingClientRect();
  const cx0 = r.left - v.left + r.width / 2, cy0 = r.top - v.top + r.height / 2;
  ['h01-03', f, 'h03-15', 'h08-06', f, 'h01-15', 'h08-16', 'h01-14'].forEach((n, i) => {
    const s = document.createElement('i'); s.className = 'ic chispa'; s.style.cssText = `--i:url(/iconos/${n}.png);--k:${color};left:${cx0 - 9}px;top:${cy0 - 9}px;--dx:${(Math.cos(i / 8 * 6.283) * (50 + Math.random() * 40)).toFixed(0)}px;--dy:${(Math.sin(i / 8 * 6.283) * (36 + Math.random() * 30) - 20).toFixed(0)}px;--dr:${(Math.random() * 120 - 60).toFixed(0)}deg`;
    $('ventana').append(s); setTimeout(() => s.remove(), 820);
  });
}
async function resolver(fila) {
  if (!fila || fila.classList.contains('hecha')) return; const b = fila.querySelector('button');
  estallido(b, fila.dataset.ico, getComputedStyle(fila).getPropertyValue('--k'));
  fila.classList.add('hecha'); b.textContent = 'Hecho ✓'; cuenta(); hechos++; $('vHechos').textContent = `${hechos} ${hechos === 1 ? 'resuelto' : 'resueltos'}`;
  $('pToast').innerHTML = `${ic('h01-03')}<span>${esc(fila.dataset.toast)}</span>`; $('pToast').classList.add('visible');
  // con el dedo, el aviso siguiente entra en el sitio del resuelto: si entrara por arriba, los botones se moverían al ir a tocarlos
  if (alDedo) { await espera(1700); $('pToast').classList.remove('visible'); if (fila.isConnected) nuevaTarea(true, fila); return; }
  await espera(1700); fila.classList.add('fuera'); $('pToast').classList.remove('visible');
  await espera(600); fila.remove(); nuevaTarea(true);
}
$('pLista').addEventListener('click', (e) => { const b = e.target.closest('.tarea button'); if (b) resolver(b.closest('.tarea')); });
$('ventana').addEventListener('pointerenter', () => { encima = true; });
$('ventana').addEventListener('pointerleave', () => { encima = false; });
async function cicloPanel() {
  if (panelVivo) return; panelVivo = true;
  while (panelVivo) {
    await espera(1200); if (encima) continue;
    const fila = [...$('pLista').querySelectorAll('.tarea:not(.hecha)')].pop(); if (!fila) continue;
    const b = fila.querySelector('button'); const v = $('ventana').getBoundingClientRect(); const r = b.getBoundingClientRect();
    $('pCursor').style.transform = `translate(${r.left - v.left + r.width / 2 - 4}px,${r.top - v.top + r.height / 2 - 2}px)`;
    await espera(1000); if (encima || !panelVivo) continue;
    b.classList.add('pulsa'); await espera(160); b.classList.remove('pulsa');
    await resolver(fila); await espera(1100);
  }
}
for (let i = 0; i < 3; i++) nuevaTarea(false);
// plantillas.js cambia los avisos al elegir otro negocio: los de un taller no son los de un gimnasio
window.iwPanel = ({ tareas, nombre }) => {
  if (tareas?.length) { TAREAS = tareas; iTarea = 0; $('pLista').replaceChildren(); for (let i = 0; i < 3; i++) nuevaTarea(false); }
  if (nombre && $('vNombre')) $('vNombre').textContent = nombre;
};
if (window.iwPanelPendiente) window.iwPanel(window.iwPanelPendiente);

if (!reducido && !alDedo) new IntersectionObserver((es) => { if (es[0].isIntersecting) cicloPanel(); else panelVivo = false; }, { threshold: .35 }).observe($('ventana'));
}
