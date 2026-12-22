// Templo das Vogais: uma coluna por vogal e, no fim, o frontão com todas.
// Só abre às crianças quando tudo estiver aprovado e gravado (ver voz.js).
(() => {
  "use strict";

  const { Conta, Conteudo, Voz, Escrita, Fx } = window;
  const { VOGAIS, PALAVRAS, EVITA, FRASES, idLetra, idPalavra } = Conteudo;
  const ENSAIO = new URLSearchParams(location.search).has("ensaio");
  const jogador = Conta.current();
  if (!jogador && !ENSAIO) {
    location.replace("../index.html");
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
  const ecras = ["fechado", "templo", "jogo", "fim"];
  function ver(nome) {
    ecras.forEach((n) => { $("scr-" + n).hidden = n !== nome; });
    window.scrollTo(0, 0);
  }

  // ---------- Progresso ----------
  const feito = (() => {
    if (ENSAIO) return {};
    if (!jogador.letras) jogador.letras = { vogais: {} };
    return jogador.letras.vogais;
  })();
  const ETAPAS = VOGAIS.concat("todas");
  const aberta = (e) => ENSAIO || e === ETAPAS[0] || !!feito[ETAPAS[ETAPAS.indexOf(e) - 1]];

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
    const topo = porta("todas", "frontao", "Todas as vogais");
    topo.append(el("span", "", "Todas as vogais"), estrelas("todas"));
    const colunas = el("div", "colunas");
    VOGAIS.forEach((v) => {
      const c = porta(v, "coluna", "Letra " + v);
      c.append(el("span", "letra", v), estrelas(v));
      colunas.appendChild(c);
    });
    caixa.append(topo, el("div", "trave"), colunas, el("div", "degrau"));
  }

  // ---------- Tarefas de cada etapa ----------
  const outras = (v) => VOGAIS.filter((x) => x !== v);

  function tarefaPalavra(v, usadas) {
    const boas = PALAVRAS.filter((x) => x.v === v);
    const novas = boas.filter((x) => !usadas.has(x.p));
    const certa = baralhar(novas.length ? novas : boas)[0];
    usadas.add(certa.p);
    const erradas = baralhar(PALAVRAS.filter((x) => x.v !== v && !EVITA[v].includes(x.v))).slice(0, 2);
    return { k: "palavra", v, certa, opcoes: baralhar([certa].concat(erradas)) };
  }

  function tarefas(etapa) {
    const usadas = new Set();
    if (etapa !== "todas") {
      return [
        { k: "conhece", v: etapa },
        { k: "letra", v: etapa, opcoes: baralhar([etapa].concat(baralhar(outras(etapa)).slice(0, 3))) },
        tarefaPalavra(etapa, usadas),
        { k: "manuscrita", v: etapa, maiuscula: false, opcoes: baralhar([etapa].concat(baralhar(outras(etapa)).slice(0, 2))) },
        { k: "escreve", v: etapa, maiuscula: false },
        tarefaPalavra(etapa, usadas),
        { k: "escreve", v: etapa, maiuscula: true },
      ];
    }
    const lista = [];
    VOGAIS.forEach((v) => {
      const deOuvido = baralhar(PALAVRAS.filter((x) => x.v === v && x.ouve !== false))[0];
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
    desenharTemplo();
    ver("templo");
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
    if (etapa === "todas") f.textContent = VOGAIS.join(" ");
    else f.appendChild(Escrita.mostrar(etapa));
    $("fim-titulo").textContent = etapa === "todas" ? "Já conheces todas as vogais!" : "Já conheces a letra " + etapa + "!";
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
  function perguntar(frase, alvo, pecas, aoDizer) {
    $("pergunta").textContent = FRASES[frase].t + (ENSAIO && alvo ? " " + alvo : "");
    const dizer = () => Voz.diz(pecas, aoDizer);
    jogo.ouvir = dizer;
    return dizer();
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

  const botaoLetra = (v) => tecla("cartao so-letra", v);

  const FAZER = {
    conhece(t, palco) {
      const caixa = el("div", "conhece");
      const imprensa = el("div");
      imprensa.append(el("span", "imprensa", t.v), el("span", "imprensa", t.v.toUpperCase()));
      const mao = el("div");
      mao.append(Escrita.mostrar(t.v), Escrita.mostrar(t.v.toUpperCase()));
      caixa.append(imprensa, mao);
      const b = tecla("btn green big", "Seguinte");
      b.addEventListener("click", seguinte);
      palco.append(caixa, b);
      perguntar("f-esta", t.v, ["f-esta", idLetra(t.v)]);
      $("pergunta").textContent = "Esta é a letra " + t.v + ".";
    },

    letra(t, palco) {
      escolhas(palco, t.opcoes, t.v, idLetra(t.v), botaoLetra);
      perguntar("f-toca", t.v, ["f-toca", idLetra(t.v)]);
    },

    ouve(t, palco) {
      palco.appendChild(el("div", "imagem-so", t.palavra.e));
      escolhas(palco, t.opcoes, t.v, idLetra(t.v), botaoLetra);
      perguntar("f-ouve", t.palavra.p, ["f-ouve", idPalavra(t.palavra.p)]);
    },

    manuscrita(t, palco) {
      escolhas(palco, t.opcoes, t.v, idLetra(t.v), (v) => {
        const b = tecla("cartao so-manuscrita");
        b.setAttribute("aria-label", v + " manuscrito");
        b.appendChild(Escrita.mostrar(t.maiuscula ? v.toUpperCase() : v));
        return b;
      });
      perguntar("f-manuscrita", t.v, ["f-manuscrita", idLetra(t.v)]);
    },

    palavra(t, palco) {
      const casas = {};
      const botoes = escolhas(palco, t.opcoes, t.certa, idPalavra(t.certa.p), (x) => {
        const b = tecla("cartao so-palavra");
        b.append(el("span", "ima", x.e), el("span", "pal", x.p));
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
      const pecas = ["f-comeca", idLetra(t.v), 700];
      t.opcoes.forEach((x) => pecas.push(idPalavra(x.p), 450));
      perguntar("f-comeca", t.v, pecas, destacar);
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

      function nova(modo) {
        folha = new Escrita.Folha(papel, letra, modo, {
          inicioErrado: () => Voz.diz(["f-ponto-verde"]),
          falhou: async () => {
            falhas += 1;
            const f = folha;
            Fx.play(papel, "shake");
            await Voz.diz(["f-quase"]);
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
        $("pergunta").textContent = "Escreve a letra " + letra + ".";
        j.ouvir = () => Voz.diz(["f-escreve", idLetra(t.v)]);
        j.ouvir();
        return;
      }
      nova("guia");
      const abertura = t.maiuscula ? ["f-maiuscula", 200, "f-ve", idLetra(t.v)] : ["f-ve", idLetra(t.v)];
      $("pergunta").textContent = t.maiuscula ? "Agora, a letra maiúscula." : "Vê como se escreve a letra " + t.v + ".";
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
    if (jogador) $("quem").appendChild(Conta.chip(jogador));
    const f = Voz.falta();
    if (!ENSAIO && (f.aprovar.length || f.gravar.length)) return ver("fechado");
    desenharTemplo();
    ver("templo");
  });
})();
