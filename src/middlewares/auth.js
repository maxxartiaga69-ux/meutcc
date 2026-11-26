import jwt from "jsonwebtoken";

function lerToken(req) {
  const header = req.headers.authorization;
  const bearer = header?.startsWith("Bearer ") ? header.slice(7) : null;
  return req.cookies?.token ?? bearer;
}

export function authRequired(req, res, next) {
  const token = lerToken(req);

  if (!token) {
    return res.status(401).json({ error: "Não autenticado." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub };
    return next();
  } catch {
    return res.status(401).json({ error: "Token inválido ou expirado." });
  }
}

// rotas públicas que mostram algo a mais quando há login
export function authOptional(req, res, next) {
  const token = lerToken(req);

  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      req.user = { id: payload.sub };
    } catch {
      // token inválido: segue como visitante
    }
  }

  next();
}