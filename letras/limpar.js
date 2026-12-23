// Som de estúdio: tira o ruído de fundo de uma gravação e dá clareza à voz.
// Aprende como soa a sala nos momentos mais calados (a cabine pede um instante de silêncio
// antes da fala) e baixa, em cada frequência, só o que se parece com esse ruído.
(() => {
  const N = 512; // janela de 21 ms a 24 kHz
  const PASSO = N / 4;
  const CHAO = 0.05; // nunca apaga por completo: evita um som metálico
  const FORCA = 1.8; // conta o ruído um pouco acima do medido

  const JANELA = Float64Array.from({ length: N }, (_, i) => Math.sqrt(0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)));

  function fft(re, im, inversa) {
    for (let i = 1, j = 0; i < N; i++) {
      let bit = N >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]];
        [im[i], im[j]] = [im[j], im[i]];
      }
    }
    for (let t = 2; t <= N; t <<= 1) {
      const a = ((inversa ? 2 : -2) * Math.PI) / t;
      for (let k = 0; k < t / 2; k++) {
        const c = Math.cos(a * k);
        const s = Math.sin(a * k);
        for (let i = k; i < N; i += t) {
          const m = i + t / 2;
          const r = re[m] * c - im[m] * s;
          const q = re[m] * s + im[m] * c;
          re[m] = re[i] - r;
          im[m] = im[i] - q;
          re[i] += r;
          im[i] += q;
        }
      }
    }
  }

  // x: amostras. Devolve { som, limpeza }, com limpeza = distância entre voz e ruído, em dB.
  function ruido(x) {
    const M = N / 2 + 1;
    const cheio = new Float64Array(x.length + 2 * N);
    cheio.set(x, N);
    const quadros = [];
    for (let p = 0; p + N <= cheio.length; p += PASSO) {
      const re = new Float64Array(N);
      const im = new Float64Array(N);
      for (let i = 0; i < N; i++) re[i] = cheio[p + i] * JANELA[i];
      fft(re, im, false);
      const pot = new Float64Array(M);
      let total = 0;
      for (let k = 0; k < M; k++) {
        pot[k] = re[k] * re[k] + im[k] * im[k];
        total += pot[k];
      }
      quadros.push({ p, re, im, pot, total, dentro: p >= N && p + N <= N + x.length });
    }
    // O ruído é a média dos quadros mais calados. O silêncio digital não conta.
    const vivos = quadros.filter((q) => q.dentro && q.total > 1e-7).sort((a, b) => a.total - b.total);
    if (vivos.length < 20) return { som: Float32Array.from(x), limpeza: Infinity };
    const calados = vivos.slice(0, Math.max(10, Math.floor(vivos.length * 0.15)));
    const fundo = new Float64Array(M);
    calados.forEach((q) => { for (let k = 0; k < M; k++) fundo[k] += (FORCA * q.pot[k]) / calados.length; });
    const nivel = (q) => q.reduce((a, b) => a + b.total, 0) / q.length;
    const altos = vivos.slice(-Math.max(5, Math.floor(vivos.length * 0.1)));
    const limpeza = 10 * Math.log10(nivel(altos) / nivel(calados));

    const sai = new Float64Array(cheio.length);
    let antes = new Float64Array(M); // o que ficou no quadro anterior, em relação ao ruído
    quadros.forEach((q) => {
      const g = new Float64Array(M);
      const agora = new Float64Array(M);
      for (let k = 0; k < M; k++) {
        const medido = q.pot[k] / (fundo[k] + 1e-12);
        const voz = 0.94 * antes[k] + 0.06 * Math.max(0, medido - 1);
        g[k] = Math.max(CHAO, voz / (1 + voz));
        agora[k] = g[k] * g[k] * medido;
      }
      antes = agora;
      for (let k = 0; k < M; k++) {
        // Alisa entre frequências vizinhas, para não ficar a borbulhar.
        const v = (g[Math.max(0, k - 1)] + 2 * g[k] + g[Math.min(M - 1, k + 1)]) / 4;
        q.re[k] *= v;
        q.im[k] *= v;
        if (k > 0 && k < M - 1) {
          q.re[N - k] *= v;
          q.im[N - k] *= v;
        }
      }
      fft(q.re, q.im, true);
      for (let i = 0; i < N; i++) sai[q.p + i] += (q.re[i] / N) * JANELA[i] * 0.5;
    });
    return { som: Float32Array.from(sai.subarray(N, N + x.length)), limpeza };
  }

  // Tira estalos curtos e isolados nas pontas (o clique no botão).
  // ativos: um booleano por bocado de 20 ms. Devolve [primeiro, último] ou null.
  function pontas(ativos) {
    const grupos = [];
    ativos.forEach((v, i) => {
      if (!v) return;
      const u = grupos[grupos.length - 1];
      if (u && i - u[1] <= 12) { // pausa até 240 ms: ainda é a mesma fala
        u[1] = i;
        u[2] += 1;
      } else grupos.push([i, i, 1]);
    });
    const estalo = (g) => g[2] <= 4;
    while (grupos.length > 1 && estalo(grupos[0])) grupos.shift();
    while (grupos.length > 1 && estalo(grupos[grupos.length - 1])) grupos.pop();
    return grupos.length ? [grupos[0][0], grupos[grupos.length - 1][1]] : null;
  }

  // Acerta a voz como numa mesa de estúdio. Sem eco, que estraga a dicção.
  async function voz(x, hz) {
    let pico = 1e-6;
    for (const v of x) pico = Math.max(pico, Math.abs(v));
    const off = new OfflineAudioContext(1, x.length, hz);
    const som = off.createBuffer(1, x.length, hz);
    som.copyToChannel(x, 0);
    const fonte = off.createBufferSource();
    fonte.buffer = som;
    const entrada = off.createGain(); // o compressor precisa sempre do mesmo volume
    entrada.gain.value = 0.7 / pico;
    const filtro = (type, frequency, gain, Q) => {
      const f = off.createBiquadFilter();
      f.type = type;
      f.frequency.value = frequency;
      f.gain.value = gain;
      f.Q.value = Q;
      return f;
    };
    const mesa = off.createDynamicsCompressor(); // aproxima as sílabas fracas das fortes
    mesa.threshold.value = -22;
    mesa.knee.value = 12;
    mesa.ratio.value = 2.5;
    mesa.attack.value = 0.005;
    mesa.release.value = 0.12;
    [
      entrada,
      filtro("peaking", 280, -2.5, 1), // som de caixa
      filtro("peaking", 3400, 3, 0.9), // clareza das consoantes
      filtro("highshelf", 7500, 2, 0.7), // brilho
      mesa,
      off.destination,
    ].reduce((a, b) => a.connect(b), fonte);
    fonte.start();
    return (await off.startRendering()).getChannelData(0);
  }

  window.Limpar = { ruido, voz, pontas };
})();
