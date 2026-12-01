const mongoose = require('mongoose');

// Subdocumento: cada avaliação fica EMBUTIDA dentro do livro (ver docs/ARQUITETURA.md §4).
const avaliacaoSchema = new mongoose.Schema({
  nota: { type: Number, required: true, min: 1, max: 5 },
  comentario: { type: String, trim: true, maxlength: 500 },
  data: { type: Date, default: Date.now },
});

const livroSchema = new mongoose.Schema(
  {
    titulo: { type: String, required: [true, 'Título é obrigatório'], trim: true },
    autor: { type: String, required: [true, 'Autor é obrigatório'], trim: true },
    ano: { type: Number, min: 0, max: 3000 },

    // Array de strings: um livro pode ter vários gêneros.
    generos: { type: [String], default: [] },

    status: {
      type: String,
      enum: ['quero-ler', 'lendo', 'lido'],
      default: 'quero-ler',
    },

    // Esquema flexível: cada livro guarda os atributos que fizerem sentido
    // (páginas, editora, narrador, duração...). Mixed = qualquer objeto.
    detalhes: { type: mongoose.Schema.Types.Mixed, default: {} },

    avaliacoes: { type: [avaliacaoSchema], default: [] },
  },
  {
    timestamps: true, // cria createdAt e updatedAt automaticamente
    collection: 'livros',
    toJSON: { virtuals: true },
  }
);

// Campo calculado (não é salvo no banco): média das avaliações.
livroSchema.virtual('mediaNotas').get(function () {
  if (!this.avaliacoes || this.avaliacoes.length === 0) return null;
  const soma = this.avaliacoes.reduce((acc, a) => acc + a.nota, 0);
  return Number((soma / this.avaliacoes.length).toFixed(1));
});

// Índices
livroSchema.index({ titulo: 'text', autor: 'text' }, { default_language: 'portuguese' });
livroSchema.index({ status: 1 });
livroSchema.index({ generos: 1 }); // índice multikey (sobre array)

module.exports = mongoose.model('Livro', livroSchema);
