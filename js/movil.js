/* La demo del móvil de la portada: conversaciones de los bots, la calle de los oficios y «Pruébalo tú».
   js/movil3d.js lo pone dentro del móvil 3D (Blender) cuando el navegador puede. */
// ---------- conversaciones del móvil (de los bots de demostración) y preguntas para «Pruébalo tú» ----------
const DEMOS = {
  gym: { titulo: 'Gimnasio · recepción', pasos: [
    ['yo', 'hola, hay pilates mañana por la tarde?'],
    ['bot', 'Mañana (martes) por la tarde:\n• *Pilates* 18:00 · quedan 3 plazas\n• *Pilates* 19:00 · completa', ['Reservar 18:00', 'Avísame si hay plaza'], 0],
    ['bot', '✅ Reservado: *Pilates* martes a las 18:00.\nTe quedará 1 clase esa semana.'],
    ['yo', 'y la cuota de este mes la tengo pagada?'],
    ['bot', 'Lucía, tu cuota de diciembre figura *pagada* ✅ ¡Gracias!'],
  ], panel: ['Reservas', 'Lucía reserva Pilates del martes a las 18:00 (quedan 2 plazas).'],
  prueba: [['h03-07', '¿Cuánto cuesta?', 'Solo sala, *31 € al mes*. Con clases en grupo, desde *36,50 €* (2 por semana). La matrícula son 12 €, una vez.'], ['h04-05', '¿Hay clase de prueba?', 'Puedes venir un día a la sala por *5 €*, o pedir una visita y te enseñamos el centro 😊'], ['h01-13', 'Quiero hablar con alguien', 'Claro 👍 Aviso a recepción y te escriben por este mismo chat.'], ['h02-01', '¿Qué horario tenéis?', 'De lunes a viernes de *8:00 a 22:00* y los sábados de *9:30 a 13:30*.']] },
  auto: { titulo: 'Autoescuela · oficina', pasos: [
    ['yo', 'quiero una practica el jueves por la mañana'],
    ['bot', 'Jueves 11/12 con *Marta*, tu profesora:', ['09:00', '10:00', '12:00'], 1],
    ['bot', '✅ Práctica reservada el jueves a las 10:00 con Marta.\nTe quedan *4 prácticas* del bono.'],
    ['yo', 'cuando es mi examen?'],
    ['bot', 'Tu examen práctico es el *martes 16/12 a las 08:30*. ¡Mucho ánimo! 🍀'],
  ], panel: ['Agenda de prácticas', 'Alberto, jueves 10:00 con Marta. Bono: 4 restantes.'],
  prueba: [['h05-08', '¿Qué papeles necesito?', 'Para matricularte: *DNI*, una foto y el *certificado médico*. Te lo mando en una lista.'], ['h03-06', '¿Cuánto vale el bono?', 'El bono de *10 prácticas* sale más barato que sueltas. Te paso los precios de la oficina.'], ['h02-01', 'Cancelar mi práctica', 'Hecho ✅ Cancelada la del jueves a las 10:00. La práctica vuelve a tu bono.'], ['h01-10', '¿Cuánto dura una práctica?', 'Cada práctica dura *45 minutos*. Si te viene mejor, reservas dos seguidas.']] },
  rest: { titulo: 'Casa Encina · restaurante', pasos: [
    ['yo', 'mesa para 4 el viernes a las 21:30?'],
    ['bot', 'El viernes a las 21:30 tengo mesa para 4 🍽️ ¿A qué nombre la pongo?'],
    ['yo', 'Nuria Campos, uno es celiaco'],
    ['bot', '✅ Reserva confirmada: viernes 21:30, 4 personas, a nombre de *Nuria*.\nHe anotado lo del celíaco para cocina.', ['Ver la carta', 'Menú'], -1],
    ['yo', 'genial gracias!'],
  ], panel: ['Reservas', 'Viernes 21:30 · Nuria Campos · 4 pers. · nota: celíaco'],
  prueba: [['h06-14', '¿Qué hay de menú hoy?', 'Hoy: *crema de calabaza* o *ensalada templada*, y de segundo *merluza* o *carrillera*. Postre o café.'], ['h02-01', '¿Abrís el lunes?', 'Los lunes descansamos 😴 Abrimos de martes a domingo.'], ['h02-14', 'Somos 12, ¿cabemos?', 'Para grupos de más de 8 lo confirma el encargado. Le paso tu mensaje y te contesta aquí.'], ['h06-12', '¿Hay platos sin gluten?', 'Sí 🌾 Varios platos se pueden hacer *sin gluten*. Avísanos al reservar y cocina lo tiene en cuenta.']] },
  pelu: { titulo: 'Malva · peluquería', pasos: [
    ['yo', 'quiero cita para corte y color'],
    ['bot', 'Corte + color dura *1 h 45 min*. ¿Con quién?', ['Con Irene', 'Con Sara', 'Me da igual'], 2],
    ['bot', 'Primeros huecos para 1 h 45 min:', ['Mañana 10:00', 'Jueves 16:30', 'Viernes 09:30'], 1],
    ['bot', '✅ Cita el *jueves a las 16:30* con Sara: corte + color.\nTe recordamos la víspera.'],
  ], panel: ['Agenda', 'Jueves 16:30–18:15 · Sara · corte + color'],
  prueba: [['h01-10', '¿Cuánto tarda un corte?', 'Un corte de señora dura unos *45 minutos*; de caballero, *30*. Te busco hueco cuando quieras.'], ['h02-01', 'Cambiar mi cita', 'Tu cita es el *jueves a las 16:30*. ¿A qué día la paso?'], ['h07-16', '¿Hacéis mechas?', 'Sí ✨ Las mechas duran unas *2 h*. Dime qué día te viene bien y te enseño los huecos.'], ['h03-07', '¿Cuánto cuesta el tinte?', 'El *tinte* va desde *35 €*, según el largo. Te digo el precio exacto al elegir el servicio.']] },
  este: { titulo: 'Centro de estética · recepción', pasos: [
    ['yo', 'cuanto cuesta la manicura semipermanente?'],
    ['bot', '*Manicura semipermanente*: *20 €*, unos 45 minutos. Dura unas 3 semanas.\nLo hace Irene.', ['Pedir cita', 'Todos los precios'], 0],
    ['bot', 'Viernes con Irene. ¿A qué hora?', ['16:00', '17:00', '18:00'], 1],
    ['bot', '✅ Cita confirmada: *viernes a las 17:00* con Irene.\nTe recordamos la víspera.'],
    ['yo', 'perfecto, gracias!'],
  ], panel: ['Agenda', 'Viernes 17:00–17:45 · Irene · manicura semipermanente'],
  prueba: [['h03-08', '¿Tenéis bonos?', 'Tenemos bonos de *5 y 10 sesiones* para láser y masajes, con un *10 %* y un *15 %* de descuento.'], ['h09-02', 'Estoy embarazada, ¿puedo hacerme el láser?', 'Durante el embarazo no hacemos láser. *Masajes adaptados y uñas sí*: coméntalo al pedir la cita y lo tenemos en cuenta.'], ['h03-07', '¿Cuánto cuesta el láser?', '*Depilación láser*: *desde 39 €* la zona pequeña, unos 30 minutos. Lo hace Lucía.'], ['h02-01', '¿Qué horario tenéis?', 'De lunes a viernes de *10:00 a 14:00 y de 16:00 a 20:30*. Sábados de 10:00 a 14:00.']] },
  fisio: { titulo: 'Fisioterapia · recepción', pasos: [
    ['yo', 'hola, haceis puncion seca?'],
    ['bot', 'Sí 🙂 *Punción seca*: 35 €, unos 30 min.', ['Pedir cita', 'Todos los precios'], 0],
    ['bot', '*Punción seca*. ¿Con quién?', ['Javier', 'Marta', 'Me da igual'], 0],
    ['bot', '✅ Cita confirmada: *jueves a las 10:00* con Javier.\nTe recordamos la víspera.'],
    ['yo', 'trabajais con sanitas?'],
    ['bot', 'Trabajamos con *Asisa, DKV y Sanitas* (mira si tu póliza cubre fisioterapia). Si no, te damos factura para tu seguro.'],
  ], panel: ['Agenda', 'Jueves 10:00 · Javier · punción seca'],
  prueba: [['h03-07', '¿Cuánto cuesta una sesión?', '*Sesión de fisioterapia*: *40 €*, 45 min. Con bono de 5 sesiones, sale a *36 €*.'], ['h02-12', '¿Necesito volante del médico?', 'No hace falta volante ni receta para venir a fisioterapia. Si tu seguro te lo pide, eso sí, tráelo.'], ['h01-13', 'Me he caído y me duele mucho', 'Si el dolor es muy fuerte o has perdido fuerza, ve antes a urgencias 🙏 Una persona de la clínica te contesta por aquí.'], ['h02-01', '¿Qué horario tenéis?', 'De lunes a viernes de *8:30 a 14:00 y de 16:00 a 21:00*.']] },
  dental: { titulo: 'Clínica dental · recepción', pasos: [
    ['yo', 'la revision cuesta algo?'],
    ['bot', '*Revisión y diagnóstico*: *gratis*, unos 30 minutos.\nLo hacen la Dra. Elena y el Dr. Raúl.', ['Pedir cita', 'Todos los precios'], 0],
    ['bot', 'Revisión el martes. ¿A qué hora?', ['10:00', '11:30', '17:00'], 1],
    ['bot', '✅ Cita confirmada: *martes a las 11:30* con la Dra. Elena.'],
    ['yo', 'teneis financiacion?'],
    ['bot', 'Sí: financiamos *sin intereses hasta 12 meses* (y con intereses hasta 48). Te lo explicamos con el presupuesto.'],
  ], panel: ['Agenda', 'Martes 11:30 · Dra. Elena · revisión'],
  prueba: [['h03-07', '¿Cuánto cuesta una limpieza?', '*Limpieza dental* con ultrasonidos y pulido: *50 €*, unos 45 minutos.'], ['h09-05', '¿Hacéis ortodoncia invisible?', 'Sí, trabajamos con *alineadores invisibles*. En la primera visita de ortodoncia (gratis) vemos si son buena opción para ti.'], ['h01-07', 'Me duele mucho una muela', 'Si tienes mucho dolor o se te ha roto un diente, *te buscamos hueco hoy mismo*: llama al 949 000 303 🙏'], ['h02-01', '¿Qué horario tenéis?', 'De lunes a jueves de *9:30 a 14:00 y de 16:00 a 20:30*. Viernes de 9:30 a 15:00.']] },
  vet: { titulo: 'Clínica veterinaria · recepción', pasos: [
    ['yo', 'cuanto cuesta vacunar a mi perro?'],
    ['bot', '*Vacunación* (anual o de cachorro, con revisión): *desde 30 €*, unos 20 minutos.', ['Pedir cita', 'Todos los precios'], 0],
    ['bot', 'Vacuna el viernes. ¿Con quién?', ['Sergio', 'Paula', 'Me da igual'], 2],
    ['bot', '✅ Cita confirmada: *viernes a las 17:30* con Paula.\nTe avisaremos cuando le toque la siguiente 🐾'],
    ['yo', 'genial!'],
  ], panel: ['Agenda', 'Viernes 17:30 · Paula · vacuna'],
  prueba: [['h09-08', '¿Atendéis exóticos?', 'Sí, atendemos *conejos, hurones, cobayas y aves pequeñas*. Para reptiles, pregúntanos antes.'], ['h09-07', '¿Cada cuánto hay que desparasitar?', 'La interna (pastilla), *cada 3 meses* en adultos y cada mes en cachorros. La externa, según el producto: pipeta mensual o collar.'], ['h01-07', 'Mi perro ha comido chocolate', '🚨 Si es una urgencia, *llama ya al teléfono de urgencias 24 h* y ven directamente a la clínica. No esperes a la respuesta por aquí.'], ['h03-07', '¿Cuánto cuesta castrar a mi gato?', '*Consulta de esterilización*: *gratis*, unos 20 minutos. Ahí te damos el presupuesto de la operación.']] },
  clin: { titulo: 'Centro de salud · recepción', pasos: [
    ['yo', 'cuanto cuesta la sesion de psicologia?'],
    ['bot', '*Sesión de psicología* (adultos: ansiedad, estrés, duelo…): *55 €*, unos 50 minutos.\nLo hace Sonia.', ['Pedir cita', 'Todos los precios'], 0],
    ['yo', 'haceis sesiones online?'],
    ['bot', 'Psicología y nutrición también pueden ser *online*, por videollamada, al mismo precio. Indícalo en la nota al pedir cita.'],
    ['bot', '✅ Cita confirmada: *miércoles a las 18:00* con Sonia (online).'],
  ], panel: ['Agenda', 'Miércoles 18:00 · Sonia · psicología (online)'],
  prueba: [['h02-14', '¿Qué profesionales tenéis?', '*Andrés*, podólogo · *Sonia*, psicóloga · *Laura*, nutricionista · *Inés*, logopeda. Puedes elegir con quién o el primer hueco.'], ['h02-12', 'Necesito un informe', 'Si necesitas informe o justificante de asistencia, pídeselo al profesional en la consulta.'], ['h01-04', '¿Hacéis sesiones online?', 'Psicología y nutrición también pueden ser *online*, al mismo precio.'], ['h03-07', '¿Cuánto cuesta el podólogo?', '*Podología* (uñas, durezas y callos): *30 €*, unos 30 minutos. Lo hace Andrés.']] },
  acad: { titulo: 'Academia · secretaría', pasos: [
    ['yo', 'cuanto cuesta el curso al mes?'],
    ['bot', 'Grupos de 2 horas a la semana: *65 €/mes*. De 3 horas: *85 €/mes*. Matrícula de 30 €.'],
    ['yo', 'haceis clase de prueba?'],
    ['bot', 'Sí 🙂 *Clase de prueba*: gratis, unos 60 min, con el grupo que te corresponde.', ['Pedir cita', 'Todos los precios'], 0],
    ['bot', '✅ Clase de prueba el *viernes a las 17:00* con David.'],
  ], panel: ['Agenda', 'Viernes 17:00 · David · clase de prueba'],
  prueba: [['h02-14', '¿Cuántos alumnos por clase?', 'Los grupos son de *6 a 8 alumnos* como máximo.'], ['h03-13', '¿Preparáis el B2 de Cambridge?', 'Preparamos exámenes oficiales de *Cambridge (B1 a C2)*, Aptis y la Escuela Oficial de Idiomas.'], ['h02-10', 'Quiero dar de baja a mi hijo', 'Las bajas y las devoluciones las gestiona *secretaría*: una persona de la academia te contesta por aquí 🙂'], ['h09-11', '¿Hacéis prueba de nivel?', 'Sí 🙂 *Prueba de nivel*: *gratis*, unos 30 min. Escrita y oral, para saber en qué grupo entrar.']] },
  opt: { titulo: 'Óptica · tienda', pasos: [
    ['yo', 'cuanto cuesta graduarse la vista?'],
    ['bot', '*Revisión de la vista* con optometrista: *gratis*, unos 30 minutos.', ['Pedir cita', 'Todos los precios'], 0],
    ['bot', '✅ Cita confirmada: *jueves a las 11:00* con Alberto.'],
    ['yo', 'y cuanto tardan las gafas?'],
    ['bot', 'Las graduadas, *5 a 7 días laborables*; las progresivas, 7 a 10. Te avisamos por aquí en cuanto estén.'],
  ], panel: ['Agenda', 'Jueves 11:00 · Alberto · revisión de la vista'],
  prueba: [['h09-14', '¿Hacéis lentillas?', 'Sí 🙂 *Adaptación de lentillas*: 25 €, unos 45 min, con enseñanza de uso.'], ['h01-07', '¿Están ya mis gafas?', 'Lo miro con la óptica: *una persona te contesta por aquí* si ya están (y te avisamos en cuanto lleguen).'], ['h01-10', '¿Cuánto tardan las progresivas?', 'Las progresivas suelen estar en *7 a 10 días laborables*.'], ['h03-07', '¿Cuánto cuesta graduarse?', 'La *revisión de la vista* es *gratis*, unos 30 minutos.']] },
  taller: { titulo: 'Taller · recepción', pasos: [
    ['yo', 'cuanto cuesta el cambio de aceite?'],
    ['bot', '*Cambio de aceite y filtro*: *desde 60 €*, unos 45 minutos.', ['Pedir cita', 'Todos los precios'], 0],
    ['bot', '✅ Cita confirmada: *jueves a las 10:00* con Manolo.'],
    ['yo', 'me dejais coche de sustitucion?'],
    ['bot', 'Tenemos *dos coches de sustitución* para reparaciones de más de un día (pídelo al pedir cita).'],
  ], panel: ['Agenda', 'Jueves 10:00 · Manolo · cambio de aceite'],
  prueba: [['h02-08', 'Se me ha encendido una luz naranja', 'Si es *naranja*, normalmente puedes circular con cuidado hasta el taller; si es *roja o parpadea*, para en cuanto puedas. Pide una diagnosis.'], ['h01-07', '¿Está listo mi coche?', 'Lo consulto con el taller: *una persona te contesta por aquí* cómo va tu coche 🔧'], ['h03-06', '¿Me dejáis coche de sustitución?', 'Tenemos *dos coches de sustitución* para reparaciones de más de un día.'], ['h03-07', '¿Cuánto cuesta el aceite?', '*Cambio de aceite y filtro*: *desde 60 €*, unos 45 minutos.']] },
  escuela: { titulo: 'Escuela infantil · familias', pasos: [
    ['yo', 'quedan plazas para el curso que viene?'],
    ['bot', 'Abrimos la reserva en marzo. Ahora quedan plazas en el aula de *2-3 años* y lista de espera en bebés.', ['Pedir visita'], 0],
    ['bot', '✅ Visita confirmada: *viernes a las 11:00* con María, la directora 🧸'],
    ['yo', 'aceptais el cheque guarderia?'],
    ['bot', 'Sí: puedes usar el *cheque guardería* de tu empresa y la deducción en la renta. El aula de 2-3 años tiene ayuda de la Junta.'],
  ], panel: ['Agenda', 'Viernes 11:00 · María · visita de familia'],
  prueba: [['h03-01', '¿Cuánto cuesta al mes?', 'Jornada completa: *380 €/mes*. Media jornada: *260 €/mes*. Comedor: 95 €/mes.'], ['h09-17', '¿Qué edades tenéis?', 'Desde las *16 semanas hasta los 3 años*, en aulas de 0-1, 1-2 y 2-3 años.'], ['h01-07', 'Hoy no va, tiene fiebre', 'Gracias por avisar 🧸 *Se lo pasamos a su educadora*. ¡Que se mejore!'], ['h02-01', '¿Qué horario tenéis?', 'De lunes a viernes de *7:30 a 17:30*. Visitas de 10:00 a 12:30 y de 15:30 a 17:00.']] },
};

