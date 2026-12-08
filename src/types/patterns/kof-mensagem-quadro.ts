import type { CodigoErroQuadro } from "./kof-codigo-erro.js";
import type { KofEnvelope } from "./kof-envelope.js";
import type { ResultadoKof } from "./kof-resultado.js";

/**
 * Toda mensagem do quadro para o pai passa por `mensagemDoQuadro`, que confere envelope, tipo e o
 * payload de cada um deles.
 */
export type MensagemQuadro = KofEnvelope &
  (
    | { tipo: "KOF_QUADRO_PRONTO" }
    | { tipo: "KOF_SCRIPTS"; scripts: number }
    | ({ tipo: "KOF_RESULTADO" } & ResultadoKof)
    | { tipo: "KOF_FIM"; scripts: number }
    | { tipo: "KOF_ALTURA"; altura: number }
    | { tipo: "KOF_ERRO"; codigo: CodigoErroQuadro }
  );
