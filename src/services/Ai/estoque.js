import { processarMensagemIA } from "./iaCore.js";

export async function processarMensagemEstoque(texto, telefone) {
  return await processarMensagemIA(texto, telefone);
}
