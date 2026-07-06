import { criarAgenteAtendimento, conversarAtendimento } from "./agentAtendimento.js";

const estadoAtendimento = new Map();

export async function processarMensagemAtendimento(texto, telefone) {
  if (!estadoAtendimento.has(telefone)) {
    console.log("Iniciando atendimento do cliente:", telefone);

    estadoAtendimento.set(telefone, {
      contador: 1,
      thread_id: null,
      agente_id: null
    });

    return (
      "Olá! 👋 Sou o atendente virtual.\n\n" +
      "Para te ajudar melhor, envie uma descrição do seu problema e, se possível, uma foto da porta ou da fechadura.\n\n" +
      "Em seguida, um profissional humano irá continuar o atendimento 😊"
    );
  }

  let estado = estadoAtendimento.get(telefone);

  if (estado.contador >= 3) {
    estadoAtendimento.delete(telefone);

    return (
      "Perfeito! Já consegui coletar tudo o que preciso.\n" +
      "Agora um especialista humano vai continuar o atendimento! 😊"
    );
  }

  if (!estado.agente_id) {
    estado.agente_id = await criarAgenteAtendimento();
  }

  const respostaIA = await conversarAtendimento(
    estado.agente_id,
    texto,
    estado.thread_id
  );

  estado.thread_id = respostaIA.thread_id;

  estado.contador++;

  if (respostaIA.resposta.includes("encaminhar")) {
    estadoAtendimento.delete(telefone);
  }

  return respostaIA.resposta;
}
