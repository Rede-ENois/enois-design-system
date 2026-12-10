import { useEffect, useRef, useState } from "react";

import { cn } from "../../../lib/utils.js";
import type { KofHtmlFrameProps } from "../../../types/patterns/kof-html-frame-props.js";
import type { MensagemIniciar } from "../../../types/patterns/kof-mensagem-iniciar.js";

import { extrairScriptsKof } from "./leitura.js";
import {
  LIMITES_KOF,
  ORIGEM_KOF_PADRAO,
  PROTOCOLO_KOF,
  buscarSemCredencial,
  mensagemDoQuadro,
  prepararRuntime,
} from "./protocolo.js";
import { documentoDoQuadro, urlDoDocumento } from "./quadro.js";

const ALTURA_POST = 320;
const ALTURA_CAMPO = 80;

/** Por que nada rodou — falha fechada, e o motivo aparece embaixo do quadro. */
const AVISOS = {
  frameUnavailable: "Não foi possível carregar o quadro do KofScript.",
  runtimeUnavailable: "Não foi possível carregar o interpretador do KofScript.",
  htmlTooLarge: "O conteúdo passa do tamanho máximo para o KofScript.",
  scriptTooLarge: "Um dos scripts do KofScript passa do tamanho máximo.",
  runtimeRejected: "O interpretador do KofScript foi recusado pelo quadro.",
} as const;

/**
 * O HTML de QUALQUER superfície do É Nóis que traz `<script type="text/kof">` — post, página, bio,
 * capa, banner, blog, projeto — num quadro que roda os scripts com o interpretador oficial.
 *
 * Por que um quadro só para isto, e não o `SandboxedHtmlFrame`: o quadro de leitura não roda script
 * e deixa o documento legível daqui (para medir). O código do autor precisa do OPOSTO — rodar, e
 * não alcançar nada do app.
 *
 * Isolamento (versão 0.50): o documento é o do build do pacote (`dist/kof/kof-sandbox.html`,
 * servido pela própria app), entra por **`srcdoc`** — a mesma origem do app,
 * mas o iframe é `sandbox="allow-scripts"` SEM `allow-same-origin`: o documento roda numa origem
 * OPACA, sem cookie, storage ou DOM. O canal é um único `postMessage` tipado (`./protocolo`).
 * O token da conversa é do PAI (vai no `KOF_INICIAR`); a ponte do documento (script fixado pelo hash
 * do CSP) é quem o guarda. O interpretador é buscado da própria origem, conferido pelo SHA-256 do
 * `pacote.json` e só então entregue — hash errado, nada roda. O documento chega pelo mesmo caminho
 * (busca `buscar`), com os hashes trocados aqui dentro (`quadro.ts`).
 *
 * `html` novo remonta o quadro (a key): o documento do quadro guarda a primeira carga, e um reenvio
 * de `KOF_INICIAR` seria ignorado por ele — recarregar é o único jeito honesto.
 */
