import { Router } from "express";
import {
  salvarAvaliacao,
  listarPorJogo,
  listarPorUsuario,
  avaliacoesRecentes,
  removerAvaliacao,
} from "../controllers/avaliacoesController.js";
import { authRequired } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { avaliacaoSchema } from "../validators/avaliacao.js";

const router = Router();

router.get("/recentes", avaliacoesRecentes);
router.get("/jogo/:jogoId", listarPorJogo);
router.get("/usuario/:username", listarPorUsuario);

router.post("/", authRequired, validate(avaliacaoSchema), salvarAvaliacao);
router.delete("/jogo/:jogoId", authRequired, removerAvaliacao);

export default router;