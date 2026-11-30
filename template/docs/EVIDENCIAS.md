# Evidências do estudante

- **Nome:** Israel
- **Turma:** 3º semestre DSM — FATEC Jacareí
- **Data:** 30/11/2026

---

## 1. API e CRUD

### Health Check — `GET /api/health`
- **Status:** `200 OK`
```json
{
  "status": "ok",
  "database": true
}
```

### POST — `POST /api/products`
- **Caso válido (`201 Created`):**
```json
{
  "nome": "Monitor Ultrawide 29",
  "descricao": "Monitor IPS Full HD Ultrawide",
  "preco": 1299.9,
  "estoque": 10,
  "ativo": true,
  "categoriaId": "6b0e08a3607e8d02a794de3a",
  "tags": ["monitor", "ultrawide"],
  "_id": "6b0e08a4d927b0fe63ae95c2",
  "createdAt": "2026-11-30T23:37:08.537Z",
  "updatedAt": "2026-11-30T23:37:08.537Z",
  "__v": 0
}
```
- **Validações de erro testadas:**
  - Preço negativo (`preco: -10`) → `400 Bad Request`: `{ "erro": "O preço não pode ser negativo." }`
  - Estoque negativo (`estoque: -3`) → `400 Bad Request`: `{ "erro": "O estoque não pode ser negativo." }`
  - Estoque decimal (`estoque: 2.5`) → `400 Bad Request`: `{ "erro": "O campo \"estoque\" é obrigatório e deve ser um número inteiro." }`
  - Categoria inexistente (`categoriaId: "65f000000000000000000000"`) → `404 Not Found`: `{ "erro": "Categoria não encontrada." }`

### GET por ID — `GET /api/products/:id`
- **ID válido (`GET /api/products/6b0e08a4d927b0fe63ae95c2` — `200 OK`):**
```json
{
  "_id": "6b0e08a4d927b0fe63ae95c2",
  "nome": "Monitor Ultrawide 29",
  "descricao": "Monitor IPS Full HD Ultrawide",
  "preco": 1299.9,
  "estoque": 10,
  "ativo": true,
  "categoriaId": {
    "_id": "6b0e08a3607e8d02a794de3a",
    "nome": "Armazenamento",
    "descricao": "Dispositivos de armazenamento",
    "ativa": true
  },
  "tags": ["monitor", "ultrawide"],
  "createdAt": "2026-11-30T23:37:08.537Z",
  "updatedAt": "2026-11-30T23:37:08.537Z",
  "__v": 0
}
```
- **ID malformado (`GET /api/products/id-invalido` — `400 Bad Request`):**
```json
{ "erro": "ID do produto inválido." }
```
- **ID válido inexistente (`GET /api/products/65f000000000000000000000` — `404 Not Found`):**
```json
{ "erro": "Produto não encontrado." }
```

### PATCH — `PATCH /api/products/:id` (`$set` e `$inc`)
- **Requisição (`PATCH /api/products/6b0e08a4d927b0fe63ae95c2`):**
```json
{
  "preco": 1199.9,
  "estoqueDelta": -2,
  "descricao": "Monitor IPS Full HD Ultrawide atualizado"
}
```
- **Resposta (`200 OK`) — `preco` e `descricao` atualizados via `$set` e `estoque` reduzido de `10` para `8` via `$inc`:**
```json
{
  "_id": "6b0e08a4d927b0fe63ae95c2",
  "nome": "Monitor Ultrawide 29",
  "descricao": "Monitor IPS Full HD Ultrawide atualizado",
  "preco": 1199.9,
  "estoque": 8,
  "ativo": true,
  "categoriaId": {
    "_id": "6b0e08a3607e8d02a794de3a",
    "nome": "Armazenamento",
    "descricao": "Dispositivos de armazenamento",
    "ativa": true
  },
  "tags": ["monitor", "ultrawide"],
  "createdAt": "2026-11-30T23:37:08.537Z",
  "updatedAt": "2026-11-30T23:37:08.699Z",
  "__v": 0
}
```
- **Bloqueio de estoque negativo (`{ "estoqueDelta": -50 }` → `400 Bad Request`):**
```json
{ "erro": "Estoque insuficiente: o estoque resultante não pode ser negativo." }
```
- **Bloqueio de campo não permitido (`{ "$set": { "preco": 0 }, "campoExtra": "invalido" }` → `400 Bad Request`):**
```json
{ "erro": "Campo não permitido para atualização: \"$set\"." }
```

