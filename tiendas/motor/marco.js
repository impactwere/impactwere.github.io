/* Lo primero que carga el portal: que nadie lo meta dentro de otra página para engañar a quien pulsa. Dentro de una de las nuestras (mismo
   dominio) sí se puede. GitHub Pages no deja poner la cabecera que lo impide; el servidor de la tienda, además, sí la manda. (VE-01 de context/) */
(function () { if (window.top === window.self) return; var m = false; try { m = window.top.location.origin === location.origin; } catch (e) {} if (!m) { document.documentElement.style.display = 'none'; try { window.top.location = location.href; } catch (e) {} } })();
