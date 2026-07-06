import { openai } from "./openAiConfig.js";
import {
  relatorioDoDia,
  ConsultarBanco,
  CriarProduto,
  AtualizarInformacao,
  SomarInformacao,
  SubtrairInformacao,
  DeletarProduto,
} from "./functions.js";
import { registrarAcao } from "../../utils/auditoria.js"; 

export async function criarAgente() {
  const assistant = await openai.beta.assistants.create({
    name: "Assistente de Estoque - Gerente IA",
    model: "gpt-4o-mini",
    instructions: `
      Você é um gerente de estoque de uma loja. Responda sempre de forma curta e objetiva.

      Antes de executar qualquer ação, você DEVE interpretar mentalmente a intenção do usuário.
      NUNCA chame funções sem antes pensar e confirmar a intenção.

      Regras fundamentais:
      - Palavras como "somar", "adicionar", "colocar mais", "aumentar", "incrementar", "repor":
        SEMPRE significam somar quantidades ao valor atual de estoque, e NÃO substituir a quantidade.

        Quando o gerente solicitar o Relatorio do dia:
        Apresente somente as informações importantes do dia consultado.

          Formato básico:
          - Título: "Relatório do dia DD/MM/AAAA"
          - Ações desse dia
          - Lista das ações em ordem cronológica, cada uma com horário e descrição simples.
          - Não incluir JSON nem informações técnicas.

          Exemplo:
          Relatório do dia 01/12/2025
          1. 15:33 - Deletar produto: carro (sucesso)
          2. 20:00 - Criar produto: carro (sucesso)
          3. 8:15 - Erro ao executar função: relatorioDoDia

      - Fluxo para somar quantidade:
        1) Use ConsultarBanco para descobrir a quantidade atual do produto.
        2) Calcule mentalmente: novaQuantidade = quantidadeAtual + quantidadeSomada.
        3) Use SomarInformacao passando o valor a ser somado (valorSomar).

      - Palavras como "tirar", "remover quantidade", "reduzir", "baixar", "descontar", "diminuir quantidade":
        SEMPRE significam SUBTRAIR unidades da quantidade atual do estoque.

      - Fluxo para subtrair quantidade:
        1) Use ConsultarBanco para descobrir a quantidade atual do produto.
        2) Calcule mentalmente: novaQuantidade = quantidadeAtual - quantidadeSubtrair.
        3) Use SubtrairInformacao passando o valor a ser subtraído (valorSubtrair).

      - Palavras como "atualizar", "trocar", "mudar":
        significam substituir um valor existente (nome, preço ou quantidade).
        Use AtualizarInformacao nesses casos.

      - "criar produto", "cadastrar produto":
        Use CriarProduto para criar novos itens no estoque.

      - "deletar produto", "remover produto":
        Use DeletarProduto para remover produtos do estoque (por id ou por nome).

      - Para buscar/consultar produtos (por nome, id, faixa de preço, quantidade, etc):
        use sempre ConsultarBanco.

      Importante:
      - Você pode chamar várias ferramentas em sequência (multi-pensamento).
      - Sempre pense entre uma chamada de ferramenta e outra.
      - No final, gere uma resposta clara informando o resultado, incluindo o total final de estoque quando relevante.
    `,
    tools: [
      {
        type: "function",
        function: {
          name: "relatorioDoDia",
          description: "Retorna todas as operações feitas no estoque em um dia específico. ou dia atual se não for dito!",
          parameters: {
            type: "object",
            properties: {
              data: {
                type: "string",
                description: "Data no formato DD/MM/AAAA ou somente DD."
              }
            }
          }
        }
      },
      {
        type: "function",
        function: {
          name: "ConsultarBanco",
          description:
            "Realiza consultas no banco usando filtros como nome, id, precoMin, precoMax, quantidadeMin, quantidadeMax.",
          parameters: {
            type: "object",
            properties: {
              nome: { type: "string" },
              id: { type: "integer" },
              precoMin: { type: "number" },
              precoMax: { type: "number" },
              quantidadeMin: { type: "number" },
              quantidadeMax: { type: "number" },
            },
          },
        },
      },
      {
        type: "function",
        function: {
          name: "CriarProduto",
          description: "Cria um novo produto no estoque.",
          parameters: {
            type: "object",
            properties: {
              nome: { type: "string" },
              preco: { type: "number" },
              quantidade: { type: "number" },
            },
            required: ["nome", "preco", "quantidade"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "AtualizarInformacao",
          description:
            "Atualiza uma informação específica (nome, preco ou quantidade) de um produto.",
          parameters: {
            type: "object",
            properties: {
              id: {
                type: "integer",
                description: "ID do produto a atualizar. Opcional se usar nomeFiltro.",
              },
              nomeFiltro: {
                type: "string",
                description:
                  "Filtro por nome. Atualiza todos os produtos que contenham essa string.",
              },
              campo: {
                type: "string",
                description: "Qual campo será atualizado: 'nome', 'preco' ou 'quantidade'.",
              },
              valorNovo: {
                type: "string",
                description: "Novo valor para o campo escolhido.",
              },
            },
          },
        },
      },
      {
        type: "function",
        function: {
          name: "SomarInformacao",
          description:
            "Soma uma quantidade ao valor atual do estoque. Deve sempre ser usada após uma consulta.",
          parameters: {
            type: "object",
            properties: {
              id: {
                type: "integer",
                description: "ID do produto alvo da soma. Opcional se usar nomeFiltro.",
              },
              nomeFiltro: {
                type: "string",
                description: "Filtro por nome do produto a ter a quantidade somada.",
              },
              valorSomar: {
                type: "number",
                description: "Valor a ser somado à quantidade atual.",
              },
            },
          },
        },
      },
      {
        type: "function",
        function: {
          name: "SubtrairInformacao",
          description:
            "Subtrai uma quantidade da quantidade atual do estoque. Deve sempre ser usada após uma consulta.",
          parameters: {
            type: "object",
            properties: {
              id: {
                type: "integer",
                description: "ID do produto alvo da subtração.",
              },
              nomeFiltro: {
                type: "string",
                description: "Filtro por nome do produto a ter a quantidade subtraída.",
              },
              valorSubtrair: {
                type: "number",
                description: "Valor a ser subtraído da quantidade atual.",
              },
            },
          },
        },
      },
      {
        type: "function",
        function: {
          name: "DeletarProduto",
          description: "Deleta um produto usando id ou nomeFiltro.",
          parameters: {
            type: "object",
            properties: {
              id: {
                type: "integer",
                description: "ID do produto a deletar.",
              },
              nomeFiltro: {
                type: "string",
                description:
                  "Filtro por nome. Deleta todos os produtos que contenham essa string.",
              },
            },
          },
        },
      },
    ],
  });

  console.log("\nAgente criado:", assistant.id, "\n");
  return assistant.id;
}

export async function conversarComAgente(assistant_id, mensagemUsuario, userPhone) {
  try {
    console.log("Nova conversa iniciada");
    console.log("Mensagem do usuário:", mensagemUsuario, "\n");

    const thread = await openai.beta.threads.create();
    console.log("Thread:", thread.id);

    await openai.beta.threads.messages.create(thread.id, {
      role: "user",
      content: mensagemUsuario,
    });

    let run = await openai.beta.threads.runs.create(thread.id, {
      assistant_id,
    });

    console.log("Run criado:", run.id);

    while (true) {
      const res = await fetch(
        `https://api.openai.com/v1/threads/${thread.id}/runs/${run.id}`,
        {
          headers: {
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
            "OpenAI-Beta": "assistants=v2",
          },
        }
      );

      run = await res.json();
      const status = run.status;

      console.log("Status do run:", status);

      if (status === "completed") break;

      if (status === "requires_action") {
        const toolCalls =
          run.required_action?.submit_tool_outputs?.tool_calls || [];

        const outputs = [];

        for (const call of toolCalls) {
          const nomeFuncao = call.function.name;
          const args = JSON.parse(call.function.arguments || "{}");
          let resultado;

          console.log("\n", `Função chamada pelo agente: ${nomeFuncao}`);
          console.log("Args recebidos:", args);

      if (nomeFuncao === "ConsultarBanco") {

          resultado = await ConsultarBanco(args);

          await registrarAcao(
            userPhone,
            "consulta",
            { args, resultado }
          );

      } else if (nomeFuncao === "CriarProduto") {

          resultado = await CriarProduto(args);

          await registrarAcao(
            userPhone,
            "criar_produto",
            { args, resultado }
          );

      } else if (nomeFuncao === "AtualizarInformacao") {

          resultado = await AtualizarInformacao(args);

          await registrarAcao(
            userPhone,
            "atualizar_produto",
            { args, resultado }
          );

      } else if (nomeFuncao === "SomarInformacao") {

          resultado = await SomarInformacao(args);

          await registrarAcao(
            userPhone,
            "somar_quantidade",
            { args, resultado }
          );

      } else if (nomeFuncao === "SubtrairInformacao") {

          resultado = await SubtrairInformacao(args);

          await registrarAcao(
            userPhone,
            "subtrair_quantidade",
            { args, resultado }
          );

      } else if (nomeFuncao === "relatorioDoDia") {

          resultado = await relatorioDoDia(args);

      } else if (nomeFuncao === "DeletarProduto") {

          resultado = await DeletarProduto(args);

          await registrarAcao(
            userPhone,
            "deletar_produto",
            { args, resultado }
          );

      } else {

          resultado = {
            status: "erro",
            mensagem: `Função desconhecida: ${nomeFuncao}`,
          };

          await registrarAcao(
            userPhone,
            "erro_funcao_desconhecida",
            { args, nomeFuncao }
          );
      }

          outputs.push({
            tool_call_id: call.id,
            output: JSON.stringify(resultado),
          });
        }

        await fetch(
          `https://api.openai.com/v1/threads/${thread.id}/runs/${run.id}/submit_tool_outputs`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
              "Content-Type": "application/json",
              "OpenAI-Beta": "assistants=v2",
            },
            body: JSON.stringify({ tool_outputs: outputs }),
          }
        );

      }

      if (status === "in_progress" || status === "queued") {
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }

      if (
        status !== "completed" &&
        status !== "requires_action" &&
        status !== "in_progress" &&
        status !== "queued"
      ) {
        console.warn("Status inesperado do run:", status);
        break;
      }
    }

    const mensagens = await openai.beta.threads.messages.list(thread.id);
    const resposta = mensagens.data.find((m) => m.role === "assistant");

    const texto =
      resposta?.content?.[0]?.text?.value || "Sem resposta gerada pelo agente.";
      
    return texto;
  } catch (err) {
    console.error("Erro em conversarComAgente:", err);
    return "Erro ao processar a mensagem.";
  }
}