// ---------- la calle de los oficios: trece locales en fila (3d/calle.py); el elegido se enciende y su conversación sale en el móvil ----------
const tira = $('selector');
/* medidas de las tiras: las escribe 3d/calle-web.py. [zona en % de la foto: izquierda, arriba, ancho, alto], fotogramas, segundos que dura, orden */
const TIRAS = {
  'academia': [[19.545, 63.84, 15.455, 6.125], 4, 2.6, [0, 1, 2, 3, 0, 0]],
  'autoescuela': [[6.364, 69.022, 77.727, 30.978], 16, 2.4, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]],
  'clinica': [[12.727, 59.246, 26.667, 22.379], 10, 2.4, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 0]],
  'dental': [[10.455, 63.486, 20.758, 18.375], 9, 2.0, [0, 1, 2, 3, 4, 3, 2, 1, 0, 5, 6, 7, 8, 7, 6, 5]],
  'escuela-infantil': [[50.152, 69.14, 14.545, 14.605], 12, 1.3, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
  'estetica': [[10.758, 58.304, 27.879, 18.846], 12, 2.6, [0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]],
  'fisioterapia': [[44.091, 65.018, 21.364, 20.73], 8, 0.98, [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 7]],
  'gimnasio': [[74.545, 59.128, 19.545, 27.915], 9, 2.2, [0, 1, 2, 3, 4, 3, 2, 1, 0, 5, 6, 7, 8, 7, 6, 5]],
  'optica': [[22.576, 32.509, 49.091, 19.199], 2, 2.4, [0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0]],
  'peluqueria': [[93.485, 61.484, 5.758, 12.603], 9, 0.9, [0, 1, 2, 3, 4, 5, 6, 7, 8]],
  'restaurante': [[41.061, 59.011, 52.121, 20.848], 20, 2.3, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]],
  'robot': [[46.533, 68.93, 2.0, 8.93], 5, 1.0, [0, 1, 2, 1, 0, 3, 4, 3]],
  'taller': [[5.303, 57.833, 57.879, 30.035], 7, 3.2, [0, 1, 2, 3, 4, 5, 6, 6, 6, 6, 5, 4, 3, 2, 1, 0]],
  'veterinaria': [[50.0, 73.263, 24.545, 15.901], 5, 0.55, [0, 1, 2, 1, 0, 3, 4, 3]],
};
/* fin medidas */
// pone (una vez) la tira de fotogramas encima de la foto y la pasa unos segundos; el primero es la propia foto
async function pasaTira(foto, n, segundos, sigue = () => true) {
  const [[x, y, w, h], total, dura, orden] = TIRAS[n];
  if (!foto.nextElementSibling?.matches('.vivo')) foto.insertAdjacentHTML('afterend', `<span class="vivo" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"><img src="render/calle/m-${n}.webp" alt=""></span>`);
  const i = foto.nextElementSibling.firstElementChild; await i.decode(); if (!sigue()) return null;
  return i.animate([...orden, 0].map((f) => ({ transform: `translateY(${-f / total * 100}%)`, easing: 'step-end' })), { duration: dura * 1000, iterations: Math.max(1, Math.floor(segundos / dura)) });
}
// el local elegido se mueve unos cinco segundos y vuelve a su foto: el poste gira, el perro mueve la cola, el elevador baja…
let moviendo = null;
function daVida(k) {
  moviendo?.cancel(); moviendo = null; const n = PLANTILLAS[k].video; if (reducido || !TIRAS[n]) return;
  pasaTira(tira.querySelector(`[data-k="${k}"] img`), n, 5, () => plantillaActiva === k && !moviendo).then((a) => { if (!a) return; moviendo = a; a.onfinish = () => { moviendo = null; }; }).catch(() => {});
}
if (fino) tira.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-k]'); if (b && b.dataset.k === plantillaActiva && !moviendo && !b.contains(e.relatedTarget)) daVida(plantillaActiva); });
const eco = (lista) => lista.map((k) => `<img class="eco" src="render/calle/${PLANTILLAS[k].video}.webp" alt="" width="700" height="900" loading="lazy" decoding="async">`).join('');
tira.innerHTML = eco(ORDEN.slice(-3)) + ORDEN.map((k, i) => `<button type="button" role="tab" aria-selected="false" tabindex="-1" data-k="${k}" aria-label="${PLANTILLAS[k].nombre}" style="--c:var(${PLANTILLAS[k].color})"><img src="render/calle/${PLANTILLAS[k].video}.webp" alt="" width="700" height="900" ${i > 3 ? 'loading="lazy" ' : ''}decoding="async"><span class="progreso"></span></button>`).join('') + eco(ORDEN.slice(0, 3));
// deja el local elegido a la vista: a la izquierda del móvil en pantallas anchas, centrado en las estrechas
function pasea(k, suave = true) {
  const b = tira.querySelector(`[data-k="${k}"]`); if (!b) return;
  const donde = innerWidth > 980 ? .34 : .5;
  tira.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - tira.clientWidth * donde, behavior: suave && !reducido ? 'smooth' : 'instant' });
}

