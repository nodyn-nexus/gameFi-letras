// Atualiza a app sozinha. No ecrã principal do iPhone não há botão de atualizar e a
// app reabre a página que ficou em memória. Ao abrir ou ao voltar à app, pergunta-se
// ao site qual é a versão publicada (shared/versao.json) e, se for outra, recarrega-se.
(() => {
  "use strict";

  const eu = document.currentScript.src;
  const minha = (eu.match(/[?&]v=(\d+)/) || [])[1];
  if (!minha || !window.fetch) return;
  let aVer = false;

  // Nunca a meio de uma etapa, nem com um nome ou um código a ser escrito.
  const aberto = (id) => { const e = document.getElementById(id); return !!e && !e.hidden; };
  const ocupado = () => aberto("scr-jogo") || aberto("scr-rules")
    || (aberto("scr-new") && [...document.querySelectorAll("#scr-new input")].some((i) => i.value));

  async function ver() {
    if (aVer || ocupado()) return;
    aVer = true;
    try {
      const r = await fetch(new URL("versao.json", eu) + "?t=" + Date.now(), { cache: "no-store" });
      const nova = String((await r.json()).versao);
      if (nova === minha) return;
      // Só recarrega quando a página nova já está mesmo no ar (evita ficar em ciclo).
      const pagina = await fetch(location.href.split("#")[0], { cache: "reload" });
      if ((await pagina.text()).includes("?v=" + nova) && !ocupado()) location.reload();
    } catch (e) {
      // Sem internet: joga-se com o que há.
    } finally {
      aVer = false;
    }
  }

  document.addEventListener("visibilitychange", () => { if (!document.hidden) ver(); });
  window.addEventListener("pageshow", ver);
})();
