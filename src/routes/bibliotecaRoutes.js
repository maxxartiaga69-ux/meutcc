import { Router } from "express";

import {
  adicionarJogo,
  listarBiblioteca,
  atualizarStatus,
  removerJogo,
} from "../controllers/bibliotecaController.js";
import { authRequired } from "../middlewares/auth.js";

const router = Router();

// todas as rotas da biblioteca exigem login
router.use(authRequired);

router.post("/", adicionarJogo);
router.get("/", listarBiblioteca);
router.patch("/:jogoId", atualizarStatus);
router.delete("/:jogoId", removerJogo);

export default router;