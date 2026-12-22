# Changelog

**English** | [Português (Brasil)](CHANGELOG.pt-BR.md)

All notable changes to this project are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/).

## [0.3.1] - 2026-12-22

### Fixed

- The table screen of a driver that only reads, such as Trino, showed **Writes allowed** next to the notice that rows cannot be changed there. It now shows **Browse only**.

## [0.3.0] - 2026-12-06

### Added

- Snowflake driver, as a preview, over its SQL API with no Snowflake library: the databases of the account with their schemas as namespaces, sign-in with a programmatic access token or the private key of a key pair (its JWT signed by Node.js), the warehouse and role of the connection, `USE` statements kept for the statements after them, results read partition after partition, Explain as a tree with the bytes each step reads, statements cancelled on the server, keys from `SHOW`, export, AI and MCP.
- IBM Db2 driver with ibm_db and the CLI driver of IBM, downloaded on first use: schemas as namespaces, columns, keys, references, indexes and views from SYSCAT, saves in one transaction, statements cancelled on the server, SQL PL blocks kept whole, export, AI and MCP, and discovery of `icr.io/db2_community/db2` containers. Builds for Windows x64, Linux x64 and macOS.
- Drivers downloaded on first use can take files from their vendor, checked against a pinned sha512 like npm tarballs and accepted by **Install Driver from File…**, a build out of an archive the package ships, and the native setup a library needs on Linux and macOS.
- SAP HANA driver, as a preview, with hdb, the pure JavaScript client of SAP, bundled: schemas as namespaces, HANA Cloud over TLS or a tenant database through its system database, columns, keys, references, indexes and views from the SYS views, saves in one transaction, SQLScript blocks kept whole, `EXPLAIN PLAN` as a tree with costs, export, AI and MCP, and discovery of `saplabs/hanaexpress` containers.
- A trigger body of MySQL no longer ends at an `END IF` or `END WHILE` inside it.
- Drivers can declare settings of their own, asked for in the connection form under the database and read from the parameters of a connection string, as the warehouse and role of Snowflake.

### Changed

- **Generate SQL with AI** and the MCP server tell the AI how the keys of each Redis and Valkey group are named and what type they hold, as `user:<number> (hash)`, so it writes commands for the keys that exist. The parts that change from key to key, such as ids and emails, become placeholders, so no data of the database is sent; the group of keys without a prefix is left out for the same reason.

## [0.2.0] - 2026-12-05

### Added

