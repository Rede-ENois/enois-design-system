# KofScript nas páginas HTML

Uma página publicada (`<script type="text/kof">` dentro do HTML do post) roda os scripts com o
**interpretador oficial** do Kof, num quadro isolado da origem de conteúdo. Este documento é o
contrato: o que existe, onde rodam, o que o código pode alcançar, o que acontece em erro e o que
é limitação de verdade.

## O que é

- Linguagem: **Kof** (o mesmo idioma do Playground oficial). Os exemplos do Playground funcionam
  como estão: `main() { println("oi"); }`.
- Interpretador: **Kof 0.8.1**, é o runtime publicado pelo Playground
  (`https://koflang.github.io/playground`), empacotado como módulo ES
  (`scripts/kof-runtime.mjs`, fonte e SHA-256 no `pacote.json`). GPL-3.0; o crédito aparece na
  própria saída ("Kof 0.8.1 · saída") e a licença fica em `pacote.json`.
- Não há segundo interpretador, parser ou compilador: o quadro chama `executarKof` do módulo
  oficial, com o texto do script.

## Onde roda

A página com KofScript **não** é embutida na origem do app. O `PostPage` troca o quadro comum por
um de origem opaca:

```
app (enois.ia.br)                       origem de conteúdo (paginas.enois.ia.br)
┌─────────────────────────┐  iframe   ┌──────────────────────────────────────────┐
│ KofHtmlFrame            │ ────────▶ │ kof-sandbox.html (sandbox, sem          │
│  baixa runtime + pacote │ ◀──────── │ allow-same-origin → origem "null")       │
│  confere o SHA-256      │postMessage│  └ <script type="text/kof"> → runtime   │
└─────────────────────────┘           └──────────────────────────────────────────┘
```

- Sem `VITE_CONTENT_ORIGIN` (ou sem body da página), a página segue o caminho de sempre: o HTML
  sanitizado no quadro de reserva, **sem scripts**. Nada muda para as páginas antigas.
- Com a origem de conteúdo, o HTML é o publicado (já sanitizado) e o `pageHtml` é o que decide se a
  página tem KofScript — só então entra o `KofHtmlFrame`.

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
  chega com `token: null` e uma `chave` sorteada pelo quadro; o pai guarda a primeira chave, gera
  `kof-<uuid>` e manda no `KOF_INICIAR` (e no `KOF_RUNTIME`). A ponte — script clássico, fixado
  pelo hash do CSP, que o markup do autor não reescreve — guarda esse token; o módulo do quadro lê
  dele. O token nunca muda: um quadro roda uma conversa só. O `KOF_PONTE` é só "você está aí?": a
  ponte responde com o mesmo anúncio (sem token, mesma chave), sem abrir nada.
- **CSP com dois hashes inline**: o script clássico da ponte e o `<script type="module">` do
  quadro. O hash do módulo só sai depois de o hash da ponte entrar no CSP (o `<meta>` faz parte do
  texto hasheado), por isso o build do design-system calcula os dois
  ([`scripts/montar-kof-dist.mjs`](../scripts/montar-kof-dist.mjs)) sobre `sandbox/kof-sandbox.html`
  e o backend serve o `dist/` sem tocar no arquivo.
- Payloads fora do contrato são descartados (tipos, token, índices, alturas negativas etc.). O
  HTML do autor vira nós por `DOMParser` + `importNode` (documento inerte próprio), sem sink de
  `innerHTML`.
- O pai baixa o runtime e o `pacote.json` da origem de conteúdo **sem credencial**
  (`credentials: "omit"`), confere o SHA-256 do texto e só então entrega ao quadro. Hash errado =
  falha fechada: a página aparece sem os scripts.
- O `pacote.json` é público (`CORS: *`) e revalida; o runtime fica em cache por um dia.

## Segurança

- **Origem separada** (`paginas.enois.ia.br`), **sandbox sem `allow-same-origin`**: sem cookie,
  sem `localStorage`/`sessionStorage`, sem DOM do app, sem sessão. O browser de verdade confirma
  (ver "Testes").
