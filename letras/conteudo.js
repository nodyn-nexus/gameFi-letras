// Conteúdo dos templos das Letras. Tudo o que a criança ouve, lê ou escreve está aqui.
// Cada peça só aparece no jogo depois de aprovada e gravada por um adulto (adultos.html).
// Se mudares um texto, a aprovação e a gravação antigas deixam de contar.
(() => {
  "use strict";

  // Ordem do livro: i, u, o, a, e.
  const VOGAIS = ["i", "u", "o", "a", "e"];

  // Ditongos pela ordem do livro.
  const DITONGOS = ["iu", "ui", "oi", "ou", "ai", "au", "ão", "ei", "eu", "ãe", "õe"];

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
    "f-ditongo": { t: "Este é o ditongo…", d: "Deixa a frase em aberto: a seguir ouve-se o ditongo." },
    "f-como-em": { t: "Como em…", d: "Deixa a frase em aberto: a seguir ouve-se uma palavra." },
    "f-toca-ditongo": { t: "Toca no ditongo…", d: "Deixa a frase em aberto: a seguir ouve-se o ditongo." },
    "f-que-palavra": { t: "Em que palavra ouves…", d: "Deixa a frase em aberto: a seguir ouve-se o ditongo." },
    "f-ouve-palavra": { t: "Ouve a palavra…", d: "Deixa a frase em aberto: a seguir ouve-se a palavra." },
    "f-que-falta": { t: "Que ditongo falta?", d: "Em tom de pergunta." },
    "f-manuscrito": { t: "Procura o ditongo manuscrito…", d: "Deixa a frase em aberto: a seguir ouve-se o ditongo." },
    "f-ve-ditongo": { t: "Vê como se escreve o ditongo…", d: "Deixa a frase em aberto: a seguir ouve-se o ditongo." },
    "f-escreve-ditongo": { t: "Escreve o ditongo…", d: "Deixa a frase em aberto: a seguir ouve-se o ditongo." },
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
  // fora: true = por agora não entra no jogo nem nas listas de validar e gravar.
  // Para a pôr de volta, basta tirar essa marca.
  const PALAVRAS = [
    { p: "igreja", v: "i", e: "⛪" },
    { p: "ilha", v: "i", e: "🏝️" },
    { p: "íman", v: "i", e: "🧲", fora: true },
    { p: "uvas", v: "u", e: "🍇", fora: true },
    { p: "urso", v: "u", e: "🐻" },
    { p: "unicórnio", v: "u", e: "🦄", fora: true },
    { p: "ovo", v: "o", e: "🥚" },
    { p: "olho", v: "o", e: "👁️", fora: true },
    { p: "osso", v: "o", e: "🦴" },
    { p: "óculos", v: "o", e: "👓", fora: true },
    { p: "ovelha", v: "o", e: "🐑", fora: true },
    { p: "abelha", v: "a", e: "🐝", fora: true },
    { p: "avião", v: "a", e: "✈️" },
    { p: "árvore", v: "a", e: "🌳", fora: true },
    { p: "anel", v: "a", e: "💍", fora: true },
    { p: "aranha", v: "a", e: "🕷️", fora: true },
    { p: "elefante", v: "e", e: "🐘", ouve: false, fora: true },
    { p: "estrela", v: "e", e: "⭐", ouve: false },
    { p: "escova", v: "e", e: "🪥", ouve: false, fora: true },
    { p: "espelho", v: "e", e: "🪞", ouve: false, fora: true },
  ].filter((x) => !x.fora);

  // Vogais que se confundem de ouvido no início da palavra: não aparecem juntas nas escolhas.
  const EVITA = { i: ["e"], e: ["i"], u: ["o"], o: ["u"], a: [] };

  // Palavras dos ditongos: só vogais, p, t e l (as primeiras consoantes do livro),
  // cada uma com um só ditongo. Única exceção: "mãe", porque não há outra para o "ãe".
  // livro: página dos recursos "Vamos!" onde aparece.
  const PALAVRAS_DITONGOS = [
    { p: "piu", v: "iu", e: "🐤" },
    { p: "poliu", v: "iu" },
    { p: "ui", v: "ui", e: "🤕", livro: 18 },
    { p: "polui", v: "ui", e: "🏭" },
    { p: "oito", v: "oi", e: "8️⃣", livro: 42 },
    { p: "apoio", v: "oi" },
    { p: "piou", v: "ou", livro: 40 },
    { p: "pulou", v: "ou", livro: 91 },
    { p: "poupa", v: "ou" },
    { p: "pai", v: "ai", e: "👨", livro: 44 },
    { p: "papaia", v: "ai", livro: 40 },
    { p: "pau", v: "au", e: "🪵", livro: 40 },
    { p: "aula", v: "au", e: "🏫", livro: 50 },
    { p: "Paula", v: "au", e: "👧", livro: 48 },
    { p: "pão", v: "ão", e: "🥖", livro: 38 },
    { p: "leão", v: "ão", e: "🦁", livro: 50 },
    { p: "pião", v: "ão", livro: 40 },
    { p: "leite", v: "ei", e: "🥛", livro: 102 },
    { p: "teia", v: "ei", e: "🕸️", livro: 44 },
    { p: "peito", v: "ei", livro: 43 },
    { p: "lei", v: "ei", livro: 46 },
    { p: "eu", v: "eu", livro: 50 },
    { p: "teu", v: "eu", livro: 44 },
    { p: "leu", v: "eu" },
    { p: "mãe", v: "ãe", e: "👩", livro: 58 },
    { p: "põe", v: "õe", e: "🐔", livro: 58 },
  ];

  // Ditongos parecidos de ouvido: não aparecem juntos nas escolhas.
  const EVITA_DITONGOS = {
    iu: ["eu", "ui", "ou"], ui: ["oi", "iu"], oi: ["ui", "õe"], ou: ["au", "iu"], ai: ["ei", "ãe"], au: ["ão", "ou"], "ão": ["au"],
    ei: ["ai", "ãe"], eu: ["iu"], "ãe": ["ai", "ei", "õe"], "õe": ["oi", "ãe"],
  };

  const semAcentos = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const idLetra = (v) => "l-" + v;
  const idDitongo = (v) => "d-" + semAcentos(v);
  const idPalavra = (p) => "p-" + semAcentos(p).toLowerCase();
  const idForma = (v, maiuscula) => "w-" + v + (maiuscula ? "-maiuscula" : "-minuscula");

  // Lista completa das falas a aprovar e a gravar: [{ id, tipo, texto, dica, desenho }]
  const FALAS = []
    .concat(VOGAIS.map((v) => ({ id: idLetra(v), tipo: "Letras", texto: v, dica: LETRAS[v] })))
    .concat(DITONGOS.map((v) => ({
      id: idDitongo(v), tipo: "Ditongos", texto: v,
      dica: "Diz os dois sons juntos, como em «" + PALAVRAS_DITONGOS.filter((x) => x.v === v).slice(-1)[0].p + "». Não soletres.",
    })))
    .concat(PALAVRAS.concat(PALAVRAS_DITONGOS).map((x) => ({
      id: idPalavra(x.p), tipo: "Palavras", texto: x.p, desenho: x.e,
      dica: "Diz só a palavra, natural e sem soletrar." + (x.livro ? " Livro, página " + x.livro + "." : ""),
    })))
    .concat(Object.keys(FRASES).map((id) => ({ id, tipo: "Frases", texto: FRASES[id].t, dica: FRASES[id].d })));

  // Ajuda para gravar os sons nasais (só a vê o adulto).
  const NASAIS = {
    "ãe": "Som nasal: deixa sair o ar pela boca e pelo nariz, do princípio ao fim. Não pode soar a «ai».",
    "ão": "Som nasal: deixa sair o ar pela boca e pelo nariz, do princípio ao fim. Não pode soar a «au».",
    "õe": "Som nasal: deixa sair o ar pela boca e pelo nariz, do princípio ao fim. Não pode soar a «oi».",
  };
  FALAS.forEach((f) => {
    const som = f.tipo !== "Frases" && Object.keys(NASAIS).find((n) => f.texto.includes(n));
    if (som) f.nasal = NASAIS[som];
  });

  // Formas manuscritas a aprovar (não se gravam).
  const FORMAS = VOGAIS.flatMap((v) => [
    { id: idForma(v, false), tipo: "Formas", letra: v, texto: v + " minúsculo manuscrito, versão 1" },
    { id: idForma(v, true), tipo: "Formas", letra: v.toUpperCase(), texto: v.toUpperCase() + " maiúsculo manuscrito, versão 1" },
  ]).concat(DITONGOS.map((v) => ({ id: "w-" + semAcentos(v), tipo: "Formas", letra: v, texto: v + " manuscrito, versão 1" })));

  // Cada templo: alvos (uma coluna por alvo), palavras e as frases que usa.
  const COMUNS = ["f-segue", "f-sem-ajuda", "f-ponto-verde", "f-quase", "f-certa"];
  const TEMPLOS = [
    {
      id: "vogais", nome: "Templo das Vogais", curto: "Vogais", alvos: VOGAIS, palavras: PALAVRAS, evita: EVITA,
      idAlvo: idLetra, um: "a letra", todas: "Todas as vogais",
      frases: { esta: "f-esta", toca: "f-toca", palavra: "f-comeca", mao: "f-manuscrita", ve: "f-ve", escreve: "f-escreve" },
      outras: ["f-ouve", "f-maiuscula"],
    },
    {
      id: "ditongos", nome: "Templo dos Ditongos", curto: "Ditongos", alvos: DITONGOS, palavras: PALAVRAS_DITONGOS, evita: EVITA_DITONGOS,
      idAlvo: idDitongo, um: "o ditongo", todas: "Todos os ditongos",
      frases: { esta: "f-ditongo", toca: "f-toca-ditongo", palavra: "f-que-palavra", mao: "f-manuscrito", ve: "f-ve-ditongo", escreve: "f-escreve-ditongo" },
      outras: ["f-como-em", "f-ouve-palavra", "f-que-falta"],
    },
  ];
  TEMPLOS.forEach((t) => {
    const usa = new Set([].concat(t.alvos.map(t.idAlvo), t.palavras.map((x) => idPalavra(x.p)), Object.values(t.frases), t.outras, COMUNS));
    t.falas = FALAS.filter((f) => usa.has(f.id));
    t.formas = FORMAS.filter((f) => t.alvos.includes(f.letra.toLowerCase()));
  });

  window.Conteudo = { VOGAIS, DITONGOS, FRASES, FALAS, FORMAS, TEMPLOS, idPalavra };
})();
