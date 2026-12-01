"""Servidor local de desenvolvimento (somente 127.0.0.1).

O http.server padrão aceita uma fila de 5 conexões e o navegador abre várias ao
mesmo tempo para os módulos ES, o que causa ERR_CONNECTION_RESET. Aqui a fila é maior.
"""
import functools
import http.server
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 4188


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True


handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=".")
with Server(("127.0.0.1", PORT), handler) as httpd:
    print(f"Servindo em http://127.0.0.1:{PORT}")
    httpd.serve_forever()
