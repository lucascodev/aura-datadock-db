<h1 align="center"><img src="docs/brand/readme-banner.png" alt="Aura DataDock DB" width="880"></h1>

[English](README.md) | **Português (Brasil)**

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=lucascodev.aura-datadock-db"><img src="https://img.shields.io/badge/VS_Code-Marketplace-007ACC?style=flat-square&logo=visualstudiocode&logoColor=white" alt="VS Code Marketplace"></a>
  <a href="https://open-vsx.org/extension/lucascodev/aura-datadock-db"><img src="https://img.shields.io/badge/Open_VSX-Registry-A60EE5?style=flat-square&logo=eclipseide&logoColor=white" alt="Open VSX"></a>
  <a href="https://github.com/lucascodev/aura-datadock-db"><img src="https://img.shields.io/github/stars/lucascodev/aura-datadock-db?style=flat-square&logo=github&label=Star%20on%20GitHub&color=F5C518" alt="Star on GitHub"></a>
</p>

> ⭐ Se a Aura DataDock DB te poupa tempo, [deixe uma estrela no GitHub](https://github.com/lucascodev/aura-datadock-db). Isso ajuda outros devs a encontrarem a extensão.

Extensão open source para VS Code que conecta aos seus bancos Postgres, MySQL, MariaDB, CockroachDB, YugabyteDB, TiDB, SQL Server, Oracle, MongoDB, Cassandra, ScyllaDB, Elasticsearch, OpenSearch, Redis e Valkey, além de TimescaleDB, Supabase, RisingWave, Materialize, Percona, StarRocks, Trino, ClickHouse, BigQuery, Snowflake, SAP HANA e IBM Db2, e de arquivos SQLite e DuckDB. Os que rodam em containers Docker aparecem sozinhos, sem nenhuma configuração, e os demais você adiciona com conexão direta ou por túnel SSH. Ela mostra schemas, tabelas e colunas na barra lateral, desenha o diagrama do banco, executa queries, exporta dados e schema, e entrega o schema para a IA que você já usa.

## Capturas de tela

**Navegue e edite os dados da tabela**

<p align="center"><img src="docs/screenshots/table-editor.png" alt="Aba Dados da tabela de pedidos de uma loja de exemplo, com 2.600 linhas, o painel de valor e a barra de edição, ao lado dos bancos encontrados no Docker" width="880"></p>

**Veja o diagrama do banco**

<p align="center"><img src="docs/screenshots/er-diagram.png" alt="Diagrama ER de um banco de loja com onze tabelas e seus relacionamentos em notação pé de galinha" width="880"></p>

**Transforme o resultado de uma query em gráfico**

<p align="center"><img src="docs/screenshots/query-chart.png" alt="Editor SQL ao lado de um gráfico de linha da receita mensal, com uma série para cada canal de venda" width="880"></p>

## Recursos

- **Descoberta automática**: detecta containers de Postgres, MySQL, MariaDB, CockroachDB, YugabyteDB, TiDB, SQL Server, Oracle, MongoDB, Cassandra, ScyllaDB, Elasticsearch, OpenSearch, Redis e Valkey, além de TimescaleDB, Supabase, RisingWave, Materialize, Percona, StarRocks, Trino, ClickHouse, do emulador do BigQuery, do SAP HANA express e do IBM Db2 (incluindo PostGIS, pgvector e as imagens da Bitnami) e lê usuário, senha e banco das variáveis de ambiente do container.
- **Conexões salvas**: bancos locais ou remotos, com TLS, túnel SSH e connection string. O Docker é opcional.
- **Todos os bancos do servidor**: uma conexão Postgres se expande nos bancos do servidor, então um container que cria vários bancos mostra todos eles.
- **Seção DB Schema**: schemas, tabelas, views, colunas, índices e chaves estrangeiras da conexão selecionada, com filtro e ações no menu.
- **Tela de tabela**: abas Propriedades, Dados e Diagrama. Edite células, adicione, duplique e exclua linhas, filtre por expressão SQL, veja os dados em grade, texto ou registro, e rode SQL embaixo da grade, com gravação em transação.
- **Drivers**: PostgreSQL, MySQL, MariaDB, CockroachDB, YugabyteDB, TiDB, SQL Server, Oracle, IBM Db2, MongoDB, Cassandra e ScyllaDB; Elasticsearch e OpenSearch, consultados com as requisições do console do Dev Tools; Redis e Valkey, consultados com comandos do redis-cli; no protocolo do PostgreSQL, TimescaleDB, Supabase, RisingWave e Materialize; no protocolo do MySQL, Percona Server e StarRocks; Trino, com seus catálogos como bancos; ClickHouse, pela interface HTTP; BigQuery, com os datasets como namespaces; SQLite e DuckDB, abertos a partir de um arquivo; e Snowflake, pela SQL API, SAP HANA, Neon, AlloyDB, Greenplum, Aurora MySQL, Aurora PostgreSQL, OceanBase e Apache Doris como prévia. Os drivers marcados como **Prévia** no diálogo de drivers ainda não foram testados contra um servidor real.
- **Diagrama ER / MER**: tabelas e relacionamentos em notação pé-de-galinha, com cardinalidade derivada das constraints, nos níveis todas as colunas, só chaves e só entidades.
- **Editor de queries**: executa a seleção, o comando sob o cursor ou o arquivo inteiro, com autocomplete de tabelas e colunas, `EXPLAIN`, cancelamento e histórico. Cada arquivo fica ligado ao seu banco.
- **Grade de resultados**: uma lista dos comandos de uma execução com o desfecho de cada um, o tipo de cada coluna, ordenação, filtro, cópia de célula, linha ou coluna, rolagem fluida com muitas linhas, e erros que apontam a linha e a posição. O **Explicar** desenha o plano do PostgreSQL, YugabyteDB e SQL Server como uma árvore com a fatia do custo de cada etapa.
- **Gráficos**: veja o resultado de uma query como linha, área, barras, pizza, dispersão com regressão, histograma, boxplot ou heatmap, e exporte em PNG ou SVG.
- **Export**: resultados e tabelas inteiras em CSV, JSON, NDJSON, Markdown e SQL `INSERT`; schema em DDL, Mermaid, DBML e JSON; diagrama em SVG e PNG.
- **Proteções**: somente leitura global ou por conexão, confirmação antes de `DROP`, `TRUNCATE`, `ALTER` e de `DELETE` ou `UPDATE` sem `WHERE`, e confirmação de qualquer escrita em banco remoto.
- **IA para gerar SQL**: descreva o que precisa e a extensão escreve a query a partir do schema real, incluindo as chaves estrangeiras. Funciona com uma ferramenta de linha de comando já instalada e logada (Claude Code, Codex, inclusive o aplicativo para desktop, ou Gemini CLI), um Ollama local, os modelos do VS Code (GitHub Copilot) ou uma chave de API da Anthropic ou da OpenAI. A cada uso, a extensão lista o que esta máquina tem, com o provedor em uso já selecionado, e depois pergunta o banco.
- **Servidor MCP para leitura, desligado por padrão**: agentes como o modo agente do VS Code, Claude Code e Cursor conseguem listar bancos, ler o schema e rodar consultas de leitura.
- **Interface em português e inglês**: a interface está disponível em inglês e em português do Brasil e segue o idioma de exibição do VS Code.

## Requisitos

- VS Code 1.101 ou superior
- Para a descoberta automática: Docker em execução (Docker Desktop, Docker Engine, Colima ou Podman com socket compatível) e a porta do banco publicada para o host, por exemplo `-p 5432:5432`. Um container sem ela aparece com um aviso; clique nele para ver o trecho `ports:` do serviço no compose, ou a opção `-p` do `docker run`
- Para túnel SSH: o comando `ssh` do OpenSSH no `PATH`, que já vem no Windows 10 ou superior, no macOS e na maioria das distribuições Linux

Nada disso é necessário para uma conexão direta. A extensão não tem banco próprio nem serviço externo.

## Como usar

1. Abra a aba **Aura DataDock DB** na barra de atividades.
2. Conecte a um banco:
   - **Com Docker:** suba o banco em um container e ele aparece sozinho, em até 15 segundos. Para testar, use o [`docker-compose.dev.yml`](docker-compose.dev.yml) deste repositório:
     ```bash
     docker compose -f docker-compose.dev.yml up -d
     ```
   - **Sem Docker ou banco remoto:** clique em **Adicionar conexão**.
3. Clique na conexão. A seção **Schemas** mostra os schemas e as tabelas dela.
   No Postgres, expanda a conexão para ver todos os bancos do servidor e clique em um para abri-lo, como no DBeaver. O banco das variáveis de ambiente do container aparece como **padrão**.
4. Clique em uma tabela para ver e editar os dados, ou use **Nova query** na conexão para abrir um editor SQL.
5. Use **Mostrar diagrama ER** na conexão ou no schema para ver o diagrama.
6. Use **Gerar SQL com IA** no topo da aba para escrever uma query em linguagem natural.

Se a senha do container vier de um arquivo de secret (`POSTGRES_PASSWORD_FILE`, por exemplo), clique no container para informar a senha. Ela fica no cofre do sistema operacional.

### Adicionando uma conexão

O formulário de **Adicionar conexão** tem três abas. Cole uma connection string (`postgres://`, `mysql://`, `mariadb://`, `cockroachdb://`, `yugabytedb://`, `tidb://`, `sqlserver://`, `mongodb://`, `timescaledb://`, `supabase://`, `neon://`, `alloydb://`, `greenplum://`, `risingwave://`, `materialize://`, `percona://`, `starrocks://`, `doris://`, `oceanbase://`, `aurora-mysql://`, `aurora-postgresql://`, `trino://`, `clickhouse://`, `oracle://` ou `jdbc:oracle:thin:@//host:1521/service`, `cassandra://`, `scylladb://`, `elasticsearch://`, `opensearch://`, `redis://`, `rediss://`, `valkey://`, `sqlite:` ou `duckdb:` com o caminho do arquivo, as formas `jdbc:` ou uma string `Server=...;Database=...` do SQL Server) para preencher os campos, e use **Testar conexão** antes de salvar. O driver é escolhido num diálogo com busca e categorias.

No SQLite e no DuckDB, o formulário pede só o arquivo do banco, escolhido em **Procurar…**, no lugar de host, porta, usuário e senha, e o arquivo é criado quando não existe. O TLS e a aba SSH não se aplicam a um arquivo, e a aba Segurança fica só com a opção de somente leitura.

No SQL Server, um host escrito como `servidor\INSTANCIA` chega a uma instância nomeada pelo SQL Browser, então a porta não é usada, e um usuário escrito como `DOMINIO\usuario` entra com login do Windows (NTLM). Nenhum dos dois funciona por túnel SSH.

| Aba | O que configura |
| --- | --- |
| **Conexão** | Nome, banco, host, porta, usuário, senha e database |
| **Segurança** | TLS, certificado do cliente e somente leitura |
| **SSH** | Túnel SSH: host, porta, usuário, chave e jump host |

Modos de TLS:

| Modo | O que faz | Quando é o padrão |
| --- | --- | --- |
| **Desligado** | Sem criptografia | Host local ou conexão por túnel SSH |
| **Obrigatório** | Criptografa, sem validar o certificado | Nunca |
| **Verificado** | Criptografa e valida o certificado | Host remoto |

Em bancos como Amazon RDS, o modo **Verificado** precisa do arquivo de CA do provedor. No MySQL por túnel SSH, ele valida a cadeia do certificado, mas não o nome do host, porque o driver não permite informar o nome real.

Servidores que pedem um certificado do cliente, como o CockroachDB em modo seguro, recebem um **Certificado do cliente** e a **Chave do cliente** na aba Segurança, com TLS ligado. A chave não pode ter senha. O SQL Server nunca pede certificado, então os campos não aparecem nele.

O túnel usa o `ssh` do sistema, então valem seu `~/.ssh/config`, chaves, `ssh-agent` e `known_hosts`. Três limitações:

- Login por senha não é aceito. Chaves com passphrase precisam estar no `ssh-agent`.
- Um servidor desconhecido precisa ser aceito uma vez, conectando pelo terminal. A extensão não aceita chaves de host sozinha.
- O host do banco é resolvido pelo servidor SSH, então `localhost` significa o próprio servidor.

### Editando dados

Clicar em uma tabela abre uma aba com três partes:

- **Propriedades**: colunas, índices, referências nos dois sentidos e o DDL, com **Copiar** e **Abrir no editor**.
- **Dados**: as linhas, paginadas no servidor (`auraDataDockDb.table.pageSize`).
- **Diagrama**: a tabela e seus vizinhos diretos. Duplo clique abre o vizinho.

Na aba **Dados**:

| Ação | Como |
| --- | --- |
| Editar uma célula | Duplo clique, `Enter` ou `F2`; `Enter` confirma, `Tab` vai para a próxima coluna editável e `Esc` cancela |
| Mover a seleção | Setas e `PageUp`/`PageDown` |
| Copiar a célula | `Ctrl+C` |
| Ver ou editar um valor longo | Painel **Valor**, com JSON formatado; **Aplicar** leva o valor para a célula |
| Gravar NULL | **NULL** na barra inferior, ou **Definir NULL** no painel |
| Usar o padrão do banco em uma linha nova | **Padrão** na barra inferior |
| Adicionar uma linha | **+ Adicionar**; coluna sem valor usa o default do banco, e `*` marca as obrigatórias |
| Duplicar linhas | **Duplicar**; copia os valores para novas linhas, sem colunas geradas e sem chave primária com default |
| Selecionar linhas | Clique no número da linha; `Ctrl` alterna e `Shift` seleciona um intervalo |
| Excluir linhas | `Delete` ou **− Excluir**, nas linhas selecionadas ou na da célula atual; repetir desfaz a marcação |
| Ordenar | Clique no cabeçalho: crescente, decrescente, sem ordem |
| Filtrar por uma coluna | Menu ▾ da coluna: pelo valor da célula selecionada, contém, `IS NULL`, `IS NOT NULL` |
| Filtrar por expressão | Escreva o `WHERE` no campo do topo e tecle `Enter`; `Ctrl+Space` sugere colunas e operadores |
| Ajustar a largura | Arraste a borda do cabeçalho |
| Trocar a visualização | **Grade**, **Texto** (tabela de texto, fácil de copiar) ou **Registro** (uma linha por vez), à esquerda |
| Mudar o tamanho da página | Campo ao lado de **Exportar dados** |
| Ver o que será executado | **Prévia do SQL** |
| Salvar | **Salvar** ou `Ctrl+S` |

Nada é gravado até **Salvar**, que aplica tudo em uma transação: se uma alteração falhar, nenhuma é salva e elas continuam pendentes. As alterações sobrevivem à troca de página. Se você fechar a aba com alterações pendentes, a extensão oferece reabrir com elas.

**Mostrar SQL** abre embaixo da grade o `SELECT` da tela, que você pode editar e rodar com `Ctrl+Enter`. Esse painel e o campo de filtro destacam o SQL e sugerem tabelas, colunas e palavras-chave enquanto você digita, ou com `Ctrl+Space`:

- Um único comando de leitura mostra o resultado na própria grade, só para leitura, até **Voltar à tabela**. Ele traz no máximo o tamanho da página.
- Qualquer outra coisa segue o caminho de uma query normal, com as mesmas confirmações, e o resultado aparece no painel de resultados.
- **Gráfico** roda uma única query de leitura e abre o resultado como gráfico no painel de resultados.

A expressão do filtro é só a condição de um `WHERE`, como `id > 10`, sem `SELECT` nem `;`. Uma query inteira digitada ali vai para o painel de **Mostrar SQL** e roda a partir dele. A condição é SQL escrito por você, e só pode ler. Essa checagem analisa o texto e não enxerga o efeito de uma função chamada dentro da expressão. Em uma conexão somente leitura, o próprio banco bloqueia a escrita; nas demais, o risco é o mesmo de escrever a query no editor.

Cada linha é identificada pela chave primária, e cada alteração precisa afetar exatamente uma linha. Se outra pessoa tiver removido a linha, nada é salvo. Por outro lado, se duas pessoas editarem a mesma linha, vale a última gravação.

Limites:

- Tabela sem chave primária aceita só novas linhas, e a ordem pode mudar entre páginas.
- Views e conexões somente leitura não podem ser editadas.
- Colunas geradas, identity `ALWAYS` e binárias ficam só leitura.
- Tipos complexos, como array e JSON, são editados como texto no formato do banco.

### Alterando a estrutura

O menu da árvore tem **Criar tabela**, **Adicionar coluna**, **Renomear tabela**, **Renomear coluna**, **Excluir coluna**, **Criar índice**, **Esvaziar tabela** e **Excluir tabela**. Essas ações não executam nada sozinhas: elas abrem o SQL em um editor, para você revisar e rodar com `Ctrl+Enter`, passando pelas mesmas proteções de qualquer query.

### Bancos remotos

Um banco remoto pode ser produção, por isso:

- Novas conexões remotas vêm em **somente leitura**. A proteção vale na extensão e na sessão do banco. O TiDB, o SQL Server, o Oracle, o MongoDB, o Cassandra, o ScyllaDB, o Elasticsearch, o OpenSearch, o Redis, o Valkey, o RisingWave, o Materialize, o StarRocks, o Trino, o BigQuery, o Snowflake, o SAP HANA e o IBM Db2 não têm sessão somente leitura, então neles a proteção vale só na extensão.
- Sem o somente leitura, **qualquer escrita pede confirmação**, mesmo com `auraDataDockDb.confirmDestructiveQueries` desligado.
- Uma conexão salva **nunca vira a conexão ativa sozinha**. Ela só é usada depois de você escolher.
- A árvore, o editor e a barra de status mostram quando o banco é remoto.

### Executando queries

| Ação | Como |
| --- | --- |
| Executar a seleção ou o comando sob o cursor | `Ctrl+Enter` (`Cmd+Enter` no macOS) ou **Executar** acima do comando |
| Executar todos os comandos do arquivo | `Ctrl+Shift+Enter` (`Cmd+Shift+Enter` no macOS) |
| Ver o plano de execução | **Explicar** acima do comando |
| Cancelar | **Cancelar** no painel de resultados ou **Aura DataDock DB: Cancelar query em execução** |
| Trocar o banco do arquivo | Clique no nome do banco no topo do arquivo ou na barra de status |

Comandos em sequência rodam um por vez e param no primeiro erro, com um resultado por comando. Cada um é confirmado separadamente; para agrupar, use `BEGIN` e `COMMIT` no próprio arquivo. Clique duas vezes em uma célula para abrir o valor completo em um editor, com JSON formatado.

### MongoDB

As coleções aparecem na árvore como as tabelas do seu banco. Como documentos não têm colunas fixas, os campos vêm de uma amostra de até 100 documentos de cada coleção, com `_id` como chave, o tipo que o MongoDB dá a cada campo (`mixed` quando varia) e os índices.

- **Tela de tabela**: o campo de filtro recebe um documento de filtro, como `{"status": "paid"}`, e os filtros rápidos viram operadores do MongoDB. Uma célula editada volta com o tipo do seu campo: número continua número, `_id` vira ObjectId, e documentos embutidos e arrays recebem JSON. `_id` e campos binários não podem ser editados. **Adicionar linha** insere um documento, e um `_id` vazio é gerado pelo MongoDB.
- **Editor**: **Nova query** abre um arquivo mongosh do banco. Ele executa uma chamada por comando, como `db.orders.find({ status: 'paid' }).sort({ total: -1 }).limit(10)`, `aggregate`, `countDocuments`, `distinct`, `insertOne`, `updateMany`, `deleteOne`, `createIndex` ou `drop`, com `ObjectId`, `ISODate`, `NumberLong`, `NumberDecimal`, `UUID` e expressões regulares como valores. O texto é lido pela extensão e nunca executado como JavaScript, então variáveis, funções e laços não são aceitos. **Explain** mostra o plano de um `find` ou `aggregate`.
- **Proteção**: escritas são reconhecidas pela operação, não por palavras-chave: `deleteMany({})` e `drop()` contam como destrutivos, e um `aggregate` com `$out` ou `$merge` como escrita.
- **Exportação**: JSON, NDJSON, CSV e Markdown. Exportações em SQL, o DDL e o diagrama de relacionamentos não se aplicam.

### Gráficos

Depois de rodar uma query, troque de **Grade** para **Gráfico** no painel de resultados. Na tela da tabela, use **Gráfico** no painel de **Mostrar SQL**. A extensão sugere um gráfico pelo formato do resultado, e você troca o tipo e as colunas nos campos acima dele.

```sql
SELECT date_trunc('day', created_at) AS dia, status, count(*) AS total
FROM orders
GROUP BY 1, 2
ORDER BY 1;
```

Essa query vira um gráfico de linhas por dia, com uma série para cada `status`.

| O resultado tem | Sugestão |
| --- | --- |
| 1 linha e 1 valor | O número em destaque |
| Data e número | Linha |
| Categoria e número | Barras |
| Duas categorias e número | Heatmap |
| Dois números | Dispersão, com linha de tendência e R² opcionais |
| Um número em várias linhas | Histograma |

Área, pizza e boxplot ficam disponíveis no campo **Gráfico**. **PNG** e **SVG** salvam o gráfico com fundo claro.

O gráfico usa as linhas que a query retornou e avisa, acima dele, quando:

- o resultado foi cortado por `auraDataDockDb.maxRows`, porque o gráfico fica parcial. Prefira agregar com `GROUP BY`;
- há linhas com `NULL` ou valores que não são números, que ficam de fora;
- há linhas repetidas para a mesma posição, que são somadas;
- há séries demais: acima de 8, ou de 3 na dispersão, as excedentes viram **Outros**;
- um inteiro é grande demais para ser desenhado exatamente. A grade continua mostrando o valor exato.

O filtro da grade não se aplica ao gráfico. Datas aparecem como o banco devolveu, sem conversão de fuso.

### Diagrama

Arraste as tabelas para organizar, use a roda do mouse para o zoom e arraste o fundo para navegar. As posições ficam salvas por container e schema, e **Layout automático** volta à organização automática. Clique em uma tabela para destacar os relacionamentos dela e clique duas vezes para abrir os dados.

Os relacionamentos vêm das chaves estrangeiras declaradas no banco. Uma chave estrangeira para outro schema não desenha linha: a coluna aparece como `FK` e o destino fica na dica da coluna.

### Export

- **Resultado de uma query**: escolha o formato na grade e use **Salvar…** ou **Copiar**. Vão todas as linhas retornadas, até o limite de `auraDataDockDb.maxRows`, sem considerar filtro e ordenação da grade.
- **Tabela inteira**: **Exportar tabela…** no menu da tabela. Os dados são lidos em lotes e gravados direto no arquivo, com progresso e cancelamento, sem o limite de `maxRows`.
- **Linhas filtradas**: **Exportar dados** na aba **Dados**. Exporta todas as linhas que atendem aos filtros e à ordenação da tela, da mesma forma, e não só a página atual.
- **Schema**: **Exportar schema…** no container, no schema ou no menu do diagrama. **Mostrar DDL** no menu da tabela abre o DDL em um editor.
- **Diagrama**: menu **Exportar…** do diagrama, em SVG ou PNG, sempre com fundo claro.

O DDL é gerado a partir do catálogo do banco e inclui colunas, chaves primárias e estrangeiras, índices, defaults e views. Triggers, check constraints, functions e tipos personalizados não entram, e views materializadas saem como views comuns. Para um backup completo, use `pg_dump` ou `mysqldump`.

### Limites conhecidos por banco

- **SQL Server**: valores `decimal`, `numeric` e `money` com mais de 15 dígitos significativos perdem precisão, porque o driver os entrega como números do JavaScript. Valores `datetimeoffset` vêm em UTC, sem o fuso original.
- **CockroachDB**: cancelar uma query exige o privilégio `CANCELQUERY`, ou o papel `admin`.
- **TiDB, SQL Server, Oracle, MongoDB, Cassandra, ScyllaDB, Elasticsearch, OpenSearch, Redis, Valkey, RisingWave, Materialize, StarRocks, Trino, BigQuery, Snowflake, SAP HANA e IBM Db2**: conexões somente leitura são protegidas só pela extensão, já que esses bancos não têm sessão somente leitura.
- **RisingWave e Materialize**: as tabelas são navegadas e consultadas, mas linhas e estrutura não são editadas na tela de tabela, porque as escritas deles não cabem numa transação de salvamento. O RisingWave não mostra índices.
- **StarRocks**: as tabelas são navegadas e consultadas sem edição, porque as chaves primárias das tabelas do StarRocks não aparecem no catálogo que a extensão lê.
- **TimescaleDB**: os schemas da própria extensão (`_timescaledb_*`) ficam fora da árvore.
- **QuestDB e CrateDB**: falam o protocolo do PostgreSQL, mas não têm funções de catálogo que a extensão lê, então ainda não são suportados.
- **Cassandra e ScyllaDB**: os keyspaces aparecem como namespaces. O CQL não tem OFFSET, então uma página da tela de tabela lê também as linhas anteriores, nem ordem fora de uma partição, então a tela de tabela não ordena. Um filtro numa coluna fora da chave primária acrescenta `ALLOW FILTERING`, e filtros de texto precisam de um índice na coluna. As linhas são editadas pela chave primária completa com lightweight transactions (`IF EXISTS`, `IF NOT EXISTS`), e um salvamento roda instrução por instrução, já que o CQL não tem transações. Cancelar para de ler as próximas páginas; a query que já roda no servidor termina. Não há **Explain Query**.
- **Elasticsearch e OpenSearch**: o cluster aparece como um namespace, com os índices e data streams como tabelas e os aliases como views; as colunas são os campos de primeiro nível do mapping, com objetos mostrados como JSON. As queries são requisições como as do console do Dev Tools, como `GET /orders/_search` seguido do corpo JSON, com comentários `#` e strings `"""`; o SQL vai por `POST /_sql` no Elasticsearch e por `POST /_plugins/_sql` no OpenSearch. A tela de tabela filtra com a Query DSL, ordena um campo text pelo subcampo keyword e pagina com `from` e `size`, então alcança os primeiros 10.000 hits de um índice (`index.max_result_window`); as exportações leem todos os hits pela API de scroll. Os documentos são editados pelo `_id` com `_create`, `_update` e `DELETE`, uma requisição por vez, já que não há transações. O **Explain Query** mostra a query Lucene de uma busca, pelo `_validate/query`, e no que uma query SQL se transforma. Um container da imagem oficial é acessado com o usuário `elastic` ou `admin` e a senha do ambiente dele, por HTTPS sem conferir o certificado, a não ser que o container desligue o TLS. O SQL do OpenSearch devolve no máximo 200 linhas, a não ser que a requisição defina `fetch_size`.
- **Redis e Valkey**: os bancos numerados são os namespaces (`db0`, `db1`...), mostrando os que têm chaves e o da conexão. As chaves são agrupadas pelo prefixo antes do primeiro dois-pontos, como `user:*` para `user:42`, e o grupo `*` tem todas as chaves. O editor roda comandos do redis-cli, um por linha, com as aspas e os escapes dele; `SELECT 3` escolhe o banco dos comandos seguintes. A tela de tabela mostra a chave, o tipo, o TTL, o tamanho e o valor: uma string como texto, um hash e um sorted set como objeto JSON (membro e score no sorted set), uma lista e um set como array JSON, um documento RedisJSON como o JSON dele, e as primeiras 1.000 entradas de um stream, que é só leitura. O SCAN não tem offset, então uma página lê os nomes de todas as chaves que correspondem, até 100.000, e os detalhes só das chaves dela; as chaves são filtradas por nome e tipo, ou por um padrão digitado na barra de filtro, e ordenadas pelo nome. Uma chave nova recebe nome, tipo, valor e TTL; uma atualização renomeia a chave (`RENAMENX`), grava o valor de novo mantendo o TTL, ou muda o TTL, mas nunca muda o tipo. As chaves são salvas uma a uma, sem transação entre elas, e uma chave que sumiu, tem outro tipo ou cujo novo nome já existe interrompe o salvamento. Não há **Explain Query**, e cancelar não interrompe um comando que o servidor está rodando. Um container da imagem oficial é acessado com a senha do `--requirepass` no comando dele, ou de `REDIS_PASSWORD` ou `VALKEY_PASSWORD`.
- **BigQuery**: o projeto é o banco e os datasets dele são os namespaces. O formulário pede o projeto e um arquivo de credenciais no lugar de usuário e senha: uma chave de service account em JSON, ou nada para usar as credenciais padrão da máquina, como as que o `gcloud auth application-default login` cria; com uma chave, o projeto pode ficar vazio, já que ela indica o dela. A extensão faz o login com elas por conta própria, pela API REST, sem biblioteca do Google. A tela de tabela só lê, já que as queries são cobradas pelos bytes que leem; o editor roda qualquer instrução, cada uma como um job que cancelar interrompe no servidor. O **Explain Query** faz um dry run, que diz quantos bytes a instrução leria sem rodá-la. Colunas, chaves e referências vêm da API sem custo; as chaves são guardadas pelo BigQuery sem serem garantidas. Structs e arrays aparecem como JSON, e valores INT64 além de 2^53 como texto. Um container do emulador da goccy é encontrado com o projeto da flag `--project` dele.
- **Snowflake** (prévia): os bancos da conta são listados, e os schemas do banco da conexão são os namespaces. O host é o da conta, como `myorg-myaccount.snowflakecomputing.com`. O Snowflake está aposentando o login só com senha, então o formulário pede um token de acesso programático no lugar da senha, ou a chave privada de um par de chaves, cuja senha vai nesse campo; o warehouse e o role são opcionais e, quando vazios, valem os do usuário. A extensão fala com a SQL API por conta própria, sem biblioteca do Snowflake, e assina o JWT do par de chaves com o Node.js. Cada comando roda numa sessão própria, então `USE WAREHOUSE`, `USE ROLE`, `USE DATABASE` e `USE SCHEMA` são guardados pela extensão e enviados com os comandos seguintes, e a tela de tabela só lê, já que um salvamento não rodaria numa transação só. **Explicar query** desenha o plano tabular como árvore, com as partições e os bytes que cada passo lê. As chaves vêm de `SHOW PRIMARY KEYS` e `SHOW IMPORTED KEYS`; o Snowflake as guarda sem garanti-las. É uma prévia porque ainda não foi conferido contra uma conta: os testes rodam contra uma imitação da SQL API.
- **SAP HANA** (prévia): os schemas são os namespaces. O HANA Cloud responde na porta 443 com TLS; um sistema local, na porta SQL do banco tenant, ou na porta do banco de sistema com o tenant informado no campo do banco. A extensão usa o hdb, o cliente da SAP em JavaScript puro, empacotado junto, então nada precisa ser instalado. Colunas, chaves, referências, índices e definições de views vêm das views SYS, salvamentos rodam numa transação só, e **Explicar query** desenha o `EXPLAIN PLAN` como árvore, com as linhas estimadas e a parte do custo de cada passo. Blocos de SQLScript (`DO BEGIN … END`, procedures, functions e triggers) rodam como um comando só. O hdb não cancela um comando, então cancelar fecha a sessão e a próxima query abre outra. Containers de `saplabs/hanaexpress` são encontrados com a senha de `--master-password`. É uma prévia porque ainda não foi conferido contra um servidor: o HANA express precisa de mais memória do que a máquina de testes tem.
- **ClickHouse**: a extensão usa a interface HTTP (porta 8123, ou 8443 com TLS), não o protocolo nativo da 9000. Os bancos aparecem como namespaces. As tabelas são navegadas e consultadas sem edição, porque updates e deletes são mutações que o ClickHouse aplica depois, em segundo plano. A chave primária mostrada é a chave de ordenação, que não torna as linhas únicas, e o **Explain Query** mostra o plano em texto.
- **Trino**: os catálogos aparecem como bancos e seus schemas como namespaces. As tabelas são navegadas e consultadas sem edição, já que as escritas dependem do conector por trás de cada catálogo e rodam sem transação. O Trino não tem chaves, índices nem sessão somente leitura, o filtro da tela de tabela diferencia maiúsculas de minúsculas, e o **Explain Query** mostra o plano em texto.
- **Oracle**: a extensão usa o node-oracledb no modo thin, JavaScript puro, [baixado no primeiro uso](#drivers-baixados-no-primeiro-uso) (cerca de 1,2 MB), que acessa o Oracle Database 12.1 ou mais novo sem o Oracle Client. O campo de banco recebe o service name, como `FREEPDB1`, o padrão; SIDs não são suportados. Os schemas são os usuários do banco. Blocos PL/SQL e unidades armazenadas rodam inteiros quando terminam numa linha com `/`, como no SQL*Plus. O filtro da tela de tabela diferencia maiúsculas de minúsculas, e o **Explain Query** mostra o plano do `DBMS_XPLAN` em texto. Com TLS, o arquivo de CA é o repositório de confiança do driver, que não apresenta certificado de cliente.
- **IBM Db2**: os schemas são os namespaces do banco que a conexão informa, pedido no formulário. A extensão usa o ibm_db, a biblioteca da IBM, com o CLI driver de que ela precisa, os dois [baixados no primeiro uso](#drivers-baixados-no-primeiro-uso): uns 29 MB no Windows x64, 2,6 MB de pacotes npm e o CLI driver do site da IBM, fixado por um checksum medido pela extensão, já que a IBM não publica nenhum. Colunas, chaves, referências, índices e views vêm do SYSCAT, salvamentos rodam numa transação só, cancelar para o comando no servidor, e blocos de SQL PL (`BEGIN … END`, procedures, functions e triggers) rodam como um comando só. **Explicar query** não é oferecido, já que o Db2 só mostra planos por tabelas de explain criadas no banco. O ibm_db lê valores `DECIMAL` como números do JavaScript, exatos até uns 15 dígitos significativos; `BIGINT` mantém todos os dígitos. Há builds para Windows x64, Linux x64 e macOS; conferido contra o Db2 12.1 no Windows e no Linux, enquanto o macOS, onde o build é apontado para o CLI driver e assinado de novo ad hoc, ainda não foi executado, e o CLI driver dos Macs Intel precisa do runtime do GCC do Homebrew. No Linux, o CLI driver precisa de `libxml2`, `libpam` e `libcrypt` do sistema. Containers de `icr.io/db2_community/db2` são encontrados com o usuário, a senha e o banco do ambiente deles.
- **DuckDB**: a biblioteca dele é nativa, então é [baixada no primeiro uso](#drivers-baixados-no-primeiro-uso), cerca de 21 MB no Windows x64. O DuckDB trava o arquivo para o programa que o abre, então um arquivo que outro programa está escrevendo não pode ser aberto ao mesmo tempo. Uma conexão somente leitura abre o arquivo no modo somente leitura do DuckDB.
- **SQLite**: o SQLite vem com o Node.js do VS Code, então não é preciso instalar nada, mas o servidor MCP precisa do Node.js 22.13 ou mais novo para abrir um arquivo. O SQLite aceita um escritor por vez, então uma escrita falha com `database is locked` enquanto outro programa escreve no mesmo arquivo.
- **MongoDB**: os campos de uma coleção vêm de uma amostra, então um campo que só aparece em documentos fora dela não vira coluna. Num servidor sem replica set, as alterações de um salvamento rodam em ordem, sem transação, e param na primeira falha. Strings `mongodb+srv://` e listas de hosts ainda não são suportadas: a extensão conecta direto no host e na porta informados.

## Configurações

| Configuração | Padrão | Descrição |
| --- | --- | --- |
| `auraDataDockDb.readOnly` | `false` | Bloqueia qualquer comando de escrita em todas as conexões, na extensão e na própria sessão do banco |
| `auraDataDockDb.connections` | `[]` | Conexões salvas, sem as senhas. Só vale nas configurações do usuário; gerencie pelo formulário |
| `auraDataDockDb.confirmDestructiveQueries` | `true` | Pede confirmação antes de comandos destrutivos |
| `auraDataDockDb.maxRows` | `500` | Limite de linhas exibidas no resultado |
| `auraDataDockDb.table.pageSize` | `100` | Linhas por página no editor de dados |
| `auraDataDockDb.codeLens.enabled` | `true` | Mostra o banco do arquivo e as ações Run e Explain em arquivos SQL |
| `auraDataDockDb.history.maxEntries` | `200` | Quantas queries manter no histórico; `0` desliga |
| `auraDataDockDb.dockerHost` | vazio | Endpoint do Docker; vazio usa `DOCKER_HOST` ou o padrão do sistema |
| `auraDataDockDb.drivers.registry` | vazio | Registry npm dos [drivers baixados no primeiro uso](#drivers-baixados-no-primeiro-uso); vazio usa `https://registry.npmjs.org`. Só vale nas configurações de usuário |
| `auraDataDockDb.ai.provider` | `vscode` | `claudeCode`, `codex`, `gemini`, `ollama`, `vscode`, `anthropic` ou `openai` |
| `auraDataDockDb.ai.model` | vazio | Modelo do provedor; vazio usa o padrão |
| `auraDataDockDb.ai.ollamaUrl` | `http://localhost:11434` | Endereço do Ollama |
| `auraDataDockDb.mcp.enabled` | `false` | Expõe os bancos para agentes via MCP. Só vale nas configurações de usuário |
| `auraDataDockDb.telemetry.enabled` | `true` | Envia estatísticas de uso. Veja [Telemetria](#telemetria) |

O provedor é escolhido com **Aura DataDock DB: Escolher provedor de IA**, que lista as ferramentas de linha de comando encontradas no PATH ou trazidas pelo aplicativo delas, como o do Codex, o Ollama quando instalado, os modelos do VS Code quando houver e as APIs. Uma ferramenta de linha de comando roda uma vez por pedido, com o prompt na entrada padrão, na conta em que está logada. Chaves de API são salvas pelo mesmo comando ou com **Aura DataDock DB: Definir chave de API do provedor de IA** e, como as senhas, ficam no cofre do sistema, nunca no `settings.json`.

## Drivers baixados no primeiro uso

Alguns drivers dependem de bibliotecas grandes ou nativas que não vêm com a extensão. Na primeira vez que uma conexão precisa de uma delas, a extensão pergunta antes de baixar, dizendo o tamanho e a licença. Depois ela:

- busca a versão fixada no registry npm, e os arquivos que alguns drivers pedem ao fabricante, como o CLI driver da IBM para o Db2, só por HTTPS;
- confere cada tarball e arquivo com o checksum sha512 fixado pela extensão e recusa o que não bater;
- descompacta no armazenamento global da extensão sem rodar nenhum script de instalação, e guarda para as próximas conexões.

Numa máquina sem internet, baixe em outro lugar os tarballs e arquivos listados em [DOWNLOADED_DRIVERS.md](DOWNLOADED_DRIVERS.md) e use **Instalar driver de arquivo…**: eles são conferidos com os mesmos checksums. **Remover drivers baixados** apaga todos, e `auraDataDockDb.drivers.registry` aponta o download para o mirror da empresa. O servidor MCP só usa drivers já baixados no VS Code.

## Privacidade

- Para gerar SQL, só a estrutura do banco (tabelas, colunas, tipos e chaves) é enviada ao modelo. Dados das linhas nunca saem da sua máquina.
- Com o provedor `ollama`, nada sai da sua máquina.
- O histórico guarda o texto das queries localmente, no armazenamento do VS Code. Use `auraDataDockDb.history.maxEntries` igual a `0` se elas puderem conter dados sensíveis.
- As estatísticas de uso estão descritas em [Telemetria](#telemetria).

## Telemetria

A extensão envia estatísticas de uso para o [PostHog](https://posthog.com), hospedado na União Europeia, para saber quais recursos e bancos são usados. No primeiro uso, um aviso explica isso e oferece a opção de desativar.

O que é enviado:

- Que a extensão iniciou.
- O identificador de cada comando executado, como `runQuery` ou `showDiagram`.
- Quando uma conexão abre: o tipo do banco (`postgres`, `mysql`, `mariadb`, `cockroachdb`, `yugabytedb`, `tidb`, `sqlserver`, `mongodb`, `sqlite`, `trino`, `clickhouse`, `duckdb`, `oracle`, `cassandra`, `scylladb`, `elasticsearch`, `opensearch`, `redis`, `valkey`, `bigquery`, `snowflake`, `hana`, `db2` ou um dos drivers compatíveis com o PostgreSQL e o MySQL), se veio do Docker ou de uma conexão salva, e se usa SSH ou é remota.
- A versão da extensão, o editor (VS Code, Cursor e outros), o sistema operacional e o identificador anônimo da máquina gerado pelo VS Code.

O que nunca é enviado: host, porta, usuário, senha, nomes de banco, schema, tabela ou coluna, texto das queries, dados das linhas, caminhos de arquivo e mensagens de erro.

Para desativar, defina `auraDataDockDb.telemetry.enabled` como `false`. A extensão também segue a configuração `telemetry.telemetryLevel` do VS Code: qualquer valor diferente de `all` interrompe as estatísticas. A lista de eventos está em [telemetry.json](telemetry.json).

## Segurança

- As configurações que decidem onde a extensão conecta ou envia dados (`dockerHost`, `connections`, `ai.provider`, `ai.model`, `ai.ollamaUrl` e `mcp.enabled`) só valem nas configurações de usuário. Um repositório não consegue defini-las.
- Um repositório pode ligar `readOnly` e `confirmDestructiveQueries`, mas não pode desligá-las.
- A extensão não roda em um workspace que você não marcou como confiável.
- O modo somente leitura bloqueia escritas e funções conhecidas que agem no servidor, e no Postgres cada leitura roda em uma transação somente leitura que é desfeita. Isso reduz o risco, mas não substitui permissões: em um banco sensível, conecte com um usuário que só possa ler o necessário.
- Nos exports em CSV, uma célula de texto que uma planilha executaria como fórmula começa com `'`. Os outros formatos mantêm o valor exato.
- O modo TLS **Obrigatório** criptografa sem validar o certificado, então use **Verificado** fora de uma rede confiável. Um endpoint Docker `tcp://` não é criptografado.

Para relatar uma vulnerabilidade, veja [SECURITY.pt-BR.md](SECURITY.pt-BR.md).

## Usando o servidor MCP fora do VS Code

No VS Code, ligue `auraDataDockDb.mcp.enabled` nas configurações de usuário para registrar o servidor. Para usar em outros clientes, aponte para o arquivo `dist/mcp-server.js` da extensão instalada. Exemplo com Claude Code no Windows, em que `0.3.0` é a versão instalada:

```bash
claude mcp add aura-datadock-db -- node "%USERPROFILE%\.vscode\extensions\lucascodev.aura-datadock-db-0.3.0\dist\mcp-server.js"
```

Ferramentas disponíveis:

| Ferramenta | O que faz |
| --- | --- |
| `list_databases` | Lista os bancos encontrados nos containers e se podem ser consultados |
| `describe_schema` | Retorna tabelas, colunas e chaves estrangeiras de um banco |
| `run_query` | Executa uma consulta de leitura por vez e devolve as linhas em JSON |

O servidor recusa o que classifica como escrita e lê dentro de uma sessão somente leitura. Os agentes veem todas as linhas que leem e usam as credenciais do container, que muitas vezes são de administrador. Use com dados de desenvolvimento. Ele só enxerga bancos em containers Docker: as conexões salvas não ficam disponíveis para agentes.

## Desenvolvimento

```bash
npm install
npm run watch
```

Depois pressione `F5` no VS Code para abrir uma janela com a extensão carregada. Outros comandos:

| Comando | Descrição |
| --- | --- |
| `npm run build` | Gera a extensão, o servidor MCP e as webviews em `dist/` com esbuild |
| `npm run typecheck` | Verifica os tipos da extensão e das webviews com TypeScript |
| `npm test` | Roda os testes com Vitest |
| `npm run test:integration` | Sobe bancos temporários no Docker e testa os adapters contra eles |
| `npm run package` | Gera o arquivo `.vsix` |

A organização do código está explicada em [docs/architecture.pt-BR.md](docs/architecture.pt-BR.md) e o passo a passo para contribuir em [CONTRIBUTING.pt-BR.md](CONTRIBUTING.pt-BR.md).

## Apoie o projeto

Se esta extensão ajuda você, dá para apoiar o desenvolvimento no [GitHub Sponsors](https://github.com/sponsors/lucascodev).

## Licença

[MIT](LICENSE). A extensão inclui pacotes de código aberto, com licenças próprias, listados em [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
