import express from "express";
import produtosRoutes from "./routes/produtosRoutes.js";
import permissoesRoutes from "./routes/admRoutes.js";
import auditoriaRoutes from "./routes/auditoriaRoutes.js";

const app = express();

app.use(express.json());
app.use("/produtos", produtosRoutes);
app.use("/permissoes", permissoesRoutes);
app.use("/auditoria", auditoriaRoutes);

app.get("/api/test", (req, res) => {
  res.send("Servidor funcionando");
});

export default app;
