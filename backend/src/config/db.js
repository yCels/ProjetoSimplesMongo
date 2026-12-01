const mongoose = require('mongoose');

/**
 * Abre a conexão com o MongoDB usando a URI da variável de ambiente.
 * O Mongoose mantém um pool de conexões reutilizado por toda a aplicação.
 */
async function conectar() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/bibliotech';
  await mongoose.connect(uri);
  console.log(`[db] Conectado ao MongoDB: ${mongoose.connection.name}`);
  return mongoose.connection;
}

module.exports = { conectar };
