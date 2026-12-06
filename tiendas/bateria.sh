#!/bin/bash
# Batería completa de la tienda de AJ7: navegador (tienda y portal) y asistente. Tarda unos 25 minutos.
#   bash tiendas/bateria.sh            (con el servidor estático en http://localhost:8766:  python -m http.server 8766)
# Las pruebas van EN SERIE a propósito: las del asistente comparten estado (tiendas/.sim) y dos a la vez dan fallos falsos.
cd "$(dirname "$0")/.."
export CHROME="${CHROME:-$(node -e "import('file:///C:/Users/lanza/OneDrive/Desktop/Bots%20de%20whatsapp/Hecsport/scripts/navegador.js').then(m=>console.log(m.buscarChrome()))")}"
T="${TMP_CAPTURAS:-$(cygpath -m "${TEMP:-/tmp}" 2>/dev/null || echo /tmp)/aj7-capturas}"; mkdir -p "$T";  # sin espacios en la ruta: va sin comillas en cada orden U="${URL_BASE:-http://localhost:8766}"; A=$U/propuestas/aj7; mal=0
r(){ o=$(eval "timeout 300 $2" 2>&1 | grep -E 'comprobaciones|fuera:|✗' | tail -5 | tr '\n' ' ' | cut -c1-420); echo "$1: ${o:-SIN RESULTADO (se colgó o no arrancó)}"; case "$o" in *"· 0 mal"*|*"fuera: true"*) ;; *) mal=$((mal+1));; esac; }
r afiliacion "node tiendas/prueba-afiliacion.mjs $U"; r cuenta "node tiendas/prueba-cuenta.mjs $U"; r puntos "node tiendas/prueba-puntos.mjs $U"; r perfil "node tiendas/prueba-perfil.mjs $T"; r usuarios "node tiendas/prueba-usuarios.mjs $T"; r registro "node tiendas/prueba-registro.mjs $U $T"
r xss "node tiendas/prueba-xss.mjs $U"; r acceso "node tiendas/prueba-acceso.mjs $A $T"; r portal "node tiendas/prueba-portal.mjs $U"; r admin "node tiendas/prueba-admin.mjs $A"; r pagos "node tiendas/prueba-pagos.mjs $A"; r seguridad "node tiendas/prueba-seguridad.mjs $U"; r logs "node tiendas/prueba-logs.mjs $U"; r zoom "node tiendas/prueba-zoom.mjs $T"
r boletin "node tiendas/prueba-boletin.mjs $U $T"; r cupones "node tiendas/prueba-cupones.mjs $A $T"; r iva "node tiendas/prueba-iva.mjs $U $T"; r legal "node tiendas/prueba-legal.mjs $A $T"; r planes "node tiendas/prueba-planes.mjs $T"; r stock-bolsa "node tiendas/prueba-stock-bolsa.mjs $U $T"; r estres "node tiendas/prueba-estres.mjs $U"
for t in asistente busqueda mezcla asistente-datos lenguaje objetivos comparar seguridad-chat cuentas; do r $t "node tiendas/prueba-$t.cjs"; done
echo "FIN $(date +%H:%M) · pruebas con fallo o sin resultado: $mal"; exit $mal
