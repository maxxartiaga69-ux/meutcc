import { Router } from "express";
import {
  listarJogos,
  buscarJogos,
  listarGeneros,
  detalheJogo,
} from "../controllers/jogosController.js";
import { authOptional } from "../middlewares/auth.js";

const router = Router();

// as rotas fixas vêm antes de /:id
router.get("/", listarJogos);
router.get("/buscar", buscarJogos);
router.get("/generos", listarGeneros);
router.get("/:id", authOptional, detalheJogo);

export default router;