// A pasta que o build monta e o front leva inteira para o `public/` do app. Fica na raiz do pacote:
// `files` publica só `dist`, então ela não entra no tarball — quem publica ao mesmo tempo copia para
// `dist/kof` (`preparar-pacote.mjs`), e o `test:dist` parte da raiz.
export const PASTA_KOF = "kof";

/** O que copiar: o caminho absoluto do arquivo ou o texto já montado, e o nome no destino. */
export function arquivosDoKof(documentoDoQuadro) {
  return [
    [
      new URL("../src/patterns/html-frame/kof/kof-runtime.mjs", import.meta.url).pathname,
      "kof-runtime.mjs",
    ],
    [
      new URL("../src/patterns/html-frame/kof/pacote.json", import.meta.url).pathname,
      "pacote.json",
    ],
    [documentoDoQuadro, "kof-sandbox.html"],
  ];
}
