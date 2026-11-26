import { jogosService } from "../service/jogosService.js";
import { paginacao } from "../utils/paginacao.js";

const ORDENS = ["populares", "nota", "recentes", "nome"];

function lerFiltros(req) {
  const { pagina, limite, offset } = paginacao(req.query, { padrao: 24, max: 60 });
  const texto = (v) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 100) : undefined);

  return {
    pagina,
    limite,
    offset,
    ordem: ORDENS.includes(req.query.ordem) ? req.query.ordem : "populares",
    genero: texto(req.query.genero),
    q: texto(req.query.q),
  };
}

async function responder(res, filtros) {
  const { jogos, total } = await jogosService.listar(filtros);

  return res.status(200).json({
    total,
    pagina: filtros.pagina,
    limite: filtros.limite,
    totalPaginas: Math.max(Math.ceil(total / filtros.limite), 1),
    jogos,
  });
}

// GET /jogos?ordem=&genero=&pagina=&limite=
export const listarJogos = async (req, res, next) => {
  try {
    return await responder(res, lerFiltros(req));
  } catch (error) {
    next(error);
  }
};

// GET /jogos/buscar?q=
export const buscarJogos = async (req, res, next) => {
  try {
    const filtros = lerFiltros(req);

    if (!filtros.q) {
      return res.status(400).json({ error: "Informe o termo de busca em ?q=" });
    }

    return await responder(res, filtros);
  } catch (error) {
    next(error);
  }
};

// GET /jogos/generos
export const listarGeneros = async (req, res, next) => {
  try {
    const generos = await jogosService.listarGeneros();
    return res.status(200).json({ generos });
  } catch (error) {
    next(error);
  }
};

// GET /jogos/:id
export const detalheJogo = async (req, res, next) => {
  try {
    const jogo = await jogosService.detalhe(req.params.id, req.user?.id);

    if (!jogo) {
      return res.status(404).json({ error: "Jogo não encontrado." });
    }

    return res.status(200).json({ jogo });
  } catch (error) {
    next(error);
  }
};