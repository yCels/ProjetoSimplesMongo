// Popula o banco com livros de exemplo. Uso: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const { conectar } = require('./config/db');
const Livro = require('./models/Livro');

// Repare que "detalhes" muda de forma entre os documentos: é o esquema flexível na prática.
const livros = [
  {
    titulo: 'O Hobbit',
    autor: 'J. R. R. Tolkien',
    ano: 1937,
    generos: ['Fantasia', 'Aventura'],
    status: 'lido',
    detalhes: { formato: 'físico', paginas: 310, editora: 'HarperCollins' },
    avaliacoes: [
      { nota: 5, comentario: 'Clássico absoluto.' },
      { nota: 4, comentario: 'Começo lento, final excelente.' },
    ],
  },
  {
    titulo: 'Dom Casmurro',
    autor: 'Machado de Assis',
    ano: 1899,
    generos: ['Romance', 'Clássico'],
    status: 'lido',
    detalhes: { formato: 'e-book', tamanhoMB: 1.2 },
    avaliacoes: [{ nota: 5, comentario: 'Capitu traiu ou não?' }],
  },
  {
    titulo: 'Sapiens',
    autor: 'Yuval Noah Harari',
    ano: 2011,
    generos: ['História', 'Não ficção'],
    status: 'lendo',
    detalhes: { formato: 'audiobook', duracaoMin: 930, narrador: 'Derek Perkins' },
    avaliacoes: [{ nota: 4, comentario: 'Muito interessante até agora.' }],
  },
  {
    titulo: 'Clean Code',
    autor: 'Robert C. Martin',
    ano: 2008,
    generos: ['Tecnologia'],
    status: 'quero-ler',
    detalhes: { formato: 'físico', paginas: 464, isbn: '978-0132350884' },
  },
  {
    titulo: 'Duna',
    autor: 'Frank Herbert',
    ano: 1965,
    generos: ['Ficção científica', 'Aventura'],
    status: 'quero-ler',
    detalhes: { formato: 'físico', paginas: 680, serie: { nome: 'Duna', volume: 1 } },
  },
];

(async () => {
  try {
    await conectar();
    await Livro.deleteMany({});
    await Livro.syncIndexes(); // garante que os índices existam antes de usar a busca
    const criados = await Livro.insertMany(livros);
    console.log(`[seed] ${criados.length} livros inseridos.`);
  } catch (err) {
    console.error('[seed] Erro:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
