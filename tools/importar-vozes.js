// Põe no jogo o ficheiro exportado na área dos adultos:
//   node tools/importar-vozes.js <ficheiro.json> [pasta das vozes]
// Escreve letras/vozes/<id>.wav e letras/vozes/lista.js e mostra as notas por resolver.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ficheiro = process.argv[2];
if (!ficheiro) {
  console.error("Falta o ficheiro: node tools/importar-vozes.js <ficheiro.json>");
  process.exit(1);
}
const letras = path.join(__dirname, "..", "letras");
const pasta = path.resolve(process.argv[3] || path.join(letras, "vozes"));

const caixa = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync(path.join(letras, "conteudo.js"), "utf8"), caixa);
const C = caixa.window.Conteudo;
const pecas = new Map(C.FALAS.concat(C.FORMAS).map((x) => [x.id, x]));

const dados = JSON.parse(fs.readFileSync(ficheiro, "utf8"));
if (dados.tipo !== "gameFi-letras" || dados.versao !== 1) throw new Error("Este ficheiro não é uma exportação das Letras.");

// Parte do que já estava publicado: uma exportação parcial não apaga o resto.
const lista = { gravadas: {}, aprovados: {} };
const velha = path.join(pasta, "lista.js");
if (fs.existsSync(velha)) {
  const c = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(velha, "utf8"), c);
  Object.assign(lista.gravadas, c.window.VOZES.gravadas);
  Object.assign(lista.aprovados, c.window.VOZES.aprovados);
}

fs.mkdirSync(pasta, { recursive: true });
let novas = 0;
for (const [id, a] of Object.entries(dados.audios)) {
  const x = pecas.get(id);
  if (!x || x.texto !== a.texto) {
    console.warn("Ignorada (o texto mudou desde a gravação):", id);
    continue;
  }
  const wav = Buffer.from(a.wav, "base64");
  if (wav.toString("latin1", 0, 4) !== "RIFF") throw new Error("Som inválido: " + id);
  fs.writeFileSync(path.join(pasta, id + ".wav"), wav);
  lista.gravadas[id] = x.texto;
  novas++;
}

const notas = [];
for (const [id, r] of Object.entries(dados.revisao)) {
  const x = pecas.get(id);
  if (!x || x.texto !== r.texto) continue;
  if (r.estado === "ok") lista.aprovados[id] = x.texto;
  else {
    delete lista.aprovados[id];
    if (r.estado === "mudar") notas.push(x.texto + ": " + (r.nota || "(sem nota)"));
  }
}

// Só fica o que ainda corresponde ao conteúdo atual.
for (const grupo of [lista.gravadas, lista.aprovados]) {
  for (const id of Object.keys(grupo)) if (!pecas.has(id) || pecas.get(id).texto !== grupo[id]) delete grupo[id];
}

fs.writeFileSync(velha, "// Gerado por tools/importar-vozes.js. Não editar à mão.\nwindow.VOZES = " + JSON.stringify(lista, null, 2) + ";\n", "utf8");
console.log(novas + " gravações importadas. Total: " + Object.keys(lista.gravadas).length + "/" + C.FALAS.length + " gravadas, "
  + Object.keys(lista.aprovados).length + "/" + pecas.size + " aprovadas.");
if (notas.length) console.log("Por mudar:\n- " + notas.join("\n- "));