- **CSP do quadro**: `default-src 'none'; script-src 'sha256-<ponte>' blob: 'sha256-<módulo>';
connect-src 'none'; worker-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors
<domínios do site>`.
  Nada de `eval`/`Function` do código do autor: o runtime é o oficial, e o código passa pelo
  interpretador — o quadro não executa JS do autor. `frame-src` libera os provedores de mídia.
- **A ponte HTTP**: só `GET/HEAD` de `/kof/kof-runtime.mjs` e `/kof/pacote.json` passam pelo gate de
  origem **com ou sem `Origin`** (são dados públicos, resposta `CORS: *`, sem sessão). Os outros
  caminhos de `/kof/` e o documento do quadro continuam pelo gate normal.
- **Bridging**: não há. O código Kof não alcança nenhuma API do app; não existe ponte JS genérica
  para o app. `Browser API Bridge` **não foi implementado** porque não existe no runtime oficial
  como API do autor — inventá-lo tenderia a furar o isolamento.

## Limites

| Limite                 | Valor                                  |
| ---------------------- | -------------------------------------- |
| Passos por script      | 400 000 (mensagem `KOF_INICIAR`)       |
| Loop sem fim           | para com `RUN001` ("limite de passos") |
| HTML da página         | 200 000 caracteres (`HTML_GRANDE`)     |
| Tamanho de cada script | 200 000 caracteres (`SCRIPT_GRANDE`)   |
| Rede do quadro         | nenhuma (`connect-src 'none'`)         |

## Ordem, resultado e erro

- Vários `<script type="text/kof">` rodam **na ordem do documento**, um por vez, com uma
  macrotarefa entre eles (o que um pintou aparece antes do próximo começar). Nada roda duas vezes.
- Cada script vira um `KOF_RESULTADO` com `indice`, `output`, `error` e **`linha`**: a linha em que o
  `<script>` abre no HTML publicado. O texto do erro traz duas linhas: a do código Kof
  (`(linha 1)`) e a do HTML (`(linha N do HTML)`).
- Erro de sintaxe/semântica: `SEM011` etc.; erro em tempo de execução: `RUN001` (limite de passos)
  e afins. Nenhum deles derruba a página nem os outros scripts.
- O quadro reporta a altura ao pai (`KOF_ALTURA`) e o pai ajusta o iframe.

## Configuração e deploy

- Front: `VITE_CONTENT_ORIGIN=https://paginas.enois.ia.br` (nunca a origem do app).
- DNS: `paginas.enois.ia.br` (CNAME/enois.ia.br, mesmo ALB; o GitOps manda o host para o BACKEND).
- Backend: serve `GET /kof/{kof-sandbox.html, kof-runtime.mjs, pacote.json}` a partir de
  `src/main/resources/kof/`. Essa pasta é **gerada** por `npm run kof:dist` (no design-system) a
  partir de `sandbox/kof-sandbox.html` + `scripts/kof-runtime.mjs`; o `sha256` do `pacote.json` e o
  hash inline da CSP mudam com o arquivo — sempre regerar e ressincronizar juntos.
- Ambiente local: `rede.kof.frame-ancestors` (só propriedade de servidor) permite o app em
  `http://localhost:5173`; vazio em produção, onde vale o domínio do site.

## Testes

- Design-system: `src/patterns/html-frame/kof/*` (contrato, hash, quadro) e
  `src/domain/post/media/post-page.test.tsx` (escolha do quadro).
- Backend: `KofAssetsControllerTests`, `KofAssetsOriginTests`, `SecurityHeadersFilterTests`,
  `SafeHtmlTests` (o sanitizador preserva `<script type="text/kof">` e descarta o resto).
- Navegador real (Chrome, pai = app, quadro = origem de conteúdo numa porta de localhost): os
  quatro exemplos oficiais rodam com o runtime 0.8.1, o erro aponta a linha do HTML, o laço para em
  `RUN001`, mensagens forjadas (token errado, sem protocolo, de outra janela) não viram resultado,
  e o quadro tem origem `null`, sem cookie/storage e sem alcançar o pai.

## O que não existe (de propósito)

- Ponte de APIs do app para o Kof: o código não lê o post, o usuário nem a sessão.
- Rede dentro do quadro: nada de `fetch`/`XHR` do código do autor.
- Personalização do interpretador: um segundo runtime faria o comportamento divergir do Playground.
