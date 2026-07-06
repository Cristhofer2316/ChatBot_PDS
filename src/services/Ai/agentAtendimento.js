import { openai } from "./openAiConfig.js";
import { consultarPrecoProduto } from "./functionsAtendimento.js";

const MAX_MESSAGES = 3;

export async function criarAgenteAtendimento() {
  const assistant = await openai.beta.assistants.create({
    name: "Assistente de Atendimento",
    model: "gpt-4o-mini",
    instructions: `
      Você é um assistente de atendimento rápido.
      Seu fluxo deve ter no máximo 3 mensagens com o cliente.
      Sempre mantenha respostas curtas, claras e objetivas.

      OBJETIVOS:
      - Entender o problema do cliente.
      - Coletar nome, endereço completo, e fotos quando necessário.
      - Se pedir preço de produto, chamar a função consultarPrecoProduto.
      - Se o produto não existir, ENCERRAR atendimento e avisar que um humano assumirá.
      - Se o cliente estiver confuso ou fora do escopo, ENCERRAR atendimento.
      - Após 3 mensagens, ENCERRAR atendimento automaticamente.

      Encerramento deve ser sempre:
      "Perfeito! Agora um especialista vai continuar o atendimento!"

      PERFIL:
      - Resolver o básico.
      - Coletar informações.
      - Encerrar rápido.
    `,
    tools: [
      {
        type: "function",
        function: {
          name: "consultarPrecoProduto",
          description: "Consulta o preço de um produto pelo nome",
          parameters: {
            type: "object",
            properties: {
              nome: { type: "string" }
            },
            required: ["nome"]
          }
        }
      }
    ]
  });

  console.log("Agente de atendimento criado:", assistant.id);
  return assistant.id;
}


export async function conversarAtendimento(assistant_id, mensagemUsuario, historicoCliente) {
  try {
    const thread = await openai.beta.threads.create();
    console.log("Thread atendimento:", thread.id);

    await openai.beta.threads.messages.create(thread.id, {
      role: "user",
      content: mensagemUsuario,
    });

    const run = await openai.beta.threads.runs.create(thread.id, {
      assistant_id,
    });
    console.log("Run atendimento:", run.id);

    let status = null;
    let ultimoRunData = null;

    while (true) {
      await new Promise((r) => setTimeout(r, 1500));

      const res = await fetch(
        `https://api.openai.com/v1/threads/${run.thread_id}/runs/${run.id}`,
        {
          headers: {
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
            "OpenAI-Beta": "assistants=v2",
          },
        }
      );

      const data = await res.json();
      ultimoRunData = data;
      status = data.status;

      console.log("Status:", status);

      if (status === "completed" || status === "requires_action") break;
    }

    while (status === "requires_action") {
      const toolCalls = ultimoRunData.required_action.submit_tool_outputs.tool_calls;
      const outputs = [];

      for (const call of toolCalls) {
        const args = JSON.parse(call.function.arguments || "{}");
        let resultado;

        console.log("Função chamada no atendimento:", call.function.name);

        if (call.function.name === "consultarPrecoProduto") {
          resultado = await consultarPrecoProduto(args);
        }

        outputs.push({
          tool_call_id: call.id,
          output: JSON.stringify(resultado),
        });
      }

      await fetch(
        `https://api.openai.com/v1/threads/${run.thread_id}/runs/${run.id}/submit_tool_outputs`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
            "Content-Type": "application/json",
            "OpenAI-Beta": "assistants=v2",
          },
          body: JSON.stringify({
            tool_outputs: outputs,
          }),
        }
      );

      let newRes;
      while (true) {
        await new Promise((r) => setTimeout(r, 1000));
        const resCheck = await fetch(
          `https://api.openai.com/v1/threads/${run.thread_id}/runs/${run.id}`,
          {
            headers: {
              Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
              "OpenAI-Beta": "assistants=v2",
            },
          }
        );

        newRes = await resCheck.json();
        if (newRes.status !== "in_progress") break;
      }

      status = newRes.status;
      ultimoRunData = newRes;
    }

    const mensagens = await openai.beta.threads.messages.list(thread.id);
    const resposta = mensagens.data.find((m) => m.role === "assistant");

    const texto =
      resposta?.content?.[0]?.text?.value || "Sem resposta gerada.";

    return {
      resposta: texto,
      thread_id: thread.id,
    };

  } catch (err) {
    console.error(" Erro no atendimento:", err.message);
    return {
      resposta: "Ocorreu um erro no atendimento.",
      erro: err.message
    };
  }
}
