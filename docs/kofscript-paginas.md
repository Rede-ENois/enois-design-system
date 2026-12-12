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
┌───────────────────────────────┐ src /kof/kof-sandbox.html  ┌────────────────────────────┐
│ KofHtmlFrame                  │ ─────────────────────────▶ │ iframe sandbox=            │
│  busca runtime + pacote em    │                            │ "allow-scripts" (sem       │
│  /kof/* da PRÓPRIA origem     │                            │ allow-same-origin → origem │
│  confere o SHA-256            │ ◀───────────────────────── │ opaca); CSP dos 4 hashes   │
│  posta KOF_RUNTIME, KOF_INICIAR│       postMessage          │ no <meta> do documento     │
└───────────────────────────────┘                            └────────────────────────────┘
```

- O documento do quadro é **servido como arquivo**, em `/kof/kof-sandbox.html`, e o iframe o carrega
  por `src` — **não** por `srcdoc`. Com `srcdoc`, o documento herdava o cabeçalho
  `Content-Security-Policy` da página do app (o cabeçalho vence o `<meta>` do quadro) e o
  `script-src` dela recusava os scripts inline do quadro: a página não desenhava nada e o quadro
  ficava em branco.
- O arquivo sai do build (`scripts/montar-kof-dist.mjs` → `dist/kof/kof-sandbox.html`) com o CSP
  **já escrito** (`quadro.ts` calcula os hashes): o app o serve **como está**. O app não pode
  responder `/kof/*` com `Content-Security-Policy`, `X-Frame-Options` ou `Cross-Origin-Opener-Policy`
  de cabeçalho (o cabeçalho vence o `<meta>`) nem reescrever o HTML (o hash deixaria de bater com o
  texto que o navegador entrega).
- O HTML do autor continua no corpo da mensagem `KOF_INICIAR`, não no documento.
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
- **CSP com quatro hashes inline**: a ponte (clássico), o `<script type="module">` do quadro, o
  controlador (clássico) e o chamador minúsculo dele. O hash do módulo só sai depois de o hash da
  ponte entrar no CSP (o `<meta>` faz parte do texto hasheado), por isso `quadro.ts` calcula os
  quatro, e [`scripts/montar-kof-dist.mjs`](../scripts/montar-kof-dist.mjs) gera o `dist/kof/`
  (runtime, pacote e o documento com a CSP escrita). O teste `kof-sandbox.test.ts` é o cadeado: os
  hashes do quadro e do `pacote.json` saem do mesmo texto, byte a byte.
- **Corrida do módulo**: o `<script type="module">` só roda depois do `load` do documento, e as
  mensagens do pai chegam antes. Quem as recebe, guarda e entrega é o **controlador**
  (`quadroIniciar`, script clássico depois do módulo): ele repassa o runtime ao `import()` do
  módulo, chama `iniciar` + `pronto`, e o desenho da página espera o `load`. Para a tesoura da ponte
  (que apaga todo clássico cuja fonte cita a marca `KOF_QUADRO_PRONTO`) não cortar o controlador no
  meio, o corpo dele fica dentro de uma `function` (uma declaração sobrevive a `<script>` removido)
  e um chamador minúsculo, na última linha do documento, o executa só quando a marca já saiu.
- Payloads fora do contrato são descartados (tipos, token, índices, alturas negativas etc.). O
  HTML do autor vira nós por `DOMParser` + `importNode` (documento inerte próprio), sem sink de
  `innerHTML`.
- O pai baixa o runtime e o `pacote.json` da **própria origem** (`/kof/*`, `origem` vazio =
  documento), sem credencial, confere o SHA-256 do texto e só então entrega ao quadro. Hash errado
  = falha fechada: a página aparece sem os scripts.

## Segurança

- **`src` + sandbox sem `allow-same-origin`**: o iframe roda numa **origem opaca** — sem cookie,
  sem `localStorage`/`sessionStorage`, sem DOM do app, sem sessão. O corte do HTML do autor é o
  `sandbox`, não um subdomínio.
- **CSP do quadro**: `default-src 'none'; script-src 'sha256-<ponte>' blob: 'sha256-<módulo>'
  'sha256-<controlador>' 'sha256-<chamador>'; connect-src 'none'; worker-src 'none'; form-action
  'none'; base-uri 'none'; frame-ancestors 'self'`.
  Nada de `eval`/`Function` do código do autor: o runtime é o oficial, e o código passa pelo
  interpretador — o quadro não executa JS do autor. `frame-src` libera os provedores de mídia.
- **`base-uri 'none'`**: com `src`, o documento tem a origem dele (a do app) e um link relativo
  apontaria para o app — `base-uri 'none'` impede o autor de pôr um `<base>` próprio
  (`frame-ancestors 'self'` só é embutido pelo app).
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
- O quadro reporta a altura ao pai (`KOF_ALTURA`, a do conteúdo — o fim da última caixa do `body`
  mais a margem dela), e o pai ajusta o iframe. Sem `altura`, a caixa do quadro herda a altura do
  contêiner (o post embutido de 360 px, o diálogo de tela cheia), o quadro cresce até o conteúdo
  dentro dela e o excedente rola no contêiner. Com `altura` (`variante="campo"` dentro de um campo
  do app), o quadro cresce sozinho até o teto dela. A conta é a do conteúdo, não a do documento:
  num quadro do tamanho da janela o `scrollHeight` do documento nunca desce até o fim da página, e o
  quadro ficava com o vazio de baixo mesmo com a página curta.
- A página do autor encosta nas bordas do quadro: o `body` do documento não tem `padding` (quem
  quer margem põe no CSS da página). A folga de 14/16 px aparecia como uma faixa clara em volta de
  uma página de fundo próprio.

## Distribuição e deploy

- **Design-system**: `npm run build` monta `kof/`, na raiz do pacote (`kof-runtime.mjs`,
  `pacote.json` e `kof-sandbox.html` com a CSP escrita), a partir de `src/patterns/html-frame/kof/` e
  `sandbox/kof-sandbox.html`, e a mesma cópia em `dist/kof/`. `npm run kof:dist:verificar` compara as
  duas com a fonte; `test:dist` confere que `kof/` e `dist/kof/` batem byte a byte. O tarball leva só
  `dist` — o `kof/` da raiz ainda está na pasta instalada, fora do `dist`.
- **Front**: copia `node_modules/@rede-enois/design-system/kof` inteira para o `public/` do app
  **antes do `vite build`** (o Vite lê o `public/` de uma vez e não relê o que chega depois), então
  `/kof/kof-runtime.mjs`, `/kof/pacote.json` e `/kof/kof-sandbox.html` ficam na
  própria origem do app. A cópia não pode virar `cp` no `publicDir` do próprio pacote: o Vite apaga
  arquivo do pacote que não esteja no `exports` antes de ler o `public/`, e um destino que não existe
  (`dist/kof`) é pulado em silêncio. O `KofHtmlFrame` usa `ORIGEM_KOF_PADRAO` (caminhos relativos) quando não
  recebe `origem`, e monta o iframe com `src={urlDoDocumento(...)}`. **O servidor estático não pode
  pôr `Content-Security-Policy`/`X-Frame-Options`/`Cross-Origin-Opener-Policy` em `/kof/*` nem
  reescrever o HTML** (o documento traz a própria política no `<meta>`).
- **Backend**: o sanitizador preserva `<script type="text/kof">` em todas as superfícies HTML (e
  descarta qualquer outro script). Não há mais controller de `/kof/*` — os arquivos são do app.

## Testes

- Design-system: `src/patterns/html-frame/kof/*` (protocolo, hash/pacote, quadro),
  `src/domain/post/media/post-page.test.tsx` (escolha do quadro).
- Backend: `SafeHtmlTests` (o sanitizador preserva `<script type="text/kof">` em todas as
  superfícies e descarta o resto).
- Navegador real (Chrome, app servindo `/kof/*` com cabeçalho de página, iframe com `src` e sandbox
  sem `allow-same-origin`): os quatro exemplos oficiais rodam com o runtime 0.8.1, o erro aponta a linha
  do HTML, o laço para em `RUN001`, mensagens forjadas (token errado, sem protocolo, de outra
  janela) não viram resultado, e o quadro tem origem `null`, sem cookie/storage e sem alcançar o pai.

## O que não existe (de propósito)

- Subdomínio de página (`paginas.*`) ou origem de conteúdo para o KofScript.
- Ponte de APIs do app para o Kof: o código não lê o post, o usuário nem a sessão.
- Rede dentro do quadro: nada de `fetch`/`XHR` do código do autor.
- Personalização do interpretador: um segundo runtime faria o comportamento divergir do Playground.