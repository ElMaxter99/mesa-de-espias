// Puerta de enlace mínima: imita a Supabase/Kong reenviando /rest/v1/* a PostgREST. Realtime no existe aquí (404).
import http from "node:http";
http.createServer((req, res) => {
  if (!req.url.startsWith("/rest/v1/")) { res.writeHead(404, { "content-type": "application/json" }); return res.end('{"message":"no realtime en el entorno de prueba"}'); }
  const p = http.request({ host: "127.0.0.1", port: 3001, path: req.url.slice("/rest/v1".length), method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  req.pipe(p);
}).listen(3002, () => console.log("gateway :3002"));
