// Área dos adultos: validar o conteúdo com o livro, gravar as falas e exportar tudo.
(() => {
  "use strict";

  const { Conta, Conteudo, Voz, Escrita } = window;
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, texto) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto != null) e.textContent = texto;
    return e;
  };
  const botao = (texto, fazer) => {
    const b = el("button", "", texto);
    b.type = "button";
    b.addEventListener("click", fazer);
    return b;
  };

  // ---------- Templo escolhido ----------
  const pedido = new URLSearchParams(location.search).get("t");
  let T = Conteudo.TEMPLOS.find((t) => t.id === pedido) || Conteudo.TEMPLOS[0];

  function escolherTemplo(t) {
    T = t;
    history.replaceState(null, "", "?t=" + t.id);
    const i = T.falas.findIndex((f) => !Voz.endereco(f));
    atual = i < 0 ? 0 : i;
    $("titulo").textContent = T.nome;
    $("ir-ensaio").href = "index.html?ensaio=1&t=" + T.id;
    abrir($("gravar").hidden ? "validar" : "gravar");
  }

  function mostrarTemplos() {
    const caixa = $("templos");
    caixa.innerHTML = "";
    Conteudo.TEMPLOS.forEach((t) => {
      const f = Voz.falta(t);
      const b = botao(t.curto + (f.aprovar.length + f.gravar.length ? "" : " ✓"), () => { if (!gravador) escolherTemplo(t); });
      b.setAttribute("aria-pressed", String(t === T));
      caixa.appendChild(b);
    });
  }

  // ---------- Entrada ----------
  function entrar() {
    $("porta").hidden = true;
    $("area").hidden = false;
    Voz.pronto.then(() => escolherTemplo(T));
  }
  $("porta").addEventListener("submit", (e) => {
    e.preventDefault();
    if (Conta.checkPin($("pin").value)) return entrar();
    $("pin-erro").hidden = false;
    $("pin").value = "";
    $("pin").focus();
  });

  // ---------- Separadores ----------
  function abrir(nome) {
    if (gravador) pararGravacao(true);
    Voz.calar();
    ["validar", "gravar", "guardar"].forEach((n) => {
      $(n).hidden = n !== nome;
      if (n === nome) $("aba-" + n).setAttribute("aria-current", "step");
      else $("aba-" + n).removeAttribute("aria-current");
    });
    if (nome === "validar") listarValidar();
    if (nome === "gravar") mostrarCabine();
    contar();
  }
  ["validar", "gravar", "guardar"].forEach((n) => $("aba-" + n).addEventListener("click", () => abrir(n)));

  const pecas = () => T.formas.concat(T.falas);

  function contar() {
    const f = Voz.falta(T);
    const n = pecas().length;
    const nota = Conteudo.FORMAS.concat(Conteudo.FALAS).filter((x) => Voz.estadoDe(x).estado === "mudar").length;
    $("aba-validar").querySelector("span").textContent = n - f.aprovar.length + "/" + n;
    $("aba-gravar").querySelector("span").textContent = T.falas.length - f.gravar.length + "/" + T.falas.length;
    $("resumo").textContent = f.aprovar.length || f.gravar.length
      ? "O templo ainda está fechado para as crianças: faltam aprovar " + f.aprovar.length + " peças e gravar " + f.gravar.length + "."
      : "Está tudo aprovado e gravado. O templo está aberto neste aparelho.";
    const ok = Conteudo.FORMAS.concat(Conteudo.FALAS).filter((x) => Voz.estadoDe(x).estado === "ok").length;
    $("guardar-resumo").textContent = "Nos dois templos, neste browser: " + Voz.locais.size + " gravações, "
      + ok + " peças aprovadas e " + nota + " por mudar.";
    mostrarTemplos();
  }

  // ---------- 1. Validar ----------
  const NOME_ESTADO = { ok: "Aprovada", mudar: "Precisa de mudar", rever: "Por rever" };

  function linhaValidar(x) {
    const r = el("div", "peca" + (x.tipo === "Formas" ? " forma" : ""));
    const desenho = el("div", "desenho", x.desenho || "");
    if (x.tipo === "Formas") desenho.appendChild(Escrita.mostrar(x.letra, { linhas: true, inicio: true }));
    const meio = el("div");
    meio.appendChild(el("p", "texto", x.tipo === "Formas" ? x.texto.split(",")[0] : x.texto));
    if (x.dica) meio.appendChild(el("p", "dica", x.dica));
    const estado = el("p", "estado");
    meio.appendChild(estado);
    const nota = el("textarea", "nota");
    nota.rows = 2;
    nota.placeholder = "O que deve mudar?";
    nota.setAttribute("aria-label", "O que deve mudar em " + x.texto);
    const sim = botao("Aprovar", () => {
      Voz.rever(x, Voz.estadoDe(x).estado === "ok" ? null : "ok");
      pintar();
    });
    const nao = botao("Precisa de mudar", () => {
      Voz.rever(x, "mudar", nota.value);
      pintar();
      nota.focus();
    });
    nota.addEventListener("input", () => Voz.rever(x, "mudar", nota.value));
    const acoes = el("div", "acoes");
    acoes.append(sim, nao);
    r.append(desenho, meio, acoes, nota);
    function pintar() {
      const e = Voz.estadoDe(x);
      r.classList.toggle("ok", e.estado === "ok");
      r.classList.toggle("mudar", e.estado === "mudar");
      estado.textContent = NOME_ESTADO[e.estado];
      sim.textContent = e.estado === "ok" ? "Retirar aprovação" : "Aprovar";
      nao.hidden = e.estado === "mudar";
      nota.hidden = e.estado !== "mudar";
      if (document.activeElement !== nota) nota.value = e.nota;
      contar();
    }
    pintar();
    return r;
  }

  function listarValidar() {
    const caixa = $("lista-validar");
    caixa.innerHTML = "";
    ["Formas", "Letras", "Ditongos", "Sílabas", "Palavras", "Frases"].forEach((tipo) => {
      const lista = pecas().filter((x) => x.tipo === tipo);
      if (!lista.length) return;
      const topo = el("div", "grupo");
      topo.appendChild(el("h2", "", tipo === "Formas" ? "Formas manuscritas (o ponto verde é onde se começa)" : tipo));
      caixa.appendChild(topo);
      lista.forEach((x) => caixa.appendChild(linhaValidar(x)));
    });
  }

  // ---------- 2. Gravar ----------
  let atual = 0;
  let gravador = null;
  let ensaioWav = null; // gravação feita e ainda por aceitar
  let ensaioUrl = null;
  let ensaioBruto = null; // a mesma gravação sem tratamento, para comparar com e sem estúdio
  const ouvinte = new Audio();
  const LIMITE_MS = 10000;

  const fala = () => T.falas[atual];
  const dizer = (t) => { $("cab-estado").textContent = t; };

  function largarEnsaio() {
    ouvinte.pause();
    if (ensaioUrl) URL.revokeObjectURL(ensaioUrl);
    ensaioWav = ensaioUrl = ensaioBruto = null;
  }

  function mostrarCabine(mensagem) {
    largarEnsaio();
    const f = fala();
    $("cab-conta").textContent = f.tipo + " · " + (atual + 1) + " de " + T.falas.length;
    $("cab-desenho").textContent = f.desenho || "";
    $("cab-texto").textContent = f.texto;
    $("cab-dica").textContent = f.dica;
    $("cab-nasal").hidden = !f.nasal;
    $("cab-nasal").firstElementChild.textContent = f.nasal || "";
    dizer(mensagem || (Voz.endereco(f) ? "Já está gravada. Podes ouvir ou gravar outra vez." : ""));
    botoes();
    listarGravar();
    contar();
  }

  function botoes() {
    $("cab-gravar").textContent = gravador ? "Parar" : ensaioWav ? "Repetir" : "Gravar";
    $("cab-gravar").classList.toggle("a-gravar", !!gravador);
    $("cab-ouvir").disabled = !!gravador || !(ensaioWav || Voz.endereco(fala()));
    $("cab-aceitar").disabled = !!gravador || !ensaioWav;
    $("cab-antes").disabled = !!gravador;
    $("cab-depois").disabled = !!gravador;
  }

  function listarGravar() {
    const caixa = $("lista-gravar");
    caixa.innerHTML = "";
    T.falas.forEach((f, i) => {
      const tem = Voz.endereco(f);
      const r = el("div", "peca" + (tem ? " ok" : ""));
      const meio = el("div");
      meio.append(el("p", "texto", f.texto), el("p", "estado", tem ? "Gravada" : "Por gravar"));
      const acoes = el("div", "acoes");
      if (tem) acoes.appendChild(botao("Ouvir", () => ouvir(Voz.endereco(f))));
      const ir = botao(tem ? "Gravar outra vez" : "Gravar esta", () => {
        if (gravador) return;
        atual = i;
        mostrarCabine();
        $("cabine").scrollIntoView({ block: "center" });
      });
      acoes.appendChild(ir);
      r.append(el("div", "desenho", f.desenho || ""), meio, acoes);
      caixa.appendChild(r);
    });
  }

  function ouvir(url) {
    ouvinte.src = url;
    ouvinte.play().catch(() => dizer("Não consegui tocar o som."));
  }

  async function comecarGravacao() {
    largarEnsaio();
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      dizer("Este browser não deixa gravar aqui. Abre a página em https ou em localhost, no Chrome ou no Edge.");
      return;
    }
    let fluxo;
    try {
      fluxo = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: false } });
    } catch (err) {
      dizer(err.name === "NotAllowedError"
        ? "O microfone está bloqueado. Carrega no cadeado junto ao endereço e permite o microfone."
        : "Não encontrei um microfone (" + err.name + ").");
      return;
    }
    const pedacos = [];
    const mr = new MediaRecorder(fluxo);
    const ctx = new AudioContext();
    const olho = ctx.createAnalyser();
    olho.fftSize = 1024;
    ctx.createMediaStreamSource(fluxo).connect(olho);
    const dados = new Float32Array(olho.fftSize);
    const g = { mr, cancelada: false };
    g.relogio = setInterval(() => {
      olho.getFloatTimeDomainData(dados);
      let pico = 0;
      for (const v of dados) pico = Math.max(pico, Math.abs(v));
      $("cab-nivel").style.transform = "scaleX(" + Math.min(1, pico * 1.4) + ")";
    }, 50);
    g.limite = setTimeout(() => pararGravacao(), LIMITE_MS);
    mr.ondataavailable = (e) => { if (e.data.size) pedacos.push(e.data); };
    mr.onstop = async () => {
      clearInterval(g.relogio);
      clearTimeout(g.limite);
      clearTimeout(g.espera);
      $("cab-nivel").style.transform = "scaleX(0)";
      fluxo.getTracks().forEach((t) => t.stop());
      gravador = null;
      try {
        if (g.cancelada) return;
        const bruto = await ctx.decodeAudioData(await new Blob(pedacos, { type: mr.mimeType }).arrayBuffer());
        ensaioBruto = await tratar(bruto);
        await preparar();
      } catch (err) {
        dizer("Não consegui tratar o som (" + err.message + "). Tenta outra vez.");
      } finally {
        ctx.close();
        botoes();
      }
    };
    gravador = g;
    mr.start();
    // Um instante sem falar, para o filtro conhecer o ruído da sala.
    dizer("Silêncio…");
    g.espera = setTimeout(() => dizer("Fala agora. No fim, carrega em Parar."), 900);
    botoes();
  }

  // Trata a gravação que está por aceitar, com ou sem som de estúdio, e toca-a.
  async function preparar() {
    ouvinte.pause();
    if (ensaioUrl) URL.revokeObjectURL(ensaioUrl);
    ensaioWav = ensaioUrl = null;
    const bruto = ensaioBruto;
    const estudio = $("cab-estudio").checked;
    const limpo = Limpar.ruido(bruto);
    const som = estudio ? await Limpar.voz(limpo.som, HZ) : bruto;
    // Entretanto mudou de fala ou de opção: já não interessa.
    if (bruto !== ensaioBruto || estudio !== $("cab-estudio").checked) return;
    ensaioWav = aparar(som, estudio);
    if (!ensaioWav) {
      ensaioBruto = null;
      dizer("Não ouvi nada. Aproxima-te do microfone e tenta outra vez.");
      return;
    }
    ensaioUrl = URL.createObjectURL(ensaioWav);
    dizer(limpo.limpeza < 17
      ? "Há muito ruído na sala. Ouve bem: se a voz não estiver clara, aproxima-te do microfone e repete."
      : "Ouve com atenção. Se a dicção estiver clara, aceita.");
    ouvir(ensaioUrl);
  }

  function pararGravacao(cancelar) {
    if (!gravador) return;
    const g = gravador;
    if (cancelar) g.cancelada = true;
    const parar = () => { if (g.mr.state !== "inactive") g.mr.stop(); };
    if (cancelar) return parar();
    // Grava ainda um bocadinho: quem lê carrega em Parar com a última sílaba a acabar.
    if (!g.aParar) g.aParar = setTimeout(parar, 400);
  }

  // Passa a mono a 24 kHz e tira o ronco grave.
  const HZ = 24000;
  async function tratar(som) {
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(som.duration * HZ)), HZ);
    const fonte = off.createBufferSource();
    fonte.buffer = som;
    const grave = off.createBiquadFilter(); // tira o ronco abaixo da voz
    grave.type = "highpass";
    grave.frequency.value = 70;
    fonte.connect(grave).connect(off.destination);
    fonte.start();
    return (await off.startRendering()).getChannelData(0);
  }

  // Corta o silêncio e os estalos das pontas e acerta o volume.

  function aparar(x, estudio) {
    const J = Math.round(HZ * 0.02);
    const forca = [];
    for (let i = 0; i + J <= x.length; i += J) {
      let s = 0;
      for (let k = i; k < i + J; k++) s += x[k] * x[k];
      forca.push(Math.sqrt(s / J));
    }
    const maximo = forca.reduce((a, b) => Math.max(a, b), 0);
    if (maximo < 0.006) return null;
    const ordem = forca.slice().sort((a, b) => a - b);
    const ruido = ordem[Math.floor(ordem.length * 0.1)];
    const corte = Math.min(maximo * 0.3, Math.max(maximo * 0.04, ruido * 2.5));
    const [a, b] = Limpar.pontas(forca.map((v) => v > corte));
    // Folga maior no fim: as últimas sílabas do português são fracas.
    const de = Math.max(0, a * J - Math.round(HZ * 0.08));
    const ate = Math.min(x.length, (b + 1) * J + Math.round(HZ * 0.2));
    const y = x.slice(de, ate);
    let pico = 0;
    for (const v of y) pico = Math.max(pico, Math.abs(v));
    let ganho = Math.min(12, 0.89 / pico);
    if (estudio) {
      // Todas as falas com a mesma força, medida só onde há voz.
      const voz = forca.slice(a, b + 1).filter((v) => v > corte);
      const media = Math.sqrt(voz.reduce((s, v) => s + v * v, 0) / voz.length);
      ganho = Math.min(ganho, 0.16 / media);
    }
    const rampa = Math.min(Math.round(HZ * 0.01), y.length >> 1);
    const descida = Math.min(Math.round(HZ * 0.09), y.length >> 1); // cabe na folga do fim
    for (let i = 0; i < y.length; i++) {
      const ponta = Math.min(1, i / rampa, (y.length - 1 - i) / descida);
      y[i] *= ganho * ponta;
    }
    return fazerWav(y);
  }

  function fazerWav(y) {
    const v = new DataView(new ArrayBuffer(44 + y.length * 2));
    const t = (pos, s) => { for (let i = 0; i < s.length; i++) v.setUint8(pos + i, s.charCodeAt(i)); };
    t(0, "RIFF");
    v.setUint32(4, 36 + y.length * 2, true);
    t(8, "WAVEfmt ");
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, HZ, true);
    v.setUint32(28, HZ * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    t(36, "data");
    v.setUint32(40, y.length * 2, true);
    for (let i = 0; i < y.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, y[i])) * 32767, true);
    return new Blob([v.buffer], { type: "audio/wav" });
  }

  $("cab-gravar").addEventListener("click", () => (gravador ? pararGravacao() : comecarGravacao()));
  $("cab-ouvir").addEventListener("click", () => ouvir(ensaioUrl || Voz.endereco(fala())));
  $("cab-estudio").addEventListener("change", async () => {
    if (!ensaioBruto || gravador) return;
    await preparar();
    botoes();
  });
  $("cab-aceitar").addEventListener("click", async () => {
    const f = fala();
    try {
      await Voz.guardar(f.id, f.texto, ensaioWav);
    } catch (err) {
      dizer("Não consegui guardar neste browser (" + err.message + "). Não feches a página.");
      return;
    }
    // Passa à próxima que ainda falta.
    const n = T.falas.length;
    let prox = -1;
    for (let k = 1; k < n && prox < 0; k++) if (!Voz.endereco(T.falas[(atual + k) % n])) prox = (atual + k) % n;
    if (prox >= 0) atual = prox;
    mostrarCabine(prox < 0 ? "Está tudo gravado. Passa ao passo 3." : "«" + f.texto + "» ficou guardada.");
  });
  const saltar = (d) => {
    atual = (atual + d + T.falas.length) % T.falas.length;
    mostrarCabine();
  };
  $("cab-antes").addEventListener("click", () => saltar(-1));
  $("cab-depois").addEventListener("click", () => saltar(1));

  // ---------- 3. Pôr no jogo ----------
  const base64 = (blob) => new Promise((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(r.result.split(",")[1]);
    r.onerror = () => erro(r.error);
    r.readAsDataURL(blob);
  });

  $("btn-exportar").addEventListener("click", async () => {
    const sai = { tipo: "gameFi-letras", versao: 1, em: new Date().toISOString(), revisao: {}, audios: {} };
    Conteudo.FORMAS.concat(Conteudo.FALAS).forEach((x) => {
      const r = Voz.revisao[x.id]; // inclui aprovações retiradas
      if (r && r.texto === x.texto) sai.revisao[x.id] = r;
    });
    for (const f of Conteudo.FALAS) {
      const g = Voz.locais.get(f.id);
      if (g && g.texto === f.texto) sai.audios[f.id] = { texto: g.texto, wav: await base64(g.wav) };
    }
    const a = el("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(sai)], { type: "application/json" }));
    a.download = "letras-vozes-" + sai.em.slice(0, 16).replace(/[:T]/g, "-") + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  });

  window.LetrasAdultos = { aparar, tratar, HZ }; // para testes

  if (Conta.rules().hasPin) {
    $("porta").hidden = false;
    $("pin").focus();
  } else entrar();
})();