- The value panel of the table screen resizes by dragging the divider beside it, or with the arrow keys; a double click gives back its width, and the width is kept for the next screen.
- **Generate SQL with AI** asks first where queries are written, with the one in use selected so Enter keeps it, then for the database: a command line tool installed and signed in on this machine (Claude Code, Codex, found in its desktop app too, or Gemini CLI, run with the prompt on standard input), Ollama, the models of VS Code or an API key. The active connection is listed first, and each connection of the tree has a button of its own that skips that step. **Choose AI Provider** changes it later, and an empty answer offers another provider instead of opening an empty file.
- BigQuery driver over its REST API, with no Google library: the project as the database and datasets as namespaces, sign-in with a service account key or the default credentials of gcloud through a new credentials file field, columns, keys and references from the API, GoogleSQL with values cast to their column type, results read page after page, Explain as a dry run with the bytes a statement would read, jobs cancelled on the server, export, AI and MCP, and discovery of the goccy emulator.
- Redis and Valkey drivers, with node-redis: numbered databases as namespaces, keys grouped by prefix, redis-cli commands in an editor language of their own, replies such as hashes, scans and INFO as grids, a table screen that shows each value in the shape of its type and edits keys, their TTL and their name one by one, export, AI and MCP, and discovery of the official containers with the password of `--requirepass`.
- Elasticsearch and OpenSearch drivers over their REST API, with no library: queries as requests of the Dev Tools console (`GET /orders/_search` and its JSON body, `#` comments, `"""` strings, `_bulk` bodies) with an editor language of their own, SQL through `_sql` and `_plugins/_sql` read page after page, hits, aggregations and `_cat` replies as grids, indexes, data streams and aliases with the mapping as columns, a table screen that filters with the Query DSL and edits documents by `_id`, Explain from `_validate/query` and the SQL translation, export with the scroll API, AI and MCP, and discovery of the official containers with their password and TLS.
- Apache Cassandra and ScyllaDB drivers, with the official DataStax driver: keyspaces as namespaces, partition and clustering keys, secondary indexes, collections, typed filters with `ALLOW FILTERING`, editing by primary key with lightweight transactions, export, AI and MCP, and discovery of `cassandra` and `scylladb/scylla` containers.
- Oracle driver: node-oracledb in its thin mode, downloaded on first use (about 1.2 MB, no Oracle Client needed), with service names, schemas as users, keys, identity and virtual columns, editing in one transaction, PL/SQL blocks ended by `/`, plans from `DBMS_XPLAN`, export, AI and MCP. Containers of the official `container-registry.oracle.com/database/free` image are discovered with the password of `ORACLE_PWD`.
- DuckDB driver: a connection opens a `.duckdb` file, with browsing, queries, editing in one transaction, keys and views, typed filters, export, AI and plans as text. Its native library is downloaded on first use, queries are cancelled at once, and a read-only connection opens the file in DuckDB's read-only mode.
- Drivers that depend on large or native libraries can be downloaded on first use: the extension asks first, saying the size and license, fetches the pinned version from the npm registry over HTTPS, checks every tarball against a pinned sha512 checksum and runs no install script. **Install Driver from File…** installs them without internet, **Remove Downloaded Drivers** deletes them, and `auraDataDockDb.drivers.registry` sets a mirror.
- ClickHouse driver: databases as namespaces, with browsing, queries, typed filters on the table screen, plans as text, export, AI and MCP, and discovery of `clickhouse/clickhouse-server` containers. It uses the HTTP interface and streams the rows as they come; a read-only connection is enforced by ClickHouse itself, and cancelling stops the query on the server.
- Trino driver: catalogs as databases and their schemas as namespaces, with browsing, queries, filters on the table screen, plans as text, export, AI and MCP, and discovery of `trinodb/trino` containers. It speaks the HTTP protocol of Trino directly, so cancelling stops the query on the server.
- SQLite driver: a connection opens a database file, chosen with **Browse…** in place of host and port, with browsing, queries, editing, **Explain Query** as a tree of steps from `EXPLAIN QUERY PLAN`, export, AI and MCP. SQLite comes with the Node.js of VS Code, so nothing needs to be installed, and cancelling stops a running query at once.
- MySQL-compatible drivers: Percona Server and StarRocks (browsing and queries, without editing), and Aurora MySQL, Aurora PostgreSQL, OceanBase and Apache Doris as previews.
- PostgreSQL-compatible drivers: TimescaleDB and Supabase, RisingWave and Materialize (browsing and queries, without editing on the table screen), and Neon, AlloyDB and Greenplum as previews. Drivers not yet checked against a running server carry a **Preview** badge in the driver dialog.
- CockroachDB, YugabyteDB and TiDB drivers, with discovery of their Docker containers. TiDB has no read-only session, so its read-only connections are protected by the extension alone.
- SQL Server driver, with discovery of `mcr.microsoft.com/mssql/server` and Azure SQL Edge containers. Scripts split on `GO` lines and bracketed names are understood. SQL Server has no read-only session, and since T-SQL has no `EXPLAIN`, **Explain Query** shows the estimated plan from `SHOWPLAN_ALL`, without running the statement.
- The connection string field also reads `jdbc:` strings, with the user and password given as parameters, and the ADO.NET (`Server=...;Database=...`) and JDBC forms of SQL Server.
- SQL Server named instances (`server\INSTANCE`) and Windows sign-in (`DOMAIN\user`).
- MongoDB driver: discovery of `mongo`, Bitnami and Community Server containers, collections with fields inferred from a sample, filtering and editing documents on the table screen, mongosh queries in the editor (read by the extension, never run as JavaScript), plans of `find` and `aggregate`, export, AI and MCP. Read-only connections are protected by the extension alone.
- Client certificates (mutual TLS) for Postgres, CockroachDB, YugabyteDB, MySQL, MariaDB and TiDB, on the Security tab.

### Changed

