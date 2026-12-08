import { webcrypto } from "node:crypto";
import { describe, expect, it } from "vitest";

import {
  PROTOCOLO_KOF,
  lerPacote,
  mensagemDoQuadro,
  prepararRuntime,
  sha256Hex,
  urlDoPacote,
  urlDoQuadro,
  urlDoRuntime,
} from "./protocolo.js";

void webcrypto; // o ambiente do teste de component garante `crypto.subtle`; aqui só documenta a fonte

const TOKEN = "t-1";
const ORIGEM = "https://conteudo.test";

const envelope = (extra: Record<string, unknown> = {}) => ({
  protocolo: PROTOCOLO_KOF,
  tipo: "KOF_ALTURA",
  token: TOKEN,
  altura: 500,
  ...extra,
});

describe("mensagemDoQuadro", () => {
  it("aceita a mensagem válida do contrato (a origem é do chamador, event.source)", () => {
    expect(mensagemDoQuadro(envelope(), TOKEN)).toMatchObject({
      tipo: "KOF_ALTURA",
      altura: 500,
    });
    expect(mensagemDoQuadro(envelope(), TOKEN)).not.toBeNull();
  });

  it("recusa token errado e protocolo de outro número", () => {
    expect(mensagemDoQuadro(envelope(), "outro")).toBeNull();
    expect(mensagemDoQuadro(envelope({ protocolo: 2 }), TOKEN)).toBeNull();
  });

  it("recusa tipo desconhecido e payloads fora do contrato", () => {
    expect(mensagemDoQuadro(envelope({ tipo: "KOF_EVAL" }), TOKEN)).toBeNull();
    expect(mensagemDoQuadro(envelope({ altura: -5 }), TOKEN)).toBeNull();
    expect(mensagemDoQuadro(envelope({ altura: "500" }), TOKEN)).toBeNull();
    expect(
      mensagemDoQuadro(
        envelope({
          tipo: "KOF_RESULTADO",
          indice: 0,
          output: "oi",
          error: null,
          linha: 3,
          altura: undefined,
        }),
        TOKEN,
      ),
    ).toMatchObject({ tipo: "KOF_RESULTADO", output: "oi" });
    expect(
      mensagemDoQuadro(
        envelope({ tipo: "KOF_RESULTADO", indice: 0, output: "oi", error: 42, linha: null }),
        TOKEN,
      ),
    ).toBeNull();
    expect(mensagemDoQuadro(envelope({ tipo: "KOF_ERRO", codigo: "QUE_SEJA" }), TOKEN)).toBeNull();
    expect(mensagemDoQuadro(null, TOKEN)).toBeNull();
    expect(mensagemDoQuadro("texto", TOKEN)).toBeNull();
  });
});

describe("URLs do quadro", () => {
  const origem = {
    origem: "https://conteudo.test",
    caminhoQuadro: "/kof/kof-sandbox.html",
    caminhoRuntime: "/kof/kof-runtime.mjs",
    caminhoPacote: "/kof/pacote.json",
  };
  it("monta os caminhos absolutos sem dobrar barras", () => {
    expect(urlDoQuadro(origem)).toBe("https://conteudo.test/kof/kof-sandbox.html");
    expect(urlDoRuntime(origem)).toBe("https://conteudo.test/kof/kof-runtime.mjs");
    expect(urlDoPacote(origem)).toBe("https://conteudo.test/kof/pacote.json");
  });
});

describe("lerPacote", () => {
  it("aceita versão e hash no formato do build", () => {
    const pacote = { versao: "0.8.1", sha256Runtime: "a".repeat(64) };
    expect(lerPacote(pacote)).toEqual(pacote);
  });
  it("recusa resto", () => {
    expect(lerPacote({ versao: "0.8", sha256Runtime: "a".repeat(64) })).toBeNull();
    expect(lerPacote({ versao: "0.8.1", sha256Runtime: "zz" })).toBeNull();
    expect(lerPacote(null)).toBeNull();
  });
});

describe("prepararRuntime", () => {
  it("confere o SHA-256 do texto contra o pacote antes de devolver", async () => {
    const texto = "export const VERSAO = '0.8.1'; // runtime de mentirinha";
    const buscar = async (url: string) => {
      if (url.endsWith("pacote.json")) {
        return JSON.stringify({ versao: "0.8.1", sha256Runtime: await sha256Hex(texto) });
      }
      return texto;
    };
    const runtime = await prepararRuntime(
      {
        origem: ORIGEM,
        caminhoQuadro: "/kof/kof-sandbox.html",
        caminhoRuntime: "/kof/kof-runtime.mjs",
        caminhoPacote: "/kof/pacote.json",
      },
      buscar,
    );
    expect(runtime.texto).toBe(texto);
    expect(runtime.versao).toBe("0.8.1");
    expect(runtime.sha256).toHaveLength(64);
  });

  it("falha fechado quando o hash não bate", async () => {
    const buscar = async (url: string) =>
      url.endsWith("pacote.json")
        ? JSON.stringify({ versao: "0.8.1", sha256Runtime: "b".repeat(64) })
        : "texto";
    await expect(
      prepararRuntime(
        {
          origem: ORIGEM,
          caminhoQuadro: "/kof/kof-sandbox.html",
          caminhoRuntime: "/kof/kof-runtime.mjs",
          caminhoPacote: "/kof/pacote.json",
        },
        buscar,
      ),
    ).rejects.toThrow();
  });
});
