/* Nosotros, los contactos (#contacto). Quien llega desde una plantilla, desde su rótulo de Inicio o desde «Monta tu web» trae el mensaje empezado:
   lo que viene en la dirección va tras la almohadilla (no llega al servidor) y solo pasa a WhatsApp o al correo si se pulsa. No se guarda nada. */
(() => {
  const wa = $('cWa'); if (!wa) return;
  const [ancla, datos] = location.hash.split('?'); if (datos) location.replace(ancla);   // la dirección se queda limpia
  const trae = new URLSearchParams(datos || location.search);
  const negocio = (trae.get('negocio') || '').replace(/[<>\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const PIEZAS = { reservas: 'reservas', tienda: 'tienda online', cuentas: 'cuentas de cliente', asistente: 'asistente que contesta', panel: 'panel del equipo', nightwere: 'la revisión de NightWere cada noche' };
  const piezas = (trae.get('monta') || '').split(',').filter((x) => Object.hasOwn(PIEZAS, x)).map((x) => PIEZAS[x]);
  if (negocio || piezas.length) {
    const texto = `Hola, quiero una demo gratis para mi negocio${negocio ? `: ${negocio}` : ''}.${piezas.length ? ` Me gustaría una web con ${new Intl.ListFormat('es').format(piezas)}.` : ''}`;
    wa.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
    $('cCorreo').href = `mailto:impactwere@gmail.com?subject=${encodeURIComponent('Quiero una demo')}&body=${encodeURIComponent(texto)}`;
    $('cLleva').textContent = `Tu mensaje ya empieza así: «${texto}»`; $('cLleva').hidden = false;
  }
  // en un ordenador sin programa de correo, el enlace no hace nada: la dirección se puede copiar
  const copia = $('cCopia'); if (!navigator.clipboard) return;
  copia.hidden = false;
  copia.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('impactwere@gmail.com'); copia.textContent = 'Copiado'; $('cHecho').textContent = 'Correo copiado.'; setTimeout(() => { copia.textContent = 'Copiar'; $('cHecho').textContent = ''; }, 2500); }
    catch { copia.hidden = true; }
  });
})();
