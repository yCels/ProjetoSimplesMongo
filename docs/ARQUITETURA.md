# Arquitetura — BiblioTech (MongoDB)

> Documento escrito **antes** da implementação. Define o problema, as decisões técnicas,
> a modelagem dos dados e a organização do código.

## 1. Problema

Uma aplicação simples de **biblioteca pessoal**: o usuário cadastra livros, marca o status de
leitura (quero ler / lendo / lido), adiciona avaliações (nota + comentário) e vê estatísticas
da sua coleção.

O domínio foi escolhido de propósito porque ele mostra bem os pontos fortes de um banco de
documentos:

| Característica do domínio | Recurso do MongoDB que resolve |
|---|---|
| Um livro tem vários gêneros | **Arrays** dentro do documento (`generos: [...]`) |
| Um livro tem várias avaliações, sempre lidas junto com ele | **Documentos embutidos** (`avaliacoes: [{...}]`) |
| Livros físicos, e-books e audiobooks têm atributos diferentes | **Esquema flexível** (`detalhes: {...}` livre) |
| Busca por título/autor | **Índice de texto** (`$text`) |
| Estatísticas da coleção | **Aggregation Pipeline** (`$group`, `$unwind`, `$avg`) |

## 2. Visão geral

```
┌──────────────────────┐   HTTP/JSON (fetch)   ┌───────────────────────────┐   Driver (Mongoose)   ┌──────────────┐
│      FRONTEND        │ ────────────────────▶ │         BACKEND           │ ────────────────────▶ │   MongoDB 7  │
│ HTML + CSS + JS puro │ ◀──────────────────── │ Node.js + Express (API)   │ ◀──────────────────── │  (Docker)    │
│  (servido pelo       │                       │  rotas → controllers →    │                       │ db: bibliotech│
│   próprio Express)   │                       │  models (Mongoose)        │                       │ coll: livros │
└──────────────────────┘                       └───────────────────────────┘                       └──────────────┘
```

Arquitetura em **3 camadas** (cliente / API / banco), com a API organizada em camadas internas:

- **Rotas** (`routes/`): mapeiam URL + verbo HTTP para uma função.
- **Controllers** (`controllers/`): regras da aplicação, validação de entrada, respostas HTTP.
- **Models** (`models/`): esquema Mongoose, índices e validações do documento.
- **Config** (`config/`): conexão com o banco.

O frontend é servido como arquivos estáticos pelo mesmo servidor Express. Assim existe **uma
única origem** (`http://localhost:3000`), sem precisar configurar CORS nem um segundo servidor.

## 3. Tecnologias

| Camada | Tecnologia | Por quê |
|---|---|---|
| Banco | **MongoDB 7** (Docker) | Banco NoSQL orientado a documentos — tema do trabalho |
| ODM | **Mongoose 8** | Validação de esquema, índices e API simples sobre o driver oficial |
| API | **Node.js + Express 4** | JavaScript ponta a ponta; JSON é o formato nativo do Mongo (BSON) |
| Frontend | **HTML/CSS/JS puro** | Sem build, fácil de entender e apresentar |
| Infra | **Docker Compose** | Sobe o Mongo (e o Mongo Express, interface web) com um comando |

## 4. Modelagem de dados

### Banco `bibliotech`, coleção `livros`

```jsonc
{
  "_id": ObjectId("..."),
  "titulo": "O Hobbit",                 // obrigatório
  "autor": "J. R. R. Tolkien",          // obrigatório
  "ano": 1937,
  "generos": ["Fantasia", "Aventura"],  // ARRAY
  "status": "lido",                     // enum: quero-ler | lendo | lido
  "detalhes": {                         // ESQUEMA FLEXÍVEL — campos variam por livro
    "formato": "físico",
    "paginas": 310,
    "editora": "HarperCollins"
    // um audiobook poderia ter { "formato": "audiobook", "duracaoMin": 660, "narrador": "..." }
  },
  "avaliacoes": [                       // DOCUMENTOS EMBUTIDOS
    { "_id": ObjectId("..."), "nota": 5, "comentario": "Clássico!", "data": ISODate("...") }
  ],
  "createdAt": ISODate("..."),
  "updatedAt": ISODate("...")
}
```

