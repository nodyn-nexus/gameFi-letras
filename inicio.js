// Ecrã inicial: escolher (ou criar) o jogador e depois o jogo.
(() => {
  "use strict";

  const Conta = window.Conta;
  const $ = (id) => document.getElementById(id);
  const screens = { players: $("scr-players"), new: $("scr-new"), games: $("scr-games"), rules: $("scr-rules") };
  let managing = false;
  let pickAge = null;
  let pickAva = null;
  let avaGroup = 0;

  // Quem veio das Letras sem jogador volta para lá depois de o escolher.
  const volta = (location.hash.match(/^#letras=([a-z]+)$/) || [])[1];
  function entrar() {
    if (volta) {
      location.replace("letras/index.html?t=" + volta);
      return;
    }
    renderGames();
    show("games");
  }

  function show(name) {
    Object.keys(screens).forEach((k) => { screens[k].hidden = k !== name; });
    window.scrollTo(0, 0);
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------- Quem vai jogar? ----------
  function renderPlayers() {
    const grid = $("player-grid");
    grid.innerHTML = "";
    Conta.players().forEach((p, i) => {
      const b = el("button", "player");
      b.type = "button";
      b.style.animationDelay = i * 0.05 + "s";
      b.appendChild(el("span", "ava", Conta.avatar(p)));
      b.appendChild(el("span", "name", p.name));
      b.appendChild(el("span", "meta", (p.age ? p.age + " anos · " : "") + "⭐ " + Conta.stars(p)));
      if (managing) {
        const del = el("span", "del", "✕");
        del.setAttribute("role", "button");
        del.setAttribute("aria-label", "Apagar " + p.name);
        b.appendChild(del);
      }
      b.addEventListener("click", () => {
        if (managing) {
          if (window.confirm("Apagar o jogador " + p.name + "? Perde as estrelas, as cartas e o recorde. Não dá para desfazer.")) {
            Conta.remove(p.id);
            renderPlayers();
          }
          return;
        }
        Conta.select(p.id);
        entrar();
      });
      grid.appendChild(b);
    });
    const add = el("button", "player add");
    add.type = "button";
    add.appendChild(el("span", "ava", "+"));
    add.appendChild(el("span", "name", "Novo"));
    add.appendChild(el("span", "meta", "jogador"));
    add.addEventListener("click", openNew);
    grid.appendChild(add);
    $("btn-manage").hidden = Conta.players().length === 0;
    $("btn-manage").textContent = managing ? "Pronto" : "Gerir jogadores";
    $("btn-rules").hidden = !managing && Conta.players().length > 0;
  }

  // ---------- Novo jogador ----------
  function openNew() {
    managing = false;
    pickAge = null;
    avaGroup = 0;
    const first = Conta.AVATAR_GROUPS[0].list;
    pickAva = first[Conta.players().length % first.length];
    $("new-name").value = "";
    $("new-error").hidden = true;
    renderPickers();
    show("new");
  }

  function renderPickers() {
    const ages = $("age-grid");
    ages.innerHTML = "";
    for (let a = Conta.AGE_MIN; a <= Conta.AGE_MAX; a++) {
      const b = el("button", a === pickAge ? "on" : "", String(a));
      b.type = "button";
      b.addEventListener("click", () => { pickAge = a; renderPickers(); });
      ages.appendChild(b);
    }
    // Separadores: Animais, Monstrinhos e Princesas.
    const tabs = $("ava-tabs");
    tabs.innerHTML = "";
    Conta.AVATAR_GROUPS.forEach((g, i) => {
      const b = el("button", i === avaGroup ? "on" : "", g.list[0] + " " + g.name);
      b.type = "button";
      b.addEventListener("click", () => { avaGroup = i; renderPickers(); });
      tabs.appendChild(b);
    });
    const avas = $("ava-grid");
    avas.innerHTML = "";
    Conta.AVATAR_GROUPS[avaGroup].list.forEach((a) => {
      const b = el("button", a === pickAva ? "on" : "", a);
      b.type = "button";
      b.setAttribute("aria-label", Conta.AVATAR_GROUPS[avaGroup].name + " " + a);
      b.addEventListener("click", () => { pickAva = a; renderPickers(); });
      avas.appendChild(b);
    });
  }

  $("form-new").addEventListener("submit", (e) => {
    e.preventDefault();
    const res = Conta.create($("new-name").value, pickAge, pickAva);
    if (res.error) {
      $("new-error").textContent = res.error;
      $("new-error").hidden = false;
      return;
    }
    entrar();
  });

  $("btn-new-back").addEventListener("click", () => {
    renderPlayers();
    show("players");
  });

  $("btn-manage").addEventListener("click", () => {
    managing = !managing;
    renderPlayers();
  });

  // ---------- Escolher jogo ----------
  function renderGames() {
    const p = Conta.current();
    if (!p) return;
    const chipBox = $("me-chip");
    chipBox.innerHTML = "";
    chipBox.appendChild(Conta.chip(p));
    $("hello").textContent = "Olá, " + p.name + "!";
    const best = p.viali && p.viali.best ? p.viali.best : 0;
    const left = Conta.naveLeft(p);
    $("stat-viali").textContent = left === Infinity
      ? "🏆 Recorde " + best
      : left > 0
        ? "⏱ " + Math.ceil(left / 60) + " min de nave hoje"
        : "🔒 Mais " + Conta.templesToNext(p) + " templos no Plus";
    const letras = Object.values(p.letras || {}).flatMap((t) => Object.values(t));
    $("stat-letras").textContent = "⭐ " + letras.reduce((a, b) => a + b, 0) + "/66"; // 6 etapas de vogais + 12 de ditongos + 4 de consoantes
    $("stat-plus").textContent = "⭐ " + Conta.stars(p) + " · 🃏 " + Conta.cards(p) + "/16";
  }

  $("btn-switch").addEventListener("click", () => {
    renderPlayers();
    show("players");
  });

  // ---------- Regras da nave (para o adulto) ----------
  let pickTemples = 4;
  let pickMinutes = 15;

  function openRules() {
    $("gate-pin").value = "";
    $("gate-error").hidden = true;
    const hasPin = Conta.rules().hasPin;
    $("form-gate").hidden = !hasPin;
    $("form-rules").hidden = hasPin;
    if (!hasPin) fillRules();
    show("rules");
  }

  function fillRules() {
    const r = Conta.rules();
    pickTemples = r.temples;
    pickMinutes = r.minutes;
    $("rule-everywhere").checked = r.everywhere;
    $("rule-pin").value = "";
    $("rule-pin-label").textContent = r.hasPin ? "Mudar o código (deixa vazio para manter)" : "Criar código dos pais (4 números)";
    $("rules-error").hidden = true;
    $("rules-ok").hidden = true;
    renderPicks();
  }

  function renderPicks() {
    const row = (box, values, cur, set) => {
      box.innerHTML = "";
      values.forEach((v) => {
        const b = el("button", v === cur ? "on" : "", String(v));
        b.type = "button";
        b.addEventListener("click", () => { set(v); renderPicks(); });
        box.appendChild(b);
      });
    };
    row($("pick-temples"), [2, 3, 4, 5, 6, 8], pickTemples, (v) => { pickTemples = v; });
    row($("pick-minutes"), [5, 10, 15, 20, 30, 45], pickMinutes, (v) => { pickMinutes = v; });
  }

  $("btn-rules").addEventListener("click", openRules);
  $("btn-rules-back").addEventListener("click", () => {
    renderPlayers();
    show("players");
  });
  $("form-gate").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!Conta.checkPin($("gate-pin").value)) {
      $("gate-error").hidden = false;
      $("gate-pin").value = "";
      return;
    }
    $("form-gate").hidden = true;
    $("form-rules").hidden = false;
    fillRules();
  });
  $("form-rules").addEventListener("submit", (e) => {
    e.preventDefault();
    const pin = $("rule-pin").value.trim();
    const err = $("rules-error");
    if (!Conta.rules().hasPin && !/^\d{4}$/.test(pin)) {
      err.textContent = "Escolhe um código com 4 números.";
      err.hidden = false;
      return;
    }
    if (pin && !Conta.setPin(pin)) {
      err.textContent = "O código tem de ter 4 números.";
      err.hidden = false;
      return;
    }
    Conta.setRules({ temples: pickTemples, minutes: pickMinutes, everywhere: $("rule-everywhere").checked });
    err.hidden = true;
    $("rule-pin").value = "";
    $("rule-pin-label").textContent = "Mudar o código (deixa vazio para manter)";
    $("rules-ok").hidden = false;
  });

  // ---------- Arranque ----------
  if (location.hash === "#jogadores" || !Conta.current()) {
    renderPlayers();
    if (Conta.players().length === 0) openNew();
    else show("players");
  } else {
    renderGames();
    show("games");
  }
})();
