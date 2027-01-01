import type { MessagesOverride } from "../types/messages/messages-override.js";
import type { Messages } from "../types/messages/messages.js";

import { defaultMessages } from "./default-messages.js";

/** Overrides replace single keys, so the app can change one label without restating the rest. */
export function mergeMessages(overrides: MessagesOverride = {}): Messages {
  // O union de mensagens de todos os componentes é grande demais para o TypeScript indexar direto
  // em alguns pontos; tratamos como mapa de strings aqui, sem mudar o contrato público.
  const byComponent = overrides as Record<string, Record<string, unknown> | undefined>;
  return Object.fromEntries(
    Object.entries(defaultMessages).map(([component, messages]): [string, unknown] => [
      component,
      { ...(messages as Record<string, unknown>), ...byComponent[component] },
    ]),
  ) as Messages;
}
