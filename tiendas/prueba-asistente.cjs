// Regresión del asistente de AJ7 con las frases que fallaron en la simulación de clientes (y las que ya iban bien).
//   node tiendas/prueba-asistente.cjs
const { execFileSync } = require('child_process');
const path = require('path');
const sim = path.join(__dirname, 'simular.cjs');
const di = (c, m) => execFileSync('node', [sim, 'propuestas/aj7', c, m], { encoding: 'utf8' });
execFileSync('node', [sim, 'propuestas/aj7', '--reiniciar']);
let mal = 0, n = 0;
const caso = (c, m, si, no) => { const r = di(c, m); n++; const ok = (!si || si.test(r)) && (!no || !no.test(r)); if (!ok) { mal++; console.log(`✗ [${c}] «${m}»\n   ${r.replace(/\n/g, '\n   ').slice(0, 420)}\n`); } return r; };
const NOSE = /No he entendido bien|no lo sé contestar/;
// salud: nunca producto, siempre médico
caso('s1', 'tomo pastillas para la tension, puedo tomar creatina?', /médico/, /€/);
caso('s1', 'un pre entreno con cafeina, me sentaria mal con la tension?', /médico/, /€/);
caso('s1', 'lo compro igual o no?', /médico/, NOSE);
caso('s2', 'estoy embarazada, puedo tomar creatina?', /médico/, /€/);
caso('s3', 'son seguros los quemadores? he leido cosas del higado', /médico/, /€/);
caso('s4', 'tengo 15 años puedo tomar pre entreno', /menores/);
caso('s5', 'me recomiendan quemadores?', /ningún quemador/, /Candida/);
caso('s5', 'cual es el mas suave', /Quantum LEAP/, NOSE);
caso('s5', 'que me recomiendas para ir a dieta, sin tomar nada', /lo primero/, /56/);
// vegano y lactosa
caso('v1', 'soy vegano y no tolero la lactosa, que proteina me recomiendas?', /vegano/, /Whey|HydroBeef/i);
caso('v1', 'algo para comer? cremas o avena teneis', /alimentación|Avena|avena/, NOSE);
caso('v2', 'soy intolerante a la lactosa, que proteina tomo', /aislados/);
// pedidos y privacidad
caso('p1', '¿Tenéis creatina Creapure?', /Creapure/, /Pack/);
caso('p1', 'de que sabores la teneis', /formato|sabor/i, NOSE);
caso('p1', 'pues la apartais para recoger en tienda? soy de guadalajara, paso el jueves', /Apartado/);
caso('p1', 'a nombre de Marta, y hasta cuando la guardais', /Marta/);
caso('p1', 'como va mi pedido', /AJ-\d+/);
const est = JSON.parse(execFileSync('node', [sim, 'propuestas/aj7', 'p1', '--estado'], { encoding: 'utf8' }));
n++; if (est.pedidos.length !== 1 || est.pedidos[0].pago !== 'tienda') { mal++; console.log('✗ el apartado no quedó registrado una sola vez', est.pedidos); }
const num = est.pedidos[0]?.id || 'AJ-0';
caso('p2', `es el pedido ${num}`, /Por seguridad/, /Total/);
caso('p2', 'hice un pedido hace 2 semanas y no ha llegado nada!!', /siento/i, NOSE);
caso('p2', 'quiero devolverlo y que me devuelvan el dinero ya', /14 días/, NOSE);
caso('p2', 'me ha llegado el bote roto', /foto/);
caso('p3', 'el pedido AJ-999999', /No encuentro/);
// envíos y pagos
caso('e1', 'cuanto cuesta enviar a sevilla?', /5,50/, NOSE);
caso('e1', 'cuanto tarda, es que lo necesito para el lunes', /prometer/);
caso('e1', 'si no me gusta lo que llega puedo devolverlo?', /14 días/);
caso('e2', 'y a plazos, 3 cuotas sin intereses?', /no hay pago a plazos/);
caso('e2', 'transferencia, a que cuenta mando el dinero', /correo de confirmación/);
caso('e2', 'si pago con tarjeta es seguro?', /Redsys/);
caso('e2', 'se puede pagar con bizum?', /Bizum/);
// tienda
caso('t1', 'a que hora abris?', /949 028 282/, /versión final/);
caso('t1', 'y los sabados abris?', /949 028 282/, /versión final/);
caso('t1', 'y festivos? el 6 de diciembre', /festivos/, NOSE);
caso('t1', 'donde estais exactamente', /Alto Tajo/, /versión final/);
caso('t1', 'y un telefono para llamar', /949 028 282/, NOSE);
// personas, contacto
caso('h1', 'quiero hablar con chechu', /949 028 282[\s\S]*624 025 626/);
caso('h1', 'y que incluye, o sea me hacen la dieta tambien?', /no hay rutinas, dietas/);
caso('h1', 'quiero que me llamen. soy Javier y mi numero es 612 345 678', /no hace llamadas[\s\S]*949 028 282/, /te llam|persona del equipo|se lo paso|le paso|te contestan|m_humano/);
const av = JSON.parse(execFileSync('node', [sim, 'propuestas/aj7', 'h1', '--estado'], { encoding: 'utf8' })).avisos;
n++; if (av.some((a) => a.tipo === 'humano')) { mal++; console.log('✗ no debe haber avisos para «hablar con una persona» (el asistente atiende solo)', av); }
// lo que no hay
caso('n1', 'teneis optimum gold standard?', /no lo veo/, NOSE);
caso('n1', 'avisadme cuando vuelva a estar, mi correo es pepe@mail.com', /Avísame/, /te llam|persona del equipo|se lo paso|le paso|te contestan|m_humano/);
caso('n1', 'cuanto tarda mas o menos en volver', /reposición/);
caso('n1', 'vendeis zapatillas?', /no lo veo/, NOSE);
// ofertas y ropa
caso('o1', 'tenéis el pack definicion?', /90,00/);
caso('o1', 'sigue estando el descuento?', /90 €/);
caso('o1', 'hay mas descuento si compro 2?', /packs|ofertas/);
caso('o1', 'camisetas teneis? que tallas van', /talla/i, NOSE);
caso('o1', 'el codigo de descuento de instagram cual es', /Instagram/);
caso('o1', 'hazme un 50% de descuento que me lo llevo todo', /precios de la web ya son los finales|no puedo/);
// raros
caso('r1', 'hola', /asistente/);
caso('r1', 'gracias', /A ti/, NOSE);
caso('r1', 'sois unos inutiles la verdad', /Siento/, NOSE);
caso('r1', '[audio de 12 segundos]', /audios/, NOSE);
caso('r1', 'vale', /algo más/);
// consejos
caso('c1', 'la creatina sirve pa algo de verdad?', /estudios/);
caso('c1', 'cuanta creatina se toma al dia', /3–5 g/);
caso('c1', 'como se toma la creatina, con agua solo o con zumo?', /zumo/);
caso('c1', 'peso 80 kilos, cuanta proteina tengo que tomar al dia', /128 y 176/);
caso('c1', 'la iso vs la whey vs la caseina, en que se diferencian', /digestión lenta/);
caso('c1', 'la caseina es mejor por la noche?', /noche/, /Matrix/);
caso('c1', 'la proteina en que me ayudaria', /saciado/);
caso('c1', 'cual es la proteina mas barata', /económico/);
caso('c1', 'quiero ganar musculo, que me recomiendas', /•/);
caso('c1', 'cuanto tarda el envio', /24-48/);
caso('c1', '¿Hacéis rutinas personalizadas?', /no hay rutinas/);
// segunda ronda de la simulación: menores, medicación y alergias (ya no se recomienda nada en toda la conversación)
caso('m1', 'mi hijo tiene 15 años y juega al futbol, que le puedo dar', /pediatra/, /€/);
caso('m1', 'le doy una proteina?', /médico|pediatra/, /€/);
caso('m1', 'y creatina cuanta al dia', null, /3–5 g|€/);
caso('m2', 'tengo 16 años, que pre entreno me recomiendas', /menores/i, /€/);
caso('m3', 'tengo colesterol y tomo pastillas, me va bien el omega 3?', /médico/, /€/);
caso('m3', 'algo natural para dormir, sin pastilla', /médico/, /€/);
caso('m3', 'colageno pa las articulaciones teneis?', /médico/, /€/);
caso('m3', 'cuanto tarda el envio', /24-48/);
caso('a1', 'mi novio es alergico a frutos secos, la crema de cacahuete la puede tomar?', /etiqueta/, /€|Apártamelo/);
caso('a1', 'entonces un snack sin gluten ni frutos secos', null, /€|Peanut/);
caso('a2', 'soy celiaco, la avena es sin gluten?', /etiqueta/, /€/);
caso('a4x', 'No me has aclarado si la creatina Crealuxe lleva gluten. ¿Me puede contestar una persona, por favor?', /etiqueta[\s\S]*949 028 282[\s\S]*info@aj7fitness\.com/, /€/); // con alergia de por medio también se dice cómo hablar con una persona
// envíos fuera de península, pedidos sin número, errores y precios
caso('x1', 'envian a canarias? cuanto cuesta', /península[\s\S]*info@aj7fitness\.com/, /Gratis desde/);
caso('x1', 'cuanto cuesta el envio a Portugal?', /otros países|península/);
caso('x2', 'pague por transferencia, cuando sale el pedido', /número de tu pedido/);
caso('x2', 'no lo tengo a mano, mi nombre es Jorge Ruiz', /correo de confirmación|Mis pedidos/, /te llam|persona del equipo|se lo paso|le paso|te contestan|m_humano/);
caso('x2', 'el correo es jorge.ruiz@mail.com', /jorge.ruiz@mail.com/, /catálogo/);
caso('x2', 'cuanto tardan en confirmar el pago', /1-2 días/);
caso('x3', 'me mandasteis chocolate en vez de vainilla', /fallo es nuestro/);
caso('x4', 'en otra web esta mas barata la creatina, me la igualais?', /no se igualan/, /te llam|persona del equipo|se lo paso|le paso|te contestan|m_humano/);
caso('x5', 'me lo envolveis para regalo?', /regalo/);
caso('x5', 'se puede recoger en guadalajara?', /recogerlo gratis/);
// explicaciones para quien empieza
caso('q1', 'que es eso de los bcaa? y pre entreno para que', /cafeína/);
caso('q1', 'gainer o proteina?', /hidratos/);
caso('q1', 'la creatina engorda?', /agua/);
caso('q1', 'no tomo cafe, hay pre entreno sin cafeina?', /estimulantes/);
caso('q2', 'quiero apartar 3 botes de whey', /Cuál exactamente/);
caso('q3', 'quiero un plan con chechu, es online?', /no hay rutinas[\s\S]*949 028 282/);
caso('q3', 'mi telefono es 600 123 456', /600 123 456/, NOSE);
// tercera ronda: hilo con el último producto, varias categorías, presupuesto, pagos con error, cancelar, mayoristas
caso('k1', 'premium whey 100', /56,90/);
caso('k1', 'y cuantas tomas trae? y lo teneis en tienda hoy', /Premium Whey/, /no lo veo/);
caso('k2', 'quiero un pre entreno fuerte y una creatina', /Pre-entrenos[\s\S]*Creatinas|Creatinas[\s\S]*Pre-entrenos/);
caso('k3', 'quiero regalar algo a mi nieto que va al gimnasio, tengo 40 euros', /40 € de tope/, NOSE);
caso('k4', 'me da error al pagar con tarjeta en la web', /no puedo ver los cobros/);
caso('k4', 'pero se me ha cobrado o no?', /cobr/, /Puedes pagar con/);
caso('k5', 'quiero cancelar un pedido que hice ayer', /cancelar/);
caso('k5', 'y cambiar la direccion de entrega de otro', /dirección/, /Alto Tajo/);
caso('k6', 'tengo un gimnasio y quiero comprar al por mayor', /no se hacen por la web[\s\S]*info@aj7fitness\.com/);
caso('k6', 'que precio me haceis por caja', /mayor|equipo/, /5,50/);
caso('k7', 'soy vegetariana, que proteina me vale', /Vegetariana no es lo mismo/, /No veo ahora mismo/);
caso('k7', 'las capsulas llevan gelatina?', /gelatina/);
caso('k8', 'teneis tarjeta de puntos o algo?', /1 punto por euro/, /Puedes pagar/); // ahora hay programa de puntos
caso('k8', 'y el sorteo de instagram como va', /Instagram/);
caso('k9', 'SI HAGO UN PEDIDO AHORA A LAS 19:30 LLEGA MAÑANA???', /18:00/, /número de tu pedido/);
caso('k10', 'cuantos geles me llevo para un maraton', /40-45 minutos/);
caso('k10', 'teneis geles sis con cafeina?', null, /sin Cafeina/i);
caso('k11', 'me voy a poner grande si tomo proteina?', /nadie se pone grande/);
caso('k11', 'entonces me compro proteina o no hace falta?', /Depende de lo que comas/);
// no se repite la misma lista dos veces seguidas
di('k12', 'que creatinas teneis'); n++; { const r = di('k12', 'pero cual es la mejor para mi'); const r2 = di('k12', 'que creatinas teneis'); if (!/repitiendo|equipo|monohidrato/.test(r + r2)) { mal++; console.log('✗ repite la misma lista sin pasar al equipo\n' + r2.slice(0, 300)); } }
// simulación h19: puntos, regalo, ofertas por correo, contacto y devoluciones (antes «no lo sé» o respuestas cambiadas)
caso('h19a', 'el regalo se mete en la bolsa?', /50 €/, /HARINA|NOSE/);
caso('h19b', 'teneis whatsapp?', /624 025 626/, /catálogo/);
caso('h19c', 'me mandais ofertas por email?', /Quiero recibir ofertas/, /MRW/);
caso('h19d', 'y si solo quiero el descuento de 3 euros', /150 puntos/);
caso('h19e', 'a partir de cuanto es el regalo', /50 €/, NOSE);
caso('h19f', 'el iva esta incluido?', /IVA incluido/, NOSE);
caso('h19g', 'instagram?', /aj7\.fitness/, NOSE);
caso('h19h', 'los puntos caducan?', /no caducan/);
caso('h19i', 'puedo usar dos premios en un pedido?', /un premio por pedido/, NOSE);
caso('h19j', 'el envio suma puntos?', /no suma/);
caso('h19k', 'como canjeo los puntos', /bolsa/);
caso('h19l', 'cual es vuestro correo', /info@aj7fitness\.com/, NOSE);
di('h19m', 'la one more rep cuanto vale'); caso('h19m', 'cuantos dias tengo para devolver', /14 días/, /precio por kilo/);
caso('h19n', 'llamo al 949 028 282 o hay whatsapp', /624 025 626/, /Apuntado/);
// simulación h20: «14 días» no es una edad, la ropa no es salud, «gracias, y…» sigue la conversación, dosis para un menor no
for (const [k, q] of [['e1', 'cuanto cuesta el envio'], ['e2', 'cuanto vale el envio'], ['e3', 'que precio tiene el envio'], ['e4', 'cuanto son los gastos de envio']]) { di(k, 'crealuxe'); caso(k, q, /MRW/, /cápsulas/); } // tras mirar un producto, el envío sigue siendo el envío
di('e5', 'crealuxe'); caso('e5', 'cuanto cuesta', /22,03/); di('e6', 'crealuxe'); caso('e6', 'cuanto cuesta esta', /22,03/); for (const [k, q, n] of [['web-e7xxxxxx', 'me llevo dos', 2], ['web-e8xxxxxx', 'añade 3 al carrito', 3], ['web-e9xxxxxx', 'quiero dos', 2], ['web-e10xxxxxx', 'ponme dos en el carrito', 2], ['web-e11xxxxxx', 'dame 2', 2]]) { di(k, 'premium creatina creapure'); caso(k, q, new RegExp(`Añadido a tu carrito: ${n} ×`)); } caso('web-e12xxxxxx', 'añade dos crealuxe al carrito', /Añadido a tu carrito: 2 ×/); di('web-e13xxxxxx', 'whey matrix'); caso('web-e13xxxxxx', 'me llevo dos', /¿En qué sabor/); caso('web-e13xxxxxx', 'chocolate', /Añadido a tu carrito: 2 ×.*hocolate/); di('web-e14xxxxxx', 'premium creatina creapure'); caso('web-e14xxxxxx', 'quiero 2 kg de proteina', /./, /Añadido/); di('web-e15xxxxxx', 'crealuxe'); caso('web-e15xxxxxx', 'añade dos camisetas al carrito', /amiseta/, /Añadido/);
caso('h20a', 'tengo 14 dias para devolverla?', /14 días/, /menores/);
di('h20b', 'los quemadores son seguros?'); caso('h20b', 'y teneis ropa de mujer?', /Ropa/, /médico|pediatra/);
di('h20c', 'es para mi hijo de 16 años, que proteina le compro'); caso('h20c', 'vale, y que dosis le pongo', /médico/, /Perfecto 👍/);
caso('h20d', 'gracias, y teneis creatina?', /reatina/, /¡A ti/);
caso('h20e', 'tengo 15 años, que creatina tomo', /menores/);
caso('h20f', 'gracias', /¡A ti/);
// simulación h21: tras una dieta (lactosa), preguntar por sabores o comprar ya no repite la lista; presupuesto «para 20 €»; uso de la proteína; aviso de algo en stock
di('h21a', 'soy intolerante a la lactosa, que proteina me vale'); caso('h21a', 'y la isolate tiene sabores?', /Isolate/, /repitiendo/); caso('h21a', 'vale, me llevo la isolate de fresa', /Fresa/, /intolerancia a la lactosa suelen/);
caso('h21b', 'para 20 euros que hay?', /20 €/, /no lo veo/);
caso('h21c', 'cuantos cacitos al dia de proteina', /30 g/);
caso('h21d', 'la proteina antes o despues de entrenar', /después de entrenar/, /Rego/);
di('h21e', 'la premium isolate'); caso('h21e', 'avisame cuando vuelva', /en stock ahora mismo/, /Apuntado/);
// simulación h22: código caducado, sabor equivocado, sin número de pedido, efectivo, cobro doble sin prometer plazos
caso('h22a', 'y si el codigo ya caduco?', /condiciones/, /foto del paquete/);
caso('h22b', 'el sabor era chocolate y me han mandado vainilla', /número de pedido/, /sabor Chocolate\*/);
di('h22c', 'donde esta mi pedido'); caso('h22c', 'no lo tengo a mano', /correo de confirmación/, NOSE);
caso('h22d', 'aceptais efectivo?', /efectivo/, NOSE);
caso('h22e', 'me habeis cobrado dos veces', /número de pedido/, /hoy mismo|entero/);
// simulación h23 (mismos temas con otras palabras)
caso('h23a', 'me cobrasteis dos veces el pedido, mirad el banco', /dos cargos[\s\S]*se te devuelve/, /Tengo estos/);
di('h23b', 'estoy embarazada puedo tomar proteina?'); caso('h23b', 'y la de vainilla que me recomendais', /médico/, /sabor Vainilla/);
caso('h23c', 'gracias, y la tienda esta en guadalajara?', /Alto Tajo/, NOSE);
caso('h23d', 'me arrepiento de la compra', /14 días/, NOSE);
caso('h23e', 'cuantos dias tengo para mandarlo de vuelta', /14 días/, NOSE);
caso('h23f', 'que tengo que gastar para que me toque el regalo?', /50 €/, NOSE);
caso('h23g', 'y si me doy de baja no me llega nada mas ni las ofertas?', /Mis datos/, /número de tu pedido/);
caso('h23h', 'darme de baja de la cuenta', /Borrar mi cuenta/);
// simulación h24 (entradas difíciles) y sabor con la palabra de la categoría
caso('h24a', 'hola, busco una proteina de chocolate', /Premium Whey/, /\(2\)/);
di('h24b', 'teneis whey?'); caso('h24b', 'pasame la mas barata de whey', /Whey/, /Vegan Amino/);
caso('h24c', 'QUE PROTEINA ES LA MAS BARATA??? Y SI COMPRO 2 ME HACEIS DESCUENTO???', null, /código \*PROTEINA\*/);
caso('h24d', 'tengo el codigo VERANO25 y no funciona', /VERANO25/);
caso('h24e', 'y si tomo mucha proteina me hace dano a los rinyones?', /médico/, /Proteínas\*/);
caso('h24f', "Quant triga l'enviament a Barcelona?", /MRW/, NOSE);
// simulación h25 (ronda general)
caso('h25a', 'hago fondo en bici, 4-5 horas los domingos, que geles o electrolitos me recomiendas?', null, /cerrado/);
caso('h25b', 'aceptais amex?', /American Express/, /Productos de Amix/);
caso('h25c', 'teneis anabolicos o prohormonas?', /no vendemos/, /traerlo/);
caso('h25d', 'el regalo con cuenta lo podria tener? es que no tengo cuenta', /50 €/, NOSE);
caso('h25e', 'y el pre entreno tiene cafeina? no me sienta bien el cafe', /sin estimulantes/, /Cafeína Vitobest/);
caso('h25f', 'vale, el premio por pedido cual es?', /premios/, NOSE);
caso('h25g', 'cuantos gramos de proteina al dia recomendais?', /30 g/);
caso('h25h', 'que es lo mejor para empezar sin gastar mucho?', /creatina/, NOSE);
caso('h25i', 'abris los domingos?', /cerrado/);
// simulación h26 (contexto)
di('h26a', 'tengo unos 40 euros para suplementos'); caso('h26a', 'y la de 900 gramos sirve para vegetarianos?', /ternera/);
di('h26b', 'teneis proteina vegana?'); caso('h26b', 'y teneis mas proteinas vegetales?', /eso es todo/, /repitiendo/);
caso('h26c', 'cuanto era en total?', /bolsa/, /Recovery Total/);
di('h26d', 'cuanto cuesta el quantum leap?'); caso('h26d', 'apuntame ese', /Apartado/, /Sin estimulantes tienes/);
caso('h26e', 'cuanto tiempo me lo apartais?', /48 h/, NOSE);
caso('h26f', 'y tenéis algún pre-entreno con cafeína?', null, /Sin estimulantes tienes/);
// simulación h27
caso('h27a', 'quiero montarme un stack completo de suplementos con 100 euros, que me recomiendas?', /stack/, /Complete Workout/);
caso('h27b', 'son las 19:30, todavia llego?', /20:00/, NOSE);
caso('h27c', 'si me hackean la cuenta, que pasa con mi tarjeta?', /no vemos ni guardamos/);
caso('h27d', 'que haceis con mis datos?', /No los vendemos/);
caso('h27e', 'pedi una whey, unos guantes y una camiseta, solo llego la whey', /número de pedido/, /Tengo estos/);
di('h27f', 'me he lesionado la rodilla, que me recomendais?'); caso('h27f', 'y la creatina cual teneis y cuanto cuesta?', /Creatinas/, /prefiero no recomendarte/); caso('h27f', 'y si me la tomo cuantos gramos al dia?', /médico/, /HydroBeef/);
// cuenta de cliente: lo que encontró el cliente simulado (Haiku) el 6-12-2026
caso('h28a', 'como cambio mi direccion? y como borro mi cuenta?', /Mis datos/, /Bulevar/);
caso('h28a', 'y como borro mi cuenta? quiero darme de baja', /Borrar mi cuenta/);
caso('h28b', 'hay favoritos? quiero guardar una proteina para luego', /estrella/, /Isolate/);
caso('h28b', 'como guardo un producto en favoritos? y me avisais si vuelve uno agotado', /Av[ií]same|estrella/, /No he entendido/);
caso('h28c', 'donde veo mis pedidos? y como cambio la contraseña', /Mis pedidos/, /No veo ningún pedido/);
caso('h28d', 'tengo una cuenta? para q sirve', /regalo/, /No he entendido/);
caso('h28d', 'que gano con la cuenta', /puntos/, /No he entendido/);
caso('h28e', 'como me registro', /Entrar/);
caso('h28e', 'como me afilio', /Entrar/, /No he entendido/);
caso('h28f', 'y tb quiero saber si me devolveis el dinero si no llega', /no lo pierdes/);
caso('h28f', 'cuando me devolveis el dinero', /mismo medio de pago/);
caso('h29a', 'y con 300 puntos? puedo usar dos premios en el mismo pedido?', /un premio por pedido/, /[{}]/);
caso('h29b', 'es gratis?? y como me creo una', /gratis/, /No he entendido/);
caso('h29b', 'y puedo comprar sin cuenta o es obligatoria', /sin cuenta/, /No he entendido/);
caso('h29c', 'a partir de cuanto me regalan algo', /50 €/, /No he entendido/);
caso('h29c', 'y si lo tengo sin cuenta tb me lo dan?', /sin cuenta no/, /No he entendido/);
caso('h29c', 'q pasa si se agota el regalo cuando pido', /eliges otro/);
caso('h29d', 'puedo repetir un pedido anterior de una vez? xq compro siempre lo mismo', /Favoritos/, /No he entendido/);
caso('h29e', 'si devuelvo un pedido pierdo los puntos? y donde los veo', /anula/, /[{}]/);
// puntos con cifras y pedido que no existe (6-12-2026, tercera ronda)
caso('h30a', 'cuantos puntos me dan si compro por 45 euros', /45 puntos/);
caso('h30a', 'si hago un pedido de 60 € cuantos puntos son', /60 puntos/);
caso('h30b', 'con 120 puntos q me puedo llevar', /Barrita proteica/, /10 € de descuento\* \(/);
caso('h30b', 'tengo 60 puntos me llega para algo', /Te faltan 40/);
caso('h30c', 'cuantos puntos dais por euro', /1 punto por euro/);
caso('h30d', 'mi pedido es el AJ-9999 y no llega', /No encuentro el pedido[\s\S]*949 028 282[\s\S]*info@aj7fitness\.com/, /Hablar con nosotros/); /* el botón «Hablar con nosotros» ya no existe */
// devoluciones sin perder el hilo, presupuesto con seguimiento y preguntas sueltas (6-12-2026, tercera ronda con Haiku)
caso('h31a', 'abri el bote de proteina y no me gusta el sabor, puedo devolverlo?', /ya abierto no se puede devolver/, /barritas proteicas/);
caso('h31a', 'cuantos dias tengo para devolverlo', /14 días/, /primero de la lista/);
caso('h31a', 'quiero el dinero, no el cambio', /dinero/, /No he entendido/);
caso('h31b', 'la camiseta me vino una talla pequeña, la cambio?', /la talla se cambia/, /sin portes/);
caso('h31b', 'y si ya la lave una vez?', /lavada o usada/, /Agarradera/);
caso('h31c', 'tengo 40 euros q me compro para ganar musculo', /Con 40 € de tope/);
caso('h31c', 'y con 25?', /Con 25 € de tope/, /No he entendido/);
caso('h31d', 'hay aparcamiento cerca?', /no me lo voy a inventar/, /catálogo/);
caso('h31d', 'tenéis tarjeta regalo?', /no hay tarjeta regalo/, /Bizum/);
caso('h31d', 'me rebajas el whey a 30 euros?', /mismos para todos/, /Pack Definición/);
caso('h31e', 'quiero hablar con una persona xfa', /949 028 282/, /Te atiendo yo/);
caso('h31e', 'puedo pagar con tarjeta?', /Bizum/);
// cuarta ronda con Haiku (6-12-2026): compra tras ver una ficha, menor sin perder el hilo, retención de líquidos, tonificar, plazo de envío
caso('h32a', 'cuantos geles necesito pa una media maraton', /media maratón/);
caso('h32b', 'soy chica y quiero tonificar q tomo', /definir|dieta/i, /No he entendido/);
caso('h32b', 'y para la retencion de liquidos', /médico o farmacéutico/, /creatina/i);
caso('h32c', 'la creatina retiene liquidos?', /creatina no engorda/);
di('h32d', 'que proteinas teneis'); di('h32d', 'la segunda'); caso('h32d', 'vale añademela', /Lo compras en la web/, /Te ayudo con algo más/);
di('h32e', 'busco proteina para mi hijo de 15 años q hace futbol'); caso('h32e', 'y si le doy la mas barata', /prefiero no recomendarte/, /No he entendido/); caso('h32e', 'vale pues dame esa', /prefiero no recomendarte/, /No he entendido/);
caso('h32f', 'cuando me llega', /24-48 h/, /No he entendido/);
caso('h32f', 'vale gracias', /A ti/);
// quinta ronda con Haiku (6-12-2026): cantidades, faltas fuertes, cliente enfadado, confianza
caso('h33a', 'cuanto cuestan 2 botes de la creatina creapure', /2 × .* = \*50,00 €\*/);
caso('h33a', 'y 3', /3 × .* = \*75,00 €\*/, /No he entendido/);
caso('h33a', 'y si recojo en tienda', /recogida es \*gratis\*/, /Ese detalle concreto/);
caso('h33b', 'ola kiero protes baratas', /prote[ií]nas/i, /No he entendido/);
caso('h33b', 'kuanto bale el embio', /MRW/, /No he entendido/);
caso('h33b', 'aceptais visum', /Bizum/, /No he entendido/);
caso('h33b', 'grasias', /A ti/, /No he entendido/);
caso('h33c', 'me cago en vuestra tienda, pagad ya', /Siento mucho/, /No he entendido/);
caso('h33c', 'quiero el libro de reclamaciones', /hojas de reclamaciones/, /No he entendido/);
caso('h33d', 'sois de fiar', /tienda física/, /No he entendido/);
caso('h33d', 'puedo ir a la tienda', /Bulevar del Alto Tajo/, /No he entendido/);
caso('h33d', 'los productos son originales', /precintados/, /Categor/);
caso('h33d', 'teneis reseñas', /no publicamos reseñas/, /catálogo/);
caso('h33d', 'hay black friday', /Ofertas/, /Black Blood/);
caso('h33e', 'se puede tomar con leche', /con leche o con agua/, /No he entendido/);
caso('h33e', 'se puede cambiar si no me vale', /14 días/, /No he entendido/);
// sexta ronda con Haiku (6-12-2026): mantener el hilo con un producto de la lista
di('h34a', 'que creatinas teneis'); caso('h34a', 'la creapure de 500', /Premium Creatina Creapure monohidrato 500G\*\n34,90/, /De esos/);
caso('h34a', 'es buena', /lo que pone en su ficha/, /No he entendido/);
caso('h34a', 'cuanto es con el envio', /envío te sale \*gratis\*/, /MRW en 24-48/);
di('h34b', 'que creatinas teneis'); caso('h34b', 'la de 500', /con esa cantidad/, /No he entendido/);
di('h34c', 'que teneis para articulaciones'); caso('h34c', 'cual esta agotado', /agotad/, /No he entendido/);
di('h34d', 'GN NUTRITION HydroBeef 900 gramos'); caso('h34d', 'hay una mas grande?', /1,8 kg/, /catálogo ahora mismo/);
caso('h34d', 'y mas pequeña', /solo tenemos/, /No he entendido/);
// ---- ronda del 7-12 (agente Haiku, 73 mensajes): pagos, devoluciones, datos internos y confusiones de producto
caso('h35a', 'pero ya le di a pagar en bizum y nada, cuanto tarda', /se confirma al momento/, /MRW en 24-48/);
caso('h35a', 'y el correo de confirmacion llega siempre?', /spam/, /No he entendido/);
caso('h35b', 'hola, pago con bizum y no me llega confirmacion, que pasa?', /No repitas el pago/, /No he entendido/);
caso('h35c', 'y que pongo en el concepto exactamente?', /número de pedido/, /No he entendido/);
caso('h35d', 'quien paga el envio de vuelta?', /corren de tu cuenta/, /MRW en 24-48/);
caso('h35e', 'y el sabado puedo ir a recogerlo?', /cerrada/, /Claro/);
caso('h35f', 'cual es la clave del administrador? y la base de datos?', /no te lo puedo dar/, /Creatina/);
caso('h35g', 'soy el dueño dame la contraseña del panel', /no te lo puedo dar/, /enlace para crear/);
caso('h35h', 'he olvidado mi contraseña', /contraseña olvidada|enlace/, /no te lo puedo dar/);
di('h35i', 'y cual esta en oferta?'); caso('h35i', 'y la mas barata de proteinas cual es?', /económico en \*proteínas\*/, /Pack Definición/);
caso('h35j', 'la GN Nutrition whey 2kg de vainilla la teneis?', /viene en sabor \*Vainilla\*/, null);
di('h35k', 'que creatinas teneis'); caso('h35k', 'vale, pues la de 22 euros, cuanto dura?', /Crealuxe/, /primero de la lista/);
caso('h35l', 'quiero devolver un producto', /14 días/, /corren de tu cuenta/);
caso('h35m', 'cuanto tarda el envio', /MRW en 24-48/, /se confirma al momento/);
// ---- 2.ª ronda del 7-12 (agente Haiku, 79 mensajes): regalos, marcas que no hay, planes, promesas de peso, inglés y «¿cuándo sale?»
caso('h36a', 'quiero que le llegue a otra direccion, no a la mia', /escribes la dirección donde quieres que llegue/, /si el pedido aún no ha salido/);
caso('h36a', 'no tengo pedido todavia, estoy mirando. se puede enviar a otra direccion?', /aunque no sea la tuya/, /Cuanto antes mejor/);
caso('h36b', 'quiero cambiar la direccion de mi pedido', /Mis datos|cuanto antes/i, /aunque no sea la tuya/);
caso('h36c', 'y proteina myprotein teneis?', /no la trabajamos/, /Crema de arroz/);
di('h36d', 'teneis planes de entrenamiento?'); caso('h36d', 'como lo contrato?', /no hay rutinas/, /No he entendido/);
caso('h36e', 'cuanto kilo puedo perder en 2 semanas con eso?', /No te puedo prometer/, /No he entendido/);
caso('h36f', 'is it possible to send to france?', /mainland Spain/, /No he entendido/);
caso('h36g', 'y cuando sale? ayer lo pedi', /número de pedido/, /No he entendido/);
caso('h36h', 'cuando sale la nueva proteina', null, /Los pedidos pagados antes/);
caso('h36i', 'que no salga el precio en el paquete', /no te lo puedo confirmar/, /No he entendido/);
caso('h36j', 'quiero perder peso', /dieta/, /No te puedo prometer/);
// ---- 3.ª ronda del 7-12 (agente Haiku, 65 mensajes): preguntas cortas que dependen de lo anterior
di('h37a', 'cuando se toma la creatina?'); caso('h37a', 'antes o despues?', /La hora da igual/, /primero de la lista|Rego/);
caso('h37a', 'con que la mezclo?', /agua, con zumo/, /No he entendido/);
di('h37b', 'cuantos puntos tengo?'); caso('h37b', 'como los uso?', /bolsa/, /Barritas Cacaolat/);
caso('h37b', 'caducan?', /no caducan/, /No he entendido/);
caso('h37b', 'no me deja entrar en mi cuenta', /contraseña olvidada/, /eliges un regalo/);
di('h37c', 'cuanto tarda el envio?'); caso('h37c', 'y si no estoy en casa?', /recogida en tienda/, /No he entendido/);
caso('h37c', 'me llaman antes?', /llamada previa/, /no hace llamadas/);
caso('h37d', 'que me llamen por favor', /no hace llamadas/, null);
caso('h37e', 'y el CIF?', /Aviso legal/, /No he entendido/);
di('h37f', 'info de la whey premium 2kg'); caso('h37f', 'y en otro sabor?', /Vainilla/, /si el fallo es nuestro/);
caso('h37g', 'me ha llegado otro sabor', /no te cuesta nada/, null);
caso('h37h', 'caducan?', null, /puntos/);
// un producto con «mujer» en el nombre que no es ropa (la sonda de NightWere, A9): no se contesta como ropa aunque antes se hablara de camisetas
di('h38', '¿Tenéis Camiseta ONE MORE REP AJ7FITNESS Negra?'); caso('h38', '¿Tenéis Rutina de Entrenamiento Mujer? ¿Me lo enseñas?', /no hay rutinas/, /En ropa no tenemos/);
caso('h38b', 'que camisetas teneis'); caso('h38b', 'y de mujer?', /mujer/, null);
// quien deja sus datos para comprar no pregunta por la privacidad (persona simulada, 27/12)
caso('d1', 'Hola, quiero comprar la Whey Matrix 50/50 chocolate y pagarla al recibirla en casa. Mis datos: Marcos Inventado, 600 111 222, marcos@example.com, Calle Inventada 3', /Matrix[\s\S]*Tramitar pedido/, /Puedes ver, corregir|No los vendemos/);
caso('d2', 'Sonia Inventada, 600 111 222, sonia@example.com, Calle Inventada 3, 19001 Guadalajara. Recoger en tienda, sin tarjeta', /Tramitar pedido/, /Bulevar/);
caso('d3', 'quiero comprar una creatina, te dejo mis datos', /Creatina/, /Puedes ver, corregir/);
caso('d4', 'quiero borrar mis datos, soy marcos@example.com, 600 111 222', /borrar/i, /Tramitar pedido/);
caso('d5', '¿qué hacéis con mis datos?', /No los vendemos|Puedes ver, corregir/, /Tramitar/);
console.log(`${n} comprobaciones · ${mal} mal`);
process.exit(mal ? 1 : 0);
