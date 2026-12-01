# Diário de desenvolvimento

Registro, em ordem, de tudo o que foi feito no projeto.

## Etapa 1 — Arquitetura (antes do código)

- Escolhido o domínio **biblioteca pessoal**. Ele permite mostrar arrays, documentos embutidos,
  esquema flexível, busca textual e agregação.
- Definida a arquitetura em 3 camadas (frontend → API Express → MongoDB) e as camadas internas
  da API (rotas → controllers → models).
- Modelado o documento `livros` e tomada a decisão de **embutir** as avaliações.
- Definidos os índices, as rotas REST e a estrutura de pastas.
- Resultado: [ARQUITETURA.md](ARQUITETURA.md).

## Etapa 2 — Infraestrutura

- `docker-compose.yml` com dois serviços:
  - `mongo:7`: o banco, com volume `mongo_data` para os dados não se perderem.
  - `mongo-express`: interface web na porta 8081 para mostrar os documentos no vídeo.
- `.gitignore` para não publicar `node_modules/` nem `.env`.

## Etapa 3 — Backend

1. `package.json` com Express, Mongoose e dotenv. Scripts `start`, `dev` (auto-reload) e `seed`.
2. `.env.example` com `MONGODB_URI` e `PORT`. O `.env` real não vai para o Git.
3. `config/db.js`: conexão única via `mongoose.connect`.
4. `models/Livro.js`:
   - subdocumento `avaliacaoSchema` (nota 1–5, comentário, data);
   - campos com validação (`required`, `enum`, `min/max`);
   - `detalhes` do tipo `Mixed` (esquema flexível);
   - `timestamps` automáticos;
   - campo virtual `mediaNotas`, calculado e não salvo;
   - índices de texto, por `status` e multikey por `generos`.
5. `controllers/livroController.js`:
   - CRUD com lista de campos permitidos (o cliente não consegue alterar `_id` nem `avaliacoes` pelo PUT);
   - busca `$text` ordenada por relevância (`textScore`);
   - `$push` e `$pull` para avaliações;
   - estatísticas com **um único** `aggregate` usando `$facet`, que roda 5 sub-pipelines em paralelo.
6. `routes/livros.js`: mapeamento REST e um `wrap` para repassar erros async ao Express.
7. `server.js`: JSON, arquivos estáticos do frontend, `/api/health` e um middleware de erro que
   transforma erros do Mongoose em HTTP 400 com mensagem legível.
8. `seed.js`: 5 livros de exemplo, com `detalhes` de formatos diferentes de propósito.

## Etapa 4 — Frontend

- `index.html`: painel de estatísticas, formulário (criar/editar) e lista com filtros.
- `style.css`: layout responsivo com as cores do MongoDB.
- `app.js`:
  - todas as chamadas `fetch` passam por uma função `api()` que trata os erros;
  - escape de HTML (`esc`) contra XSS;
  - delegação de eventos para os botões dos cartões;
  - busca com *debounce* de 300 ms;
  - o campo "Detalhes" aceita JSON livre, o que mostra o esquema flexível na interface.
- **Correção feita durante o desenvolvimento:** o input escondido se chamava `id`, mas em um
  `<form>` a propriedade `form.id` devolve o atributo id do próprio formulário. Foi renomeado
  para `livroId` e passou a ser acessado com `form.elements.livroId`.

## Etapa 5 — Verificação

- `node --check` em todos os arquivos JS: sem erros de sintaxe.
- Teste do modelo sem banco (`validateSync`): `mediaNotas` de [4, 5] = 4.5; um documento sem
  título/autor e com nota 9 gera os 3 erros esperados; os 3 índices estão declarados.
- Teste de ponta a ponta com o banco: **pendente**. Na primeira tentativa o Docker Desktop
  travou ao baixar a imagem `mongo:7`. Para testar, siga os passos do [README](../README.md).

## Etapa 6 — Documentação

- [README.md](../README.md): como rodar e a API.
- [MONGODB.md](MONGODB.md): por que MongoDB, vantagens e desvantagens, comparação com SQL.
- [ROTEIRO_VIDEO.md](ROTEIRO_VIDEO.md): roteiro de 5 min e perguntas prováveis da arguição.
