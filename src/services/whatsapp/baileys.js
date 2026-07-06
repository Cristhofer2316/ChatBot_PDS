import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} from "@whiskeysockets/baileys";

import qrcode from "qrcode-terminal";
import pino from "pino";

import { verificarPermissao } from "../../utils/permissoes.js";
import { processarMensagemEstoque } from "../Ai/estoque.js";
import { processarMensagemAtendimento } from "../Ai/atendimento.js";

let sock = null;
let lastMessageID = null;

export async function iniciarBaileys() {
  try {
    const { state, saveCreds } = await useMultiFileAuthState("./auth_baileys");
    const { version } = await fetchLatestBaileysVersion();

    sock = makeWASocket({
      version,
      auth: state,
      logger: pino({ level: "silent" }),
      printQRInTerminal: false,
      browser: ["Chatbot PDS", "Chrome", "1.0.0"]
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", (update) => {
      const { connection, qr, lastDisconnect } = update;

      if (qr) {
        console.log("\nEscaneie o QR Code abaixo:\n");
        qrcode.generate(qr, { small: true });
      }

      if (connection === "open") {
        console.log("\nConectado ao WhatsApp!\n");
      }

      if (connection === "close") {
        const reason = lastDisconnect?.error?.output?.statusCode;

        if (reason !== DisconnectReason.loggedOut) {
          console.log("Conexão perdida. Reconectando...");
          iniciarBaileys();
        } else {
          console.log("Sessão encerrada. Escaneie o QR novamente.");
        }
      }
    });

    sock.ev.on("messages.upsert", async ({ messages }) => {
      try {
        const msg = messages[0];
        if (!msg?.message) return;

        const from = msg.key.remoteJid;
        const messageID = msg.key.id;

        if (msg.key.fromMe) return;

        if (lastMessageID === messageID) return;
        lastMessageID = messageID;

        let texto =
          msg.message?.conversation ||
          msg.message?.extendedTextMessage?.text ||
          msg.message?.imageMessage?.caption ||
          msg.message?.videoMessage?.caption ||
          "";

        if (!texto || texto.trim() === "") {
          console.log("Mensagem vazia detectada → ignorada.\n");
          return;
        }

        const telefone = from.replace("@s.whatsapp.net", "").replace("@c.us", "");

        const nivel = await verificarPermissao(telefone);

        console.log(`
===========================
Mensagem: ${telefone} →
"${texto}"
Nível: ${nivel}
===========================`);

        let resposta = "";

        if (nivel === "admin") {
          resposta = await processarMensagemEstoque(texto, telefone);
        } else if (nivel === "usuario") {
          resposta = await processarMensagemAtendimento(texto, telefone);
        } else if (nivel === "bloqueado") {
          resposta = "Seu número está bloqueado.";
        } else {
          resposta = "Olá! Como posso ajudar?";
        }

        await sock.sendMessage(from, { text: resposta });

        console.log("Resposta enviada!\n");

      } catch (err) {
        console.error("Erro ao processar mensagem:", err);
      }
    });

    return sock;
  } catch (error) {
    console.error("Erro ao iniciar Baileys:", error);
  }
}
