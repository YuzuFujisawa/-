from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
src=Path(__file__).resolve().parents[1]/'DJ054.html'
class Studio(BaseHTTPRequestHandler):
 def do_HEAD(self):self.do_GET(True)
 def do_GET(self,head=False):
  if self.headers.get('Host') not in ('127.0.0.1:8053','localhost:8053') or urlsplit(self.path).path!='/':return self.send_error(404)
  page=src.read_bytes()
  self.send_response(200)
  self.send_header('Content-Type','text/html; charset=utf-8')
  self.send_header('Content-Length',str(len(page)))
  self.send_header('Cache-Control','no-store')
  self.send_header('X-Frame-Options','DENY')
  self.send_header('Referrer-Policy','no-referrer')
  self.end_headers()
  if not head:self.wfile.write(page)
ThreadingHTTPServer(('127.0.0.1',8053),Studio).serve_forever()