### Decisão: embutir (embed) vs. referenciar

As **avaliações ficam embutidas** no livro porque:

1. São sempre exibidas junto com o livro → **uma única leitura** traz tudo (sem JOIN).
2. Pertencem a um único livro (relação 1:N "contida").
3. O volume por livro é pequeno (bem abaixo do limite de 16 MB por documento).

Se fosse um sistema com milhões de avaliações por livro, o certo seria uma coleção separada
`avaliacoes` com referência `livroId`. Essa troca é discutida em [MONGODB.md](MONGODB.md).

### Índices

| Índice | Tipo | Uso |
|---|---|---|
| `{ titulo: "text", autor: "text" }` | Texto | Busca livre `?q=` |
| `{ status: 1 }` | Simples | Filtro por status |
| `{ generos: 1 }` | Multikey (array) | Filtro por gênero |

## 5. API REST

Base: `/api`

| Método | Rota | Descrição | Operação MongoDB |
|---|---|---|---|
| GET | `/livros?q=&status=&genero=` | Lista com filtros | `find()` + `$text` |
| GET | `/livros/:id` | Detalhe | `findById()` |
| POST | `/livros` | Cria | `insertOne` (`create`) |
| PUT | `/livros/:id` | Atualiza | `findByIdAndUpdate` (`$set`) |
| DELETE | `/livros/:id` | Remove | `findByIdAndDelete` |
| POST | `/livros/:id/avaliacoes` | Adiciona avaliação | `$push` no array |
| DELETE | `/livros/:id/avaliacoes/:avId` | Remove avaliação | `$pull` no array |
| GET | `/estatisticas` | Resumo da coleção | `aggregate()` com `$facet`, `$group`, `$unwind` |
| GET | `/health` | Status da API e do banco | — |

Formato de erro padrão: `{ "erro": "mensagem" }` com status HTTP adequado (400, 404, 500).

## 6. Estrutura de pastas

```
mongo/
├── docker-compose.yml        # MongoDB + Mongo Express
├── README.md                 # Como rodar + visão do projeto
├── docs/
│   ├── ARQUITETURA.md        # Este documento
│   ├── MONGODB.md            # Por que MongoDB, vantagens e desvantagens
│   ├── DIARIO.md             # Registro do que foi feito, passo a passo
│   └── ROTEIRO_VIDEO.md      # Roteiro do vídeo de 5 minutos
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js         # Inicializa Express, serve o frontend, monta rotas
│       ├── seed.js           # Popula o banco com dados de exemplo
│       ├── config/db.js      # Conexão com o MongoDB
│       ├── models/Livro.js   # Esquema + índices
│       ├── controllers/livroController.js
│       └── routes/livros.js
└── frontend/
    ├── index.html
    ├── style.css
    └── app.js                # Chamadas fetch para a API
```

## 7. Fluxo de uma requisição (exemplo: adicionar avaliação)

1. Usuário preenche nota e comentário no frontend e clica em **Avaliar**.
2. `app.js` faz `POST /api/livros/:id/avaliacoes` com JSON `{ nota, comentario }`.
3. `routes/livros.js` encaminha para `livroController.adicionarAvaliacao`.
4. O controller valida a nota (1–5) e executa
   `Livro.findByIdAndUpdate(id, { $push: { avaliacoes: {...} } }, { new: true, runValidators: true })`.
5. O MongoDB altera **apenas o array** dentro do documento (operação atômica no documento).
6. A API devolve o livro atualizado; o frontend redesenha o cartão.

## 8. Requisitos não funcionais

- **Configuração por variável de ambiente** (`MONGODB_URI`, `PORT`) — nada sensível no código.
- **Validação** no Mongoose (campos obrigatórios, enum, faixa da nota) e erros tratados.
- **Reprodutível**: `docker compose up -d` + `npm install` + `npm run seed` + `npm start`.
