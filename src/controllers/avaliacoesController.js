import { avaliacoesService } from "../service/avaliacoesService.js";
import { userService } from "../service/userService.js";
import { paginacao } from "../utils/paginacao.js";

const resposta = (total, pagina, limite) => ({
  total,
  pagina,
  limite,
  totalPaginas: Math.max(Math.ceil(total / limite), 1),
});

// POST /avaliacoes  (logado): cria ou atualiza
export const salvarAvaliacao = async (req, res, next) => {
  try {
    const avaliacao = await avaliacoesService.salvar(req.user.id, req.body);
    return res.status(200).json({ message: "Avaliação salva!", avaliacao });
  } catch (error) {
    next(error);
  }
};

// GET /avaliacoes/jogo/:jogoId?comentarios=1
export const listarPorJogo = async (req, res, next) => {
  try {
    const { pagina, limite, offset } = paginacao(req.query, { padrao: 20, max: 50 });
    const apenasComentarios = req.query.comentarios === "1";

    const { avaliacoes, total } = await avaliacoesService.listarPorJogo(req.params.jogoId, {
      limite,
      offset,
      apenasComentarios,
    });

    return res.status(200).json({ ...resposta(total, pagina, limite), avaliacoes });
  } catch (error) {
    next(error);
  }
};

// GET /avaliacoes/usuario/:username
export const listarPorUsuario = async (req, res, next) => {
  try {
    const usuario = await userService.getByUsername(req.params.username);

    if (!usuario) {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }

    const { pagina, limite, offset } = paginacao(req.query, { padrao: 20, max: 50 });
    const { avaliacoes, total } = await avaliacoesService.listarPorUsuario(usuario.id, {
      limite,
      offset,
    });

    return res.status(200).json({ ...resposta(total, pagina, limite), avaliacoes });
  } catch (error) {
    next(error);
  }
};

// GET /avaliacoes/recentes
export const avaliacoesRecentes = async (req, res, next) => {
  try {
    const { limite } = paginacao(req.query, { padrao: 6, max: 30 });
    const avaliacoes = await avaliacoesService.recentes(limite);
    return res.status(200).json({ avaliacoes });
  } catch (error) {
    next(error);
  }
};

// DELETE /avaliacoes/jogo/:jogoId  (logado)
export const removerAvaliacao = async (req, res, next) => {
  try {
    const removida = await avaliacoesService.remover(req.user.id, req.params.jogoId);

    if (!removida) {
      return res.status(404).json({ error: "Você não avaliou esse jogo." });
    }

    return res.status(200).json({ message: "Avaliação removida." });
  } catch (error) {
    next(error);
  }
};