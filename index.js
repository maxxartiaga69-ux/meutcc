import "dotenv/config";
import app from "./src/app.js";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET não definido no .env");
}

const PORT = process.env.PORT || 3333;

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});