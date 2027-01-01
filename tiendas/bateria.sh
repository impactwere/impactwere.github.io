#!/bin/bash
# Batería completa de la tienda de AJ7: navegador (tienda y portal) y asistente. Tarda unos 25 minutos.
#   bash tiendas/bateria.sh            (con el servidor estático en http://localhost:8766:  python pruebas/servidor.py . 8766)
# Las pruebas van EN SERIE a propósito: las del asistente comparten estado (tiendas/.sim) y dos a la vez dan fallos falsos.
cd "$(dirname "$0")/.."
# Chrome o Edge instalados (la ruta antigua de Hecsport ya no existe y dejaba sin navegador todas las pruebas de navegador)
if [ -z "$CHROME" ]; then for c in "/c/Program Files/Google/Chrome/Application/chrome.exe" "/c/Program Files (x86)/Google/Chrome/Application/chrome.exe" "$LOCALAPPDATA/Google/Chrome/Application/chrome.exe" "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" /usr/bin/google-chrome /usr/bin/chromium; do [ -f "$c" ] && { CHROME="$(cygpath -m "$c" 2>/dev/null || echo "$c")"; break; }; done; fi
[ -n "$CHROME" ] || { echo "No encuentro Chrome ni Edge: CHROME=<ruta> bash tiendas/bateria.sh"; exit 1; }
export CHROME
T="${TMP_CAPTURAS:-$(cygpath -m "${TEMP:-/tmp}" 2>/dev/null || echo /tmp)/aj7-capturas}"; mkdir -p "$T"  # sin espacios en la ruta: va sin comillas en cada orden
U="${URL_BASE:-http://localhost:8766}"; A=$U/propuestas/aj7; mal=0
r(){ o=$(eval "timeout 600 $2" 2>&1 | grep -E 'comprobaciones|fuera:|✗' | tail -5 | tr '\n' ' ' | cut -c1-420); echo "$1: ${o:-SIN RESULTADO (se colgó o no arrancó)}"; case "$o" in *"· 0 mal"*|*"fuera: true"*) ;; *) mal=$((mal+1));; esac; }
r afiliacion "node tiendas/prueba-afiliacion.mjs $U"; r cuenta "node tiendas/prueba-cuenta.mjs $U"; r puntos "node tiendas/prueba-puntos.mjs $U"; r perfil "node tiendas/prueba-perfil.mjs $T"; r usuarios "node tiendas/prueba-usuarios.mjs $T"; r registro "node tiendas/prueba-registro.mjs $U $T"
r xss "node tiendas/prueba-xss.mjs $U"; r acceso "node tiendas/prueba-acceso.mjs $A $T"; r portal "node tiendas/prueba-portal.mjs $U"; r admin "node tiendas/prueba-admin.mjs $A"; r pagos "node tiendas/prueba-pagos.mjs $A"; r seguridad "node tiendas/prueba-seguridad.mjs $U"; r logs "node tiendas/prueba-logs.mjs $U"; r zoom "node tiendas/prueba-zoom.mjs $T"
r boletin "node tiendas/prueba-boletin.mjs $U $T"; r cupones "node tiendas/prueba-cupones.mjs $A $T"; r iva "node tiendas/prueba-iva.mjs $U $T"; r legal "node tiendas/prueba-legal.mjs $A $T"; r planes "node tiendas/prueba-planes.mjs $T"; r stock-bolsa "node tiendas/prueba-stock-bolsa.mjs $U $T"; r estres "node tiendas/prueba-estres.mjs $U"
r movil "node tiendas/prueba-movil.mjs $U $T"; r app "node tiendas/prueba-app.mjs $U"; r portada "node tiendas/prueba-portada.mjs $U"; r ojito-catalogo "node tiendas/prueba-ojito-catalogo.mjs $U"
r otras-tiendas "node tiendas/prueba-otras-tiendas.cjs"
for t in asistente busqueda mezcla asistente-datos lenguaje objetivos comparar seguridad-chat cuentas; do r $t "node -r ./tiendas/rapido.cjs tiendas/prueba-$t.cjs"; done  # rapido.cjs: sin abrir un Node por pregunta
echo "FIN $(date +%H:%M) · pruebas con fallo o sin resultado: $mal"; exit $mal