- The driver of a connection is chosen in a dialog with search and categories, instead of a dropdown list.
- The connection form keeps a summary of the connection beside it, with its server and whether it is read-only, encrypted or tunneled, and each driver of the driver dialog says what it is for and its default port.
- The table screen opens with a header that names the table, its kind, how many rows it has, the database and its version, and whether the connection is read-only, with the Properties, Data and Diagram tabs beside it. The grid shows the full type of each column.
- **Explain Query** opens the plan of PostgreSQL, YugabyteDB and SQL Server as a tree of steps, each with its estimated rows and the share of the cost it adds, with the costliest step marked; **Raw** shows the plan as the database returned it.
- Query results name the database type of each column in the grid header, for PostgreSQL, CockroachDB, YugabyteDB, MySQL, MariaDB, TiDB and SQL Server.
- The results panel lists the statements of a run with how each one ended, shows the time and kind of each statement above its rows, points at the line and position of an error, counts the time of a running query and draws the chart beside its settings.
- The screens share one set of styles that follows the colors of the VS Code theme, and the buttons of the table screen show icons instead of symbols.

### Fixed

- A `CREATE TRIGGER` with a `BEGIN ... END` body runs as one statement, instead of being split at the semicolons inside it.
- Postgres, MySQL and MariaDB containers from the Bitnami images asked for a password: their `POSTGRESQL_*`, `*_ROOT_USER` and `ALLOW_EMPTY_PASSWORD` variables are now read.

## [0.1.7] - 2026-11-20

### Added

- Usage statistics sent to PostHog, such as which commands and database types are used, never connection details, queries or data. A notice on first use explains them, and `auraDataDockDb.telemetry.enabled` or the `telemetry.telemetryLevel` setting of VS Code turns them off. Details in the Telemetry section of the README.

## [0.1.6] - 2026-11-11

### Added

- A Postgres connection expands into every database on the server. Click a database to open its schemas, run queries, see the diagram or export the schema. Before, only the database from `POSTGRES_DB` was visible, which left containers that create several databases looking empty.

## [0.1.5] - 2026-11-04

### Added

- Syntax highlighting and autocomplete in the filter field and in the **Show SQL** panel of the table screen.
- Link to GitHub Sponsors in the repository, in the README and on the extension page.
- A whole query typed in the filter field now moves to the **Show SQL** panel and runs from it.

### Fixed

- **Chart** on the table screen no longer reloads the table, which could bring back the error of an earlier filter.
- Emptying the filter field now forgets the filter, so a later refresh does not use a filter that is no longer on the screen.

## [0.1.4] - 2026-11-04

### Added

- **Chart** button in the **Show SQL** panel of the table screen, which opens the result of a read query as a chart.

### Fixed

- The filter field now explains that it only takes a condition when it receives a whole query or a `;`, instead of showing a database syntax error.

## [0.1.3] - 2026-11-04

### Added

- Screenshots in the README, with fictional data.
- Security policy, with how to report a vulnerability in private.

### Fixed

- Details of the README: the SQL example of the charts, the link to `docker-compose.dev.yml` and the **Default** button of the data editor.

## [0.1.0] - 2026-11-04

### Added

