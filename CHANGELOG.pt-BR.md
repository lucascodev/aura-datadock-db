# Changelog

[English](CHANGELOG.md) | **Português (Brasil)**

Todas as mudanças relevantes deste projeto são registradas aqui. O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e as versões seguem o [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [0.3.1] - 2026-12-22

### Corrigido

- A tela da tabela de um driver que só lê, como o Trino, mostrava **Escrita permitida** ao lado do aviso de que as linhas não podem ser alteradas ali. Agora mostra **Somente navegação**.

## [0.3.0] - 2026-12-06

### Adicionado

- Driver do Snowflake, como prévia, pela SQL API e sem biblioteca do Snowflake: os bancos da conta com os schemas como namespaces, login com um token de acesso programático ou com a chave privada de um par de chaves (o JWT assinado pelo Node.js), o warehouse e o role da conexão, comandos `USE` guardados para os comandos seguintes, resultados lidos partição a partição, Explain em árvore com os bytes que cada passo lê, comandos cancelados no servidor, chaves de `SHOW`, export, IA e MCP.
- Driver do IBM Db2 com o ibm_db e o CLI driver da IBM, baixados no primeiro uso: schemas como namespaces, colunas, chaves, referências, índices e views do SYSCAT, salvamentos numa transação, comandos cancelados no servidor, blocos de SQL PL mantidos inteiros, export, IA e MCP, e descoberta de containers `icr.io/db2_community/db2`. Builds para Windows x64, Linux x64 e macOS.
- Drivers baixados no primeiro uso podem pegar arquivos do fabricante, conferidos com um sha512 fixado como os tarballs do npm e aceitos por **Instalar driver de arquivo…**, um build tirado de um arquivo que o pacote traz, e a preparação nativa que uma biblioteca pede no Linux e no macOS.
- Driver do SAP HANA, como prévia, com o hdb, o cliente da SAP em JavaScript puro, empacotado junto: schemas como namespaces, HANA Cloud com TLS ou um banco tenant pelo banco de sistema, colunas, chaves, referências, índices e views das views SYS, salvamentos numa transação, blocos de SQLScript mantidos inteiros, `EXPLAIN PLAN` em árvore com custos, export, IA e MCP, e descoberta de containers `saplabs/hanaexpress`.
- O corpo de um trigger do MySQL não termina mais num `END IF` ou `END WHILE` dentro dele.
- Os drivers podem declarar configurações próprias, pedidas no formulário de conexão abaixo do banco e lidas dos parâmetros de uma connection string, como o warehouse e o role do Snowflake.

### Alterado

- **Gerar SQL com IA** e o servidor MCP contam à IA como as chaves de cada grupo do Redis e do Valkey são nomeadas e o tipo que guardam, como `user:<number> (hash)`, para ela escrever comandos para as chaves que existem. As partes que mudam de chave para chave, como ids e e-mails, viram marcadores, então nenhum dado do banco é enviado; o grupo das chaves sem prefixo fica de fora pelo mesmo motivo.

## [0.2.0] - 2026-12-05

### Adicionado

- O painel de valor da tela de tabela muda de largura arrastando a divisória ao lado dele, ou com as setas do teclado; um clique duplo volta à largura padrão, e a largura fica guardada para a próxima tela.
- **Gerar SQL com IA** pergunta primeiro onde as queries são escritas, com o provedor em uso já selecionado para o Enter mantê-lo, e depois o banco: uma ferramenta de linha de comando instalada e logada nesta máquina (Claude Code, Codex, encontrado também no aplicativo para desktop, ou Gemini CLI, rodada com o prompt na entrada padrão), o Ollama, os modelos do VS Code ou uma chave de API. A conexão ativa aparece primeiro, e cada conexão da árvore tem um botão próprio que pula esse passo. **Escolher provedor de IA** troca depois, e uma resposta vazia oferece outro provedor em vez de abrir um arquivo vazio.
- Driver do BigQuery sobre a API REST, sem biblioteca do Google: o projeto como banco e os datasets como namespaces, login com chave de service account ou com as credenciais padrão do gcloud por um novo campo de arquivo de credenciais, colunas, chaves e referências pela API, GoogleSQL com valores convertidos para o tipo da coluna, resultados lidos página a página, Explain como dry run com os bytes que a instrução leria, jobs cancelados no servidor, exportação, IA e MCP, e descoberta do emulador da goccy.
- Drivers do Redis e do Valkey, com o node-redis: bancos numerados como namespaces, chaves agrupadas por prefixo, comandos do redis-cli numa linguagem de editor própria, respostas como hashes, scans e INFO em grade, uma tela de tabela que mostra cada valor no formato do tipo e edita chaves, TTL e nome uma a uma, exportação, IA e MCP, e descoberta dos containers oficiais com a senha do `--requirepass`.
- Drivers do Elasticsearch e do OpenSearch sobre a API REST, sem biblioteca: queries como requisições do console do Dev Tools (`GET /orders/_search` e o corpo JSON, comentários `#`, strings `"""`, corpos de `_bulk`) com linguagem de editor própria, SQL por `_sql` e `_plugins/_sql` lido página a página, hits, agregações e respostas do `_cat` como grades, índices, data streams e aliases com o mapping como colunas, uma tela de tabela que filtra com a Query DSL e edita documentos pelo `_id`, Explain pelo `_validate/query` e pela tradução do SQL, exportação pela API de scroll, IA e MCP, e descoberta dos containers oficiais com a senha e o TLS deles.
- Drivers do Apache Cassandra e do ScyllaDB, com o driver oficial da DataStax: keyspaces como namespaces, chaves de partição e de clustering, índices secundários, coleções, filtros tipados com `ALLOW FILTERING`, edição pela chave primária com lightweight transactions, exportação, IA e MCP, e descoberta de containers `cassandra` e `scylladb/scylla`.
- Driver do Oracle: node-oracledb no modo thin, baixado no primeiro uso (cerca de 1,2 MB, sem precisar do Oracle Client), com service names, schemas como usuários, chaves, colunas identity e virtuais, edição numa transação, blocos PL/SQL terminados por `/`, planos do `DBMS_XPLAN`, exportação, IA e MCP. Containers da imagem oficial `container-registry.oracle.com/database/free` são descobertos com a senha de `ORACLE_PWD`.
- Driver do DuckDB: a conexão abre um arquivo `.duckdb`, com navegação, queries, edição numa transação, chaves e views, filtros tipados, exportação, IA e planos em texto. A biblioteca nativa dele é baixada no primeiro uso, as queries são canceladas na hora, e uma conexão somente leitura abre o arquivo no modo somente leitura do DuckDB.
- Drivers que dependem de bibliotecas grandes ou nativas podem ser baixados no primeiro uso: a extensão pergunta antes, dizendo o tamanho e a licença, busca a versão fixada no registry npm por HTTPS, confere cada tarball com um checksum sha512 fixado e não roda script de instalação. **Instalar driver de arquivo…** instala sem internet, **Remover drivers baixados** apaga, e `auraDataDockDb.drivers.registry` define um mirror.
- Driver do ClickHouse: bancos como namespaces, com navegação, queries, filtros tipados na tela de tabela, planos em texto, exportação, IA e MCP, e descoberta de containers `clickhouse/clickhouse-server`. Ele usa a interface HTTP e lê as linhas à medida que chegam; uma conexão somente leitura é garantida pelo próprio ClickHouse, e cancelar para a query no servidor.
- Driver do Trino: catálogos como bancos e seus schemas como namespaces, com navegação, queries, filtros na tela de tabela, planos em texto, exportação, IA e MCP, e descoberta de containers `trinodb/trino`. Ele fala o protocolo HTTP do Trino diretamente, então cancelar para a query no servidor.
- Driver do SQLite: a conexão abre um arquivo de banco, escolhido em **Procurar…** no lugar de host e porta, com navegação, queries, edição, **Explain Query** como árvore de passos a partir do `EXPLAIN QUERY PLAN`, exportação, IA e MCP. O SQLite vem com o Node.js do VS Code, então não é preciso instalar nada, e cancelar para uma query em andamento na hora.
- Drivers compatíveis com o MySQL: Percona Server e StarRocks (navegação e queries, sem edição), e Aurora MySQL, Aurora PostgreSQL, OceanBase e Apache Doris como prévia.
- Drivers compatíveis com o PostgreSQL: TimescaleDB e Supabase, RisingWave e Materialize (navegação e queries, sem edição na tela de tabela), e Neon, AlloyDB e Greenplum como prévia. Drivers ainda não testados contra um servidor real levam o selo **Prévia** no diálogo de drivers.
- Drivers de CockroachDB, YugabyteDB e TiDB, com descoberta dos containers Docker deles. O TiDB não tem sessão somente leitura, então as conexões somente leitura dele são protegidas só pela extensão.
- Driver de SQL Server, com descoberta de containers `mcr.microsoft.com/mssql/server` e Azure SQL Edge. Scripts são divididos nas linhas `GO` e nomes entre colchetes são reconhecidos. O SQL Server não tem sessão somente leitura, e como o T-SQL não tem `EXPLAIN`, o **Explicar query** mostra o plano estimado do `SHOWPLAN_ALL`, sem executar o comando.
- O campo de connection string também lê strings `jdbc:`, com usuário e senha passados como parâmetros, e as formas ADO.NET (`Server=...;Database=...`) e JDBC do SQL Server.
- Instâncias nomeadas (`servidor\INSTANCIA`) e login do Windows (`DOMINIO\usuario`) no SQL Server.
- Driver de MongoDB: descoberta de containers `mongo`, Bitnami e Community Server, coleções com campos deduzidos de uma amostra, filtro e edição de documentos na tela de tabela, queries mongosh no editor (lidas pela extensão, nunca executadas como JavaScript), plano de `find` e `aggregate`, exportação, IA e MCP. Conexões somente leitura são protegidas só pela extensão.
- Certificado do cliente (TLS mútuo) para Postgres, CockroachDB, YugabyteDB, MySQL, MariaDB e TiDB, na aba Segurança.

### Alterado

- O driver de uma conexão é escolhido num diálogo com busca e categorias, em vez de uma lista suspensa.
- O formulário de conexão mantém um resumo da conexão ao lado, com o servidor e se ela é somente leitura, criptografada ou por túnel, e cada driver do diálogo de drivers diz para que serve e qual a porta padrão.
- A tela de tabela abre com um cabeçalho que mostra a tabela, o tipo dela, quantas linhas tem, o banco e a versão, e se a conexão é somente leitura, com as abas Propriedades, Dados e Diagrama ao lado. A grade mostra o tipo completo de cada coluna.
- O **Explicar query** abre o plano do PostgreSQL, YugabyteDB e SQL Server como uma árvore de etapas, cada uma com as linhas estimadas e a fatia do custo que acrescenta, com a etapa mais cara destacada; o **Bruto** mostra o plano como o banco devolveu.
- Os resultados de queries mostram o tipo de cada coluna no cabeçalho da grade, no PostgreSQL, CockroachDB, YugabyteDB, MySQL, MariaDB, TiDB e SQL Server.
- O painel de resultados lista os comandos de uma execução com o desfecho de cada um, mostra o tempo e o tipo de cada comando acima das linhas, aponta a linha e a posição de um erro, conta o tempo de uma query em execução e desenha o gráfico ao lado das configurações.
- As telas compartilham um mesmo conjunto de estilos que segue as cores do tema do VS Code, e os botões da tela de tabela mostram ícones no lugar de símbolos.

### Corrigido

- Um `CREATE TRIGGER` com corpo `BEGIN ... END` roda como uma instrução só, em vez de ser cortado nos ponto e vírgulas de dentro dele.
- Containers de Postgres, MySQL e MariaDB das imagens da Bitnami pediam senha: as variáveis `POSTGRESQL_*`, `*_ROOT_USER` e `ALLOW_EMPTY_PASSWORD` agora são lidas.

## [0.1.7] - 2026-11-20

### Adicionado

- Estatísticas de uso enviadas ao PostHog, como quais comandos e tipos de banco são usados, nunca detalhes de conexão, queries ou dados. Um aviso no primeiro uso explica o que é coletado, e `auraDataDockDb.telemetry.enabled` ou a configuração `telemetry.telemetryLevel` do VS Code desativam o envio. Detalhes na seção Telemetria do README.

## [0.1.6] - 2026-11-11

### Adicionado

- Uma conexão Postgres se expande em todos os bancos do servidor. Clique em um banco para abrir os schemas dele, rodar queries, ver o diagrama ou exportar o schema. Antes só o banco do `POSTGRES_DB` aparecia, o que deixava vazios os containers que criam vários bancos.

## [0.1.5] - 2026-11-04

### Adicionado

- Destaque de sintaxe e autocomplete no campo de filtro e no painel de **Mostrar SQL** da tela da tabela.
- Link para o GitHub Sponsors no repositório, no README e na página da extensão.
- Uma query inteira digitada no campo de filtro agora vai para o painel de **Mostrar SQL** e roda a partir dele.

### Corrigido

- **Gráfico** na tela da tabela não recarrega mais a tabela, o que podia trazer de volta o erro de um filtro anterior.
- Esvaziar o campo de filtro agora esquece o filtro, para que uma atualização depois não use um filtro que já não está na tela.

## [0.1.4] - 2026-11-04

### Adicionado

- Botão **Gráfico** no painel de **Mostrar SQL** da tela da tabela, que abre o resultado de uma query de leitura como gráfico.

### Corrigido

- O campo de filtro agora explica que aceita só uma condição quando recebe uma query inteira ou um `;`, em vez de mostrar um erro de sintaxe do banco.

## [0.1.3] - 2026-11-04

### Adicionado

- Capturas de tela no README, com dados fictícios.
- Política de segurança, com o caminho para relatar uma vulnerabilidade em privado.

### Corrigido

- Detalhes do README: o link para `docker-compose.dev.yml` e o botão **Padrão** do editor de dados.

## [0.1.0] - 2026-11-04

### Adicionado

- Identidade visual: ícone da extensão, ícone da barra de atividades, cor do banner do Marketplace, logo do README e imagem de compartilhamento do GitHub, em `docs/brand`.
- Interface e documentação em inglês e em português do Brasil.
- `THIRD_PARTY_NOTICES.md`, com as licenças dos pacotes incluídos na extensão, gerado a cada build de produção a partir do que entra nos bundles.
- Seção **DB Schema**, com schemas, tabelas, colunas, índices e chaves estrangeiras da conexão selecionada, filtro de tabelas e ações por menu.
- Editor de dados: editar células, adicionar e excluir linhas, filtros, ordenação, paginação no servidor e preview do SQL, com gravação em transação.
- Tela de tabela com as abas **Properties** (colunas, índices, referências nos dois sentidos e DDL), **Data** e **Diagram** (a tabela e seus vizinhos diretos).
- Na aba **Data**: filtro por expressão SQL com `Ctrl+Space`, menu por coluna, largura ajustável, navegação por teclado, seleção de várias linhas, duplicar linhas, modos Grid, Text e Record, e painel **Value**.
- **Show SQL** abre o `SELECT` da tela embaixo da grade, para editar e rodar. Uma leitura mostra o resultado na própria grade; o resto segue as proteções de uma query normal.
- **Export data** exporta todas as linhas que atendem aos filtros da tela, em lotes.
- Ações de estrutura que geram o SQL para revisar e rodar: criar tabela, adicionar, renomear e remover coluna, renomear, esvaziar e remover tabela, e criar índice.
- MariaDB como driver próprio, e seletor de driver no formulário de conexão.
- Conexões salvas, além dos containers: bancos locais ou remotos, com formulário, connection string e teste de conexão.
- TLS por conexão, nos modos desligado, obrigatório e verificado, com arquivo de CA.
- Túnel SSH pelo `ssh` do sistema, com reconexão automática.
- Somente leitura por conexão e confirmação de qualquer escrita em banco remoto.
- **Add New Connection** na tela inicial e ações no topo da view: nova conexão, novo SQL, atualizar e recolher tudo.
- Comando **Disconnect** para fechar a conexão com um banco.
- Diagrama ER / MER interativo com notação pé-de-galinha, cardinalidade derivada das constraints e os níveis todas as colunas, só chaves e só entidades.
- Export do diagrama em SVG e PNG, e do schema em DDL, Mermaid, DBML e JSON.
- Export de resultados em CSV, JSON, NDJSON, Markdown e SQL `INSERT`, em arquivo ou para a área de transferência.
- Export de tabela inteira em lotes, com progresso e cancelamento.
- Grade de resultados com uma aba por comando, ordenação, filtro, cópia e rolagem virtual.
- Gráficos sobre o resultado das queries: linha, área, barras, pizza, dispersão com regressão linear, histograma, boxplot e heatmap, com sugestão automática, avisos sobre dados parciais e export em PNG e SVG.
- Execução do comando sob o cursor, do arquivo inteiro (`Ctrl+Shift+Enter`), `EXPLAIN` e ações acima de cada comando no editor.
- Cancelamento de query em execução.
- Autocomplete de tabelas e colunas, com resolução de alias.
- Histórico de queries na barra lateral.
- Chaves estrangeiras no explorador, na ferramenta `describe_schema` do MCP e no contexto enviado à IA.
- Testes de integração dos adapters contra bancos reais (`npm run test:integration`).
- Descoberta automática de containers Postgres, MySQL e MariaDB com leitura das credenciais do container.
- Explorador de schemas, tabelas e colunas na barra lateral.
- Editor de queries com execução por `Ctrl+Enter` e painel de resultados.
- Modo somente leitura e confirmação de comandos destrutivos.
- Geração de SQL com IA via modelos do VS Code, Anthropic, OpenAI ou Ollama.
- Servidor MCP somente leitura com as ferramentas `list_databases`, `describe_schema` e `run_query`.

### Alterado

- O diagrama ER exportado (SVG e PNG) usa as cores da marca.
- As configurações que escolhem onde a extensão conecta ou envia dados só valem nas configurações de usuário, e um repositório não consegue mais desligar `readOnly` nem `confirmDestructiveQueries`.
- O servidor MCP vem desligado por padrão. A extensão não roda em workspaces não confiáveis.
- O modo somente leitura ficou mais rígido: comentários condicionais contam como SQL, funções que agem no servidor contam como escrita e, no Postgres, cada leitura roda em uma transação somente leitura.
- As senhas salvas de um container pertencem ao endpoint Docker dele, e um container publicado em outra máquina conta como remoto.
- Os exports em CSV neutralizam células de texto que uma planilha executaria como fórmula.
- Bancos são descritos em um registro de drivers, para que adicionar um novo não exija mexer no resto do código.
- Código reorganizado em camadas (`domain`, `drivers`, `application`, `infrastructure`, `presentation` e `main`) e em subpastas por assunto, com testes que impedem dependências para fora e pastas lotadas.
- Clicar em uma tabela abre o editor de dados, e clicar em uma conexão a seleciona em vez de expandi-la.
- O Docker deixa de ser obrigatório. Sem ele, a extensão continua funcionando com as conexões salvas.
- A view **Containers** agora se chama **Connections**.
- O refresh automático só atualiza a árvore quando a lista de conexões mudou.
- `Ctrl+Enter` sem seleção agora executa o comando sob o cursor, e não mais o arquivo inteiro.
- Vários comandos no mesmo envio agora rodam em sequência, cada um confirmado separadamente e com seu próprio resultado.
- Cada arquivo SQL fica ligado ao banco em que foi executado pela primeira vez, em vez de seguir a conexão ativa global.
- A ferramenta `run_query` do MCP aceita um comando por vez.

### Corrigido

- `BIGINT` acima de 2^53 perdia precisão no MySQL e no MariaDB.
- Alterar `auraDataDockDb.dockerHost` só tinha efeito depois de reiniciar o VS Code.
- Com arquivos de containers diferentes abertos, uma query podia rodar no banco errado.
- Colunas com o mesmo nome, como em `SELECT a.id, b.id`, mostravam o mesmo valor.
- Parar um container com conexão aberta podia derrubar o extension host, e a conexão morta continuava em uso.
- Vários comandos no mesmo envio falhavam no MySQL e mostravam só o último resultado no Postgres.
- `SELECT` em tabela grande carregava todas as linhas na memória antes de aplicar o limite.
- Datas sem fuso no Postgres apareciam deslocadas, convertidas para UTC.
- Colunas apareciam com tipos genéricos como `ARRAY` e `USER-DEFINED` no Postgres.
- A análise de SQL não respeitava o dialeto: no Postgres, um `#` de operador JSON ou uma barra invertida em string podia esconder um comando seguinte da classificação de risco.
