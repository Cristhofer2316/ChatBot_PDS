import { openDb } from "../../utils/db.js";

export async function consultarPrecoProduto({ nome }) {
  const db = await openDb();

  const result = await db.get(
    "SELECT nome, preco FROM produtos WHERE nome LIKE ?",
    [`%${nome}%`]
  );

  if (!result) {
    return { encontrado: false };
  }

  return {
    encontrado: true,
    nome: result.nome,
    preco: result.preco
  };
}
