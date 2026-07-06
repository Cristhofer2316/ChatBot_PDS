import { openDb } from "./db.js";

export async function registrarAcao(telefone, acao, detalhes = {}) {
  const db = await openDb();

  await db.run(
    `
    INSERT INTO auditoria (telefone, acao, detalhes, timestamp)
    VALUES (?, ?, ?, datetime('now', 'localtime'))
  `,
    [telefone, acao, JSON.stringify(detalhes)]
  );
}

export async function listarAuditoria() {
  const db = await openDb();

  try {
    const rows = await db.all(`
      SELECT 
        id,
        telefone,
        acao,
        detalhes,
        timestamp
      FROM auditoria
      ORDER BY id DESC
    `);

    return rows;
  } catch (erro) {
    console.error("Erro ao listar auditoria:", erro);
    return [];
  }
}


export async function limparAuditoria() {
  const db = await openDb();

  try {
    await db.run("DELETE FROM auditoria");
    return { status: "sucesso", mensagem: "Auditoria limpa com sucesso!" };
  } catch (erro) {
    console.error("Erro ao limpar auditoria:", erro);
    return { status: "erro", mensagem: erro.message };
  }
}
