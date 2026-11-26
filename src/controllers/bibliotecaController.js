import { bibliotecaService } from "../service/bibliotecaService.js";

const statusPermitidos = ["zerado", "jogando", "desejado"];

// POST: adicionar jogo
export const adicionarJogo = async (req, res, next) => {
  try {
    const { jogoId } = req.body;
    const usuarioId = req.user.id;

    if (!jogoId) {
      return res.status(400).json({ error: "O jogoId é obrigatório." });
    }

    const jogo = await bibliotecaService.adicionarJogo(usuarioId, jogoId);

    if (!jogo) {
      return res
        .status(409)
        .json({ error: "Esse jogo já está na sua biblioteca." });
    }

    return res
      .status(201)
      .json({ message: "Jogo adicionado à biblioteca!", jogo });
  } catch (error) {
    next(error);
  }
};

// GET: listar biblioteca (opcional ?status=)
export const listarBiblioteca = async (req, res, next) => {
  try {
    const usuarioId = req.user.id;
    const { status } = req.query;

    if (status && !statusPermitidos.includes(status)) {
      return res.status(400).json({ error: "Status inválido." });
    }

    const jogos = await bibliotecaService.listarBiblioteca(usuarioId, status);

    return res.status(200).json({ total: jogos.length, jogos });
  } catch (error) {
    next(error);
  }
};

// PATCH: atualizar status
export const atualizarStatus = async (req, res, next) => {
  try {
    const usuarioId = req.user.id;
    const { jogoId } = req.params;
    const { status } = req.body;

    if (!statusPermitidos.includes(status)) {
      return res.status(400).json({ error: "Status inválido." });
    }

    const resultado = await bibliotecaService.atualizarStatus(
      usuarioId,
      jogoId,
      status
    );

    if (!resultado) {
      return res
        .status(404)
        .json({ error: "Jogo não encontrado na biblioteca." });
    }

    return res
      .status(200)
      .json({ message: "Status atualizado com sucesso!", jogo: resultado });
  } catch (error) {
    next(error);
  }
};

// DELETE: remover jogo
export const removerJogo = async (req, res, next) => {
  try {
    const usuarioId = req.user.id;
    const { jogoId } = req.params;

    const removido = await bibliotecaService.removerJogo(usuarioId, jogoId);

    if (!removido) {
      return res
        .status(404)
        .json({ error: "Jogo não encontrado na biblioteca." });
    }

    return res.status(200).json({ message: "Jogo removido da biblioteca!" });
  } catch (error) {
    next(error);
  }
};