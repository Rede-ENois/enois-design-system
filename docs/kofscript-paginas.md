# KofScript nas superfícies HTML

Todo HTML do É Nóis que o autor escreve — página de post, bio, capa, banner, blog, projeto,
portfólio, aviso — pode trazer `<script type="text/kof">`, e o quadro roda esses scripts com o
**interpretador oficial** do Kof. Não existe subdomínio de página: a página é um tipo de post, e o
KofScript não depende de origem de conteúdo em nenhuma superfície.

Este documento é o contrato: o que existe, onde roda, o que o código pode alcançar, o que acontece
em erro e o que é limitação de verdade.

## O que é

- Linguagem: **Kof** (o mesmo idioma do Playground oficial). Os exemplos do Playground funcionam
  como estão: `main() { println("oi"); }`.
- Interpretador: **Kof 0.8.1**, o runtime publicado pelo Playground
  (`https://koflang.github.io/playground`), empacotado como módulo ES
  (`src/patterns/html-frame/kof/kof-runtime.mjs`, fonte e SHA-256 no `pacote.json`). GPL-3.0; o
  crédito aparece na própria saída ("Kof 0.8.1 · saída") e a licença fica em `pacote.json`.
- Não há segundo interpretador, parser ou compilador: o quadro chama `executarKof` do módulo
  oficial, com o texto do script.

## Onde roda

O `KofHtmlFrame` (design-system) é o quadro. Ele entra no lugar do documento de leitura sempre que o
HTML tem `<script type="text/kof">` — no `PostPage`, nos campos de bio/capa/banner/blog/projeto e em
qualquer lugar que renderize o HTML do autor.

```
app (enois.ia.br)
┌───────────────────────────────┐   srcdoc   ┌────────────────────────────────────────┐
│ KofHtmlFrame                  │ ─────────▶ │ iframe sandbox="allow-scripts" (sem    │
│  busca runtime + pacote em    │            │ allow-same-origin → origem opaca)       │
│  /kof/* da PRÓPRIA origem     │            │  documento: kof-sandbox.html (CSP com   │
│  confere o SHA-256            │ ◀────────  │  os hashes dos dois scripts inline)     │
│  posta KOF_RUNTIME, KOF_INICIAR│postMessage│  └ HTML do autor + interpretador        │
└───────────────────────────────┘            └────────────────────────────────────────┘
```

- O documento do quadro é **o mesmo para todas as superfícies** (post, bio, capa…): a fonte
  `sandbox/kof-sandbox.html` vira texto em `quadro.ts`, que calcula os hashes do CSP e entrega por
  `srcdoc`. O HTML do autor é o corpo da mensagem `KOF_INICIAR`, não um `src` remoto.
- Sem `<script type="text/kof">` no HTML, nada muda: o quadro comum de antes.
- Este documento descreve o quadro. O que cada superfície faz (sanitização no backend, onde o
  componente entra no front) fica nos PRs de cada superfície.

## Protocolo (`postMessage`, versão 1)

Todas as mensagens são um envelope com `protocolo: 1`, `tipo`, `token`.

Quadro → pai: `KOF_QUADRO_PRONTO` (o anúncio da ponte, `token: null` + `chave`), `KOF_SCRIPTS`,
`KOF_RESULTADO`, `KOF_FIM`, `KOF_ALTURA`, `KOF_ERRO` (`HTML_GRANDE`, `SCRIPT_GRANDE`,
`RUNTIME_INVALIDO`).

Pai → quadro: `KOF_INICIAR` (html + `tetoDePassos`), `KOF_RUNTIME` (`runtime: { texto, sha256,
versao }`), `KOF_PONTE` (pedido de re-anúncio).

Regras:

- O quadro é de **origem opaca**: o navegador entrega `event.origin === "null"` e um
  `postMessage` com origem fixa não chega — nem do quadro para o pai. Por isso tudo vai a `"*"`; o
  gate é `event.source` (só a janela-mãe / só a janela do quadro) **mais** o token.
- **O token é do pai.** O primeiro anúncio do quadro (`KOF_QUADRO_PRONTO`, da ponte do documento)
  chega com `token: null` e uma `chave` sorteada pelo quadro; o pai gera `kof-<uuid>` e manda no
  `KOF_INICIAR` (e no `KOF_RUNTIME`). A ponte — script clássico, fixado pelo hash do CSP, que o
  markup do autor não reescreve — guarda esse token; o módulo do quadro lê dele. O token nunca
  muda: um quadro roda uma conversa só. O `KOF_PONTE` é só "você está aí?": a ponte responde com o
  mesmo anúncio (sem token, mesma chave), sem abrir nada. O pai pede o anúncio em cada `load` do
  iframe, porque a ponte pode ter anunciado antes do pai ouvir.
- **CSP com dois hashes inline**: o script clássico da ponte e o `<script type="module">` do
  quadro. O hash do módulo só sai depois de o hash da ponte entrar no CSP (o `<meta>` faz parte do
  texto hasheado), por isso `quadro.ts` calcula os dois, e
  [`scripts/montar-kof-dist.mjs`](../scripts/montar-kof-dist.mjs) gera o `dist/kof/` (runtime +
  pacote; o documento não é servido — entra por `srcdoc`). O teste `kof-sandbox.test.ts` é o
  cadeado: os hashes do quadro e do `pacote.json` saem do mesmo texto, byte a byte.