### DELETE — `DELETE /api/products/:id` (Soft Delete / Desativação Lógica)
- **Requisição:** `DELETE /api/products/6b0e08a4d927b0fe63ae95c2`
- **Resposta (`200 OK`) — documento preservado com `ativo: false` via `$set`:**
```json
{
  "mensagem": "Produto desativado com sucesso.",
  "produto": {
    "_id": "6b0e08a4d927b0fe63ae95c2",
    "nome": "Monitor Ultrawide 29",
    "descricao": "Monitor IPS Full HD Ultrawide atualizado",
    "preco": 1199.9,
    "estoque": 8,
    "ativo": false,
    "categoriaId": "6b0e08a3607e8d02a794de3a",
    "tags": ["monitor", "ultrawide"],
    "createdAt": "2026-11-30T23:37:08.537Z",
    "updatedAt": "2026-11-30T23:37:08.725Z",
    "__v": 0
  }
}
```

---

## 2. Operadores MongoDB (`buildProductFilter`)

Todos os testes abaixo foram executados sobre a base populada (`16` produtos do seed + `2` produtos criados no teste: `Monitor Ultrawide 29` com descrição e `Cabo HDMI 2.1` sem descrição):

- **Igualdade (`ativo`):**
  - `GET /api/products?ativo=true&limit=50` → `200 OK`, `total: 14` produtos ativos.
  - `GET /api/products?ativo=false` → `200 OK`, `total: 4` produtos inativos (`Cartão de Memória 128GB`, `Caixa Bluetooth`, `Webcam HD`, `Mini PC`).
- **Comparação (`$lte` via `estoqueMax`):**
  - `GET /api/products?estoqueMax=10` → `200 OK`, `total: 10` produtos com `estoque <= 10` (ex.: `Monitor Ultrawide 29`, `Microfone USB`, `Monitor 24`, `Desktop Gamer`, `Notebook Compacto`, `Notebook Pro`, etc.).
- **Intervalo (`$gte` e `$lte` via `precoMin` e `precoMax`):**
  - `GET /api/products?precoMin=100&precoMax=500` → `200 OK`, `total: 6` produtos (`HD Externo 2TB` R\$ 480, `Microfone USB` R\$ 350, `Caixa Bluetooth` R\$ 230, `Headset USB` R\$ 190, `Webcam HD` R\$ 210, `Teclado Mecânico` R\$ 280).
- **Regex escapada e case-insensitive (`termo`):**
  - `GET /api/products?termo=notebook` → `200 OK`, `total: 2` (`Notebook Compacto`, `Notebook Pro`).
  - `GET /api/products?termo=.*` → `200 OK`, `total: 0` (comprova que metacaracteres de regex são escapados e não atuam como curinga, prevenindo ReDoS e consultas amplas indevidas).
- **Operadores lógicos (`$and` e `$or` via `modo`):**
  - `GET /api/products?ativo=true&precoMax=100&modo=e` (`$and`) → `200 OK`, `total: 4` (`Cabo HDMI 2.1`, `Pen Drive 64GB`, `Fone Intra-auricular`, `Mouse Óptico`).
  - `GET /api/products?ativo=false&estoqueMax=5&modo=ou` (`$or`) → `200 OK`, `total: 6` (4 inativos + 2 ativos com estoque `<= 5`: `Desktop Gamer` e `Notebook Compacto`).
- **Existência (`$exists` via `somenteComDescricao`):**
  - `GET /api/products?somenteComDescricao=true&limit=50` → `200 OK`, `total: 17` (aplica `{ descricao: { $exists: true, $nin: [null, ""] } }`).
  - `GET /api/products?somenteComDescricao=false` → `200 OK`, `total: 1` (`Cabo HDMI 2.1`, criado sem o campo `descricao`).

---

## 3. Paginação e Aggregation

### Parâmetros de paginação testados
- Ordenação estável aplicada: `.sort({ createdAt: -1, _id: -1 })`, com `Product.find(...)` e `Product.countDocuments(filter)` executados em paralelo via `Promise.all`.
- **Paginação padrão / personalizada (`GET /api/products?page=1&limit=5`):**
  - Retornou `items.length: 5`, `page: 1`, `limit: 5`, `total: 16`, `totalPages: 4`.
- **Limite máximo estrito (`GET /api/products?page=1&limit=100`):**
  - O servidor forçou o teto máximo de `50`:
```json
{
  "page": 1,
  "limit": 50,
  "total": 18,
  "totalPages": 1
}
```
- **Nota sobre paginação por cursor:** para coleções de grande volume e páginas profundas (onde `skip` degrada linearmente) ou cenários com alta taxa de inserções/remoções concorrentes, recomenda-se paginação por cursor (*keyset pagination* com `_id` ou `createdAt + _id`).

