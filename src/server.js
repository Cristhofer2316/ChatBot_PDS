const originalLog = console.log;

console.log = (...args) => {
  const first = args[0];

  if (typeof first === "string") {
    if (first.startsWith("Closing session: SessionEntry")) return;
    if (first.startsWith("Closing stale open session")) return;
    if (first.startsWith("closing open session")) return;
  }

  originalLog(...args);
};


import app from "./app.js";
import { createTables } from "./utils/db.js";
import { iniciarBaileys } from "./services/whatsapp/baileys.js";

const PORT = process.env.PORT || 3000;

createTables();

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});

iniciarBaileys();
