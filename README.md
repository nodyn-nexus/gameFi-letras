# gameFi Letras (fork do gameFi)

Fork local para reformular o jogo à volta da voz gravada, do conteúdo validado e da escrita
manuscrita com caneta. Tem três templos (`letras/`): **Vogais**, **Ditongos** e **Consoantes** (p, t, l e as suas sílabas). O Viali e o Plus ainda
são os do jogo original. Os jogadores guardam-se com outra chave (`gfl-conta`), por isso os
dois jogos não se misturam, mesmo no mesmo endereço.

## Preparar os templos (adulto)

1. `node tools/servidor.js` e abrir http://localhost:8770/letras/adultos.html (Chrome ou Edge).
2. Validar cada peça com o livro e gravar cada fala.
3. "Guardar ficheiro" e correr `node tools/importar-vozes.js <ficheiro>`.

Cada templo só abre às crianças com tudo o que é dele aprovado e gravado. "Experimentar em ensaio" mostra-o antes disso.
Mudar um texto em `letras/conteudo.js` anula a aprovação e a gravação dessa peça.
Mudar uma forma em `letras/escrita.js` obriga a subir a "versão" dela em `conteudo.js`.

- `letras/conteudo.js`: vogais, ditongos, consoantes, sílabas, palavras e frases (tudo o que se ouve). As palavras dos ditongos só usam vogais, p, t e l (exceto "mãe")
- `letras/voz.js`: gravações, aprovações e reprodução
- `letras/limpar.js`: som de estúdio (tira o ruído e dá clareza à voz), só ao gravar
- `letras/escrita.js`: formas manuscritas, folha e correção do traço
- `letras/game.js`: etapas e perguntas
- `shared/atualizar.js`: a app instalada vê se há versão nova ao abrir e recarrega-se

---

# gameFi (original)

Jogos para crianças, em português de Portugal. Abrem no browser (computador ou iPhone), sem instalar nada.

- **Viali** — nave espacial por níveis (`viali/`).
- **Plus** — números e letras, com cartas Komidex (`plus/`).

As cartas ganhas no Plus dão poderes à nave do Viali.

## Como abrir

Abre `index.html`: escolhe ou cria o jogador (nome, idade e animal) e depois o jogo.
No iPhone, abre o endereço no Safari e escolhe "Adicionar ao ecrã principal".

## Estrutura

```
index.html, inicio.css, inicio.js   ecrã inicial (jogadores e jogos)
shared/conta.js                     conta do jogador, partilhada pelos jogos
shared/base.css, shared/fx.js       estilos comuns e animações
viali/                              jogo da nave
plus/                               números (escola.js) e palavras (palavras.js)
tools/versao.js                     põe um número de versão novo nos ficheiros
```

Os jogadores e o progresso ficam guardados só no aparelho (localStorage).
Para apagar todos os jogadores em todos os aparelhos, sobe `DATA_VERSION` em `shared/conta.js`.

## Publicar uma atualização

Antes de enviar, corre `node tools/versao.js`: muda o número de versão dos ficheiros
para os browsers irem logo buscar a versão nova (em vez da cópia guardada).
