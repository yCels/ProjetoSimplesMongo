# 📚 BiblioTech — Biblioteca pessoal com MongoDB

Projeto individual da disciplina **Laboratório de Banco de Dados**: implementação de um banco
**NoSQL** (MongoDB).

A aplicação permite cadastrar livros, controlar o status de leitura, adicionar avaliações e ver
estatísticas da coleção, usando os principais recursos do MongoDB: **documentos embutidos,
arrays, esquema flexível, índice de texto e Aggregation Pipeline**.

## Stack

| Camada | Tecnologia |
|---|---|
| Banco | MongoDB 7 (Docker) + Mongo Express (interface web) |
| Backend | Node.js 18+ · Express 4 · Mongoose 8 |
| Frontend | HTML, CSS e JavaScript puro (servido pelo Express) |

## Como rodar

Pré-requisitos: **Node.js 18+** e **Docker Desktop** (ligado).

```bash
# 1. Subir o MongoDB e o Mongo Express
docker compose up -d

# 2. Instalar dependências do backend
cd backend
npm install

# 3. Criar o arquivo de configuração
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env

# 4. Popular o banco com livros de exemplo (opcional, apaga os dados atuais)
npm run seed

# 5. Iniciar a aplicação
npm start
```

| Endereço | O que é |
|---|---|
| http://localhost:3000 | Aplicação (frontend + API) |
| http://localhost:3000/api/health | Status da API e do banco |
| http://localhost:8081 | Mongo Express — ver os documentos no banco |

> Sem Docker? Instale o MongoDB Community localmente ou use um cluster gratuito do
> **MongoDB Atlas** e coloque a URI em `MONGODB_URI` no `.env`.

Para parar: `docker compose down` (os dados ficam no volume `mongo_data`;
`docker compose down -v` apaga tudo).

## API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/livros?q=&status=&genero=` | Lista livros (busca textual e filtros) |
| GET | `/api/livros/:id` | Detalhe de um livro |
| POST | `/api/livros` | Cria livro |
| PUT | `/api/livros/:id` | Atualiza livro |
| DELETE | `/api/livros/:id` | Remove livro |
| POST | `/api/livros/:id/avaliacoes` | Adiciona avaliação (`$push`) |
| DELETE | `/api/livros/:id/avaliacoes/:avId` | Remove avaliação (`$pull`) |
| GET | `/api/estatisticas` | Estatísticas via Aggregation Pipeline |

Exemplo:

```bash
curl -X POST http://localhost:3000/api/livros \
  -H "Content-Type: application/json" \
  -d '{"titulo":"1984","autor":"George Orwell","generos":["Distopia"],"detalhes":{"formato":"e-book"}}'
```

## Estrutura

```
├── docker-compose.yml
├── backend/src/
│   ├── server.js                  # Express, frontend estático, tratamento de erros
│   ├── seed.js                    # Dados de exemplo
│   ├── config/db.js               # Conexão com o MongoDB
│   ├── models/Livro.js            # Schema, subdocumentos, índices, campo virtual
│   ├── controllers/livroController.js
│   └── routes/livros.js
├── frontend/                      # index.html, style.css, app.js
└── docs/
    ├── ARQUITETURA.md             # Arquitetura (feita antes do código)
    ├── MONGODB.md                 # Por que MongoDB, vantagens e desvantagens
    ├── DIARIO.md                  # Registro passo a passo do desenvolvimento
    └── ROTEIRO_VIDEO.md           # Roteiro do vídeo de 5 min + perguntas da arguição
```

## Documentação

- [Arquitetura](docs/ARQUITETURA.md)
- [Por que MongoDB — vantagens e desvantagens](docs/MONGODB.md)
- [Diário de desenvolvimento](docs/DIARIO.md)
- [Roteiro do vídeo e arguição](docs/ROTEIRO_VIDEO.md)
