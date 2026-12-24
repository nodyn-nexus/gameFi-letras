// Põe um número de versão novo em todos os .css e .js que as páginas carregam
// (ex.: game.js?v=202612051530). Assim os browsers vão buscar logo a versão nova.
// Correr antes de publicar:  node tools/versao.js
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const pages = ["index.html", "viali/index.html", "plus/index.html", "letras/index.html", "letras/adultos.html"];
const d = new Date();
const pad = (n) => String(n).padStart(2, "0");
const v = "" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + pad(d.getHours()) + pad(d.getMinutes());

for (const page of pages) {
  const file = path.join(root, page);
  const html = fs.readFileSync(file, "utf8");
  const out = html.replace(/((?:src|href)="(?!https?:)[^"?]+\.(?:js|css))(?:\?v=\d+)?"/g, "$1?v=" + v + '"');
  fs.writeFileSync(file, out, "utf8");
  console.log(page, "->", v);
}
// A app compara este número com o seu para saber se há versão nova (shared/atualizar.js).
fs.writeFileSync(path.join(root, "shared/versao.json"), JSON.stringify({ versao: v }) + "\n", "utf8");
