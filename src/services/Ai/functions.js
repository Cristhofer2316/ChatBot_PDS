import sqlite3 from "sqlite3";
import { open } from "sqlite";
import { openDb } from "../../utils/db.js";

export async function relatorioDoDia({ data }) {
  const db = await open({
    filename: "./src/dataBase/database.sqlite",
    driver: sqlite3.Database,
  });

  try {
    let filtroData;

    if (!data) {
      const agora = new Date();
      const ano = agora.getFullYear();
      const mes = String(agora.getMonth() + 1).padStart(2, "0");
      const dia = String(agora.getDate()).padStart(2, "0");
      filtroData = `${ano}-${mes}-${dia}`;
    } else {
      const partes = data.split("/");

      let dia = partes[0].padStart(2, "0");
      let mes = partes[1] ? partes[1].padStart(2, "0") : String(new Date().getMonth() + 1).padStart(2, "0");
      let ano = partes[2] ? partes[2] : String(new Date().getFullYear());

      filtroData = `${ano}-${mes}-${dia}`;
    }

    const query = `
      SELECT id, acao, detalhes, timestamp
      FROM auditoria
      WHERE DATE(timestamp) = DATE(?)
      ORDER BY timestamp ASC
    `;

    const resultados = await db.all(query, [filtroData]);
    
    console.log("ConsultarBanco resultados:", resultados);

    return {
      status: "sucesso",
      dataConsultada: filtroData,
      quantidade: resultados.length,
      registros: resultados
    };


  } catch (erro) {
    console.error("Erro ao gerar relatório:", erro);
    return { status: "erro", mensagem: erro.message };
  } finally {
    await db.close();
  }
}

export async function ConsultarBanco({ nome, id, precoMin, precoMax, quantidadeMin, quantidadeMax }) {
  const db = await open({ filename: "./src/dataBase/database.sqlite", driver: sqlite3.Database });

  try {
    let query = "SELECT * FROM produtos WHERE 1=1";
    const params = [];

    if (id) {
      query += " AND id = ?";
      params.push(id);
    }
    if (nome) {
      query += " AND nome LIKE ?";
      params.push(`%${nome}%`);
    }
    if (precoMin !== undefined) {
      query += " AND preco >= ?";
      params.push(precoMin);
    }
    if (precoMax !== undefined) {
      query += " AND preco <= ?";
      params.push(precoMax);
    }
    if (quantidadeMin !== undefined) {
      query += " AND quantidade >= ?";
      params.push(quantidadeMin);
    }
    if (quantidadeMax !== undefined) {
      query += " AND quantidade <= ?";
      params.push(quantidadeMax);
    }

    query += " ORDER BY nome ASC";

    const resultados = await db.all(query, params);
    console.log("ConsultarBanco resultados:", resultados);
    return resultados;
  } catch (erro) {
    console.error("Erro em ConsultarBanco:", erro);
    return [];
  } finally {
    await db.close();
  }
}

export async function CriarProduto({ nome, preco, quantidade }) {
  try {
    const db = await openDb();

    const result = await db.run(
      "INSERT INTO produtos (nome, preco, quantidade) VALUES (?, ?, ?)",
      [nome, preco, quantidade]
    );

    const novo = { id: result.lastID, nome, preco, quantidade };
    console.log("Produto criado:", novo);
    return { status: "sucesso", produto: novo };
  } catch (erro) {
    console.error("Erro em CriarProduto:", erro);
    return { status: "erro", mensagem: erro.message };
  }
}

export async function AtualizarInformacao({ id, nomeFiltro, campo, valorNovo }) {
  try {
    const db = await openDb();

    if (!id && !nomeFiltro) throw new Error("Forneça id ou nomeFiltro.");
    if (!campo) throw new Error("Campo não informado.");

    const queryCampo = `${campo} = ?`;
    const params = [valorNovo];

    let where = "";
    if (id) {
      where = "WHERE id = ?";
      params.push(id);
    } else {
      where = "WHERE nome LIKE ?";
      params.push(`%${nomeFiltro}%`);
    }

    const query = `UPDATE produtos SET ${queryCampo} ${where}`;
    await db.run(query, params);

    console.log(`Atualizado: campo ${campo} -> ${valorNovo}`);
    return { status: "sucesso", campo, valorNovo };
  } catch (erro) {
    console.error("Erro em AtualizarInformacao:", erro);
    return { status: "erro", mensagem: erro.message };
  }
}

export async function SomarInformacao({ id, nomeFiltro, valorSomar }) {
  try {
    const db = await openDb();

    let produto;

    if (id) {
      produto = await db.get("SELECT * FROM produtos WHERE id = ?", [id]);
    } else {
      produto = await db.get("SELECT * FROM produtos WHERE nome LIKE ?", [`%${nomeFiltro}%`]);
    }

    if (!produto) throw new Error("Produto não encontrado para soma.");

    const novaQuantidade = produto.quantidade + valorSomar;

    await db.run(
      "UPDATE produtos SET quantidade = ? WHERE id = ?",
      [novaQuantidade, produto.id]
    );

    console.log(`Soma: ${produto.nome} - ${produto.quantidade} + ${valorSomar} = ${novaQuantidade}`);
    return {
      status: "sucesso",
      nome: produto.nome,
      quantidadeAntiga: produto.quantidade,
      quantidadeSomada: valorSomar,
      novaQuantidade,
    };
  } catch (erro) {
    console.error("Erro em SomarInformacao:", erro);
    return { status: "erro", mensagem: erro.message };
  }
}

export async function SubtrairInformacao({ id, nomeFiltro, valorSubtrair }) {
  try {
    const db = await openDb();

    let produto;

    if (id) {
      produto = await db.get("SELECT * FROM produtos WHERE id = ?", [id]);
    } else {
      produto = await db.get(
        "SELECT * FROM produtos WHERE nome LIKE ?",
        [`%${nomeFiltro}%`]
      );
    }

    if (!produto) throw new Error("Produto não encontrado para subtração.");

    if (produto.quantidade < valorSubtrair) {
      throw new Error(
        `Quantidade insuficiente. Estoque atual: ${produto.quantidade}, solicitado: ${valorSubtrair}`
      );
    }

    const novaQuantidade = produto.quantidade - valorSubtrair;

    await db.run(
      "UPDATE produtos SET quantidade = ? WHERE id = ?",
      [novaQuantidade, produto.id]
    );

    console.log(
      `Subtração: ${produto.nome} - ${produto.quantidade} - ${valorSubtrair} = ${novaQuantidade}`
    );

    return {
      status: "sucesso",
      nome: produto.nome,
      quantidadeAntiga: produto.quantidade,
      quantidadeSubtraida: valorSubtrair,
      novaQuantidade,
    };
  } catch (erro) {
    console.error("Erro em SubtrairInformacao:", erro);
    return { status: "erro", mensagem: erro.message };
  }
}

export async function DeletarProduto({ id, nomeFiltro }) {
  try {
    const db = await openDb();

    let where = "";
    let params = [];

    if (id) {
      where = "WHERE id = ?";
      params = [id];
    } else if (nomeFiltro) {
      where = "WHERE nome LIKE ?";
      params = [`%${nomeFiltro}%`];
    } else {
      throw new Error("Forneça id ou nomeFiltro.");
    }

    const result = await db.run(`DELETE FROM produtos ${where}`, params);

    console.log(`Produto deletado (id/nome):`, id || nomeFiltro);
    return { status: "sucesso", removido: result.changes };
  } catch (erro) {
    console.error("Erro em DeletarProduto:", erro);
    return { status: "erro", mensagem: erro.message };
  }
}