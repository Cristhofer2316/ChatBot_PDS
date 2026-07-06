import express from "express";
import { openDb } from "../utils/db.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { nome, preco, quantidade } = req.body;
    const db = await openDb();

    await db.run(
      "INSERT INTO produtos (nome, preco, quantidade) VALUES (?, ?, ?)",
      [nome, preco, quantidade]
    );

    res.status(201).json({ message: "Produto adicionado com sucesso" });
  } catch (error) {
    console.error("Erro ao adicionar produto:", error);
    res.status(500).json({ error: "Erro ao adicionar produto" });
  }
});

router.get("/", async (req, res) => {
  try {
    const db = await openDb();
    const produtos = await db.all("SELECT * FROM produtos");

    res.json(produtos);
  } catch (error) {
    console.error("Erro ao listar produtos:", error);
    res.status(500).json({ error: "Erro ao listar produtos" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const db = await openDb();

    const produto = await db.get("SELECT * FROM produtos WHERE id = ?", [id]);

    if (!produto) {
      return res.status(404).json({ error: "Produto não encontrado" });
    }

    await db.run("DELETE FROM produtos WHERE id = ?", [id]);

    res.json({ message: `Produto '${produto.nome}' excluído com sucesso` });
  } catch (error) {
    console.error("Erro ao excluir produto:", error);
    res.status(500).json({ error: "Erro ao excluir produto" });
  }
});


export default router;
