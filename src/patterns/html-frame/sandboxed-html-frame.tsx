import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "../../lib/utils.js";
import type { SandboxedHtmlFrameProps } from "../../types/patterns/sandboxed-html-frame-props.js";

import { contentHeight } from "./html-frame-height.js";
import { useFrameTheme } from "./use-frame-theme.js";

/**
 * Renderiza o HTML de uma pagina dentro de um iframe isolado.
 *
 * Aqui mora a seguranca do recurso, e ela nao depende do sanitizador estar perfeito:
 *
 * - `sandbox` sem `allow-scripts`: script nenhum executa, nem com evento inline. `allow-same-origin`
 *   ENTRA de proposito, e nao afrouxa isso: quem executa script e o `allow-scripts`, que continua
 *   fora. O que a mesma origem da e o direito de o NOSSO codigo medir a altura do documento
 *   (`contentDocument`), e e assim que o quadro cresce ate o conteudo em vez de rolar por dentro.
 *   Nao acrescente `allow-scripts` aqui: com a mesma origem, isso daria ao HTML colado o mesmo
 *   poder do app (storage e sessao de quem le) — e e justamente o que o recurso evita.
 * - CSP dentro do proprio documento (`default-src 'none'`): nenhuma requisicao sai dai, entao o
 *   HTML nao consegue chamar um servidor externo nem carregar pixel de rastreio. O que segue
 *   liberado e imagem/video em https e data: com CSS inline, que e o que dá aparencia a pagina.
 * - Sem `allow-top-navigation`: o pior caso de um link e navegar dentro do quadro — e como
 *   colocamos `<base target="_blank">`, o link abre em outra aba em vez de trocar a pagina do post.
 *
 * `srcDoc` (e nao insercao por DOM) garante que o conteudo nunca e interpretado no documento do
 * app: ele nasce dentro do iframe, ja sob o sandbox.
 */