// ---------- el móvil ----------
let vuelta = 0; let mano = 0;
// si la persona mueve la fila buscando su local, la demo sigue sola pero no se la recoloca (vuelve a hacerlo cuando elige uno o a los 15 s)
let movida = -1e9; const suya = () => performance.now() - movida < 15000;
for (const t of ['pointerdown', 'touchmove', 'wheel']) tira.addEventListener(t, (e) => { if (t !== 'wheel' || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) movida = performance.now(); }, { passive: true });
const elige = (k) => { movida = -1e9; reproducir(k); };
tira.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) elige(b.dataset.k); };
const vecino = (n) => ORDEN[(ORDEN.indexOf(plantillaActiva) + n + ORDEN.length) % ORDEN.length];
tira.addEventListener('keydown', (e) => {
  const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; const k = n ? vecino(n) : e.key === 'Home' ? ORDEN[0] : e.key === 'End' ? ORDEN.at(-1) : null;
  if (!k) return; e.preventDefault(); elige(k); tira.querySelector(`[data-k="${k}"]`).focus({ preventScroll: true });
});
for (const [id, n] of [['ofAntes', -1], ['ofLuego', 1]]) $(id)?.addEventListener('click', () => elige(vecino(n)));
let anchoVisto = innerWidth;   // en el móvil, esconder la barra del navegador también avisa: la fila solo se recoloca si cambia el ancho
addEventListener('resize', () => { if (innerWidth !== anchoVisto) { anchoVisto = innerWidth; pasea(plantillaActiva, false); } });
function burbuja(quien, texto, botones) {
  const h = new Date(); const hh = `${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}`;
  let html = `<div class="burbuja ${quien === 'yo' ? 'yo' : ''}">${fmt(texto)}<span class="hora">${hh}${quien === 'yo' ? ic('h01-03') : ''}</span></div>`;
  if (botones) html += `<div class="botones-wa">${botones.map((b, i) => `<span data-i="${i}">${esc(b)}</span>`).join('')}</div>`;
  $('chat').insertAdjacentHTML('beforeend', html);
  while ($('chat').children.length > 9) $('chat').firstElementChild.remove();
}
// el cliente «teclea» en la caja antes de enviar
async function teclea(mia, texto) {
  const caja = $('caja'); caja.classList.add('tecleando');
  if (!reducido) for (let i = 1; i <= texto.length; i += 2) { if (mia !== vuelta) return false; caja.textContent = texto.slice(0, i); await espera(22); }
  caja.textContent = 'Mensaje'; caja.classList.remove('tecleando');
  const e = $('enviar'); e.classList.remove('envia'); void e.offsetWidth; e.classList.add('envia');
  return mia === vuelta;
}
function mostrarPanel(d) { $('avisoTit').textContent = `Panel · ${d.panel[0]}`; $('avisoTxt').textContent = d.panel[1]; $('avisoPanel').classList.add('visible'); }
function chipsPrueba(k) { $('prueba').innerHTML = DEMOS[k].prueba.map(([f, q], i) => `<button type="button" data-i="${i}">${ic(f)}${esc(q)}</button>`).join(''); }
async function escribeBot(mia, texto, botones) {
  $('estadoWa').textContent = 'escribiendo…';
  $('chat').insertAdjacentHTML('beforeend', '<div class="escribiendo" id="esc"><i></i><i></i><i></i></div>');
  await espera(reducido ? 0 : 850); $('esc')?.remove(); $('estadoWa').textContent = 'en línea';
  if (mia !== vuelta) return false; burbuja('bot', texto, botones); return true;
}
function prepara(k) {
  const d = DEMOS[k]; const p = PLANTILLAS[k]; colorActivo(k); chipsPrueba(k); if (!suya()) pasea(k, !!vuelta);
  document.querySelectorAll('#selector button').forEach((b) => { const es = b.dataset.k === k; b.setAttribute('aria-selected', String(es)); b.tabIndex = es ? 0 : -1; b.querySelector('.progreso').style.cssText = 'transform:scaleX(0);transition:none'; });
  if (vuelta) daVida(k);
  $('foto').innerHTML = ic(p.icono); $('negocio').textContent = window.miNegocio || d.titulo; $('chat').innerHTML = ''; $('avisoPanel').classList.remove('visible');
  dispatchEvent(new CustomEvent('iw-oficio', { detail: k }));   // el escaparate y la trastienda (js/calle.js) cambian con el oficio
}
async function reproducir(k) {
  const mia = ++vuelta; const d = DEMOS[k]; prepara(k); clearTimeout(mano);
  if (reducido) { for (const [q, t, bs] of d.pasos) burbuja(q, t, bs); mostrarPanel(d); return; }
  const barra = document.querySelector(`#selector [data-k="${k}"] .progreso`);
  const total = d.pasos.length * 2300 + 2600;
  requestAnimationFrame(() => { barra.style.cssText = `transform:scaleX(1);transition:transform ${total}ms linear`; });
  for (const [quien, texto, botones, pulsado] of d.pasos) {
    if (mia !== vuelta) return;
    if (quien === 'bot') { if (!(await escribeBot(mia, texto, botones))) return; }
    else { await espera(300); if (!(await teclea(mia, texto))) return; burbuja(quien, texto, botones); }
    await espera(1000); if (mia !== vuelta) return;
    if (botones && pulsado >= 0) {
      $('chat').querySelector(`.botones-wa:last-child [data-i="${pulsado}"]`)?.classList.add('pulsado'); await espera(450); if (mia !== vuelta) return;
      burbuja('yo', botones[pulsado]); await espera(400);
    }
  }
  mostrarPanel(d);
  await espera(2600); if (mia !== vuelta) return;
  reproducir(ORDEN[(ORDEN.indexOf(k) + 1) % ORDEN.length]);
}
// «Pruébalo tú»: el visitante pregunta; la demo automática se para y vuelve sola al rato
$('prueba').addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-i]'); if (!b) return;
  const mia = ++vuelta; clearTimeout(mano); const [, q, r] = DEMOS[plantillaActiva].prueba[Number(b.dataset.i)];
  document.querySelectorAll('#selector .progreso').forEach((p) => { p.style.cssText = 'transform:scaleX(0);transition:none'; });
  $('avisoPanel').classList.remove('visible');
  if (!(await teclea(mia, q))) return; burbuja('yo', q); await espera(reducido ? 0 : 350); if (mia !== vuelta) return;
  if (!(await escribeBot(mia, r))) return;
  if (!reducido) mano = setTimeout(() => { if (mia === vuelta) reproducir(ORDEN[(ORDEN.indexOf(plantillaActiva) + 1) % ORDEN.length]); }, 14000);
});
// el móvil se inclina un poco hacia el ratón
if (fino && !reducido) $('escena').addEventListener('pointermove', (e) => { if ($('escenario').classList.contains('en3d')) return; const r = $('movil').getBoundingClientRect(); $('movil').style.setProperty('--rx', Math.max(-.8, Math.min(.8, (e.clientX - r.left) / r.width - .5)).toFixed(3)); $('movil').style.setProperty('--ry', Math.max(-.8, Math.min(.8, (e.clientY - r.top) / r.height - .5)).toFixed(3)); });
$('escena').addEventListener('pointerleave', () => { $('movil').style.setProperty('--rx', 0); $('movil').style.setProperty('--ry', 0); });

// ---------- arranque ----------
prepara('gym');
if (reducido) reproducir('gym');
else {
  let empezado = false;
  new IntersectionObserver((es) => { if (es[0].isIntersecting && !empezado) { empezado = true; reproducir('gym'); } }, { threshold: .3 }).observe($('movil'));
}
