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
│  busca runtime + pacote em    │                            │ "allow-scripts allow-forms"│
│  /kof/* da PRÓPRIA origem     │                            │ (sem allow-same-origin →   │
│  confere o SHA-256            │ ◀───────────────────────── │ origem opaca); CSP dos 4   │
│  posta KOF_RUNTIME, KOF_INICIAR│       postMessage          │ hashes no <meta> do doc    │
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

Os ouvintes do `ui` **não** falam com o pai: o clique, a digitação e o envio acontecem e terminam
dentro do quadro, no DOM que ele já desenhou. O pai não recebe evento por `postMessage` — só a
altura (que muda quando o `ui` mexe no DOM) e o mesmo `KOF_RESULTADO` de sempre.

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
- Os scripts **continuam rodando depois do `main`**: o `main` liga os ouvintes do `ui`, e cada
  clique dispara o retorno no MESMO interpretador (o mesmo teto de passos, o mesmo prazo). O
  adaptador de cada script vive até o quadro sair (`pagehide`/`beforeunload`); depois disso uma
  operação fecha com `UI002`, e um retorno que já estava no caminho termina sem tocar o DOM.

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
  como API do autor — inventá-lo tenderia a furar o isolamento. O `ui` (abaixo) é a exceção
  controlada: ele mexe SÓ no DOM do próprio quadro, e só em elementos com `data-kof-id`.
- **`allow-forms`**: o iframe entra com `sandbox="allow-scripts allow-forms"` (sem
  `allow-same-origin`, sem `allow-modals`, sem `allow-top-navigation`, sem `allow-storage-access`).
  Sem `allow-forms`, o Chrome **não dispara** o `submit` de um formulário do autor — o evento nem
  chega ao `ui.onSubmit`. Com ele, o evento chega e o retorno dele é o "envio"; navegar continua
  impossível porque a CSP do quadro tem `form-action 'none'`. A origem segue opaca: o documento não
  vê cookie nem storage.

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
- `ui-runtime.test.ts` (jsdom): o `ui` no escopo do `main` e dos retornos, o estado por closure, o
  `ui.atual()` de cada retorno, a linha e o código de cada falha, o selo do hospedeiro e os
  limites. `ui-sandbox-browser.test.ts` (Chromium de verdade, `kof/` montado): **funcional**
  (contador, acordeão, `input`, `change`, formulário que não navega, classe, `aria`), **segurança**
  (script clássico do autor não roda, sem cookie/storage, sem `window.top`) e **resiliência**
  (falha no retorno sai na saída com `UI004`, e o quadro segue vivo).

## Interagindo com a página (`ui`)

O `ui` é a única coisa que um script do autor pode fazer além de imprimir: mexer no DOM da
**própria página**, depois que o `main` terminou. A interação acontece DENTRO do quadro (o pai não
participa, não recebe o evento e não vê o DOM — origem opaca).

### Como ligar

O `main` liga os ouvintes; cada clique depois roda o retorno no mesmo interpretador, com o estado
do `main` preservado (close over):

```
<button data-kof-id="mais">+1</button><span data-kof-id="total">0</span>
<div data-kof-id="feito" hidden>Feito!</div>

<script type="text/kof">
main() {
  var total = 0
  ui.onClick("mais", () -> {
    total = total + 1
    ui.setText("total", total)
    if (total >= 3) { ui.show("feito") }
  })
}
</script>
```

> **Estado**: a linguagem não aceita `var` no topo do arquivo (`SEM047`: a assinatura de `main` se
> repete). O estado fica em `var` **dentro de `main`**, e os retornos o veem por closure — é o que o
> exemplo acima faz, e é o padrão de todos os exemplos.
>
> **Texto, não HTML**: `setText`/`addText` escrevem com `textContent`; `ui.setHtml` **não existe**.
> Nada que o script escreve é interpretado como markup.

### Os elementos

- O script só enxerga elementos com **`data-kof-id="nome"`** dentro da página do post. O quadro, o
  `#saida`, o pai, outro quadro e o app ficam fora. `id`, classe e qualquer outro seletor não valem
  para o `ui`.
- O id é um texto; havendo mais de um com o mesmo `data-kof-id`, vale o **primeiro** na ordem do
  documento. Sem elemento com aquele id, a operação fecha com `UI004` ("não há elemento com
  data-kof-id …").
- Se o autor escrever um `<script>` clássico contra o quadro, ele **não roda**: `text/kof` é o
  único script do autor que executa, e só pelo interpretador.

### Ouvintes

| Chamada          | Dispara quando                       |
| ---------------- | ------------------------------------ |
| `ui.onClick(id, f)`  | clique (ou toque) no elemento        |
| `ui.onInput(id, f)`  | o valor muda enquanto digita/lê      |
| `ui.onChange(id, f)` | o valor muda e o foco sai            |
| `ui.onSubmit(id, f)` | o formulário com aquele id é enviado |
| `ui.off(id)` / `ui.off(id, "click")` | desliga todos (ou um tipo) dos ouvintes do elemento |

- O retorno é uma função **sem parâmetros** (`() -> { ... }`); para ler o evento, use `ui.atual()`.
  Um retorno com argumentos fecha com `UI009`.
- Um por elemento e tipo: o segundo `onClick` no mesmo elemento fecha com `UI012` (use `off`
  antes).
- `onSubmit` **não envia** o formulário: o retorno é o "envio" (e a CSP do quadro também barra a
  navegação, com `form-action 'none'`). O pai não navega.
- Um retorno por vez: um clique que chega com o retorno anterior ainda rodando é ignorado, com
  `UI014` na saída (o quadro nunca trava por clique repetido).

### Lendo e escrevendo

| Chamada                         | O que faz                                                |
| ------------------------------- | -------------------------------------------------------- |
| `ui.setText(id, texto)`         | `textContent = texto`                                    |
| `ui.addText(id, texto)`         | acrescenta ao texto                                      |
| `ui.setValor(id, valor)`        | o `value` de um campo (ou o texto, se não for campo)     |
| `ui.getValue(id)`               | o `value` de um campo (ou o texto)                       |
| `ui.getText(id)`                | o texto (ou o `value`)                                   |
| `ui.show(id)` / `ui.hide(id)`   | mostra (vence o `display:none` do CSS do autor) / esconde |
| `ui.toggle(id)`                 | mostra se estiver escondido, esconde se estiver visível   |
| `ui.isVisible(id)`              | `true` se não está escondido                             |
| `ui.addClass(id, classe)` / `removeClass` / `toggleClass` | classe no elemento (nome de identificador CSS) |
| `ui.hasClass(id, classe)`       | `true` se tem a classe                                   |
| `ui.setAttribute(id, nome, valor)` | atributo da lista permitida (abaixo)                  |
| `ui.focus(id)`                  | põe o foco no elemento                                   |
| `ui.has(id)`                    | `true` se existe elemento com aquele `data-kof-id`       |
| `ui.atual()`                    | o evento do retorno: `id`, `valor`, `chave`, `enter`     |

- `ui.atual()` no `main` é `null`; dentro de um retorno, é o evento que o chamou:
  `ui.atual().id` (o `data-kof-id` do elemento que tem o ouvinte — no `submit`, o do formulário),
  `.valor` (o `value` do alvo, se for campo), `.chave` (a tecla: o quadro anota o `keydown` da
  digitação, porque o `input` chega antes dela) e `.enter` (a última tecla foi Enter).
- `show` tira o `hidden` e o `display:none` inline; se o CSS do autor ainda esconder (um
  `#painel { display: none }`), põe `display: block`. Para outro `display` (flex, grid), use
  `ui.toggleClass` com a classe do autor.

### Grupos (listas, abas, carrossel)

- `data-kof-grupo="nome"` no HTML marca elementos como um grupo.
- `ui.group("nome")` devolve os registros dos elementos do grupo, na ordem do documento (no máximo
  `LIMITES_UI.elementos`).
- `ui.textOf(registro)` lê o texto (ou `value`) de um desses registros.
- `ui.onlyOpen("nome", "idAberto")` esconde todos os elementos do grupo menos o de id `idAberto` —
  o "acordeão" de uma linha.

### Atributos que `ui.setAttribute` aceita

Estado de controle, ARIA e texto: `aria-label`, `aria-hidden`, `aria-pressed`, `aria-expanded`,
`aria-checked`, `aria-disabled`, `aria-selected`, `aria-current`, `aria-live`, `aria-valuenow`,
`aria-valuemin`, `aria-valuemax`, `aria-busy`, `role`, `title`, `name`, `disabled`, `checked`,
`selected`, `hidden`, `open`, `readonly`, `required`, `multiple`, `value`, `placeholder`, `type`,
`min`, `max`, `step`, `maxlength`, `minlength`, `tabindex`, `for`, `cols`, `rows`, `autocomplete`,
`inputmode`, `pattern`, `accept`.

**Recusados** (fecham com `UI013`): qualquer `on*` (`onclick`, `onerror`…), `style` cru, `srcdoc`,
`formaction`, `href`, `src`, `id`, `data-kof-id`. O estilo vem de classe (`addClass`/`toggleClass`),
nunca de `style` do script. Em `type`, só os valores de controle de formulário (abaixo) — nenhum
deles navega.

Tipos aceitos em `type`: `button`, `submit`, `reset`, `checkbox`, `radio`, `text`, `number`,
`range`, `color`, `date`, `time`, `month`, `week`, `search`, `email`, `url`, `tel`, `password`,
`hidden` (`file` fica de fora: abriria o seletor de arquivos do sistema).

### Erros e o que acontece com eles

Uma falha num retorno **aparece na saída do quadro** com a linha do HTML e o código — e o quadro
continua vivo: os outros ouvintes e o formulário seguem funcionando.

```
✕ ui.setText: não há elemento com data-kof-id "naoExiste" nesta página (linha 2 do HTML) [UI004]
```

| Código | Quando                                                             |
| ------ | ------------------------------------------------------------------ |
| UI000  | `ui` usado sem o DOM da página (o script roda sem `ui`)            |
| UI001  | campo desconhecido no `ui` (`ui.fazerTudo`)                        |
| UI002  | o quadro terminou; um retorno para ele não roda                    |
| UI003  | id do elemento não é texto, ou registro inválido (`textOf`)        |
| UI004  | não há elemento com aquele `data-kof-id`                           |
| UI005  | nome de classe que não é identificador CSS                         |
| UI006  | operações demais num segundo (`operacoesPorSegundo`)               |
| UI007  | limite de passos do script atingido                                |
| UI008  | tempo limite do script excedido                                    |
| UI009  | o retorno não é função, ou recebe argumentos                       |
| UI011  | ouvintes demais num script (`ouvintes`)                            |
| UI012  | o elemento já tem um ouvinte daquele tipo                          |
| UI013  | atributo ou `type` não permitido                                   |
| UI014  | chegou clique com o retorno anterior ainda rodando                 |
| UI099  | falha de dentro do retorno, envolvida com a linha                  |

### Limites (fixos, `LIMITES_UI`)

| Limite                | Valor | O que conta                                          |
| --------------------- | ----- | ---------------------------------------------------- |
| Passos por script     | 400000 | `main` + todos os retornos, o mesmo teto do quadro  |
| Ouvintes por script   | 50    | cada `ui.on…` registrado (UI011 além disso)          |
| Elementos por grupo   | 500   | alvos de `ui.group`/`ui.onlyOpen`/`ui.atual`         |
| Operações por segundo | 500   | chamadas `ui.*` no último segundo (excesso é ignorado) |
| Eventos por segundo   | 50    | eventos entregues ao script no último segundo        |
| Passos por operação   | 10    | custo de cada `ui.*` no teto do script               |

Os números são a política do produto e vivem num lugar só (`LIMITES_UI`, no runtime e no quadro);
trocar exige publicar a versão nova do pacote — o app não os ajusta por postagem.

Toda operação `ui.*` custa `passosPorOperacao` do teto do script e confere o prazo: o `main` e os
retornos dividem o mesmo teto (`passosPorScript`, do `KOF_INICIAR`), e um retorno não foge dele por
vir de um evento.

## Exemplos

Os oito são páginas inteiras e executáveis — cole o HTML num post com `<script type="text/kof">`.
Todos seguem o padrão "estado em `var` dentro de `main`, retornos por closure", porque é a forma que
a linguagem aceita. A prova na mão, num Chromium de verdade, com o quadro servido como o app serve:
`node scripts/prova-kof-interativo.mjs --pagina exemplo.html` (clica em cada botão, digita em cada
campo e imprime o estado antes e depois de cada gesto).

### 1. Contador com estado

```html
<button data-kof-id="menos">−</button>
<span data-kof-id="n" aria-live="polite">0</span>
<button data-kof-id="mais">+</button>

<script type="text/kof">
main() {
  var total = 0
  ui.onClick("mais", () -> { total = total + 1; ui.setText("n", total) })
  ui.onClick("menos", () -> { total = total - 1; ui.setText("n", total) })
}
</script>
```

### 2. Acordeão (mostrar e esconder, com `aria`)

```html
<button data-kof-id="abre" aria-expanded="false">Detalhes</button>
<div data-kof-id="painel" hidden>O conteúdo que abre e fecha.</div>

<script type="text/kof">
main() {
  ui.onClick("abre", () -> {
    if (ui.isVisible("painel")) {
      ui.hide("painel")
      ui.setAttribute("abre", "aria-expanded", "false")
    } else {
      ui.show("painel")
      ui.setAttribute("abre", "aria-expanded", "true")
    }
  })
}
</script>
```

### 3. Formulário validado na página

```html
<form data-kof-id="cadastro">
  <input data-kof-id="email" type="email" placeholder="seu e-mail">
  <button data-kof-id="enviar" type="submit">Enviar</button>
</form>
<p data-kof-id="aviso" role="status" aria-live="polite"></p>

<script type="text/kof">
main() {
  ui.onSubmit("cadastro", () -> {
    var email = ui.getValue("email")
    if (email == "") {
      ui.setText("aviso", "Informe o e-mail.")
    } else {
      ui.setText("aviso", "Recebido: " + email)
      ui.setValor("email", "")
    }
  })
}
</script>
```

> O `submit` chega porque o iframe tem `allow-forms`; navegar continua impossível
> (`form-action 'none'`). O retorno é o "envio".

### 4. Lista de tarefas

```html
<input data-kof-id="tarefa" placeholder="O que precisa ser feito?">
<button data-kof-id="adicionar">Adicionar</button>
<ul data-kof-id="lista"></ul>

<script type="text/kof">
main() {
  var itens = ""
  ui.onClick("adicionar", () -> {
    var texto = ui.getValue("tarefa")
    if (texto != "") {
      itens = itens + "• " + texto + "&#10;"
      ui.setText("lista", itens)
      ui.setValor("tarefa", "")
    }
  })
}
</script>
```

> `setText` escreve texto puro (sem markup): para uma linha por item, o caractere de quebra de linha.

### 5. Abas (`data-kof-grupo` + `onlyOpen`)

```html
<div data-kof-grupo="abas">
  <button data-kof-id="aba-a" aria-selected="true">A</button>
  <button data-kof-id="aba-b" aria-selected="false">B</button>
</div>
<div data-kof-id="painel-a" data-kof-grupo="painel"><p>Painel A</p></div>
<div data-kof-id="painel-b" data-kof-grupo="painel" hidden><p>Painel B</p></div>

<script type="text/kof">
main() {
  ui.onClick("aba-a", () -> {
    ui.onlyOpen("painel", "painel-a")
    ui.show("painel-a")
    ui.setAttribute("aba-a", "aria-selected", "true")
    ui.setAttribute("aba-b", "aria-selected", "false")
  })
  ui.onClick("aba-b", () -> {
    ui.onlyOpen("painel", "painel-b")
    ui.show("painel-b")
    ui.setAttribute("aba-a", "aria-selected", "false")
    ui.setAttribute("aba-b", "aria-selected", "true")
  })
}
</script>
```

> Cada botão e cada painel têm o próprio `data-kof-id` (o seletor do `ui` é o `data-kof-id`, e
> `onlyOpen` recebe o id do elemento ABERTO).

### 6. Eco em tempo real (`input`) e a tecla

```html
<label>Seu nome <input data-kof-id="nome"></label>
<p>Olá, <span data-kof-id="eco">visitante</span>!</p>
<p data-kof-id="tecla"></p>

<script type="text/kof">
main() {
  var ultimas = ""
  ui.onInput("nome", () -> {
    var nome = ui.getValue("nome")
    if (nome == "") { nome = "visitante" }
    ui.setText("eco", nome)
    ultimas = "última tecla: " + ui.atual().chave
    ui.setText("tecla", ultimas)
  })
}
</script>
```

### 7. Classe e destaque (`toggleClass`)

```html
<article data-kof-id="cartao">
  <h3>Cartão</h3>
  <button data-kof-id="marcar">Marcar</button>
</article>
<style>.destaque { background: #ffe9a8; }</style>

<script type="text/kof">
main() {
  ui.onClick("marcar", () -> {
    ui.toggleClass("cartao", "destaque")
  })
}
</script>
```

### 8. Seleção com `change` e `aria-live`

```html
<form data-kof-id="forma">
  <select data-kof-id="tamanho">
    <option value="p">P</option>
    <option value="m">M</option>
    <option value="g">G</option>
  </select>
</form>
<p data-kof-id="resposta" role="status" aria-live="polite"></p>

<script type="text/kof">
main() {
  ui.onChange("tamanho", () -> {
    ui.setText("resposta", "Escolhido: " + ui.getValue("tamanho"))
  })
}
</script>
```

## O que não existe (de propósito)

- Subdomínio de página (`paginas.*`) ou origem de conteúdo para o KofScript.
- Ponte de APIs do app para o Kof: o código não lê o post, o usuário nem a sessão.
- Rede dentro do quadro: nada de `fetch`/`XHR` do código do autor.
- `ui.setHtml`/`innerHTML`: o script escreve texto (`textContent`), nunca markup.
- `ui` fora da página do post: sem `document`, `window`, `eval`, `Function`, storage, cookie ou
  pedido ao pai. Os eventos acontecem e terminam no quadro.
- Personalização do interpretador: um segundo runtime faria o comportamento divergir do Playground.