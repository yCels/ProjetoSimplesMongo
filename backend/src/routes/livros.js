const { Router } = require('express');
const c = require('../controllers/livroController');

const router = Router();

// Envolve handlers async para que erros caiam no middleware de erro do Express.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.get('/estatisticas', wrap(c.estatisticas));

router.get('/livros', wrap(c.listar));
router.post('/livros', wrap(c.criar));
router.get('/livros/:id', wrap(c.buscarPorId));
router.put('/livros/:id', wrap(c.atualizar));
router.delete('/livros/:id', wrap(c.remover));

router.post('/livros/:id/avaliacoes', wrap(c.adicionarAvaliacao));
router.delete('/livros/:id/avaliacoes/:avId', wrap(c.removerAvaliacao));

module.exports = router;