### Resultado do relatório por categoria (`GET /api/reports/stock-by-category`)
Pipeline implementado: `$match` (`ativo: true`) → `$group` (contagem, soma de estoque e soma de `preco * estoque`) → `$lookup` (`categories`) → `$unwind` (`preserveNullAndEmptyArrays: true`) → `$project` (limpeza de campos e `$round` em 2 casas) → `$sort` (`valorTotalEstoque: -1, categoriaNome: 1`).

Resposta real obtida após o teste completo (com `Monitor Ultrawide 29` desativado e `Cabo HDMI 2.1` ativo):
```json
[
  {
    "quantidadeProdutos": 3,
    "totalUnidadesEstoque": 16,
    "categoriaId": "6b0e08a3607e8d02a794de37",
    "categoriaNome": "Informática",
    "valorTotalEstoque": 66500
  },
  {
    "quantidadeProdutos": 4,
    "totalUnidadesEstoque": 121,
    "categoriaId": "6b0e08a3607e8d02a794de3a",
    "categoriaNome": "Armazenamento",
    "valorTotalEstoque": 19877
  },
  {
    "quantidadeProdutos": 3,
    "totalUnidadesEstoque": 62,
    "categoriaId": "6b0e08a3607e8d02a794de38",
    "categoriaNome": "Periféricos",
    "valorTotalEstoque": 14959
  },
  {
    "quantidadeProdutos": 3,
    "totalUnidadesEstoque": 46,
    "categoriaId": "6b0e08a3607e8d02a794de39",
    "categoriaNome": "Áudio",
    "valorTotalEstoque": 6947.5
  }
]
```

---

## 4. Segurança e Monitoramento (`explain("executionStats")`)

### Como as credenciais são protegidas
- O arquivo `.env` está listado no `.gitignore` (verificado com `git check-ignore -v .env` → `template/.gitignore:3:.env`) e nunca é versionado; o repositório versiona apenas `.env.example` sem senhas reais.
- O módulo `src/config/database.ts` conecta usando `env.MONGODB_URI` e nunca imprime a URI nos logs.
- O middleware `src/middleware/error-handler.ts` retorna apenas mensagens sanitizadas (`{ erro: "..." }`), sem vazar stack traces, URIs do MongoDB ou detalhes internos em respostas HTTP.
- Em produção, o usuário do MongoDB deve seguir o **princípio do privilégio mínimo**, recebendo apenas o papel `readWrite` restrito ao banco da aplicação (nunca `root` ou `dbAdminAnyDatabase`).

### Validações e filtros permitidos
- **Prevenção contra NoSQL Injection:** `buildProductFilter` trabalha com allowlist estrita de query params (`ativo`, `categoriaId`, `precoMin`, `precoMax`, `estoqueMax`, `termo`, `somenteComDescricao`, `modo`, `page`, `limit`), rejeitando chaves desconhecidas, chaves iniciadas por `$` ou valores em formato objeto.
  - Teste real: `GET /api/products?preco[$gt]=0` → `400 Bad Request`: `{ "erro": "Parâmetro de filtro não permitido: \"preco\"." }`
- **Allowlist em escrita (`POST` / `PATCH`):** nunca passa `req.body` diretamente ao Mongoose; valida tipos, faixas (`min: 0`, inteiro para estoque) e existência da categoria no banco; traduz campos comuns para `$set` e `estoqueDelta` para `$inc` com verificação atômica contra estoque negativo.
- **Regex segura:** `termo` limitado a 50 caracteres e com escape de todos os metacaracteres especiais (`/[.*+?^${}()|[\]\\]/g`).

### Monitoramento com `explain("executionStats")` no `mongosh` (v2.14.3)

Índices ativos na coleção `products`:
- `_id_` (padrão)
- `categoriaId_1_ativo_1` (`{ categoriaId: 1, ativo: 1 }`)
- `ativo_1_preco_1` (`{ ativo: 1, preco: 1 }`)
- `createdAt_-1__id_-1` (`{ createdAt: -1, _id: -1 }`)

1. **Consulta principal com índice (`ativo` + faixa de `preco`):**
```javascript
db.products.find({ ativo: true, preco: { $gte: 100, $lte: 1000 } }).explain("executionStats")
```
- **Estágios / Plano vencedor:** `FETCH` → `IXSCAN` (índice `ativo_1_preco_1`)
- **`nReturned`:** `6`
- **`executionTimeMillis`:** `1`
- **`totalKeysExamined`:** `6`
- **`totalDocsExamined`:** `6`

