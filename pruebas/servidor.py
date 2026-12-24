"""Servidor local para probar la web: sin caché (salvo la tira del viaje), con hilos y con cola larga (el de Python por defecto corta
conexiones cuando una página pide muchos archivos a la vez). Si la dirección no existe sirve 404.html, como GitHub Pages, y los vídeos se
pueden pedir a trozos (Range): sin eso, el navegador no deja saltar a una sección.
  python pruebas/servidor.py [carpeta] [puerto]      (por defecto: la carpeta de la web y el 8793)
"""
import functools, http.server, os, pathlib, re, sys


class SinCache(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def end_headers(self):
        # la tira de la calle se guarda 10 minutos, como en GitHub Pages: el viaje entre páginas cuenta con tenerla ya en el navegador
        viaje = self.path.startswith(('/render/barrio/tira-', '/render/barrio/furgo'))
        self.send_header('Cache-Control', 'max-age=600' if viaje else 'no-store')
        super().end_headers()

    def send_head(self):
        pide = re.fullmatch(r'bytes=(\d+)-(\d*)', self.headers.get('Range', '')); ruta = self.translate_path(self.path)
        if not pide or not ruta.endswith('.mp4') or not os.path.isfile(ruta): return super().send_head()
        total = os.path.getsize(ruta); a = int(pide[1]); b = min(int(pide[2] or total - 1), total - 1)
        if a > b: self.send_response(416); self.send_header('Content-Range', f'bytes */{total}'); self.send_header('Content-Length', '0'); self.end_headers(); return None
        f = open(ruta, 'rb'); f.seek(a)
        self.send_response(206); self.send_header('Content-Type', 'video/mp4'); self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Range', f'bytes {a}-{b}/{total}'); self.send_header('Content-Length', str(b - a + 1)); self.end_headers()
        self.quedan = b - a + 1
        return f

    def copyfile(self, source, outputfile):
        quedan, self.quedan = getattr(self, 'quedan', None), None
        if quedan is None: return super().copyfile(source, outputfile)
        try:
            while quedan > 0 and (x := source.read(min(65536, quedan))): outputfile.write(x); quedan -= len(x)
        except ConnectionError: self.close_connection = True   # el navegador ya no quiere ese trozo

    def send_error(self, code, message=None, explain=None):
        pagina = pathlib.Path(self.directory) / '404.html'
        if code == 404 and pagina.exists():
            cuerpo = pagina.read_bytes()
            self.send_response(404); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(cuerpo))); self.end_headers()
            if self.command != 'HEAD': self.wfile.write(cuerpo)
            return
        super().send_error(code, message, explain)

    def log_message(self, *a):
        pass


class Servidor(http.server.ThreadingHTTPServer):
    request_queue_size = 256
    daemon_threads = True


if __name__ == '__main__':
    carpeta = sys.argv[1] if len(sys.argv) > 1 else str(pathlib.Path(__file__).resolve().parent.parent)
    puerto = int(sys.argv[2]) if len(sys.argv) > 2 else 8793
    print(f'http://127.0.0.1:{puerto}/  ({os.path.abspath(carpeta)})', flush=True)
    Servidor(('127.0.0.1', puerto), functools.partial(SinCache, directory=carpeta)).serve_forever()
