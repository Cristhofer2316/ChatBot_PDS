import sqlite3 from "sqlite3";
import { open } from "sqlite";

export async function openDb() {
  return open({
    filename: "./src/dataBase/database.sqlite",
    driver: sqlite3.Database,
  });
}

export async function createTables() {
  const db = await openDb();

  await db.exec(`
    CREATE TABLE IF NOT EXISTS produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT,
      preco REAL,
      quantidade INTEGER
    )
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS permissoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      telefone TEXT UNIQUE,
      nivel TEXT  -- 'admin', 'usuario', 'bloqueado'
    );
  `);
  
  await db.exec(`
    CREATE TABLE IF NOT EXISTS auditoria (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      telefone TEXT,
      acao TEXT,
      detalhes TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log("Tabelas criadas");
}
