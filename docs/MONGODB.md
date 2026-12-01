# Por que MongoDB? — Escolha, vantagens e desvantagens

## 1. O que é o MongoDB

O MongoDB é um banco **NoSQL orientado a documentos**. Em vez de tabelas com linhas e colunas,
ele guarda **documentos** no formato **BSON** (um JSON binário com mais tipos, como `ObjectId`
e `Date`), agrupados em **coleções**.

| Relacional (SQL) | MongoDB |
|---|---|
| Banco de dados | Banco de dados |
| Tabela | Coleção |
| Linha | Documento |
| Coluna | Campo |
| JOIN | Documento embutido ou `$lookup` |
| Esquema fixo (DDL) | Esquema flexível (validação opcional) |

## 2. Por que escolhi o MongoDB para este projeto

1. **Os dados já são JSON.** A API e o frontend trocam JSON; o MongoDB guarda praticamente o mesmo
   formato. Não existe a camada de "tradução" objeto ↔ tabela (impedância objeto-relacional).
2. **Dados agregados naturalmente.** Um livro "carrega" seus gêneros e suas avaliações. No modelo
   relacional seriam 3–4 tabelas (`livro`, `genero`, `livro_genero`, `avaliacao`) e JOINs a cada
   leitura. No MongoDB é **um único documento**, lido em uma operação.
3. **Atributos variáveis.** Um livro físico tem `paginas` e `editora`; um audiobook tem `duracaoMin`
   e `narrador`. No MongoDB o campo `detalhes` aceita qualquer formato sem `ALTER TABLE` nem
   colunas nulas.
4. **Recursos prontos que o projeto usa:** índice de texto, índice sobre arrays (multikey),
   operadores atômicos em arrays (`$push`/`$pull`) e o **Aggregation Pipeline** para relatórios.
5. **Diferente do banco usado no API (projeto integrador)**, atendendo ao requisito do trabalho.

## 3. Onde cada conceito aparece no código

| Conceito | Arquivo | Trecho |
|---|---|---|
| Esquema + validação | `backend/src/models/Livro.js` | `required`, `enum`, `min/max` |
| Esquema flexível | `backend/src/models/Livro.js` | `detalhes: Schema.Types.Mixed` |
| Documento embutido | `backend/src/models/Livro.js` | `avaliacoes: [avaliacaoSchema]` |
| Índice de texto | `backend/src/models/Livro.js` | `index({ titulo: 'text', autor: 'text' })` |
| Busca textual | `backend/src/controllers/livroController.js` | `listar` → `$text`, `$meta: 'textScore'` |
| Consulta em array | `livroController.js` → `listar` | `filtro.generos = genero` |
| Atualização parcial | `livroController.js` → `atualizar` | `$set` |
| Operadores de array | `livroController.js` → `adicionarAvaliacao` / `removerAvaliacao` | `$push` / `$pull` |
| Agregação | `livroController.js` → `estatisticas` | `$facet`, `$group`, `$unwind`, `$avg` |

## 4. Vantagens

| Vantagem | Explicação | No projeto |
|---|---|---|
| **Esquema flexível** | Documentos da mesma coleção podem ter campos diferentes; evoluir o modelo não exige migração | `detalhes` muda entre livros |
| **Modelo próximo do código** | Documento ≈ objeto JavaScript | O controller devolve o documento direto como JSON |
| **Leituras rápidas de dados agregados** | Dados usados juntos ficam juntos, sem JOIN | Livro + avaliações em um `findById` |
| **Escalabilidade horizontal** | *Sharding* nativo distribui dados entre servidores | (não usado, mas disponível) |
| **Alta disponibilidade** | *Replica sets* com failover automático | (não usado, mas disponível) |
| **Linguagem de consulta rica** | Filtros, índices variados (texto, geo, TTL, multikey) e pipeline de agregação | Busca e estatísticas |
| **Atomicidade no documento** | Toda alteração em um único documento é atômica | `$push` de avaliação é seguro |
| **Ecossistema** | Drivers oficiais, Atlas (nuvem), Compass, Mongoose | Mongoose + Mongo Express |

## 5. Desvantagens

| Desvantagem | Explicação | Como lidei / mitigação |
|---|---|---|
| **JOINs são limitados** | `$lookup` existe, mas é mais caro e menos natural que JOIN SQL | Modelei para não precisar de JOIN (dados embutidos) |
| **Duplicação de dados** | Desnormalizar pode exigir atualizar o mesmo dado em vários lugares | Aqui não há duplicação; gêneros são strings simples |
| **Esquema flexível = risco de inconsistência** | Sem cuidado, cada documento fica com um formato | Mongoose valida os campos principais; só `detalhes` é livre |
| **Limite de 16 MB por documento** | Arrays que crescem sem limite são um anti-padrão | Avaliações são poucas por livro; em grande escala virariam coleção separada |
| **Transações multi-documento mais caras** | Existem (desde a 4.0), mas exigem replica set e têm custo | Todas as operações do projeto afetam um único documento |
| **Consumo de memória/disco** | Nomes de campos repetidos em cada documento; o *working set* deve caber na RAM | Irrelevante nesta escala |
| **Relatórios ad-hoc complexos** | Pipelines de agregação são mais verbosos que SQL | Ver `estatisticas` — funciona, mas é mais longo que um `GROUP BY` |

## 6. Quando **não** usar MongoDB

- Dados fortemente relacionais com muitos JOINs (ex.: ERP contábil, sistema bancário).
- Necessidade de transações complexas envolvendo muitas entidades o tempo todo.
- Times/relatórios que dependem fortemente de SQL e ferramentas de BI tradicionais.

## 7. Embutir vs. referenciar (decisão central de modelagem)

```text
EMBUTIR (usado aqui)                         REFERENCIAR (alternativa)
livros: {                                     livros:     { _id: 1, titulo: "..." }
  _id: 1, titulo: "...",                      avaliacoes: { _id: 9, livroId: 1, nota: 5 }
  avaliacoes: [ { nota: 5 } ]
}
+ 1 leitura traz tudo                         + sem limite de tamanho
+ atualização atômica                         + avaliações consultáveis isoladamente
- limite de 16 MB                             - precisa de 2 consultas ou $lookup
```

Regra prática: **embute o que é lido junto e pertence a um só "dono"**; referencia o que cresce
sem limite ou é compartilhado entre muitos documentos.

## 8. Comparação de uma consulta: SQL × MongoDB

Média de nota por livro, maior primeiro:

```sql
SELECT l.titulo, AVG(a.nota) AS media
FROM livro l JOIN avaliacao a ON a.livro_id = l.id
GROUP BY l.id, l.titulo
ORDER BY media DESC
LIMIT 3;
```

```js
db.livros.aggregate([
  { $match: { "avaliacoes.0": { $exists: true } } },
  { $project: { titulo: 1, media: { $avg: "$avaliacoes.nota" } } },
  { $sort: { media: -1 } },
  { $limit: 3 }
])
```

No MongoDB não há JOIN: as notas já estão dentro do livro.
