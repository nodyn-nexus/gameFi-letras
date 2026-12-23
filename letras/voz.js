// Vozes gravadas: guardar, procurar e tocar. Não há voz sintética neste jogo.
// Uma gravação pode estar neste aparelho (IndexedDB, acabada de gravar)
// ou publicada com o jogo (vozes/lista.js + vozes/<id>.wav).
(() => {
  "use strict";

  const BD = "letras-vozes";
  const LOJA = "audio";
  const CHAVE_REVISAO = "letras-revisao";
  const publicadas = Object.assign({ gravadas: {}, aprovados: {} }, window.VOZES || {});

  // ---------- Gravações deste aparelho ----------
  let bd = null;
  function abrir() {
    if (bd) return bd;
    bd = new Promise((ok, erro) => {
      const r = indexedDB.open(BD, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(LOJA, { keyPath: "id" });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => erro(r.error);
    });
    return bd;
  }

  async function pedir(modo, fazer) {
    const base = await abrir();
    return new Promise((ok, erro) => {
      const tx = base.transaction(LOJA, modo);
      const r = fazer(tx.objectStore(LOJA));
      tx.oncomplete = () => ok(r.result);
      tx.onerror = () => erro(tx.error);
      tx.onabort = () => erro(tx.error);
    });
  }

  const locais = new Map(); // id -> { id, texto, wav, url }
  function lembrar(g) {
    const velho = locais.get(g.id);
    if (velho) URL.revokeObjectURL(velho.url);
    locais.set(g.id, Object.assign({}, g, { url: URL.createObjectURL(g.wav) }));
  }

  const pronto = pedir("readonly", (l) => l.getAll())
    .then((todas) => todas.forEach(lembrar))
    .catch((err) => console.warn("Sem gravações neste aparelho:", err));

  async function guardar(id, texto, wav) {
    const g = { id, texto, wav, em: new Date().toISOString() };
    await pedir("readwrite", (l) => l.put(g));
    lembrar(g);
  }

  async function apagar(id) {
    await pedir("readwrite", (l) => l.delete(id));
    const g = locais.get(id);
    if (g) URL.revokeObjectURL(g.url);
    locais.delete(id);
  }

  // Endereço do som, só se foi gravado com o texto atual.
  function endereco(fala) {
    const g = locais.get(fala.id);
    if (g && g.texto === fala.texto) return g.url;
    if (publicadas.gravadas[fala.id] === fala.texto) return "vozes/" + fala.id + ".wav";
    return null;
  }

  // ---------- Revisão do conteúdo ----------
  function lerRevisao() {
    try {
      return JSON.parse(localStorage.getItem(CHAVE_REVISAO) || "{}") || {};
    } catch (err) {
      return {};
    }
  }
  const revisao = lerRevisao(); // id -> { texto, estado: "ok" | "mudar", nota }

  function rever(peca, estado, nota) {
    if (estado) revisao[peca.id] = { texto: peca.texto, estado, nota: nota || "" };
    else revisao[peca.id] = { texto: peca.texto, estado: "rever", nota: "" };
    localStorage.setItem(CHAVE_REVISAO, JSON.stringify(revisao));
  }

  function estadoDe(peca) {
    const r = revisao[peca.id];
    if (r && r.texto === peca.texto) return r;
    if (publicadas.aprovados[peca.id] === peca.texto) return { texto: peca.texto, estado: "ok", nota: "" };
    return { texto: peca.texto, estado: "rever", nota: "" };
  }

  // O que ainda falta para um templo abrir às crianças.
  function falta(templo) {
    return {
      aprovar: templo.falas.concat(templo.formas).filter((x) => estadoDe(x).estado !== "ok"),
      gravar: templo.falas.filter((x) => !endereco(x)),
    };
  }

  // ---------- Tocar ----------
  // Um só <audio>, reutilizado: depois do primeiro toque da criança pode tocar sozinho.
  const som = new Audio();
  som.preload = "auto";
  let vez = 0;
  let parar = null;
  const SILENCIO = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
  let solto = false;
  document.addEventListener("pointerup", () => {
    if (solto || parar) return;
    solto = true;
    som.src = SILENCIO;
    som.play().catch(() => {});
  }, { capture: true });

  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  function calar() {
    vez += 1;
    som.pause();
    if (parar) parar();
    parar = null;
  }

  let avisoDeSom = () => {};
  const avisar = (f) => { avisoDeSom = f; };

  function tocar(url) {
    return new Promise((fim) => {
      let limite = 0;
      const acabar = () => {
        clearTimeout(limite);
        som.onended = som.onerror = null;
        if (parar === acabar) parar = null;
        fim();
      };
      parar = acabar;
      som.onended = acabar;
      som.onerror = () => {
        avisoDeSom(som.error ? "erro " + som.error.code : "erro");
        acabar();
      };
      som.onplaying = () => avisoDeSom("");
      limite = setTimeout(acabar, 12000);
      som.src = url;
      som.play().catch((err) => {
        console.warn("Som não tocou:", err.message);
        if (parar === acabar && err.name !== "AbortError") avisoDeSom(err.name);
        acabar();
      });
    });
  }

  // Diz várias peças seguidas. Um número é uma pausa em milissegundos.
  // aoDizer(id) avisa qual está a ser dita. Devolve false se foi interrompida.
  async function diz(pecas, aoDizer) {
    calar();
    const minha = vez;
    for (let i = 0; i < pecas.length; i++) {
      const x = pecas[i];
      if (typeof x === "number") await espera(x);
      else {
        const fala = window.Conteudo.FALAS.find((f) => f.id === x);
        if (!fala) throw new Error("Fala desconhecida: " + x);
        if (aoDizer) aoDizer(x);
        const url = endereco(fala);
        if (url) await tocar(url);
        else await espera(450); // modo de ensaio: ainda não há gravação
        if (minha === vez && typeof pecas[i + 1] === "string") await espera(180);
      }
      if (minha !== vez) return false;
    }
    if (aoDizer) aoDizer(null);
    return true;
  }

  window.Voz = { pronto, guardar, apagar, endereco, rever, estadoDe, falta, diz, calar, locais, revisao, espera, avisar };
})();
