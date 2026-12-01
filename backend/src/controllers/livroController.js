const mongoose = require('mongoose');
const Livro = require('../models/Livro');

const CAMPOS_EDITAVEIS = ['titulo', 'autor', 'ano', 'generos', 'status', 'detalhes'];

// Copia apenas os campos permitidos do corpo da requisição (evita sobrescrever _id, avaliacoes etc.).
function filtrarCampos(body) {
  const dados = {};
  for (const campo of CAMPOS_EDITAVEIS) {
    if (body[campo] !== undefined) dados[campo] = body[campo];
  }
  if (typeof dados.generos === 'string') {
    dados.generos = dados.generos.split(',').map((g) => g.trim()).filter(Boolean);
  }
  return dados;
}

function idValido(id, res) {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ erro: 'ID inválido' });
    return false;
  }
  return true;
}

// GET /api/livros?q=&status=&genero=
async function listar(req, res) {
  const { q, status, genero } = req.query;
  const filtro = {};
  if (status) filtro.status = status;
  if (genero) filtro.generos = genero; // em arrays, igualdade = "contém"

  let consulta;
  if (q) {
    // Busca usando o índice de texto (titulo + autor), ordenada por relevância
    filtro.$text = { $search: q };
    consulta = Livro.find(filtro, { score: { $meta: 'textScore' } }).sort({ score: { $meta: 'textScore' } });
  } else {
    consulta = Livro.find(filtro).sort({ createdAt: -1 });
  }

  res.json(await consulta);
}

// GET /api/livros/:id
async function buscarPorId(req, res) {
  if (!idValido(req.params.id, res)) return;
  const livro = await Livro.findById(req.params.id);
  if (!livro) return res.status(404).json({ erro: 'Livro não encontrado' });
  res.json(livro);
}

// POST /api/livros
async function criar(req, res) {
  const livro = await Livro.create(filtrarCampos(req.body));
  res.status(201).json(livro);
}

// PUT /api/livros/:id
async function atualizar(req, res) {
  if (!idValido(req.params.id, res)) return;
  const livro = await Livro.findByIdAndUpdate(
    req.params.id,
    { $set: filtrarCampos(req.body) },
    { new: true, runValidators: true }
  );
  if (!livro) return res.status(404).json({ erro: 'Livro não encontrado' });
  res.json(livro);
}

// DELETE /api/livros/:id
async function remover(req, res) {
  if (!idValido(req.params.id, res)) return;
  const livro = await Livro.findByIdAndDelete(req.params.id);
  if (!livro) return res.status(404).json({ erro: 'Livro não encontrado' });
  res.status(204).end();
}

// POST /api/livros/:id/avaliacoes  — $push adiciona ao array embutido
async function adicionarAvaliacao(req, res) {
  if (!idValido(req.params.id, res)) return;
  const { nota, comentario } = req.body;
  const livro = await Livro.findByIdAndUpdate(
    req.params.id,
    { $push: { avaliacoes: { nota: Number(nota), comentario } } },
    { new: true, runValidators: true }
  );
  if (!livro) return res.status(404).json({ erro: 'Livro não encontrado' });
  res.status(201).json(livro);
}

// DELETE /api/livros/:id/avaliacoes/:avId  — $pull remove do array embutido
async function removerAvaliacao(req, res) {
  const { id, avId } = req.params;
  if (!idValido(id, res) || !idValido(avId, res)) return;
  const livro = await Livro.findByIdAndUpdate(
    id,
    { $pull: { avaliacoes: { _id: avId } } },
    { new: true }
  );
  if (!livro) return res.status(404).json({ erro: 'Livro não encontrado' });
  res.json(livro);
}

// GET /api/estatisticas — Aggregation Pipeline com várias análises em paralelo ($facet)
async function estatisticas(req, res) {
  const [resultado] = await Livro.aggregate([
    {
      $facet: {
        total: [{ $count: 'n' }],
        porStatus: [
          { $group: { _id: '$status', total: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ],
        porGenero: [
          { $unwind: '$generos' },
          { $group: { _id: '$generos', total: { $sum: 1 } } },
          { $sort: { total: -1, _id: 1 } },
        ],
        avaliacoes: [
          { $unwind: '$avaliacoes' },
          { $group: { _id: null, total: { $sum: 1 }, media: { $avg: '$avaliacoes.nota' } } },
        ],
        melhores: [
          { $match: { 'avaliacoes.0': { $exists: true } } },
          { $project: { titulo: 1, autor: 1, media: { $avg: '$avaliacoes.nota' } } },
          { $sort: { media: -1, titulo: 1 } },
          { $limit: 3 },
        ],
      },
    },
  ]);

  res.json({
    totalLivros: resultado.total[0]?.n ?? 0,
    porStatus: resultado.porStatus,
    porGenero: resultado.porGenero,
    totalAvaliacoes: resultado.avaliacoes[0]?.total ?? 0,
    mediaGeral: resultado.avaliacoes[0] ? Number(resultado.avaliacoes[0].media.toFixed(2)) : null,
    melhores: resultado.melhores.map((m) => ({ ...m, media: Number(m.media.toFixed(1)) })),
  });
}

module.exports = {
  listar,
  buscarPorId,
  criar,
  atualizar,
  remover,
  adicionarAvaliacao,
  removerAvaliacao,
  estatisticas,
};
