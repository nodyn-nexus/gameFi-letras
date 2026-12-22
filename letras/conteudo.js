// Conteúdo do Templo das Vogais. Tudo o que a criança ouve, lê ou escreve está aqui.
// Cada peça só aparece no jogo depois de aprovada e gravada por um adulto (adultos.html).
// Se mudares um texto, a aprovação e a gravação antigas deixam de contar.
(() => {
  "use strict";

  // Ordem do livro: i, u, o, a, e.
  const VOGAIS = ["i", "u", "o", "a", "e"];

  // Frases fixas. As que acabam em reticências são seguidas de uma letra ou de uma palavra.
  const FRASES = {
    "f-esta": { t: "Esta é a letra…", d: "Deixa a frase em aberto: a seguir ouve-se a letra." },
    "f-toca": { t: "Toca na letra…", d: "Deixa a frase em aberto: a seguir ouve-se a letra." },
    "f-comeca": { t: "Que palavra começa por…", d: "Deixa a frase em aberto: a seguir ouve-se a letra." },
    "f-ouve": { t: "Que vogal ouves no início de…", d: "Deixa a frase em aberto: a seguir ouve-se a palavra." },
    "f-manuscrita": { t: "Procura a letra manuscrita…", d: "Deixa a frase em aberto: a seguir ouve-se a letra." },
    "f-escreve": { t: "Escreve a letra…", d: "Deixa a frase em aberto: a seguir ouve-se a letra." },
    "f-ve": { t: "Vê como se escreve a letra…", d: "Deixa a frase em aberto: a seguir ouve-se a letra." },
    "f-segue": { t: "Segue o caminho. Começa no ponto verde.", d: "Devagar e com calma." },
    "f-sem-ajuda": { t: "Agora, sem ajuda.", d: "Em tom de convite." },
    "f-maiuscula": { t: "Agora, a letra maiúscula.", d: "Em tom de convite." },
    "f-ponto-verde": { t: "Começa no ponto verde.", d: "Usa-se quando a criança começa no sítio errado." },
    "f-quase": { t: "Quase. Tenta outra vez.", d: "Tom animador, sem desilusão." },
    "f-certa": { t: "A resposta certa é…", d: "Deixa a frase em aberto: a seguir ouve-se a resposta." },
  };

  // Nome das vogais, tal como se diz ao soletrar.
  const LETRAS = {
    i: "Diz o nome da letra: i.",
    u: "Diz o nome da letra: u.",
    o: "Diz o nome da letra, aberto como em «bola»: ó.",
    a: "Diz o nome da letra, aberto como em «pato»: á.",
    e: "Diz o nome da letra, aberto como em «mel»: é.",
  };

  // Palavras com desenho. ouve: false quando a primeira vogal não se ouve bem ao falar
  // (elefante, estrela…); essas só servem com a palavra escrita à vista.
  const PALAVRAS = [
    { p: "igreja", v: "i", e: "⛪" },
    { p: "ilha", v: "i", e: "🏝️" },
    { p: "íman", v: "i", e: "🧲" },
    { p: "uvas", v: "u", e: "🍇" },
    { p: "urso", v: "u", e: "🐻" },
    { p: "unicórnio", v: "u", e: "🦄" },
    { p: "ovo", v: "o", e: "🥚" },
    { p: "olho", v: "o", e: "👁️" },
    { p: "osso", v: "o", e: "🦴" },
    { p: "óculos", v: "o", e: "👓" },
    { p: "ovelha", v: "o", e: "🐑" },
    { p: "abelha", v: "a", e: "🐝" },
    { p: "avião", v: "a", e: "✈️" },
    { p: "árvore", v: "a", e: "🌳" },
    { p: "anel", v: "a", e: "💍" },
    { p: "aranha", v: "a", e: "🕷️" },
    { p: "elefante", v: "e", e: "🐘", ouve: false },
    { p: "estrela", v: "e", e: "⭐", ouve: false },
    { p: "escova", v: "e", e: "🪥", ouve: false },
    { p: "espelho", v: "e", e: "🪞", ouve: false },
  ];

  // Vogais que se confundem de ouvido no início da palavra: não aparecem juntas nas escolhas.
  const EVITA = { i: ["e"], e: ["i"], u: ["o"], o: ["u"], a: [] };

  const semAcentos = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const idLetra = (v) => "l-" + v;
  const idPalavra = (p) => "p-" + semAcentos(p);
  const idForma = (v, maiuscula) => "w-" + v + (maiuscula ? "-maiuscula" : "-minuscula");

  // Lista completa das falas a aprovar e a gravar: [{ id, tipo, texto, dica, desenho }]
  const FALAS = []
    .concat(VOGAIS.map((v) => ({ id: idLetra(v), tipo: "Letras", texto: v, dica: LETRAS[v] })))
    .concat(PALAVRAS.map((x) => ({
      id: idPalavra(x.p), tipo: "Palavras", texto: x.p, desenho: x.e,
      dica: "Diz só a palavra, natural e sem soletrar.",
    })))
    .concat(Object.keys(FRASES).map((id) => ({ id, tipo: "Frases", texto: FRASES[id].t, dica: FRASES[id].d })));

  // Formas manuscritas a aprovar (não se gravam).
  const FORMAS = VOGAIS.flatMap((v) => [
    { id: idForma(v, false), tipo: "Formas", letra: v, texto: v + " minúsculo manuscrito, versão 1" },
    { id: idForma(v, true), tipo: "Formas", letra: v.toUpperCase(), texto: v.toUpperCase() + " maiúsculo manuscrito, versão 1" },
  ]);

  window.Conteudo = { VOGAIS, FRASES, PALAVRAS, EVITA, FALAS, FORMAS, idLetra, idPalavra, idForma };
})();
