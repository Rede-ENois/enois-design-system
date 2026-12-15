import { useEffect, useRef, useState } from "react";

import { cn } from "../../../lib/utils.js";
import type { KofHtmlFrameProps } from "../../../types/patterns/kof-html-frame-props.js";
import type { MensagemIniciar } from "../../../types/patterns/kof-mensagem-iniciar.js";
import type { MensagemTema } from "../../../types/patterns/kof-mensagem-tema.js";

import { extrairScriptsKof } from "./leitura.js";
import {
  LIMITES_KOF,
  ORIGEM_KOF_PADRAO,
  PROTOCOLO_KOF,
  buscarSemCredencial,
  mensagemDoQuadro,
  prepararRuntime,
} from "./protocolo.js";
import { urlDoDocumento } from "./quadro.js";

const ALTURA_POST = 320;
const ALTURA_CAMPO = 80;

/** Por que nada rodou — falha fechada, e o motivo aparece embaixo do quadro. */
const AVISOS = {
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
 * Isolamento: o documento é um arquivo do pacote servido pela própria app (`src`), e o iframe é
 * `sandbox="allow-scripts allow-forms"` SEM `allow-same-origin`: roda numa origem OPACA, sem cookie, storage ou
 * DOM. O canal é um único `postMessage` tipado (`./protocolo`). O token da conversa é do PAI (vai no
 * `KOF_INICIAR`); a ponte do documento (texto fixado pelo hash do CSP) é quem o guarda. O
 * interpretador é buscado da própria origem, conferido pelo SHA-256 do `pacote.json` e só então
 * entregue — hash errado, nada roda.
 *
 * `src` e não `srcdoc`: num `srcdoc` o documento herda a CSP e o `X-Frame-Options` da página (a do
 * app barra script inline fora do nonce, e `DENY` barra o quadro inteiro), e o quadro fica em
 * branco sob a app servida por server. Aqui o quadro não busca nem monta o documento: a app serve
 * `/kof/kof-sandbox.html` como está (sem `X-Frame-Options`, sem `Content-Security-Policy`, sem
 * `Cross-Origin-Opener-Policy` no cabeçalho, e sem reescrever o HTML), e a CSP do próprio documento
 * manda. Ela só vale em https (o sandbox sem `allow-same-origin` exige janela de confiança).
 *
 * `html` novo remonta o quadro (a key): o documento guarda a primeira carga, e um reenvio de
 * `KOF_INICIAR` seria ignorado por ele — recarregar é o único jeito honesto.
 */
export function KofHtmlFrame({
  html,
  origem = ORIGEM_KOF_PADRAO,
  title,
  className,
  variante = "post",
  altura,
  tetoDePassos = LIMITES_KOF.passosPorScript,
  buscar = buscarSemCredencial,
  aoResultado,
  theme = "light",
}: KofHtmlFrameProps) {
  const quadro = useRef<HTMLIFrameElement>(null);
  const [alturaDaPagina, setAlturaDaPagina] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const aoResultadoRef = useRef(aoResultado);
  aoResultadoRef.current = aoResultado;
  // A conversa publica aqui o primeiro gesto do `load` (ver `aoCarregar` no render).
  const pedirPonte = useRef<(() => void) | null>(null);
  const pediLoad = useRef<(() => void) | null>(null);
  // Os valores da conversa vivem num ref estável: o efeito depende das CHAVES (html/origem), e um
  // objeto-props novo a cada render não reinicia a conversa.
  const propsRef = useRef({ html, origem, buscar });
  propsRef.current = { html, origem, buscar };
  // O tema não reinicia a conversa: o efeito lê daqui, e o outro efeito o reenvia quando muda.
  const temaRef = useRef(theme);
  temaRef.current = theme;
  // Abrir a conversa é a hora de mandar o tema: o documento é novo e começa no esquema do sistema.
  const enviarTema = useRef<(() => void) | null>(null);

  const scripts = extrairScriptsKof(html);
  // Não depende de origem de conteúdo: o documento é o do pacote e o interpretador vem da própria
  // app (`origem` vazio = mesmo endereço do documento). Basta ter script Kof.
  const pronto = scripts.length > 0;
  // Valor (não identidade) numa string: um `origem` com o mesmo conteúdo a cada render não reinicia
  // a conversa — e um prop novo a cada render não desfaz o efeito em andamento.
  const chaveOrigem = `${origem.origem}|${origem.caminhoRuntime}|${origem.caminhoPacote}`;
  // Chave barata do HTML: mudar o conteúdo remonta o iframe, e a conversa recomeça limpa.
  const chaveHtml = `${html.length}:${scripts.length}`;

  useEffect(() => {
    if (!pronto) return;
    const elemento = quadro.current;
    if (!elemento) return;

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
      // O token é do PAI, não do quadro: o anúncio da ponte vem sem token, e o quadro só aceita
      // `KOF_INICIAR`/`KOF_RUNTIME` com este. Um script de autor que consiga se passar pelo módulo
      // não tem com o que abrir a conversa.
      token = `kof-${crypto.randomUUID()}`;
      const daConversa = token;
      // O tema entra por último: por ser um efeito, o de abertura da conversa pode rodar antes de
      // o mais recente chegar neste render.
      const mandarTema = (): MensagemTema => ({
        protocolo: PROTOCOLO_KOF,
        tipo: "KOF_TEMA",
        token: daConversa,
        tema: temaRef.current,
      });
      postar(mandarTema());
      enviarTema.current = () => postar(mandarTema());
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
    // O anúncio da ponte pode ter chegado ANTES deste efeito (o iframe tem `src`: o documento
    // carrega pelo servidor e pode anunciar antes do `load` ser processado): cada `load` pede o
    // anúncio de novo, e o quadro responde enquanto não recebeu o `KOF_INICIAR`. O `load` é um só
    // para os dois caminhos (`onLoad` do React e o listener daqui), e um que chegou antes do
    // listener fica anotado em `pediLoad`.
    const pedirPronto = () => {
      if (vivo && !comecou) postar({ protocolo: PROTOCOLO_KOF, tipo: "KOF_PONTE" });
    };
    const carregou = () => {
      pediLoad.current = null;
      pedirPronto();
    };
    pedirPonte.current = pedirPronto;
    pediLoad.current = carregou;
    elemento.addEventListener("load", carregou);
    return () => {
      vivo = false;
      enviarTema.current = null;
      pedirPonte.current = null;
      pediLoad.current = null;
      window.removeEventListener("message", tratar);
      elemento.removeEventListener("load", carregou);
    };
  }, [pronto, chaveOrigem, chaveHtml, tetoDePassos]);

  // Tema trocado no app: o quadro já tem documento e tabela de esquema própria, então a mudança vai
  // por mensagem (e antes da conversa abrir o efeito acima manda o tema atual no primeiro envio).
  useEffect(() => {
    enviarTema.current?.();
  }, [theme]);

  if (!pronto) return null;

  // O `load` do iframe (no `onLoad` e no listener do efeito): o primeiro pede o anúncio à ponte. Um
  // `load` que chega antes do efeito pendurar o listener fica nomeado aqui, e o efeito o chama.
  const aoCarregar = () => {
    const carregou = pediLoad.current;
    if (carregou) carregou();
    else pedirPonte.current?.();
  };

  // Sem `altura` (post embutido e diálogo), o contêiner manda: o quadro ocupa ele inteiro e quem
  // rola é o quadro — nada de documento cortado no fundo nem espaço sobrando embaixo. Com ela, o
  // quadro cresce com o documento até o teto.
  const naAlturaDoContêiner = altura === undefined;
  const alturaDaCaixa = altura ?? (variante === "campo" ? ALTURA_CAMPO : ALTURA_POST);
  const alturaFinal =
    alturaDaPagina === null ? alturaDaCaixa : Math.max(40, Math.min(alturaDaPagina, 20_000));
  return (
    <div className={cn("w-full", naAlturaDoContêiner && "h-full", className)}>
      <iframe
        key={chaveHtml}
        ref={quadro}
        title={title}
        src={urlDoDocumento(origem.origem)}
        // A origem opaca é o ponto: sem `allow-same-origin`, o documento não vê cookie, storage nem
        // o DOM do app; com `allow-scripts`, roda o interpretador oficial. `allow-forms` só permite
        // que o Navegador dispare o `submit` do formulário do autor — sem ele o evento nem acontece;
        // navegar continua impossível, porque a CSP do quadro tem `form-action 'none'`. Os pop-ups
        // seguem as regras do quadro de página (o embed de provedor precisa deles).
        sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        loading="lazy"
        onLoad={aoCarregar}
        // O iframe nunca rola por dentro: a altura dele é a do conteúdo, e quem rola é o contêiner —
        // o post embutido, a janela do diálogo ou o campo do app (com `h-full`, dentro de um campo).
        className="h-[var(--altura-quadro)] w-full border-0 bg-transparent"
        style={{ "--altura-quadro": `${alturaFinal}px` }}
      />
      {aviso ? <p className="mt-2 text-xs text-text-subtle">{aviso}</p> : null}
    </div>
  );
}
