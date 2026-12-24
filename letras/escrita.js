// Escrita manuscrita com caneta ou dedo.
// Cada letra tem um ou mais traços, na ordem e na direção em que se escrevem.
// Coordenadas numa folha com 400 de altura; as letras sozinhas têm 400 de largura.
// As que sobem ou descem mais (p, t, l) têm "caixa": [topo, altura].
(() => {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const LINHAS_MIN = [130, 300]; // linha de cima e linha de baixo
  const LINHAS_MAI = [222, 330];

  const FORMAS = {
    i: { linhas: LINHAS_MIN, tracos: ["M118 300 C165 288 196 220 205 130 L205 250 C205 306 252 312 288 252", { ponto: [205, 72] }] },
    u: { linhas: LINHAS_MIN, tracos: ["M62 300 C104 288 130 220 138 130 L138 240 C138 318 226 318 238 232 L238 130 L238 250 C238 306 284 312 322 252"] },
    o: { linhas: LINHAS_MIN, tracos: ["M206 131 C150 122 112 165 112 218 C112 270 142 300 182 300 C226 300 252 262 252 212 C252 160 226 131 198 131 C188 172 250 186 318 150"] },
    a: { linhas: LINHAS_MIN, tracos: ["M228 150 C190 112 112 132 108 222 C106 290 150 312 186 288 C216 268 230 210 232 132 L232 250 C232 306 278 312 314 256"] },
    e: { linhas: LINHAS_MIN, tracos: ["M92 300 C168 286 236 232 236 176 C236 120 176 112 164 186 C152 262 176 300 216 300 C254 300 280 276 296 244"] },
    A: { linhas: LINHAS_MAI, tracos: ["M104 288 C92 336 146 346 158 286 C172 214 184 140 198 88 C206 58 220 58 228 88 C244 144 254 224 262 284 C270 342 318 338 320 302 C320 282 302 278 296 292", "M150 214 C184 236 232 232 276 204"] },
    E: { linhas: LINHAS_MAI, tracos: ["M150 74 C118 108 146 142 190 132 C240 120 268 82 240 66 C204 50 158 116 162 164 C166 206 214 206 216 188 C216 174 184 182 164 206 C116 262 134 330 194 330 C252 330 268 276 236 256 C210 242 188 262 200 286"] },
    I: { linhas: LINHAS_MAI, tracos: ["M146 112 C142 66 184 58 204 74 C216 84 232 82 238 70 L238 256 C238 328 196 338 170 326 C138 308 146 262 184 262"] },
    O: { linhas: LINHAS_MAI, tracos: ["M206 62 C140 62 112 134 112 198 C112 276 146 330 200 330 C258 330 288 268 288 196 C288 124 258 62 214 62 C182 62 166 96 174 132"] },
    U: { linhas: LINHAS_MAI, tracos: ["M98 118 C88 62 150 48 154 106 L154 244 C154 356 262 356 268 238 L268 62 L268 268 C268 336 314 342 324 308 C328 288 308 282 302 296"] },
    p: { linhas: LINHAS_MIN, caixa: [20, 480], tracos: ["M92 300 C136 276 168 180 176 50 L176 470 L176 232 C186 168 214 130 240 130 C276 130 258 200 254 246 C250 308 294 312 328 256"] },
    t: { linhas: LINHAS_MIN, caixa: [-80, 440], tracos: ["M118 300 C162 270 198 120 206 -40 L206 246 C206 306 252 312 288 252", "M152 56 L264 56"] },
    l: { linhas: LINHAS_MIN, caixa: [-150, 510], tracos: ["M106 300 C186 250 258 70 256 -46 C254 -124 206 -122 196 -40 C186 50 184 150 184 236 C184 308 236 318 280 252"] },
    P: { linhas: LINHAS_MAI, tracos: ["M206 91 C210 150 224 210 218 268 C212 330 150 352 139 302", "M158 176 C116 160 118 62 210 60 C310 58 320 190 226 184"] },
    T: { linhas: LINHAS_MAI, tracos: ["M208 74 C206 130 214 200 206 268 C200 340 140 346 132 296", "M152 168 C104 160 112 70 166 70 C214 70 246 84 296 62"] },
    L: { linhas: LINHAS_MAI, tracos: ["M124 128 C120 176 262 180 264 100 C266 48 204 48 196 112 C190 170 222 240 190 296 C172 332 124 342 126 314 C130 286 176 310 214 326 C262 344 304 316 298 276 C292 234 236 232 232 264"] },
  };

  // ---------- Ditongos e sílabas em letra ligada ----------
  // Junta duas minúsculas num só gesto, como no livro: a saída da primeira entra na
  // subida da segunda. O ponto do i e o til fazem-se no fim. Antes do "o" levanta-se a caneta.
  const TIL = [[120, 98], [134, 64, 158, 62, 176, 78], [194, 94, 216, 92, 232, 62]];

  // "M x y C a b c d e f L x y" -> [[x, y], [6 números], ...]
  function ler(d) {
    const p = [];
    d.match(/[MCL][^MCL]*/g).forEach((t) => {
      const n = t.slice(1).trim().split(/[ ,]+/).map(Number);
      if (t[0] === "M") p.push(n);
      else if (t[0] === "L") {
        const a = p[p.length - 1].slice(-2);
        p.push([a[0], a[1], n[0], n[1], n[0], n[1]]);
      } else for (let i = 0; i < n.length; i += 6) p.push(n.slice(i, i + 6));
    });
    return p;
  }
  const escrever = (p) => p.map((n, i) => (i ? "C" : "M") + n.map((v) => +v.toFixed(1)).join(" ")).join(" ");
  const desviar = (p, dx) => p.map((n) => n.map((v, i) => (i % 2 ? v : v + dx)));

  // Corta a subida inicial à altura y e fica com o resto.
  function entrarEm(p, y) {
    const [a, c] = [p[0], p[1]];
    const pts = [a, c.slice(0, 2), c.slice(2, 4), c.slice(4, 6)];
    const meio = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
    const cortar = (t) => {
      const [q0, q1, q2] = [0, 1, 2].map((i) => meio(pts[i], pts[i + 1], t));
      const [r0, r1] = [meio(q0, q1, t), meio(q1, q2, t)];
      return { s: meio(r0, r1, t), r1, q2 };
    };
    let de = 0;
    let ate = 1;
    for (let i = 0; i < 30; i++) {
      const t = (de + ate) / 2;
      if (cortar(t).s[1] > y) de = t;
      else ate = t;
    }
    const k = cortar(de);
    return [k.s, [...k.r1, ...k.q2, ...pts[3]]].concat(p.slice(2));
  }

  function compor(texto) {
    const letras = Array.from(texto.normalize("NFD")).filter((c) => c !== "\u0303");
    const til = /\u0303/.test(texto.normalize("NFD")); // o til está sempre na primeira letra
    const [a, b] = letras;
    const corpo = ler(FORMAS[a].tracos[0]);
    // Antes do "e", a saída do "o" desce para entrar na laçada.
    if (a === "o" && b === "e") corpo[corpo.length - 1] = [192, 166, 262, 226, 338, 206];
    const fim = corpo[corpo.length - 1].slice(-2);
    const segunda = ler(FORMAS[b].tracos[0]);
    const tracos = [];
    let dx;
    if (b === "o" || b === "a") {
      dx = fim[0] - (b === "o" ? 112 : 106);
      tracos.push(corpo, desviar(segunda, dx));
    } else {
      const resto = entrarEm(segunda, fim[1]);
      dx = fim[0] - resto[0][0];
      tracos.push(corpo.concat(desviar(resto, dx).slice(1)));
    }
    if (til) tracos.push(desviar(TIL, a === "o" ? 6 : -2));
    // O traço do t faz-se depois de escrita a sílaba.
    FORMAS[a].tracos.slice(1).forEach((t) => { if (!t.ponto) tracos.push(ler(t)); });
    const pontos = [];
    if (a === "i") pontos.push(FORMAS.i.tracos[1].ponto[0]);
    if (b === "i") pontos.push(FORMAS.i.tracos[1].ponto[0] + dx);
    // Centra na folha, com a mesma margem dos dois lados.
    const xs = tracos.flatMap((p) => p.flatMap((n) => n.filter((_, i) => i % 2 === 0)));
    const margem = 58;
    const puxa = margem - Math.min(...xs);
    return {
      linhas: LINHAS_MIN,
      caixa: FORMAS[a].caixa,
      largura: Math.round(Math.max(...xs) + puxa + margem),
      tracos: tracos.map((p) => escrever(desviar(p, puxa))).concat(pontos.map((x) => ({ ponto: [x + puxa, 72] }))),
    };
  }

  const compostas = {};
  function formaDe(texto) {
    if (FORMAS[texto]) return FORMAS[texto];
    if (!compostas[texto]) compostas[texto] = compor(texto);
    return compostas[texto];
  }
  const larguraDe = (forma) => forma.largura || 400;
  const caixaDe = (forma) => forma.caixa || [0, 400];
  const vista = (forma) => "0 " + caixaDe(forma)[0] + " " + larguraDe(forma) + " " + caixaDe(forma)[1];

  function svg(tag, attrs, pai) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
    if (pai) pai.appendChild(e);
    return e;
  }

  // Transforma um traço numa lista de pontos separados por ~PASSO unidades.
  const PASSO = 6;
  const cache = {};
  function pontos(traco) {
    if (traco.ponto) return [traco.ponto];
    if (cache[traco]) return cache[traco];
    const p = svg("path", { d: traco });
    const total = p.getTotalLength();
    const n = Math.round(total / PASSO);
    const lista = [];
    for (let i = 0; i <= n; i++) {
      const q = p.getPointAtLength((total * i) / n);
      lista.push([q.x, q.y]);
    }
    cache[traco] = lista;
    return lista;
  }

  function desenharLinhas(s, forma) {
    forma.linhas.forEach((y, i) => svg("line", { x1: 0, x2: larguraDe(forma), y1: y, y2: y, class: i ? "linha base" : "linha" }, s));
  }

  // Letra parada (para mostrar, escolher ou aprovar).
  function mostrar(letra, opcoes) {
    const o = opcoes || {};
    const forma = formaDe(letra);
    const s = svg("svg", { viewBox: vista(forma), class: "manuscrita", "aria-hidden": "true" });
    if (o.linhas) desenharLinhas(s, forma);
    forma.tracos.forEach((t) => {
      if (t.ponto) svg("circle", { cx: t.ponto[0], cy: t.ponto[1], r: 11, class: "tinta-ponto" }, s);
      else svg("path", { d: t, class: "tinta" }, s);
    });
    if (o.inicio) {
      const p = pontos(forma.tracos[0])[0];
      svg("circle", { cx: p[0], cy: p[1], r: 13, class: "inicio" }, s);
    }
    return s;
  }

  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  // Segue um traço: só avança pela ordem certa e perto do caminho.
  class Seguidor {
    constructor(traco, folga) {
      this.alvo = pontos(traco);
      this.eponto = !!traco.ponto;
      this.folga = folga;
      this.janela = Math.round(folga / 3.4); // quantos pontos à frente se aceitam
      this.i = 0;
      this.andado = 0;
      this.fora = 0;
      this.ultimo = null;
      this.comecou = false;
    }

    // Onde a caneta deve pousar agora: no início ou onde ficou.
    get espera() {
      return this.alvo[Math.min(this.i, this.alvo.length - 1)];
    }

    pousar(p) {
      if (dist(p, this.espera) > this.folga * (this.eponto ? 1.6 : 1.3)) return false;
      this.comecou = true;
      this.ultimo = p;
      if (this.eponto) this.i = 1;
      else this.passo(p);
      return true;
    }

    mover(p) {
      if (this.eponto) return;
      // Um gesto rápido traz poucos pontos: preenche o que falta pelo meio.
      const d = dist(p, this.ultimo);
      const n = Math.max(1, Math.ceil(d / 5));
      for (let k = 1; k <= n; k++) {
        const q = [this.ultimo[0] + ((p[0] - this.ultimo[0]) * k) / n, this.ultimo[1] + ((p[1] - this.ultimo[1]) * k) / n];
        this.andado += d / n;
        if (!this.passo(q)) this.fora += d / n;
      }
      this.ultimo = p;
    }

    // Procura só um pouco à frente, para não saltar partes nem aceitar o sentido contrário.
    passo(p) {
      let melhor = -1;
      let menor = this.folga;
      const fim = Math.min(this.alvo.length - 1, this.i + this.janela);
      for (let k = this.i; k <= fim; k++) {
        const d = dist(p, this.alvo[k]);
        if (d < menor) {
          menor = d;
          melhor = k;
        }
      }
      if (melhor >= 0) {
        this.i = Math.max(this.i, melhor);
        return true;
      }
      return false;
    }

    // Distância da caneta ao sítio onde devia ir. Não conta a tinta gasta: tremer não é erro.
    get longe() {
      return this.ultimo ? dist(this.ultimo, this.espera) : 0;
    }

    get acabou() {
      return this.eponto ? this.i === 1 : this.i >= this.alvo.length - 6;
    }

    get perdido() {
      const total = this.alvo.length * PASSO;
      if (this.eponto) return false;
      // Afastar-se do caminho é ir para o lado errado: avisa logo, não espera pelo fim.
      return this.longe > this.folga * (this.acabou ? 3 : 2) || this.fora > total * 0.35 || this.andado > total * 2.2;
    }
  }

  // Folha onde a criança escreve. modo: "guia" (com caminho) ou "livre" (só linhas e ponto verde).
  // avisos: { inicioErrado(), falhou(), acabou() }
  class Folha {
    constructor(caixa, letra, modo, avisos) {
      this.letra = letra;
      this.forma = formaDe(letra);
      this.modo = modo;
      this.avisos = avisos || {};
      this.ativo = false;
      this.id = null;
      this.temCaneta = false;
      caixa.innerHTML = "";
      caixa.style.setProperty("--razao", larguraDe(this.forma) / caixaDe(this.forma)[1]);
      this.s = svg("svg", { viewBox: vista(this.forma), class: "folha " + modo, role: "img", "aria-label": "Escreve " + letra }, caixa);
      desenharLinhas(this.s, this.forma);
      this.gGuia = svg("g", { class: "guia" }, this.s);
      this.gTinta = svg("g", {}, this.s);
      this.gInicio = svg("circle", { r: 14, class: "inicio" }, this.s);
      if (modo === "guia") this.porGuia();
      this.s.addEventListener("pointerdown", (e) => this.baixo(e));
      this.s.addEventListener("pointermove", (e) => this.move(e));
      ["pointerup", "pointercancel"].forEach((n) => this.s.addEventListener(n, (e) => this.cima(e)));
      this.s.addEventListener("contextmenu", (e) => e.preventDefault());
      this.limpar();
    }

    porGuia() {
      this.gGuia.innerHTML = "";
      this.forma.tracos.forEach((t) => {
        if (t.ponto) svg("circle", { cx: t.ponto[0], cy: t.ponto[1], r: 13 }, this.gGuia);
        else {
          svg("path", { d: t, class: "leito" }, this.gGuia);
          svg("path", { d: t, class: "tracejado" }, this.gGuia);
        }
      });
    }

    limpar() {
      this.gTinta.innerHTML = "";
      this.n = 0;
      this.id = null;
      this.novoTraco();
    }

    novoTraco() {
      this.seg = new Seguidor(this.forma.tracos[this.n], this.modo === "guia" ? 32 : 40);
      this.porInicio();
    }

    porInicio() {
      const p = this.seg.espera;
      this.gInicio.setAttribute("cx", p[0]);
      this.gInicio.setAttribute("cy", p[1]);
      this.gInicio.style.display = "";
    }

    ponto(e) {
      const m = this.s.getScreenCTM().inverse();
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
      return [p.x, p.y];
    }

    baixo(e) {
      if (!this.ativo) return;
      e.preventDefault();
      // Quando há caneta, a mão pousada no ecrã não escreve.
      if (e.pointerType === "pen") {
        if (this.id !== null && !this.temCaneta) this.largar();
        this.temCaneta = true;
      } else if (this.temCaneta && e.pointerType === "touch") return;
      if (this.id !== null || e.button > 0) return;
      const p = this.ponto(e);
      if (!this.seg.pousar(p)) {
        this.gInicio.classList.remove("chama");
        void this.gInicio.getBoundingClientRect();
        this.gInicio.classList.add("chama");
        if (this.avisos.inicioErrado) this.avisos.inicioErrado();
        return;
      }
      this.id = e.pointerId;
      try {
        this.s.setPointerCapture(e.pointerId);
      } catch (err) { /* evento simulado */ }
      this.gInicio.style.display = "none";
      this.risco = p[0].toFixed(1) + "," + p[1].toFixed(1);
      this.tinta = svg("polyline", { points: this.risco + " " + this.risco, class: "tinta" }, this.gTinta);
      this.ver();
    }

    move(e) {
      if (e.pointerId !== this.id) return;
      const lista = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (lista.length ? lista : [e]).forEach((x) => {
        const p = this.ponto(x);
        this.seg.mover(p);
        this.risco += " " + p[0].toFixed(1) + "," + p[1].toFixed(1);
      });
      this.tinta.setAttribute("points", this.risco);
      this.ver();
    }

    cima(e) {
      if (e.pointerId !== this.id) return;
      this.id = null;
      if (this.seg.acabou) return this.fechar();
      // Largou já fora do caminho: também é erro, mesmo que o risco seja curto.
      if (this.seg.longe > this.seg.folga * 1.3) return this.errar();
      // Levantou a caneta a meio: pode continuar de onde ficou.
      this.porInicio();
    }

    largar() {
      this.id = null;
      if (this.tinta) this.tinta.remove();
      this.novoTraco();
    }

    ver() {
      if (this.seg.perdido) this.errar();
    }

    errar() {
      this.id = null;
      this.ativo = false;
      this.gInicio.style.display = "none";
      this.tinta.classList.add("errado");
      if (this.avisos.falhou) this.avisos.falhou();
    }

    fechar() {
      this.n += 1;
      if (this.n < this.forma.tracos.length) return this.novoTraco();
      this.ativo = false;
      this.gInicio.style.display = "none";
      this.s.classList.add("feita");
      if (this.avisos.acabou) this.avisos.acabou();
    }

    // Mostra a letra a ser escrita, à velocidade de quem ensina.
    async demonstrar() {
      this.ativo = false;
      this.gInicio.style.display = "none";
      const g = svg("g", { class: "demo" }, this.s);
      const bico = svg("circle", { r: 12, class: "bico" }, g);
      for (const t of this.forma.tracos) {
        const lista = pontos(t);
        const linha = svg("polyline", { class: "tinta" }, g);
        let texto = "";
        const inicio = performance.now();
        const dura = t.ponto ? 350 : lista.length * 26;
        await new Promise((ok) => {
          let feito = 0;
          const relogio = setInterval(() => {
            const f = Math.min(1, (performance.now() - inicio) / dura);
            const ate = Math.max(1, Math.round(f * lista.length));
            for (; feito < ate; feito++) texto += lista[feito][0].toFixed(1) + "," + lista[feito][1].toFixed(1) + " ";
            linha.setAttribute("points", t.ponto ? texto + texto : texto);
            const p = lista[Math.min(ate, lista.length) - 1];
            bico.setAttribute("cx", p[0]);
            bico.setAttribute("cy", p[1]);
            if (f >= 1 || !this.s.isConnected) {
              clearInterval(relogio);
              ok();
            }
          }, 16);
        });
        if (t.ponto) linha.classList.add("grosso");
      }
      bico.remove();
      await new Promise((r) => setTimeout(r, 700));
      g.remove();
      this.porInicio();
    }
  }

  window.Escrita = { FORMAS, formaDe, Folha, Seguidor, mostrar, pontos };
})();
