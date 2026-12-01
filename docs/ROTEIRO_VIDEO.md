# Roteiro do vídeo (5 minutos)

> Sugestão de divisão do tempo. Deixe antes do vídeo: containers rodando, `npm run seed`
> executado, navegador aberto em `http://localhost:3000` e outra aba em `http://localhost:8081`.

| Tempo | Bloco | O que mostrar / falar |
|---|---|---|
| 0:00–0:30 | **Apresentação** | Nome, disciplina. "Implementei a BiblioTech, uma biblioteca pessoal usando MongoDB, um banco NoSQL de documentos, diferente do banco do projeto integrador." |
| 0:30–1:30 | **Por que MongoDB** | Mostrar um documento no Mongo Express. Destacar: `generos` (array), `avaliacoes` (documentos embutidos), `detalhes` diferente entre livros (esquema flexível). "No relacional seriam 4 tabelas e JOINs." |
| 1:30–2:00 | **Arquitetura** | Abrir `docs/ARQUITETURA.md` no diagrama: Frontend → Express → Mongoose → MongoDB. Pastas `routes / controllers / models`. |
| 2:00–3:30 | **Demonstração** | 1) Cadastrar um audiobook com `{"formato":"audiobook","narrador":"..."}`. 2) Buscar por autor (índice de texto). 3) Filtrar por gênero. 4) Adicionar avaliação (`$push`) e ver as estatísticas mudarem. 5) Atualizar no Mongo Express para mostrar o documento alterado. |
| 3:30–4:00 | **Código-chave** | `Livro.js` (schema + índices) e a função `estatisticas` (Aggregation Pipeline com `$facet`, `$unwind`, `$group`). |
| 4:00–4:45 | **Vantagens e desvantagens** | Vantagens: flexibilidade, leitura sem JOIN, modelo ≈ JSON, escala horizontal. Desvantagens: JOINs limitados, risco de inconsistência sem validação, limite de 16 MB, desnormalização. |
| 4:45–5:00 | **Conclusão** | "MongoDB é ótimo quando os dados são agregados e variam de formato; para dados muito relacionais e transacionais, um SQL ainda é melhor." Link do repositório. |

## Perguntas prováveis na arguição

- **Por que embutir as avaliações e não criar outra coleção?** → São lidas junto com o livro, pertencem a um único livro e são poucas. Ver `MONGODB.md §7`.
- **O que é o `_id`/ObjectId?** → Chave primária gerada automaticamente: 12 bytes com timestamp, identificador aleatório e contador.
- **MongoDB não tem esquema, então por que usar Mongoose?** → O banco é flexível, mas a aplicação precisa de garantias; o Mongoose valida na aplicação. O Mongo também tem `$jsonSchema` para validação no próprio banco.
- **O que é um índice multikey?** → Índice sobre um campo array; o Mongo indexa cada elemento (usado em `generos`).
- **O MongoDB tem transações?** → Sim, ACID multi-documento desde a 4.0 (requer replica set). Operações em um único documento já são atômicas.
- **Como o MongoDB escala?** → Verticalmente e horizontalmente via *sharding* (chave de shard), com *replica sets* para disponibilidade.
- **Diferença entre `$set`, `$push` e `$pull`?** → `$set` altera campos; `$push` adiciona item ao array; `$pull` remove itens do array que casam com a condição.
- **Teorema CAP?** → Com configuração padrão (write concern majority, leitura no primário) o MongoDB prioriza Consistência e tolerância a Partição (CP).
