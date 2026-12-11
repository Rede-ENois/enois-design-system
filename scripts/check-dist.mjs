// Imports every package entrypoint from dist in plain Node, the way SSR and tests load it:
// fails on extensionless relative imports and on anything that only works inside a bundler.
//
// Também garante o `kof/` da raiz: é essa pasta que o front leva inteira para o `public/`, e ela
// não pode ficar defasada do `dist/kof` que vai no pacote publicado.
import { readFileSync } from "node:fs";

const { exports } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

for (const [entry, target] of Object.entries(exports)) {
  const file = typeof target === "string" ? target : target.import;
  if (!file.endsWith(".js")) continue;
  await import(new URL(`../${file}`, import.meta.url));
  console.log(`ok ${entry}`);
}

for (const nome of ["kof-runtime.mjs", "pacote.json", "kof-sandbox.html"]) {
  const publico = readFileSync(new URL(`../kof/${nome}`, import.meta.url), "utf8");
  const empacotado = readFileSync(new URL(`../dist/kof/${nome}`, import.meta.url), "utf8");
  if (publico !== empacotado) throw new Error(`kof/${nome} e dist/kof/${nome} divergem`);
  console.log(`ok kof/${nome}`);
}