- Payloads fora do contrato são descartados (tipos, token, índices, alturas negativas etc.). O
  HTML do autor vira nós por `DOMParser` + `importNode` (documento inerte próprio), sem sink de
  `innerHTML`.
- O pai baixa o runtime e o `pacote.json` da **própria origem** (`/kof/*`, `origem` vazio =
  documento), sem credencial, confere o SHA-256 do texto e só então entrega ao quadro. Hash errado
  = falha fechada: a página aparece sem os scripts.

## Segurança

- **`srcdoc` + sandbox sem `allow-same-origin`**: o documento herda a origem do pai ao carregar, mas
  o iframe roda numa **origem opaca** — sem cookie, sem `localStorage`/`sessionStorage`, sem DOM do
  app, sem sessão. O corte do HTML do autor é o `sandbox`, não um subdomínio.
- **CSP do quadro**: `default-src 'none'; script-src 'sha256-<ponte>' blob: 'sha256-<módulo>';
  connect-src 'none'; worker-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors
  'self'`.
  Nada de `eval`/`Function` do código do autor: o runtime é o oficial, e o código passa pelo
  interpretador — o quadro não executa JS do autor. `frame-src` libera os provedores de mídia.
- **`base-uri 'none'`**: o pai injeta `<base target="_blank" />` logo depois do CSP, e o autor não
  troca o `<base>` (link relativo abre em aba nova; `frame-ancestors 'self'` porque `srcdoc` só é
  embutido pelo app).
- **O app serve `/kof/*`**: o runtime e o pacote são estáticos e públicos (dados do interpretador);
  não há segredo ali.
- **Bridging**: não há. O código Kof não alcança nenhuma API do app; não existe ponte JS genérica
  para o app. `Browser API Bridge` **não foi implementado** porque não existe no runtime oficial
  como API do autor — inventá-lo tenderia a furar o isolamento.

## Limites

| Limite                 | Valor                                  |
| ---------------------- | -------------------------------------- |
| Passos por script      | 400 000 (mensagem `KOF_INICIAR`)       |
| Loop sem fim           | para com `RUN001` ("limite de passos") |
| HTML do autor          | 200 000 caracteres (`HTML_GRANDE`)     |
| Tamanho de cada script | 200 000 caracteres (`SCRIPT_GRANDE`)   |
| Rede do quadro         | nenhuma (`connect-src 'none'`)         |

## Ordem, resultado e erro

- Vários `<script type="text/kof">` rodam **na ordem do documento**, um por vez, com uma
  macrotarefa entre eles (o que um pintou aparece antes do próximo começar). Nada roda duas vezes.
- Cada script vira um `KOF_RESULTADO` com `indice`, `output`, `error` e **`linha`**: a linha em que o
  `<script>` abre no HTML. O texto do erro traz duas linhas: a do código Kof (`(linha 1)`) e a do
  HTML (`(linha N do HTML)`).
- Erro de sintaxe/semântica: `SEM011` etc.; erro em tempo de execução: `RUN001` (limite de passos)
  e afins. Nenhum deles derruba a página nem os outros scripts.
- O quadro reporta a altura ao pai (`KOF_ALTURA`) e o pai ajusta o iframe (`variante="post"`
  embutido com rolagem; `variante="campo"` dentro de um campo do app).

## Distribuição e deploy

- **Design-system**: `npm run kof:dist` monta `dist/kof/` (`kof-runtime.mjs`, `pacote.json`) a
  partir de `src/patterns/html-frame/kof/`. O pacote publicado leva essa pasta.
- **Front**: copia `node_modules/@rede-enois/design-system/dist/kof` para o `dist/kof` do build (e
  para `public/kof` no dev), então `/kof/kof-runtime.mjs` e `/kof/pacote.json` ficam na própria
  origem do app. O `KofHtmlFrame` usa `ORIGEM_KOF_PADRAO` (caminhos relativos) quando não recebe
  `origem`.
- **Backend**: o sanitizador preserva `<script type="text/kof">` em todas as superfícies HTML (e
  descarta qualquer outro script). Não há mais controller de `/kof/*` — os arquivos são do app.

## Testes

- Design-system: `src/patterns/html-frame/kof/*` (protocolo, hash/pacote, quadro),
  `src/domain/post/media/post-page.test.tsx` (escolha do quadro).
- Backend: `SafeHtmlTests` (o sanitizador preserva `<script type="text/kof">` em todas as
  superfícies e descarta o resto).
- Navegador real (Chrome, app servindo `/kof/*`, iframe com `srcdoc` e sandbox sem
  `allow-same-origin`): os quatro exemplos oficiais rodam com o runtime 0.8.1, o erro aponta a linha
  do HTML, o laço para em `RUN001`, mensagens forjadas (token errado, sem protocolo, de outra
  janela) não viram resultado, e o quadro tem origem `null`, sem cookie/storage e sem alcançar o pai.

## O que não existe (de propósito)

- Subdomínio de página (`paginas.*`) ou origem de conteúdo para o KofScript.
- Ponte de APIs do app para o Kof: o código não lê o post, o usuário nem a sessão.
- Rede dentro do quadro: nada de `fetch`/`XHR` do código do autor.
- Personalização do interpretador: um segundo runtime faria o comportamento divergir do Playground.