export function KofHtmlFrame({
  html,
  origem = ORIGEM_KOF_PADRAO,
  title,
  className,
  variante = "post",
  altura = variante === "campo" ? ALTURA_CAMPO : ALTURA_POST,
  tetoDePassos = LIMITES_KOF.passosPorScript,
  buscar = buscarSemCredencial,
  aoResultado,
}: KofHtmlFrameProps) {
  const quadro = useRef<HTMLIFrameElement>(null);
  const [alturaDaPagina, setAlturaDaPagina] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // O documento do quadro vem da própria origem (o build copia a fonte para `public/kof/`); até
  // chegar, não há o que embutir — e um `srcdoc` vazio seria um quadro em branco sem aviso.
  const [documento, setDocumento] = useState<string | null>(null);
  const aoResultadoRef = useRef(aoResultado);
  aoResultadoRef.current = aoResultado;
  // Os valores da conversa vivem num ref estável: o efeito depende das CHAVES (html/origem), e um
  // objeto-props novo a cada render não reinicia a conversa.
  const propsRef = useRef({ html, origem, buscar });
  propsRef.current = { html, origem, buscar };

  const scripts = extrairScriptsKof(html);
  // Não depende de origem de conteúdo: o documento é o do pacote (srcdoc) e o interpretador vem da
  // própria app (`origem` vazio = mesmo endereço do documento). Basta ter script Kof.
  const pronto = scripts.length > 0;
  // Valor (não identidade) numa string: um `origem` com o mesmo conteúdo a cada render não reinicia
  // a conversa — e um prop novo a cada render não desfaz o efeito em andamento.
  const chaveOrigem = `${origem.origem}|${origem.caminhoRuntime}|${origem.caminhoPacote}`;
  // Chave barata do HTML: mudar o conteúdo remonta o iframe, e a conversa recomeça limpa.
  const chaveHtml = `${html.length}:${scripts.length}`;

  useEffect(() => {
    if (!pronto) return;
    let vivo = true;
    void (async () => {
      try {
        const fonte = await propsRef.current.buscar(urlDoDocumento(propsRef.current.origem.origem));
        if (vivo) setDocumento(documentoDoQuadro(fonte));
      } catch {
        if (vivo) setAviso(AVISOS.frameUnavailable);
      }
    })();
    return () => {
      vivo = false;
    };
  }, [pronto, chaveOrigem]);

  // A conversa começa com o documento (o efeito depende dele): a `key` do iframe muda junto com o
  // `srcdoc`, e o efeito enxerga o elemento novo antes do `load`.
  useEffect(() => {
    if (!pronto) return;
    const elemento = quadro.current;
    // Sem o documento ainda não há quadro para conversar: o efeito sai e volta quando ele chega
    // (e o `load` do `srcdoc` pede o anúncio).
    if (!elemento || documento === null) return;

    const { html, origem, buscar } = propsRef.current;
    let token: string | null = null;
    let comecou = false;
    let vivo = true;

    // As mensagens do quadro chegam com `origin: "null"` (origem opaca), e um `postMessage` com
    // `targetOrigin` fixo nem chegaria nele — por isso o envio vai a `"*"`. Quem identifica o quadro
    // é `event.source` (a janela DESTE iframe) e o token do anúncio; o `origin` só fecha o filtro:
    // `"null"` ou a própria origem do documento (nos testes, o quadro sem sandbox).
    const origemDoQuadro = (origemRecebida: string) =>
      origemRecebida === "null" ||
      origemRecebida === "" ||
      origemRecebida === origem.origem ||
      origemRecebida === window.location.origin;

    const postar = (mensagem: object) => elemento.contentWindow?.postMessage(mensagem, "*");

    const terminar = (motivo: string) => {
      if (!vivo) return;
      vivo = false;
      setAviso(motivo);
    };

    const abrirConversa = () => {
      if (comecou) return;
      comecou = true;
      // O token é do PAI, não do quadro: o primeiro anúncio (da ponte do documento) vem sem token,
      // e o quadro só aceita `KOF_INICIAR`/`KOF_RUNTIME` com este. Um script de autor que consiga se
      // passar pelo módulo não tem com o que abrir a conversa.
      token = `kof-${crypto.randomUUID()}`;
      const daConversa = token;
      // Os dois envios saem juntos: o quadro aceita `KOF_RUNTIME` e `KOF_INICIAR` em qualquer ordem
      // (guarda o interpretador até o início chegar). Abrir a conversa não pode esperar rede — o
      // token existe a partir daqui, e nada do quadro é processado antes dele.
      void (async () => {
        try {
          const runtime = await prepararRuntime(origem, buscar);
          if (!vivo) return;
          // O interpretador primeiro: o quadro importa e já pode rodar quando o início chegar.
          postar({ protocolo: PROTOCOLO_KOF, tipo: "KOF_RUNTIME", token: daConversa, runtime });
          const iniciar: MensagemIniciar = {
            protocolo: PROTOCOLO_KOF,
            tipo: "KOF_INICIAR",
            token: daConversa,
            html,
            tetoDePassos,
          };
          postar(iniciar);
        } catch {
          terminar(AVISOS.runtimeUnavailable);
        }
      })();
    };

    const tratar = (event: MessageEvent) => {
      if (!vivo) return;
      if (event.source !== elemento.contentWindow || !origemDoQuadro(event.origin)) return;
      const dados = event.data as Record<string, unknown> | null;
      // O anúncio abre a conversa — venha ele da ponte (sem token) ou do módulo (com este token).
      if (
        !comecou &&
        dados !== null &&
        typeof dados === "object" &&
        dados.protocolo === PROTOCOLO_KOF &&
        dados.tipo === "KOF_QUADRO_PRONTO" &&
        (dados.token === null || typeof dados.token === "string")
      ) {
        abrirConversa();
        return;
      }
      if (token === null) return;
      const mensagem = mensagemDoQuadro(dados, token);
      if (!mensagem) return;
      switch (mensagem.tipo) {
        case "KOF_ALTURA":
          setAlturaDaPagina(mensagem.altura);
          return;
        case "KOF_RESULTADO":
          aoResultadoRef.current?.({
            indice: mensagem.indice,
            output: mensagem.output,
            error: mensagem.error,
            linha: mensagem.linha,
          });
          return;
        case "KOF_ERRO":
          terminar(
            mensagem.codigo === "SCRIPT_GRANDE"
              ? AVISOS.scriptTooLarge
              : mensagem.codigo === "HTML_GRANDE"
                ? AVISOS.htmlTooLarge
                : AVISOS.runtimeRejected,
          );
          return;
        default:
          return;
      }
    };

    window.addEventListener("message", tratar);
    // O anúncio da ponte pode ter chegado ANTES deste efeito (quadro já carregado): cada `load` pede
    // o anúncio de novo, e o quadro responde enquanto não recebeu o `KOF_INICIAR`. O primeiro pedido
    // sai quando o iframe está no documento (em `onLoad` do React, que cobre o `load` já ocorrido).
    const pedirPronto = () => {
      if (!comecou) postar({ protocolo: PROTOCOLO_KOF, tipo: "KOF_PONTE" });
    };
    elemento.addEventListener("load", pedirPronto);
    // Nada de pedido imediato: o `load` de um `srcdoc` chega logo depois do parse do documento, e um
    // pedido cedo demais correria com o anúncio da própria ponte (que também abre a conversa, com o
    // mesmo resultado). Um pedido por `load`, sempre antes de a conversa abrir, basta.
    return () => {
      vivo = false;
      window.removeEventListener("message", tratar);
      elemento.removeEventListener("load", pedirPronto);
    };
  }, [pronto, chaveOrigem, chaveHtml, tetoDePassos, documento]);

  if (!pronto) return null;

  const alturaFinal =
    alturaDaPagina === null ? altura : Math.max(40, Math.min(alturaDaPagina, 20_000));
  // No campo, o contêiner não passa da altura pedida: o conteúdo que cresce não pode esticar o
  // diálogo acima do quadro. O excedente rola DENTRO do iframe (o documento dele tem o próprio
  // scroll), como na prévia do editor — é o campo, não uma página embutida. A página embutida
  // (`post`) não leva teto: quem rola ali é o contêiner do post. O teto e a altura do iframe saem
  // das MESMAS variáveis, um valor por variante.
  return (
    <div
      className={cn(
        "w-full",
        variante === "campo" && "max-h-[var(--altura-quadro-max)]",
        className,
      )}
      style={{
        "--altura-quadro": `${alturaFinal}px`,
        "--altura-quadro-max": variante === "campo" ? `${altura}px` : "none",
      }}
    >
      <iframe
        key={chaveHtml}
        ref={quadro}
        title={title}
        srcDoc={documento ?? undefined}
        // A origem opaca é o ponto: sem `allow-same-origin`, o documento não vê cookie, storage nem
        // o DOM do app; com `allow-scripts`, roda o interpretador oficial. Os pop-ups seguem as
        // regras do quadro de página (o embed de provedor precisa deles).
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        loading="lazy"
        // O iframe nunca rola por dentro: a altura dele é a do conteúdo, e quem rola é o contêiner —
        // o post embutido, a janela do diálogo ou o campo do app (com `h-full`, dentro de um campo).
        className="h-[var(--altura-quadro)] w-full border-0 bg-transparent"
      />
      {aviso ? <p className="mt-2 text-xs text-text-subtle">{aviso}</p> : null}
    </div>
  );
}
