import { useEffect, useRef, useState } from "react";

import { cn } from "../../../lib/utils.js";
import type { KofHtmlFrameProps } from "../../../types/patterns/kof-html-frame-props.js";
import type { MensagemIniciar } from "../../../types/patterns/kof-mensagem-iniciar.js";
import type { MensagemPonte } from "../../../types/patterns/kof-mensagem-ponte.js";

import { extrairScriptsKof } from "./leitura.js";
import {
  LIMITES_KOF,
  ORIGEM_KOF_PADRAO,
  PROTOCOLO_KOF,
  buscarSemCredencial,
  mensagemDoQuadro,
  prepararRuntime,
  urlDoQuadro,
} from "./protocolo.js";

const ALTURA_PADRAO = 320;

/**
 * A pagina com KofScript: o HTML do autor num quadro ISOLADO (origem de conteudo, sandbox sem
 * `allow-same-origin`) que roda os `<script type="text/kof">` com o interpretador oficial.
 *
 * Por que um quadro so para isto, e nao `SandboxedHtmlFrame`: o quadro de leitura nao roda script
 * e deixa o documento legivel daqui (para medir). O codigo do autor precisa do OPOSTO — rodar, e
 * nao alcancar nada do app. Entao: origem opaca, um unico canal `postMessage` tipado (ver
 * `./protocolo`), e o pai so fala com o quadro depois do `KOF_QUADRO_PRONTO` dele. O token da
 * conversa e do PAI (vai no `KOF_INICIAR`); o primeiro anuncio traz `null`.
 *
 * O interpretador nao viaja com o app: o pai o baixa da origem do quadro, confere o SHA-256 do
 * `pacote.json` do build, e so entao entrega o texto. Se o hash nao bate, o quadro nao recebe nada
 * e a pagina aparece sem os scripts — falha fechada, com aviso.
 *
 * `html` novo remonta o quadro (a key): o documento do quadro guarda a primeira carga, e um
 * reenvio de `KOF_INICIAR` seria ignorado por ele — recarregar e o unico jeito honesto.
 */
