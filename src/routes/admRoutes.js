import express from "express";
import { openDb } from "../utils/db.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { telefone, nivel } = req.body;

    if (!telefone || !nivel) {
      return res.status(400).json({ erro: "Telefone e nível são obrigatórios." });
    }

    const db = await openDb();

    await db.run(
      `INSERT INTO permissoes (telefone, nivel)
       VALUES (?, ?)`,
      [telefone, nivel]
    );

    res.json({ status: "ok", mensagem: "Permissão adicionada com sucesso!" });

  } catch (err) {
    console.error("Erro ao inserir permissão:", err);
    res.status(500).json({ erro: "Erro interno ao adicionar permissão." });
  }
});

export default router;