export function SandboxedHtmlFrame({
  html,
  className,
  title,
  allowSoundCloudPlayer = false,
  innerPadding = true,
  autoHeight = true,
  maxHeight,
  clip = false,
  stretchFirstChild,
  containerType = false,
  theme,
  themeStyleElementId,
  lite = false,
  onFrameDocument,
}: SandboxedHtmlFrameProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  // SoundCloud requires an opaque sandbox origin, so the parent cannot inspect or style its
  // document. The player keeps its own theme; regular HTML frames retain app theme synchronization.
  useFrameTheme(frame, theme, themeStyleElementId, !allowSoundCloudPlayer);
  // Modo lite: o iframe deixa de receber a permissão de autoplay — a página do autor continua
  // igual, só não sai tocando sozinha no meio do feed.
  const [measured, setMeasured] = useState<number | null>(null);
  // Recorte nunca cresce: a altura vem da classe, e o HTML do autor se ajusta a ela ou é cortado.
  const grows = autoHeight && !clip;
  // Capa estica o primeiro filho (o fundo do autor mora nele); janela de leitura, não. Sem a
  // prop explícita, mantém o comportamento de sempre: estica quando o quadro não cresce.
  const fill = stretchFirstChild ?? !grows;

  /**
   * Altura do conteudo, medida do lado de fora (a conta em `./html-frame-height`).
   *
   * Sem `allow-scripts` nao ha script dentro do quadro para avisar o tamanho — mas com
   * `allow-same-origin` o documento e legivel daqui, entao a conta sai no pai. O `ResizeObserver`
   * refaz a conta quando imagem ou fonte mudam o tamanho.
   */
  const measure = useCallback(() => {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    const body = doc.body;
    const root = doc.documentElement;
    const conteudo = contentHeight({
      bodyScrollHeight: body?.scrollHeight ?? 0,
      bodyOffsetHeight: body?.offsetHeight ?? 0,
      rootScrollHeight: root?.scrollHeight ?? 0,
      rootClientHeight: root?.clientHeight ?? 0,
      rootOffsetHeight: root?.offsetHeight ?? 0,
    });
    if (conteudo <= 0) return;
    // O teto é o que quebra a realimentação: sem ele, um `height: 100vh` no HTML do autor cresce
    // junto com o quadro (o `vh` É a altura do quadro), o quadro cresce junto com o conteúdo, e a
    // página não para mais de crescer. Com o teto, o quadro para — e o que sobra rola por dentro.
    const altura = maxHeight ? Math.min(conteudo, maxHeight) : conteudo;
    setMeasured((atual) => (atual === altura ? atual : altura));
  }, [maxHeight]);

  /**
   * Entrega o documento do quadro a quem declara `onFrameDocument`, nos mesmos pontos da medida:
   * agora (o `srcdoc` pode ja ter carregado) e no `load`. Leitura apenas — o documento nao e
   * escrito por aqui.
   */
  useEffect(() => {
    if (!onFrameDocument) return;
    const element = frame.current;
    if (!element) return;
    const deliver = () => onFrameDocument(element.contentDocument ?? null);
    element.addEventListener("load", deliver);
    deliver();
    return () => {
      element.removeEventListener("load", deliver);
      onFrameDocument(null);
    };
  }, [onFrameDocument, html]);

  useEffect(() => {
    if (!grows) return;
    const element = frame.current;
    if (!element) return;

    let observer: ResizeObserver | null = null;
    const attach = () => {
      measure();
      const body = element.contentDocument?.body;
      if (body && typeof ResizeObserver !== "undefined") {
        observer?.disconnect();
        observer = new ResizeObserver(() => measure());
        observer.observe(body);
      }
    };

    element.addEventListener("load", attach);
    // O `srcdoc` pode ter carregado antes deste efeito (primeira pintura): mede agora tambem.
    attach();
    window.addEventListener("resize", measure);

    return () => {
      element.removeEventListener("load", attach);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [grows, html, measure]);

  /**
   * Quadro de página: o quadro preenche o pai, o documento dentro dele recebe essa altura, a
   * medida do conteúdo sai DEPOIS, e só então o quadro passa a ter a altura do conteúdo.
   *
   * Isso não é detalhe de ordem: o quadro nasce escondido (`visibility:hidden`) porque a primeira
   * pintura ainda não sabe o tamanho. Sem este passo, a página media dentro de uma janela de
   * alguns pixels e o quadro "crescia" até a altura do primeiro elemento — virava uma faixa com o
   * topo da página, e a página inteira ficava escondida atrás da rolagem de dentro.
   *
   * O `load` entra aqui de proposito: quando ele chega, o fim do efeito abaixo ja apagou a altura
   * gravada no `<html>` (o `srcdoc` e reconstruido a cada render). Sem aplicar de novo, a pagina
   * media numa janela de zero pixel, a conta dava zero, e o quadro ficava escondido para sempre.
   */
  useEffect(() => {
    if (!containerType || !grows) return;
    const element = frame.current;
    if (!element) return;

    const apply = () => {
      const root = element.contentDocument?.documentElement;
      const altura = elementHeight(element);
      if (!root || altura <= 0) return;
      root.style.height = `${altura}px`;
    };
    const handleLoad = () => {
      apply();
      measure();
    };

    apply();
    measure();
    element.addEventListener("load", handleLoad);
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => apply());
    observer?.observe(element);
    return () => {
      element.removeEventListener("load", handleLoad);
      observer?.disconnect();
    };
  }, [containerType, grows, measure]);

  const frameStyle: Record<string, string | number> = { colorScheme: theme };
  if (grows && measured) {
    frameStyle.height = measured;
  }
  if (containerType && grows && !measured) {
    frameStyle.visibility = "hidden";
  }

  return (
    <iframe
      ref={frame}
      title={title}
      srcDoc={buildDocument(html, innerPadding, clip, fill, containerType)}
      // Por padrão, o HTML colado não recebe scripts e mantém origem legível apenas para a medição.
      // O modo SoundCloud troca a origem legível por origem opaca e libera scripts para o iframe
      // aninhado; a CSP continua bloqueando scripts do documento e restringindo frames ao player.
      // `autoplay` delega a permissão pedida pelo autor; com som, o navegador exige gesto de quem lê.
      sandbox={
        allowSoundCloudPlayer
          ? "allow-scripts allow-popups allow-popups-to-escape-sandbox"
          : "allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      }
      allow={lite ? "fullscreen" : "autoplay; fullscreen"}
      allowFullScreen
      referrerPolicy="no-referrer"
      loading="lazy"
      // Sem borda, cantos ou sombra por padrão: quem envolve (card do post, card "Sobre") já dá o
      // acabamento, e a página deve encostar nas bordas em vez de flutuar dentro de uma moldura.
      // Quem quiser moldura passa a classe (o diálogo "Abrir página", por exemplo).
      // `border-0` e `bg-transparent` são obrigatórios, não estilo: o navegador desenha uma borda
      // clara de 2px em todo iframe por padrão, e o fundo branco aparecia atrás do conteúdo do autor
      // em tema escuro. Sem os dois, sobra uma "bordinha branca" em volta de tudo que é HTML/CSS.
      className={cn("w-full border-0 bg-transparent", className)}
      // A classe do chamador continua valendo como altura ate a medida chegar (o SSR nao mede):
      // o estilo em linha e que manda depois dela.
      style={frameStyle}
    />
  );
}

/** Altura renderizada do quadro, em pixels: o número que o documento dele recebe como janela. */
function elementHeight(element: HTMLIFrameElement | null): number {
  return Math.round(element?.getBoundingClientRect().height ?? 0);
}

/**
 * Politica aplicada por dentro do quadro: sem script, sem formulario e sem rede — exceto imagem e
 * midia em https (ou embutidas em data:), que sao o conteudo que a pagina legitimamente carrega e o
 * player SoundCloud, que precisa de um quadro filho para aparecer. O host e fixo e restrito: outros
 * quadros continuam bloqueados.
 */
const FRAME_CSP = [
  "default-src 'none'",
  "img-src https: data:",
  "media-src https: data:",
  "font-src data:",
  "style-src 'unsafe-inline'",
  // O que já está implícito no `default-src 'none'` vai escrito: a lista é a auditoria da política.
  // Quadro dentro de quadro, plugin, formulário, requisição de dados e worker ficam de fora — nenhuma
  // dessas portas existe no que a página precisa fazer.
  "frame-src https://w.soundcloud.com",
  "object-src 'none'",
  "connect-src 'none'",
  "worker-src 'none'",
  "form-action 'none'",
].join("; ");

/**
 * Aparencia base da pagina colada. Entra ANTES do `<style>` do autor, entao o CSS dele sobrescreve
 * o que quiser. Fundos e textos usam `light-dark()`: o pai grava `color-scheme` light ou dark no
 * quadro, e a cor acompanha o tema do app em vez do sistema operacional.
 */
function buildBaseCss(
  innerPadding: boolean,
  clip: boolean,
  fill: boolean,
  containerType: boolean,
): string {
  const padding = innerPadding ? "14px 16px" : "0";
  // Faixa recortada (capa): o que passar da altura do quadro fica escondido em vez de virar barra
  // de rolagem — barra dentro de uma capa denuncia que ali dentro tem uma página, e não uma faixa.
  const overflow = clip ? "overflow:hidden" : "";
  // A frame with a fixed height (a cover) hands that height down, so an author's `height:100%`
  // fills the strip instead of collapsing to its content. A frame that grows with its content
  // must not: the page would measure its own height and feed it back.
  // Página: o `<html>` preenche a janela ATUAL do quadro (que o pai ajusta antes de medir), para
  // valerem as dinâmicas dela — barra de rolagem, 50vh, `position:sticky` — como numa aba.
  const height = fill || containerType ? "height:100%;" : "";
  const stretch = fill ? "\nbody>:first-child{min-height:100%}" : "";
  return `*{box-sizing:border-box}
html,body{margin:0;${height}${overflow}}${stretch}
body{background:transparent;color:light-dark(#1a1a1a,#e8e6ff);color-scheme:light dark;padding:${padding};overflow-wrap:break-word;
font:400 14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
h1,h2,h3,h4,h5,h6{line-height:1.25;margin:.6em 0 .4em}
p{margin:.5em 0}
img,video,svg,canvas{max-width:100%;height:auto}
figure{margin:.8em 0}
audio{width:100%}
figcaption{font-size:12px;color:light-dark(#666,#b3b0c9);margin-top:4px}
a{color:light-dark(#7c3aed,#c4b5fd)}
ul,ol{padding-left:1.4em}
table{border-collapse:collapse;max-width:100%;font-size:13px}
th,td{border:1px solid light-dark(#e3e3e3,#3f3d55);padding:5px 8px;text-align:left}
pre{overflow-x:auto;background:light-dark(#f5f5f5,#221f33);color:light-dark(#1a1a1a,#e8e6ff);padding:10px;border-radius:8px}
code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px}
blockquote{margin:.6em 0;padding-left:12px;border-left:3px solid light-dark(#ddd,#4a4860);color:light-dark(#555,#c8c6dc)}
/* Onde vai um player embutido: o quadro não roda script, então o vídeo/áudio aparece logo abaixo
   da página. Aqui fica a marca do lugar dele, para a página não perder a referência visual. */
[data-enois-embed]{display:block;aspect-ratio:16/9;background:light-dark(#f2f2f5,#221f33);border-radius:10px;
border:1px dashed light-dark(#cfcfd6,#4a4860);margin:.8em 0}`;
}

function buildDocument(
  html: string,
  innerPadding: boolean,
  clip: boolean,
  fill: boolean,
  containerType: boolean,
): string {
  return [
    '<!doctype html><html lang="pt-BR"><head>',
    `<meta http-equiv="Content-Security-Policy" content="${FRAME_CSP}">`,
    // Viewport de celular: e o tamanho do quadro, entao o HTML se comporta como numa tela de
    // telefone (e o print sai inteiro, sem rolagem).
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<base target="_blank">',
    `<style>${buildBaseCss(innerPadding, clip, fill, containerType)}</style>`,
    "</head><body>",
    html,
    "</body></html>",
  ].join("");
}
