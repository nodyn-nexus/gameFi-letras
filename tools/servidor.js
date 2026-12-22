// Servidor local para testar no computador:  node tools/servidor.js [porta] [pasta]
// O microfone só funciona em https ou em localhost, por isso grava-se aqui.
const http = require("http");
const fs = require("fs");
const path = require("path");

const port = Number(process.argv[2]) || 8770;
const root = path.resolve(process.argv[3] || path.join(__dirname, ".."));
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".wav": "audio/wav", ".pdf": "application/pdf",
};

http.createServer((req, res) => {
  let rel;
  try {
    rel = decodeURIComponent(req.url.split("?")[0]);
  } catch (err) {
    res.writeHead(400).end();
    return;
  }
  let file = path.normalize(path.join(root, rel));
  if (file !== root && !file.startsWith(root + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  if (rel.endsWith("/")) file = path.join(file, "index.html");
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Não encontrado");
      return;
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
}).listen(port, "127.0.0.1", () => console.log("Abre http://localhost:" + port));