2. **Comparativo sem uso de índice (`COLLSCAN` forçado com `.hint({ $natural: 1 })`):**
- **Estágio / Plano:** `COLLSCAN`
- **`nReturned`:** `6`
- **`executionTimeMillis`:** `0` (base pequena em memória local)
- **`totalKeysExamined`:** `0`
- **`totalDocsExamined`:** `18` (varreu 100% da coleção)

3. **Consulta por categoria e status (`categoriaId` + `ativo`):**
```javascript
db.products.find({ categoriaId: ObjectId("..."), ativo: true }).explain("executionStats")
```
- **Estágios / Plano vencedor:** `FETCH` → `IXSCAN` (índice `categoriaId_1_ativo_1`)
- **`nReturned`:** `3`
- **`executionTimeMillis`:** `0`
- **`totalKeysExamined`:** `3`
- **`totalDocsExamined`:** `3`

**Análise técnica:** Com o índice composto `ativo_1_preco_1` (seguindo a regra ESR — *Equality* em `ativo` antes de *Range* em `preco`), o MongoDB localiza diretamente na árvore B-Tree apenas as 6 chaves correspondentes (`totalKeysExamined = 6`, `totalDocsExamined = 6`), atingindo seletividade 1:1. Sem o índice (`COLLSCAN`), o banco precisa ler todos os documentos da coleção (`totalDocsExamined = 18`, 3x maior já em uma base de teste), o que escala linearmente (`O(N)`) e eleva significativamente latência, I/O de disco e consumo de cache WiredTiger em coleções grandes.

---

## 5. Backup e Restauração

- **Comando de backup (`mongodump`):**
```bash
mongodump --uri="mongodb://127.0.0.1:27017/avaliacao_nosql_dsm" --out="./backup"
```
Saída obtida:
```text
done dumping avaliacao_nosql_dsm.categories (4 documents)
done dumping avaliacao_nosql_dsm.products (18 documents)
```
*(A pasta `./backup` está no `.gitignore`, evitando versionar dumps no repositório.)*

- **Comando de restauração em banco de teste separado (`mongorestore`):**
```bash
mongorestore --drop --uri="mongodb://127.0.0.1:27017/avaliacao_nosql_dsm_restore" "./backup/avaliacao_nosql_dsm"
```
Saída obtida:
```text
finished restoring avaliacao_nosql_dsm_restore.categories (4 documents, 0 failures)
finished restoring avaliacao_nosql_dsm_restore.products (18 documents, 0 failures)
restoring indexes for collection avaliacao_nosql_dsm_restore.products from metadata
22 document(s) restored successfully. 0 document(s) failed to restore.
```

- **Confirmação da restauração via `mongosh`:**
```javascript
// Banco de origem: avaliacao_nosql_dsm
// ORIGEM - categories: 4 | products: 18

// Banco restaurado: avaliacao_nosql_dsm_restore
// RESTORE - categories: 4 | products: 18
```
Todas as coleções, os 22 documentos (`4` categorias e `18` produtos) e os índices customizados (`categoriaId_1_ativo_1`, `ativo_1_preco_1`, `createdAt_-1__id_-1` e `nome_1`) foram restaurados integralmente em `avaliacao_nosql_dsm_restore` sem sobrescrever o banco original.

---

## 6. Pontos de Defesa Técnica

1. **Por que `Product` referencia `Category` (*referencing*) em vez de embutir (*embedding*)?**
   - Uma mesma categoria é compartilhada por muitos produtos (relacionamento 1:N) e possui ciclo de vida independente. Com *referencing* (`categoriaId: ObjectId`), atualizar o nome ou a descrição de uma categoria exige alterar apenas 1 documento na coleção `categories`, evitando duplicação massiva de dados e inconsistências em atualizações.
2. **Quando usar *embedding*?**
   - Quando os subdocumentos são pequenos, têm cardinalidade limitada (1:1 ou 1:poucos), pertencem exclusivamente ao documento-pai e são quase sempre lidos ou gravados em conjunto com ele (por exemplo, itens de um pedido com snapshot de preço no momento da compra, ou endereços/atributos técnicos de um documento), priorizando leitura em uma única operação atômica sem `$lookup`.
3. **Quais controles de segurança foram aplicados na API?**
   - Proteção de segredos via `.env` ignorado no Git e ausência de URI em código/logs; headers de segurança com `helmet`, `cors` restrito e limite de payload JSON (`50kb`); allowlist estrita de campos em `POST`/`PATCH` e de query params em `GET` (bloqueando operadores `$*` e objetos aninhados contra NoSQL Injection); escape e limite de tamanho em buscas `$regex`; verificação atômica de estoque no `$inc`; e middleware centralizado de erro sem vazamento de stack trace ou detalhes internos.
