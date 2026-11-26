export function paginacao(query, { padrao = 20, max = 50 } = {}) {
  const pagina = Math.max(parseInt(query.pagina, 10) || 1, 1);
  const limite = Math.min(Math.max(parseInt(query.limite, 10) || padrao, 1), max);
  return { pagina, limite, offset: (pagina - 1) * limite };
}