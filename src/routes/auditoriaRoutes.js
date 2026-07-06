import express from "express";
import { listarAuditoria, limparAuditoria } from "../utils/auditoria.js";

const router = express.Router();

// LISTAR
router.get("/", async (req, res) => {
  try {
    const dados = await listarAuditoria();
    return res.status(200).json({
      status: "sucesso",
      total: dados.length,
      auditoria: dados,
    });
  } catch (erro) {
    return res.status(500).json({
      status: "erro",
      mensagem: "Erro ao listar auditoria",
    });
  }
});

// DELETAR TUDO
router.delete("/", async (req, res) => {
  try {
    const resultado = await limparAuditoria();
    return res.status(200).json(resultado);
  } catch (erro) {
    return res.status(500).json({
      status: "erro",
      mensagem: "Erro ao limpar auditoria",
    });
  }
});

export default router;