- Brand identity: extension icon, activity bar icon, Marketplace banner color, README logo and GitHub social preview, in `docs/brand`.
- Interface and documentation in English and Brazilian Portuguese.
- `THIRD_PARTY_NOTICES.md`, with the licenses of the packages included in the extension, generated on every production build from what goes into the bundles.
- **DB Schema** section, with schemas, tables, columns, indexes and foreign keys of the selected connection, table filter and menu actions.
- Data editor: edit cells, add and delete rows, filters, sorting, server-side pagination and SQL preview, with writes in a transaction.
- Table screen with the **Properties** (columns, indexes, references in both directions and DDL), **Data** and **Diagram** (the table and its direct neighbors) tabs.
- In the **Data** tab: filter by SQL expression with `Ctrl+Space`, per-column menu, adjustable width, keyboard navigation, multi-row selection, duplicate rows, Grid, Text and Record modes, and **Value** panel.
- **Show SQL** opens the screen's `SELECT` below the grid, to edit and run. A read shows the result in the grid itself; anything else follows the safeguards of a normal query.
- **Export data** exports all rows that match the screen's filters, in batches.
- Structure actions that generate the SQL to review and run: create table, add, rename and drop column, rename, truncate and drop table, and create index.
- MariaDB as its own driver, and a driver selector in the connection form.
- Saved connections, besides containers: local or remote databases, with form, connection string and connection test.
- Per-connection TLS, in off, required and verified modes, with a CA file.
- SSH tunnel through the system `ssh`, with automatic reconnection.
- Per-connection read-only and confirmation of any write on a remote database.
- **Add New Connection** on the start screen and actions at the top of the view: new connection, new SQL, refresh and collapse all.
- **Disconnect** command to close the connection to a database.
- Interactive ER diagram with crow's foot notation, cardinality derived from the constraints and the levels all columns, keys only and entities only.
- Diagram export as SVG and PNG, and schema export as DDL, Mermaid, DBML and JSON.
- Result export as CSV, JSON, NDJSON, Markdown and SQL `INSERT`, to a file or the clipboard.
- Whole-table export in batches, with progress and cancellation.
- Results grid with one tab per statement, sorting, filtering, copying and virtual scrolling.
- Charts over query results: line, area, bar, pie, scatter with linear regression, histogram, boxplot and heatmap, with automatic suggestion, warnings about partial data and export as PNG and SVG.
- Running the statement under the cursor, the whole file (`Ctrl+Shift+Enter`), `EXPLAIN` and actions above each statement in the editor.
- Cancellation of a running query.
- Table and column autocomplete, with alias resolution.
- Query history in the sidebar.
- Foreign keys in the explorer, in the MCP `describe_schema` tool and in the context sent to the AI.
- Integration tests of the adapters against real databases (`npm run test:integration`).
- Automatic discovery of Postgres, MySQL and MariaDB containers, reading the credentials from the container.
- Explorer of schemas, tables and columns in the sidebar.
- Query editor with execution via `Ctrl+Enter` and a results panel.
- Read-only mode and confirmation of destructive statements.
- SQL generation with AI through VS Code models, Anthropic, OpenAI or Ollama.
- Read-only MCP server with the `list_databases`, `describe_schema` and `run_query` tools.

### Changed

- ER diagram exports (SVG and PNG) use the brand colors.
- Settings that choose where the extension connects or sends data only apply from user settings, and a repository can no longer turn off `readOnly` or `confirmDestructiveQueries`.
- The MCP server is off by default. The extension does not run in untrusted workspaces.
- Read-only mode is stricter: conditional comments count as SQL, functions that act on the server count as writes, and on Postgres each read runs in a read-only transaction.
- Passwords stored for a container belong to its Docker endpoint, and a container published on another machine counts as remote.
- CSV exports neutralize text cells that a spreadsheet would run as a formula.
- Databases are described in a driver registry, so adding a new one does not require touching the rest of the code.
- Code reorganized into layers (`domain`, `drivers`, `application`, `infrastructure`, `presentation` and `main`) and into subfolders by subject, with tests that prevent outward dependencies and crowded folders.
- Clicking a table opens the data editor, and clicking a connection selects it instead of expanding it.
- Docker is no longer required. Without it, the extension keeps working with saved connections.
- The **Containers** view is now called **Connections**.
- The automatic refresh only updates the tree when the list of connections has changed.
- `Ctrl+Enter` without a selection now runs the statement under the cursor, no longer the whole file.
- Several statements in the same submission now run in sequence, each confirmed separately and with its own result.
- Each SQL file is bound to the database it was first run on, instead of following the global active connection.
- The MCP `run_query` tool accepts one statement at a time.

### Fixed

- `BIGINT` above 2^53 lost precision in MySQL and MariaDB.
- Changing `auraDataDockDb.dockerHost` only took effect after restarting VS Code.
- With files from different containers open, a query could run on the wrong database.
- Columns with the same name, as in `SELECT a.id, b.id`, showed the same value.
- Stopping a container with an open connection could bring down the extension host, and the dead connection kept being used.
- Several statements in the same submission failed in MySQL and showed only the last result in Postgres.
- `SELECT` on a large table loaded all rows into memory before applying the limit.
- Dates without time zone in Postgres appeared shifted, converted to UTC.
- Columns appeared with generic types such as `ARRAY` and `USER-DEFINED` in Postgres.
- SQL analysis did not respect the dialect: in Postgres, a `#` JSON operator or a backslash in a string could hide a following statement from the risk classification.
