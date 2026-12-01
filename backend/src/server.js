require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const { conectar } = require('./config/db');
const rotasLivros = require('./routes/livros');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Frontend estático (mesma origem da API → sem necessidade de CORS)
app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));

app.get('/api/health', (req, res) => {
  const estados = ['desconectado', 'conectado', 'conectando', 'desconectando'];
  res.json({ api: 'ok', banco: estados[mongoose.connection.readyState] });
});

app.use('/api', rotasLivros);

app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada' }));

// Middleware de erro: traduz erros do Mongoose em respostas HTTP claras
app.use((err, req, res, next) => {
  if (err instanceof mongoose.Error.ValidationError) {
    const mensagens = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ erro: mensagens.join('; ') });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ erro: `Valor inválido para o campo ${err.path}` });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido' });
  }
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor' });
});

conectar()
  .then(() => {
    app.listen(PORT, () => console.log(`[api] BiblioTech rodando em http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('[db] Falha ao conectar no MongoDB:', err.message);
    console.error('     O container está rodando? -> docker compose up -d');
    process.exit(1);
  });
