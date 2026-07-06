import { criarAgente, conversarComAgente } from "./agent.js";

export async function processarMensagemIA(mensagem, telefone) {
  try {
    const assistantId = await criarAgente();

      const resposta = await conversarComAgente(assistantId, mensagem, telefone);


    return resposta;

  } catch (erro) {
    console.error("Erro em processarMensagemIA:", erro);
    return "Erro ao processar a mensagem.";
  }
}