export function KofHtmlFrame({
  html,
  origem = ORIGEM_KOF_PADRAO,
  title,
  className,
  altura = ALTURA_PADRAO,
  tetoDePassos = LIMITES_KOF.passosPorScript,
  buscar = buscarSemCredencial,
  aoResultado,
}: KofHtmlFrameProps) {
  const quadro = useRef<HTMLIFrameElement>(null);
  const [alturaDaPagina, setAlturaDaPagina] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const aoResultadoRef = useRef(aoResultado);
  aoResultadoRef.current = aoResultado;
  // Os valores da conversa vivem num ref estável: o efeito depende das CHAVES (html/origem), e
  // um objeto-props novo a cada render não reinicia a conversa nem desregistra o efeito no meio.
  const propsRef = useRef({ html, origem, buscar });
  propsRef.current = { html, origem, buscar };

  const scripts = extrairScriptsKof(html);
  const temScripts = scripts.length > 0;
  const pronto = temScripts && origem.origem !== "";
  // Identidade estavel da origem para o efeito (o objeto pode ser novo a cada render).
  const chaveOrigem = `${origem.origem}|${origem.caminhoQuadro}|${origem.caminhoRuntime}|${origem.caminhoPacote}`;
  // Chave barata do HTML: mudar a pagina remonta o iframe, e o recado do quadro recomeca limpo.
  const chaveHtml = `${html.length}:${scripts.length}`;

  useEffect(() => {
    if (!pronto) return;
    const elemento = quadro.current;
    if (!elemento) return;

    const { html, origem, buscar } = propsRef.current;
    const origemQuadro = new URL(urlDoQuadro(origem)).origin;
    let token: string | null = null;
    let vivo = true;

    // A origem do quadro é OPACA (sandbox sem `allow-same-origin`): o navegador entrega as mensagens
    // dele com `origin: "null"`, e um `postMessage` com `targetOrigin` fixo nem chegaria nele — por
    // isso o envio vai a `"*"`. Quem identifica o quadro é `event.source` (a janela DESTE iframe) e
    // o token do anúncio; a origem "null" (ou a origem do quadro sem sandbox, em testes) só fecha o
    // filtro. O conteúdo que vai por esse canal é o HTML público da página e o interpretador.
    const origemDoQuadro = (origemRecebida: string) =>
      origemRecebida === "null" || origemRecebida === origemQuadro;

    const postar = (mensagem: object) => elemento.contentWindow?.postMessage(mensagem, "*");

    const terminar = (motivo: string) => {
      if (!vivo) return;
      vivo = false;
      setAviso(motivo);
    };

    const abrirConversa = () => {
      // O token e do PAI, nao do quadro: o primeiro anuncio (da ponte do documento) vem sem token,
      // e o quadro so aceita o `KOF_INICIAR` com este. O texto do quadro e o unico script alem da
      // ponte que o CSP deixa rodar (hash), mas o token e o runtime ficam fora do texto — um script
      // de autor que consiga se passar pelo modulo nao tem com que abrir a conversa.
      token = `kof-${crypto.randomUUID()}`;
      const daConversa = token;
      const iniciar: MensagemIniciar = {
        protocolo: PROTOCOLO_KOF,
        tipo: "KOF_INICIAR",
        token: daConversa,
        html,
        tetoDePassos,
      };
      postar(iniciar);
      void (async () => {
        try {
          const runtime = await prepararRuntime(origem, buscar);
          if (!vivo) return;
          postar({ protocolo: PROTOCOLO_KOF, tipo: "KOF_RUNTIME", token: daConversa, runtime });
        } catch {
          terminar("Não foi possível carregar o interpretador do KofScript.");
        }
      })();
    };

    const tratar = (event: MessageEvent) => {
      if (!vivo) return;
      if (event.source !== elemento.contentWindow || !origemDoQuadro(event.origin)) return;
      const dados = event.data as Record<string, unknown> | null;
      // O anuncio abre a conversa — venha ele da ponte (sem token) ou do modulo (com este token).
      if (
        token === null &&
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
              ? "Um dos scripts do KofScript passa do tamanho máximo."
              : mensagem.codigo === "HTML_GRANDE"
                ? "A página passa do tamanho máximo para o KofScript."
                : "O interpretador do KofScript foi recusado pelo quadro.",
          );
          return;
        default:
          return;
      }
    };

    window.addEventListener("message", tratar);
    // O anuncio pode ter chegado ANTES deste efeito (quadro carregado de cache): cada `load` pede
    // o aviso de novo, e o quadro re-anuncia enquanto nao recebeu o `KOF_INICIAR`.
    const pedirPronto = () => postar({ protocolo: PROTOCOLO_KOF, tipo: "KOF_PONTE" });
    elemento.addEventListener("load", pedirPronto);
    return () => {
      vivo = false;
      window.removeEventListener("message", tratar);
      elemento.removeEventListener("load", pedirPronto);
    };
  }, [pronto, chaveOrigem, chaveHtml, tetoDePassos]);

  if (!pronto) return null;

  const alturaFinal =
    alturaDaPagina === null ? altura : Math.max(40, Math.min(alturaDaPagina, 20_000));
  return (
    <div className={cn("w-full", className)}>
      <iframe
        key={chaveHtml}
        ref={quadro}
        title={title}
        src={urlDoQuadro(origem)}
        // A origem opaca e o ponto: sem `allow-same-origin`, o documento nao ve cookie, storage nem
        // o DOM do app; com `allow-scripts`, roda o interpretador oficial. Os pop-ups seguem as
        // regras do quadro de pagina (o embed de provedor precisa deles).
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        loading="lazy"
        className="h-(--altura-quadro) w-full border-0 bg-transparent"
        style={{ "--altura-quadro": `${alturaFinal}px` }}
      />
      {aviso ? <p className="mt-2 text-xs text-text-subtle">{aviso}</p> : null}
    </div>
  );
}
