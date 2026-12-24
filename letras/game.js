// Os templos das Letras: uma coluna por letra ou ditongo e, no fim, o frontão com todos.
// Um templo só abre às crianças quando tudo estiver aprovado e gravado (ver voz.js).
(() => {
  "use strict";

  const { Conta, Conteudo, Voz, Escrita, Fx } = window;
  const { TEMPLOS, FRASES, idPalavra } = Conteudo;
  const pedido = new URLSearchParams(location.search);
  const ENSAIO = pedido.has("ensaio");
  let T = TEMPLOS.find((t) => t.id === pedido.get("t")) || TEMPLOS[0];
  const jogador = Conta.current();
  if (!jogador && !ENSAIO) {
    // Sem jogador: escolhe-se um e volta-se a este templo.
    location.replace("../index.html#letras=" + T.id);
    return;
  }

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, texto) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto != null) e.textContent = texto;
    return e;
  };
  const tecla = (cls, texto) => {
    const b = el("button", cls, texto);
    b.type = "button";
    return b;
  };
  function baralhar(lista) {
    const x = lista.slice();
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
  }
  const ecras = ["templo", "jogo", "fim"];
  function ver(nome) {
    ecras.forEach((n) => { $("scr-" + n).hidden = n !== nome; });
    window.scrollTo(0, 0);
  }

  // ---------- Progresso ----------
  // Por jogador: letras.vogais, letras.ditongos e letras.consoantes, cada um { alvo: estrelas }.
  const guardado = ENSAIO ? {} : (jogador.letras = jogador.letras || {});
  const feitoEm = (t) => (guardado[t.id] = guardado[t.id] || {});
  let feito = {};
  let ETAPAS = [];
  const aberta = (e) => ENSAIO || e === ETAPAS[0] || !!feito[ETAPAS[ETAPAS.indexOf(e) - 1]];

  const emObras = (t) => {
    const f = Voz.falta(t);
    return !ENSAIO && f.aprovar.length + f.gravar.length > 0;
  };

  function escolherTemplo(t) {
    T = t;
    feito = feitoEm(t);
    ETAPAS = t.alvos.concat("todas");
    const caixa = $("templos");
    caixa.innerHTML = "";
    TEMPLOS.forEach((x) => {
      const b = tecla("porta");
      const ganhas = Object.values(feitoEm(x)).reduce((s, n) => s + n, 0);
      b.append(el("b", "", x.curto), el("span", "amostra", x.alvos.slice(0, 5).join(" ")),
        el("span", "conta", emObras(x) ? "🚧 Em obras" : "⭐ " + ganhas + "/" + (x.alvos.length + 1) * 3));
      b.setAttribute("aria-pressed", String(x === t));
      b.addEventListener("click", () => escolherTemplo(x));
      caixa.appendChild(b);
    });
    $("nome-templo").textContent = t.nome;
    const obras = emObras(t);
    $("obras").hidden = !obras;
    $("templo").hidden = obras;
    $("ir-adultos").href = $("faixa-adultos").href = "adultos.html?t=" + t.id;
    if (!obras) desenharTemplo();
    ver("templo");
  }

  function desenharTemplo() {
    const caixa = $("templo");
    caixa.innerHTML = "";
    const proxima = ETAPAS.find((e) => !feito[e]);
    const estrelas = (e) => el("span", "estrelas", feito[e] ? "⭐".repeat(feito[e]) : aberta(e) ? "Jogar" : "🔒");
    const porta = (e, cls, nome) => {
      const b = tecla(cls + (e === proxima && aberta(e) ? " seguinte" : ""));
      b.disabled = !aberta(e);
      b.setAttribute("aria-label", nome + (feito[e] ? ", " + feito[e] + " estrelas" : b.disabled ? ", fechada" : ""));
      b.addEventListener("click", () => comecar(e));
      return b;
    };
    const topo = porta("todas", "frontao", T.todas);
    topo.append(el("span", "", T.todas), estrelas("todas"));
    const colunas = el("div", "colunas" + (T.alvos.length > 5 ? " duas-filas" : ""));
    if (T.alvos.length < 5) colunas.style.setProperty("--colunas", T.alvos.length);
    T.alvos.forEach((v) => {
      const c = porta(v, "coluna", v);
      c.append(el("span", "letra", v), estrelas(v));
      colunas.appendChild(c);
    });
    caixa.append(topo, el("div", "trave"), colunas, el("div", "degrau"));
  }

  // ---------- Tarefas de cada etapa ----------
  // No templo das consoantes também se pergunta por sílabas, com frases próprias.
  const eSilaba = (v) => !!T.silabas && v.length > 1;
  const frase = (v, qual) => (eSilaba(v) ? T.frasesSilaba : T.frases)[qual];
  const um = (v) => (eSilaba(v) ? "a sílaba" : T.um);
  const outras = (v) => T.alvos.filter((x) => x !== v);
  // Escolhas erradas que não se confundem de ouvido com a certa.
  const distintas = (v, n) => baralhar(outras(v).filter((x) => !T.evita[v].includes(x))).slice(0, n);

  function tarefaPalavra(v, usadas) {
    const boas = T.palavras.filter((x) => x.v === v);
    const novas = boas.filter((x) => !usadas.has(x.p));
    const certa = baralhar(novas.length ? novas : boas)[0];
    usadas.add(certa.p);
    const erradas = baralhar(T.palavras.filter((x) => x.v !== v && !T.evita[v].includes(x.v)
      && (!T.silabas || !x.e === !certa.e))).slice(0, 2); // a imagem não pode denunciar a resposta
    return { k: "palavra", v, certa, opcoes: baralhar([certa].concat(erradas)) };
  }

  // Ditongo que falta: a palavra tem de ter mais do que o ditongo (não serve "eu").
  function tarefaFalta(v, usadas) {
    const boas = T.palavras.filter((x) => x.v === v && x.p !== v);
    const novas = boas.filter((x) => !usadas.has(x.p));
    const palavra = baralhar(novas.length ? novas : boas)[0];
    usadas.add(palavra.p);
    return { k: "falta", v, palavra, opcoes: baralhar([v].concat(distintas(v, 2))) };
  }

  function tarefasDitongos(etapa) {
    const usadas = new Set();
    if (etapa !== "todas") {
      return [
        { k: "conhece", v: etapa, exemplo: T.palavras.filter((x) => x.v === etapa).sort((a, b) => !!b.e - !!a.e)[0] },
        { k: "letra", v: etapa, opcoes: baralhar([etapa].concat(distintas(etapa, 2))) },
        tarefaPalavra(etapa, usadas),
        { k: "manuscrita", v: etapa, opcoes: baralhar([etapa].concat(distintas(etapa, 2))) },
        { k: "escreve", v: etapa },
        tarefaFalta(etapa, usadas),
      ];
    }
    const [a, b, c, d, e, f, g, h] = baralhar(T.alvos);
    return [tarefaPalavra(a, usadas), tarefaFalta(b, usadas), tarefaPalavra(c, usadas), tarefaFalta(d, usadas),
      { k: "manuscrita", v: e, opcoes: baralhar([e].concat(distintas(e, 2))) }, tarefaFalta(f, usadas),
      { k: "escreve", v: g, soLivre: true }, { k: "escreve", v: h, soLivre: true }];
  }

  // Junta à sílaba certa outras que não se confundem com ela: a mesma vogal com uma
  // consoante já aprendida e a mesma consoante com outra vogal.
  function opcoesSilaba(s, conhecidas) {
    const [c, v] = s;
    const iguais = baralhar(T.silabas.filter((x) => x[0] === c && x !== s && !T.evitaVogal[v].includes(x[1])));
    const outra = baralhar(conhecidas.filter((x) => x !== c)).slice(0, 1).map((x) => x + v);
    return baralhar([s].concat(outra, iguais.slice(0, 2 - outra.length)));
  }

  function tarefasConsoantes(etapa) {
    const usadas = new Set();
    const sorte = (lista) => baralhar(lista)[0];
    const daLetra = (c) => T.silabas.filter((s) => s[0] === c);
    if (etapa !== "todas") {
      const conhecidas = T.alvos.slice(0, T.alvos.indexOf(etapa) + 1);
      const [ouvida, escrita] = baralhar(daLetra(etapa));
      const falta = sorte(T.faltas.filter((x) => x.v === etapa));
      return [
        { k: "conhece", v: etapa },
        { k: "letra", v: etapa, opcoes: baralhar(T.alvos) },
        tarefaPalavra(etapa, usadas),
        { k: "escreve", v: etapa },
        { k: "letra", v: ouvida, opcoes: opcoesSilaba(ouvida, conhecidas) },
        { k: "falta", v: falta.s, palavra: falta, opcoes: opcoesSilaba(falta.s, conhecidas) },
        { k: "escreve", v: escrita },
        { k: "escreve", v: etapa, maiuscula: true },
      ];
    }
    const [a, b, c] = baralhar(T.alvos);
    const [f, g] = baralhar(T.faltas);
    const falta = (x) => ({ k: "falta", v: x.s, palavra: x, opcoes: opcoesSilaba(x.s, T.alvos) });
    const silaba = (x) => { const s = sorte(daLetra(x)); return { k: "letra", v: s, opcoes: opcoesSilaba(s, T.alvos) }; };
    return [tarefaPalavra(a, usadas), silaba(b), falta(f), tarefaPalavra(c, usadas), silaba(a), falta(g),
      { k: "manuscrita", v: b, maiuscula: true, opcoes: baralhar(T.alvos) },
      { k: "escreve", v: sorte(daLetra(b)), soLivre: true }, { k: "escreve", v: sorte(daLetra(c)), soLivre: true }];
  }

  function tarefas(etapa) {
    if (T.id === "consoantes") return tarefasConsoantes(etapa);
    if (T.id === "ditongos") return tarefasDitongos(etapa);
    const VOGAIS = T.alvos;
    const usadas = new Set();
    if (etapa !== "todas") {
      return [
        { k: "conhece", v: etapa },
        { k: "letra", v: etapa, opcoes: baralhar([etapa].concat(baralhar(outras(etapa)).slice(0, 3))) },
        tarefaPalavra(etapa, usadas),
        { k: "manuscrita", v: etapa, maiuscula: false, opcoes: baralhar([etapa].concat(baralhar(outras(etapa)).slice(0, 2))) },
        { k: "escreve", v: etapa, maiuscula: false },
        // Só com uma palavra, a mesma pergunta não se repete.
        T.palavras.some((x) => x.v === etapa && !usadas.has(x.p)) && tarefaPalavra(etapa, usadas),
        { k: "escreve", v: etapa, maiuscula: true },
      ].filter(Boolean);
    }
    const lista = [];
    VOGAIS.forEach((v) => {
      const deOuvido = baralhar(T.palavras.filter((x) => x.v === v && x.ouve !== false))[0];
      lista.push(deOuvido ? { k: "ouve", v, palavra: deOuvido, opcoes: VOGAIS } : { k: "letra", v, opcoes: baralhar(VOGAIS) });
    });
    const [a, b, c] = baralhar(VOGAIS);
    return baralhar(lista).concat(
      { k: "manuscrita", v: a, maiuscula: true, opcoes: baralhar([a].concat(baralhar(outras(a)).slice(0, 2))) },
      { k: "escreve", v: b, maiuscula: false, soLivre: true },
      { k: "escreve", v: c, maiuscula: false, soLivre: true },
    );
  }

  // ---------- Correr a etapa ----------
  let jogo = null; // { etapa, lista, i, erros, ouvir }
  const vivo = (j, i) => jogo === j && j.i === i;

  function comecar(etapa) {
    jogo = { etapa, lista: tarefas(etapa), i: 0, erros: 0, ouvir: null };
    ver("jogo");
    tarefa();
  }

  function sair() {
    jogo = null;
    Voz.calar();
    escolherTemplo(T);
  }

  function seguinte() {
    Voz.calar();
    jogo.i += 1;
    if (jogo.i >= jogo.lista.length) acabar();
    else tarefa();
  }

  function acabar() {
    const { etapa, erros } = jogo;
    jogo = null;
    const estrelas = erros === 0 ? 3 : erros <= 2 ? 2 : 1;
    if (!ENSAIO) {
      feito[etapa] = Math.max(feito[etapa] || 0, estrelas);
      Conta.addTemple(jogador); // também conta para o tempo de nave; guarda tudo
    } else feito[etapa] = estrelas;
    const f = $("fim-letra");
    f.innerHTML = "";
    f.classList.toggle("todas", etapa === "todas");
    if (etapa === "todas") f.textContent = T.alvos.join(" ");
    else f.appendChild(Escrita.mostrar(etapa));
    $("fim-titulo").textContent = "Já conheces " + (etapa === "todas" ? T.todas.toLowerCase() : T.um + " " + etapa) + "!";
    $("fim-estrelas").textContent = "⭐".repeat(estrelas);
    $("fim-estrelas").setAttribute("aria-label", estrelas + " estrelas");
    ver("fim");
  }

  function tarefa() {
    const t = jogo.lista[jogo.i];
    const p = $("passos");
    p.innerHTML = "";
    p.setAttribute("aria-label", "Passo " + (jogo.i + 1) + " de " + jogo.lista.length);
    jogo.lista.forEach((_, i) => p.appendChild(el("i", i < jogo.i ? "feito" : i === jogo.i ? "agora" : "")));
    $("palco").innerHTML = "";
    FAZER[t.k](t, $("palco"));
  }

  // Escreve a pergunta e lê-a. O alvo não aparece escrito (a criança tem de ouvir);
  // só no ensaio é que se mostra, para o adulto poder experimentar sem gravações.
  // Ao entrar numa etapa, tempo para a criança olhar antes de ouvir.
  const ENTRADA_MS = 2000;

  function perguntar(frase, alvo, pecas, aoDizer) {
    $("pergunta").textContent = FRASES[frase].t + (ENSAIO && alvo ? " " + alvo : "");
    const dizer = () => Voz.diz(pecas, aoDizer);
    jogo.ouvir = dizer;
    return jogo.i === 0 ? Voz.diz([ENTRADA_MS].concat(pecas), aoDizer) : dizer();
  }

  // Certo: segue em frente. Primeiro erro: tenta outra vez. Segundo: vê e ouve a certa.
  function responder(j, i, botao, certo, botaoCerto, idCerto, todos) {
    if (!vivo(j, i) || j.fechado === i) return;
    if (certo) {
      j.fechado = i;
      Voz.calar();
      todos.forEach((b) => { b.disabled = true; });
      botao.classList.add("certa");
      Fx.play(botao, "pop");
      setTimeout(() => { if (vivo(j, i)) seguinte(); }, 1100);
      return;
    }
    j.erros += 1;
    botao.disabled = true;
    botao.classList.add("errada");
    Fx.play(botao, "shake");
    if (j.errou !== i) {
      j.errou = i;
      Voz.diz(["f-quase"]);
      return;
    }
    j.fechado = i;
    todos.forEach((b) => { b.disabled = true; });
    botaoCerto.classList.add("certa");
    Voz.diz(["f-certa", idCerto, 900]).then((inteira) => { if (inteira && vivo(j, i)) seguinte(); });
  }

  function escolhas(palco, opcoes, certa, idCerto, desenhar) {
    const j = jogo;
    const i = j.i;
    const caixa = el("div", "escolhas");
    const botoes = opcoes.map((o) => desenhar(o));
    botoes.forEach((b, k) => {
      b.addEventListener("click", () => responder(j, i, b, opcoes[k] === certa, botoes[opcoes.indexOf(certa)], idCerto, botoes));
      caixa.appendChild(b);
    });
    palco.appendChild(caixa);
    return botoes;
  }

  const botaoLetra = (v) => tecla("cartao so-letra" + (v.length > 1 ? " dupla" : ""), v);

  // A palavra com o ditongo a cores.
  function palavraMarcada(x) {
    const s = el("span", "pal");
    const i = x.v.length > 1 ? x.p.toLowerCase().indexOf(x.v) : -1;
    if (i < 0) s.textContent = x.p;
    else s.append(x.p.slice(0, i), el("b", "", x.p.slice(i, i + x.v.length)), x.p.slice(i + x.v.length));
    return s;
  }

  const FAZER = {
    conhece(t, palco) {
      const caixa = el("div", "conhece");
      const imprensa = el("div");
      const mao = el("div");
      imprensa.append(el("span", "imprensa", t.v));
      mao.append(Escrita.mostrar(t.v));
      caixa.append(imprensa, mao);
      const pecas = [T.frases.esta, T.idAlvo(t.v)];
      if (t.exemplo) {
        const ex = el("div", "exemplo");
        if (t.exemplo.e) ex.append(el("span", "ima", t.exemplo.e));
        ex.append(palavraMarcada(t.exemplo));
        caixa.append(ex);
        pecas.push(300, "f-como-em", idPalavra(t.exemplo.p));
      } else {
        imprensa.append(el("span", "imprensa", t.v.toUpperCase()));
        mao.append(Escrita.mostrar(t.v.toUpperCase()));
      }
      const b = tecla("btn green big", "Seguinte");
      b.addEventListener("click", seguinte);
      palco.append(caixa, b);
      perguntar(T.frases.esta, t.v, pecas);
      $("pergunta").textContent = FRASES[T.frases.esta].t.replace("…", " " + t.v + (t.exemplo ? ", como em " + t.exemplo.p : "") + ".");
    },

    letra(t, palco) {
      escolhas(palco, t.opcoes, t.v, T.idAlvo(t.v), botaoLetra);
      const toca = frase(t.v, "toca");
      perguntar(toca, t.v, [toca, T.idAlvo(t.v)]);
    },

    ouve(t, palco) {
      palco.appendChild(el("div", "imagem-so", t.palavra.e));
      escolhas(palco, t.opcoes, t.v, T.idAlvo(t.v), botaoLetra);
      perguntar("f-ouve", t.palavra.p, ["f-ouve", idPalavra(t.palavra.p)]);
    },

    // Palavra com um espaço no lugar do ditongo ou da sílaba. Ouve-se inteira.
    falta(t, palco) {
      const i = t.palavra.p.toLowerCase().indexOf(t.v);
      const cartao = el("div", "lacuna");
      if (t.palavra.e) cartao.append(el("span", "ima", t.palavra.e));
      const pal = el("span", "pal");
      const vazio = el("b", "vazio", t.v);
      pal.append(t.palavra.p.slice(0, i), vazio, t.palavra.p.slice(i + t.v.length));
      cartao.append(pal);
      palco.appendChild(cartao);
      const j = jogo;
      // Quando a pergunta fecha (certa ou à segunda errada), a palavra completa-se.
      const olhar = new MutationObserver(() => {
        if (j.fechado !== j.i || !palco.contains(vazio)) return;
        olhar.disconnect(); // mudar a classe voltava a chamar isto, sem fim
        vazio.classList.remove("vazio");
      });
      escolhas(palco, t.opcoes, t.v, idPalavra(t.palavra.p), botaoLetra);
      olhar.observe(palco, { subtree: true, attributes: true, attributeFilter: ["class"] });
      const que = eSilaba(t.v) ? "f-que-silaba" : "f-que-falta";
      perguntar(que, t.palavra.p, ["f-ouve-palavra", idPalavra(t.palavra.p), 300, que]);
    },

    manuscrita(t, palco) {
      escolhas(palco, t.opcoes, t.v, T.idAlvo(t.v), (v) => {
        const b = tecla("cartao so-manuscrita" + (v.length > 1 ? " dupla" : ""));
        b.setAttribute("aria-label", v + " manuscrito");
        b.appendChild(Escrita.mostrar(t.maiuscula ? v.toUpperCase() : v));
        return b;
      });
      perguntar(T.frases.mao, t.v, [T.frases.mao, T.idAlvo(t.v)]);
    },

    palavra(t, palco) {
      const casas = {};
      const botoes = escolhas(palco, t.opcoes, t.certa, idPalavra(t.certa.p), (x) => {
        const b = tecla("cartao so-palavra");
        if (t.opcoes.some((o) => o.e)) b.append(el("span", "ima", x.e || ""));
        b.append(el("span", "pal", x.p));
        return b;
      });
      // Cada palavra tem o seu botão de ouvir, para não responder sem querer.
      botoes.forEach((b, k) => {
        const casa = el("div", "com-ouvir");
        b.replaceWith(casa);
        const o = tecla("icon-btn", "🔊");
        const id = idPalavra(t.opcoes[k].p);
        o.setAttribute("aria-label", "Ouvir " + t.opcoes[k].p);
        o.addEventListener("click", () => Voz.diz([id], destacar));
        casa.append(b, o);
        casas[id] = casa;
      });
      function destacar(id) {
        Object.keys(casas).forEach((k) => casas[k].classList.toggle("falada", k === id));
      }
      const pecas = [T.frases.palavra, T.idAlvo(t.v), 700];
      t.opcoes.forEach((x) => pecas.push(idPalavra(x.p), 450));
      perguntar(T.frases.palavra, t.v, pecas, destacar);
    },

    // Ver (demonstração), seguir o caminho e, por fim, escrever sem ajuda.
    async escreve(t, palco) {
      const j = jogo;
      const i = j.i;
      const letra = t.maiuscula ? t.v.toUpperCase() : t.v;
      const papel = el("div", "papel");
      const acoes = el("div", "acoes");
      palco.append(papel, acoes);
      const verOutra = tecla("btn small blue", "Ver outra vez");
      const limpar = tecla("btn small", "Apagar");
      acoes.append(verOutra, limpar);
      let folha = null;
      let falhas = 0;
      let demos = 0;

      const texto = (id) => { $("pergunta").textContent = FRASES[id].t; };
      const dizerFrase = (id) => {
        texto(id);
        j.ouvir = () => Voz.diz([id]);
        return Voz.diz([id]);
      };

      // Diz e escreve o aviso; depois volta a pergunta. O erro tem de se ver sem som.
      let avisoN = 0;
      let antes = null;
      async function avisar(id, minimo) {
        const n = ++avisoN;
        if (antes === null) antes = $("pergunta").textContent;
        texto(id);
        await Promise.all([Voz.diz([id]), Voz.espera(minimo || 1800)]);
        if (n !== avisoN) return;
        if (vivo(j, i) && $("pergunta").textContent === FRASES[id].t) $("pergunta").textContent = antes;
        antes = null;
      }

      function nova(modo) {
        folha = new Escrita.Folha(papel, letra, modo, {
          inicioErrado: () => avisar("f-ponto-verde"),
          falhou: async () => {
            falhas += 1;
            const f = folha;
            Fx.play(papel, "shake");
            await avisar("f-quase", 1300);
            if (!vivo(j, i) || folha !== f) return;
            // Sem ajuda e a falhar: volta a mostrar o caminho por baixo.
            if (modo === "livre" && falhas >= 2) {
              falhas = 0;
              nova("guia");
              folha.ativo = true;
              folha.reforco = true;
              dizerFrase("f-segue");
              return;
            }
            f.limpar();
            f.ativo = true;
          },
          acabou: () => {
            const reforco = folha.reforco;
            Voz.calar();
            setTimeout(() => {
              if (!vivo(j, i)) return;
              if (modo === "guia" && !t.maiuscula && !reforco) {
                falhas = 0;
                nova("livre");
                folha.ativo = true;
                dizerFrase("f-sem-ajuda");
              } else seguinte();
            }, 1000);
          },
        });
      }

      async function mostrarComoSeFaz() {
        const f = folha;
        const n = ++demos;
        f.limpar();
        verOutra.disabled = limpar.disabled = true;
        await f.demonstrar();
        if (!vivo(j, i) || folha !== f || n !== demos) return false;
        verOutra.disabled = limpar.disabled = false;
        f.ativo = true;
        return true;
      }
      verOutra.addEventListener("click", mostrarComoSeFaz);
      limpar.addEventListener("click", () => {
        if (!folha.ativo) return;
        folha.limpar();
      });

      if (t.soLivre) {
        nova("livre");
        folha.ativo = true;
        // Aqui diz-se que letra é para escrever.
        $("pergunta").textContent = "Escreve " + um(t.v) + " " + letra + ".";
        j.ouvir = () => Voz.diz([frase(t.v, "escreve"), T.idAlvo(t.v)]);
        j.ouvir();
        return;
      }
      nova("guia");
      const abertura = t.maiuscula ? ["f-maiuscula", 200, T.frases.ve, T.idAlvo(t.v)] : [frase(t.v, "ve"), T.idAlvo(t.v)];
      $("pergunta").textContent = t.maiuscula ? "Agora, a letra maiúscula." : "Vê como se escreve " + um(t.v) + " " + t.v + ".";
      j.ouvir = () => Voz.diz(abertura);
      verOutra.disabled = limpar.disabled = true;
      await j.ouvir();
      if (!vivo(j, i)) return;
      if (await mostrarComoSeFaz()) dizerFrase("f-segue");
    },
  };

  $("btn-sair").addEventListener("click", sair);
  $("btn-ouvir").addEventListener("click", () => { if (jogo && jogo.ouvir && jogo.fechado !== jogo.i) jogo.ouvir(); });
  $("btn-fim").addEventListener("click", sair);

  // ---------- Arranque ----------
  Voz.pronto.then(() => {
    $("faixa").hidden = !ENSAIO;
    // Sem voz não há jogo: se o browser não tocar, diz-se porquê.
    Voz.avisar((razao) => {
      $("sem-som").hidden = !razao;
      $("sem-som").textContent = razao ? "🔇 O som não tocou. Carrega em Ouvir. (" + razao + ")" : "";
    });
    if (jogador) $("quem").appendChild(Conta.chip(jogador));
    escolherTemplo(T);
  });
})();
