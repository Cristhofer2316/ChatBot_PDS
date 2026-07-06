import { openDb } from "./db.js";

export async function verificarPermissao(telefone) {
  const db = await openDb();

  const row = await db.get(
    "SELECT nivel FROM permissoes WHERE telefone = ?",
    [telefone]
  );

  if (!row) {
    return "usuario"; 
  }

  return row.nivel;
}

export async function definirPermissao(telefone, nivel) {
  const db = await openDb();

  await db.run(
    `
    INSERT INTO permissoes (telefone, nivel)
    VALUES (?, ?)
    ON CONFLICT(telefone) DO UPDATE SET nivel = excluded.nivel
    `,
    [telefone, nivel]
  );

  return { status: "ok", telefone, nivel };
}
