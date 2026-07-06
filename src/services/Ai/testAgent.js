import { processarMensagemIA } from "./iaCore.js";

const pergunta = "relatorio do dia";

const resposta = await processarMensagemIA(pergunta);

console.log("\nResposta final da IA:", resposta);
