<h1 align="center"><img src="docs/brand/readme-banner.png" alt="Aura DataDock DB" width="880"></h1>

**English** | [Português (Brasil)](README.pt-BR.md)

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=lucascodev.aura-datadock-db"><img src="https://img.shields.io/badge/VS_Code-Marketplace-007ACC?style=flat-square&logo=visualstudiocode&logoColor=white" alt="VS Code Marketplace"></a>
  <a href="https://open-vsx.org/extension/lucascodev/aura-datadock-db"><img src="https://img.shields.io/badge/Open_VSX-Registry-A60EE5?style=flat-square&logo=eclipseide&logoColor=white" alt="Open VSX"></a>
  <a href="https://github.com/lucascodev/aura-datadock-db"><img src="https://img.shields.io/github/stars/lucascodev/aura-datadock-db?style=flat-square&logo=github&label=Star%20on%20GitHub&color=F5C518" alt="Star on GitHub"></a>
</p>

> ⭐ If Aura DataDock DB saves you time, [star it on GitHub](https://github.com/lucascodev/aura-datadock-db). It helps other developers find the extension.

Open source VS Code extension that connects to your Postgres, MySQL, MariaDB, CockroachDB, YugabyteDB, TiDB, SQL Server, Oracle, MongoDB, Cassandra, ScyllaDB, Elasticsearch, OpenSearch, Redis and Valkey, plus TimescaleDB, Supabase, RisingWave, Materialize, Percona, StarRocks, Trino, ClickHouse, BigQuery, Snowflake, SAP HANA and IBM Db2 databases, and SQLite and DuckDB files. Databases running in Docker containers show up on their own, with no configuration, and you add the rest with a direct connection or an SSH tunnel. It shows schemas, tables and columns in the sidebar, draws the database diagram, runs queries, exports data and schema, and hands the schema to the AI you already use.

## Screenshots

**Browse and edit table data**

<p align="center"><img src="docs/screenshots/table-editor.png" alt="Data tab of the orders table of a demo store, with 2,600 rows, the value panel and the editing toolbar, beside the databases found in Docker" width="880"></p>

**See the database diagram**

<p align="center"><img src="docs/screenshots/er-diagram.png" alt="ER diagram of a store database with eleven tables and their relationships in crow's foot notation" width="880"></p>

**Turn a query result into a chart**

<p align="center"><img src="docs/screenshots/query-chart.png" alt="SQL editor beside a line chart of monthly revenue, with one series for each sales channel" width="880"></p>

## Features

- **Automatic discovery**: detects Postgres, MySQL, MariaDB, CockroachDB, YugabyteDB, TiDB, SQL Server, Oracle, MongoDB, Cassandra, ScyllaDB, Elasticsearch, OpenSearch, Redis and Valkey, plus TimescaleDB, Supabase, RisingWave, Materialize, Percona, StarRocks, Trino, ClickHouse, BigQuery emulator, SAP HANA express and IBM Db2 containers (including PostGIS, pgvector and the Bitnami images) and reads the user, password and database from the container's environment variables.
- **Saved connections**: local or remote databases, with TLS, SSH tunnel and connection string. Docker is optional.
- **Every database on the server**: a Postgres connection expands into the databases of the server, so a container that creates several databases shows all of them.
- **DB Schema section**: schemas, tables, views, columns, indexes and foreign keys of the selected connection, with a filter and menu actions.
- **Table screen**: Properties, Data and Diagram tabs. Edit cells, add, duplicate and delete rows, filter by SQL expression, view the data as a grid, text or record, and run SQL below the grid, with writes in a transaction.
- **Drivers**: PostgreSQL, MySQL, MariaDB, CockroachDB, YugabyteDB, TiDB, SQL Server, Oracle, IBM Db2, MongoDB, Cassandra and ScyllaDB; Elasticsearch and OpenSearch, queried with the requests of the Dev Tools console; Redis and Valkey, queried with redis-cli commands; on the PostgreSQL protocol, TimescaleDB, Supabase, RisingWave and Materialize; on the MySQL protocol, Percona Server and StarRocks; Trino, with its catalogs as databases; ClickHouse, over its HTTP interface; BigQuery, with its datasets as namespaces; SQLite and DuckDB, opened from a file; and Snowflake, through its SQL API, SAP HANA, Neon, AlloyDB, Greenplum, Aurora MySQL, Aurora PostgreSQL, OceanBase and Apache Doris as previews. Drivers marked **Preview** in the driver dialog have not been checked against a running server yet.
- **ER diagram**: tables and relationships in crow's foot notation, with cardinality derived from the constraints, at the levels all columns, keys only and entities only.
- **Query editor**: runs the selection, the statement under the cursor or the whole file, with table and column autocomplete, `EXPLAIN`, cancellation and history. Each file is bound to its database.
- **Results grid**: a list of the statements of a run with how each one ended, the type of each column, sorting, filtering, copying a cell, row or column, smooth scrolling with many rows, and errors that point at the line and position. **Explain** draws the plan of PostgreSQL, YugabyteDB and SQL Server as a tree with the share of the cost of each step.
- **Charts**: view a query result as a line, area, bar, pie, scatter with regression, histogram, boxplot or heatmap, and export it as PNG or SVG.
- **Export**: results and whole tables as CSV, JSON, NDJSON, Markdown and SQL `INSERT`; schema as DDL, Mermaid, DBML and JSON; diagram as SVG and PNG.
- **Safeguards**: read-only globally or per connection, confirmation before `DROP`, `TRUNCATE`, `ALTER` and `DELETE` or `UPDATE` without `WHERE`, and confirmation of any write on a remote database.
- **AI to generate SQL**: describe what you need and the extension writes the query from the real schema, including foreign keys. Works with a command line tool already installed and signed in (Claude Code, Codex, its desktop app included, or Gemini CLI), a local Ollama, the models of VS Code (GitHub Copilot), or an Anthropic or OpenAI API key. Each time, the extension lists what this machine has, with the provider in use selected, then asks for the database.
- **MCP server for reads, off by default**: agents such as VS Code agent mode, Claude Code and Cursor can list databases, read the schema and run read queries.
- **English and Brazilian Portuguese interface**: the interface is available in English and Brazilian Portuguese and follows the VS Code display language.

## Requirements

- VS Code 1.101 or later
- For automatic discovery: Docker running (Docker Desktop, Docker Engine, Colima or Podman with a compatible socket) and the database port published to the host, for example `-p 5432:5432`. A container without it shows a warning; click it to get the `ports:` snippet for its compose service, or the `-p` option for `docker run`
- For SSH tunnel: the OpenSSH `ssh` command on the `PATH`, which already ships with Windows 10 or later, macOS and most Linux distributions

None of this is needed for a direct connection. The extension has no database of its own and no external service.

## Usage

1. Open the **Aura DataDock DB** tab in the activity bar.
2. Connect to a database:
   - **With Docker:** start the database in a container and it shows up on its own, within 15 seconds. To try it out, use the [`docker-compose.dev.yml`](docker-compose.dev.yml) in this repository:
     ```bash
     docker compose -f docker-compose.dev.yml up -d
     ```
   - **Without Docker or for a remote database:** click **Add New Connection**.
3. Click the connection. The **DB Schema** section shows its schemas and tables.
   On Postgres, expand the connection to see every database on the server and click one to open it, as in DBeaver. The database from the container's environment variables is marked as **default**.
4. Click a table to view and edit its data, or use **New Query** on the connection to open a SQL editor.
5. Use **Show ER Diagram** on the connection or on the schema to see the diagram.
6. Use **Generate SQL with AI** at the top of the tab to write a query in natural language.

If the container password comes from a secret file (`POSTGRES_PASSWORD_FILE`, for example), click the container to enter the password. It is stored in the operating system's keychain.

### Adding a connection

The **Add New Connection** form has three tabs. Paste a connection string (`postgres://`, `mysql://`, `mariadb://`, `cockroachdb://`, `yugabytedb://`, `tidb://`, `sqlserver://`, `mongodb://`, `timescaledb://`, `supabase://`, `neon://`, `alloydb://`, `greenplum://`, `risingwave://`, `materialize://`, `percona://`, `starrocks://`, `doris://`, `oceanbase://`, `aurora-mysql://`, `aurora-postgresql://`, `trino://`, `clickhouse://`, `oracle://` or `jdbc:oracle:thin:@//host:1521/service`, `cassandra://`, `scylladb://`, `elasticsearch://`, `opensearch://`, `redis://`, `rediss://`, `valkey://`, `sqlite:` or `duckdb:` with the path of the file, the `jdbc:` forms or a SQL Server `Server=...;Database=...` string) to fill in the fields, and use **Test Connection** before saving. The driver is chosen in a dialog with search and categories.

For SQLite and DuckDB, the form asks only for the database file, chosen with **Browse…**, in place of host, port, user and password, and the file is created when it does not exist. TLS and the SSH tab do not apply to a file, and the Security tab keeps only the read-only option.

For SQL Server, a host written as `server\INSTANCE` reaches a named instance through the SQL Browser, so the port is not used, and a user written as `DOMAIN\user` signs in with Windows (NTLM). Neither works through an SSH tunnel.

| Tab | What it configures |
| --- | --- |
| **Connection** | Name, database type, host, port, user, password and database |
| **Security** | TLS, client certificate and read-only |
| **SSH** | SSH tunnel: host, port, user, key and jump host |

TLS modes:

| Mode | What it does | When it is the default |
| --- | --- | --- |
| **Off** | No encryption | Local host or SSH tunnel connection |
| **Required** | Encrypts, without validating the certificate | Never |
| **Verified** | Encrypts and validates the certificate | Remote host |

For databases such as Amazon RDS, the **Verified** mode needs the provider's CA file. For MySQL over an SSH tunnel, it validates the certificate chain but not the host name, because the driver does not allow setting the real name.

Servers that ask the client for a certificate, such as CockroachDB in secure mode, take a **Client certificate** and its **Client key** on the Security tab, with TLS on. The key must have no passphrase. SQL Server never asks for one, so the fields do not show there.

The tunnel uses the system `ssh`, so your `~/.ssh/config`, keys, `ssh-agent` and `known_hosts` apply. Three limitations:

- Password login is not supported. Keys with a passphrase must be in the `ssh-agent`.
- An unknown server must be accepted once, by connecting from the terminal. The extension does not accept host keys on its own.
- The database host is resolved by the SSH server, so `localhost` means the server itself.

### Editing data

Clicking a table opens a tab with three parts:

- **Properties**: columns, indexes, references in both directions and the DDL, with **Copy** and **Open in Editor**.
- **Data**: the rows, paginated on the server (`auraDataDockDb.table.pageSize`).
- **Diagram**: the table and its direct neighbors. Double-click opens the neighbor.

In the **Data** tab:

| Action | How |
| --- | --- |
| Edit a cell | Double-click, `Enter` or `F2`; `Enter` confirms, `Tab` moves to the next editable column and `Esc` cancels |
| Move the selection | Arrow keys and `PageUp`/`PageDown` |
| Copy the cell | `Ctrl+C` |
| View or edit a long value | **Value** panel, with formatted JSON; **Apply** sends the value to the cell |
| Write NULL | **NULL** in the bottom bar, or **Set NULL** in the panel |
| Use the database default in a new row | **Default** in the bottom bar |
| Add a row | **+ Add**; a column without a value uses the database default, and `*` marks the required ones |
| Duplicate rows | **Duplicate**; copies the values to new rows, without generated columns and without a primary key that has a default |
| Select rows | Click the row number; `Ctrl` toggles and `Shift` selects a range |
| Delete rows | `Delete` or **− Delete**, on the selected rows or on the row of the current cell; repeating undoes the mark |
| Sort | Click the header: ascending, descending, no order |
| Filter by a column | Column ▾ menu: by the selected cell's value, contains, `IS NULL`, `IS NOT NULL` |
| Filter by expression | Write the `WHERE` in the field at the top and press `Enter`; `Ctrl+Space` suggests columns and operators |
| Adjust the width | Drag the header border |
| Switch the view | **Grid**, **Text** (a text table, easy to copy) or **Record** (one row at a time), on the left |
| Change the page size | Field next to **Export data** |
| See what will run | **Preview SQL** |
| Save | **Save** or `Ctrl+S` |

Nothing is written until **Save**, which applies everything in one transaction: if a change fails, none is saved and they stay pending. Changes survive page switches. If you close the tab with pending changes, the extension offers to reopen it with them.

**Show SQL** opens the screen's `SELECT` below the grid, which you can edit and run with `Ctrl+Enter`. This panel and the filter field highlight the SQL and suggest tables, columns and keywords as you type, or with `Ctrl+Space`:

- A single read statement shows the result in the grid itself, read-only, until **Back to Table**. It returns at most the page size.
- Anything else follows the path of a normal query, with the same confirmations, and the result appears in the results panel.
- **Chart** runs a single read statement and opens the result as a chart in the results panel.

The filter expression is only the condition of a `WHERE`, such as `id > 10`, without `SELECT` or `;`. A whole query typed there moves to the **Show SQL** panel and runs from it. The condition is SQL you write, and it can only read. That check analyzes the text and does not see the effect of a function called inside the expression. On a read-only connection, the database itself blocks writes; on the others, the risk is the same as writing the query in the editor.

Each row is identified by its primary key, and each change must affect exactly one row. If someone else removed the row, nothing is saved. On the other hand, if two people edit the same row, the last write wins.

Limits:

- A table without a primary key accepts only new rows, and the order may change between pages.
- Views and read-only connections cannot be edited.
- Generated, identity `ALWAYS` and binary columns are read-only.
- Complex types, such as array and JSON, are edited as text in the database format.

### Changing the structure

The tree menu has **Create Table**, **Add Column**, **Rename Table**, **Rename Column**, **Drop Column**, **Create Index**, **Truncate Table** and **Drop Table**. These actions do not run anything on their own: they open the SQL in an editor, for you to review and run with `Ctrl+Enter`, going through the same safeguards as any query.

### Remote databases

A remote database may be production, so:

- New remote connections come as **read-only**. The protection applies in the extension and in the database session. TiDB, SQL Server, Oracle, MongoDB, Cassandra, ScyllaDB, Elasticsearch, OpenSearch, Redis, Valkey, RisingWave, Materialize, StarRocks, Trino, BigQuery, Snowflake, SAP HANA and IBM Db2 have no read-only session, so there it applies only in the extension.
- Without read-only, **any write asks for confirmation**, even with `auraDataDockDb.confirmDestructiveQueries` turned off.
- A saved connection **never becomes the active connection on its own**. It is only used after you choose it.
- The tree, the editor and the status bar show when the database is remote.

### Running queries

| Action | How |
| --- | --- |
| Run the selection or the statement under the cursor | `Ctrl+Enter` (`Cmd+Enter` on macOS) or **Run** above the statement |
| Run all statements in the file | `Ctrl+Shift+Enter` (`Cmd+Shift+Enter` on macOS) |
| See the execution plan | **Explain** above the statement |
| Cancel | **Cancel** in the results panel or **Aura DataDock DB: Cancel Running Query** |
| Change the file's database | Click the database name at the top of the file or in the status bar |

Statements in sequence run one at a time and stop at the first error, with one result per statement. Each one is confirmed separately; to group them, use `BEGIN` and `COMMIT` in the file itself. Double-click a cell to open the full value in an editor, with formatted JSON.

### MongoDB

Collections appear in the tree as the tables of their database. Since documents have no fixed columns, the fields come from a sample of up to 100 documents of each collection, with `_id` as the key, the type MongoDB gives each field (`mixed` when it varies) and the indexes.

- **Table screen**: the filter field takes a filter document, such as `{"status": "paid"}`, and the filter chips become MongoDB operators. A cell edit goes back with the type of its field: a number stays a number, an `_id` an ObjectId, and embedded documents and arrays take JSON. `_id` and binary fields cannot be edited. **Add row** inserts a document, and an empty `_id` is generated by MongoDB.
- **Editor**: **New Query** opens a mongosh file for the database. It runs one call per statement, such as `db.orders.find({ status: 'paid' }).sort({ total: -1 }).limit(10)`, `aggregate`, `countDocuments`, `distinct`, `insertOne`, `updateMany`, `deleteOne`, `createIndex` or `drop`, with `ObjectId`, `ISODate`, `NumberLong`, `NumberDecimal`, `UUID` and regular expressions as values. The text is read by the extension and never runs as JavaScript, so variables, functions and loops are not accepted. **Explain** shows the plan of a `find` or `aggregate`.
- **Protection**: writes are told apart by the operation, not by keywords: `deleteMany({})` and `drop()` count as destructive, and an `aggregate` with `$out` or `$merge` as a write.
- **Export**: JSON, NDJSON, CSV and Markdown. Exports in SQL, the DDL and the diagram of relationships do not apply.

### Charts

After running a query, switch from **Grid** to **Chart** in the results panel. On the table screen, use **Chart** in the **Show SQL** panel. The extension suggests a chart from the shape of the result, and you change the type and the columns in the fields above it.

```sql
SELECT date_trunc('day', created_at) AS day, status, count(*) AS total
FROM orders
GROUP BY 1, 2
ORDER BY 1;
```

This query becomes a line chart by day, with one series for each `status`.

| The result has | Suggestion |
| --- | --- |
| 1 row and 1 value | The number, highlighted |
| Date and number | Line |
| Category and number | Bars |
| Two categories and number | Heatmap |
| Two numbers | Scatter, with optional trend line and R² |
| One number across many rows | Histogram |

Area, pie and boxplot are available in the **Chart** field. **PNG** and **SVG** save the chart with a light background.

The chart uses the rows the query returned and warns you, above it, when:

- the result was cut off by `auraDataDockDb.maxRows`, because the chart is partial. Prefer aggregating with `GROUP BY`;
- there are rows with `NULL` or values that are not numbers, which are left out;
- there are repeated rows for the same position, which are summed;
- there are too many series: above 8, or 3 in the scatter, the extra ones become **Other**;
- an integer is too large to be drawn exactly. The grid still shows the exact value.

The grid filter does not apply to the chart. Dates appear as the database returned them, without time zone conversion.

### Diagram

Drag the tables to arrange them, use the mouse wheel to zoom and drag the background to pan. Positions are saved per container and schema, and **Auto layout** goes back to the automatic arrangement. Click a table to highlight its relationships and double-click to open its data.

Relationships come from the foreign keys declared in the database. A foreign key to another schema does not draw a line: the column appears as `FK` and the target is in the column tooltip.

### Export

- **Query result**: choose the format in the grid and use **Save…** or **Copy**. All returned rows go, up to the `auraDataDockDb.maxRows` limit, regardless of the grid's filter and sorting.
- **Whole table**: **Export Table…** in the table menu. Data is read in batches and written straight to the file, with progress and cancellation, without the `maxRows` limit.
- **Filtered rows**: **Export data** in the **Data** tab. It exports all rows that match the screen's filters and sorting, the same way, and not just the current page.
- **Schema**: **Export Schema…** on the container, on the schema or in the diagram menu. **Show DDL** in the table menu opens the DDL in an editor.
- **Diagram**: the diagram's **Export…** menu, as SVG or PNG, always with a light background.

The DDL is generated from the database catalog and includes columns, primary and foreign keys, indexes, defaults and views. Triggers, check constraints, functions and custom types are not included, and materialized views come out as plain views. For a full backup, use `pg_dump` or `mysqldump`.

### Known limits by database

- **SQL Server**: `decimal`, `numeric` and `money` values with more than 15 significant digits lose precision, because the driver hands them over as JavaScript numbers. `datetimeoffset` values come in UTC, without the original offset.
- **CockroachDB**: cancelling a query needs the `CANCELQUERY` privilege, or the `admin` role.
- **TiDB, SQL Server, Oracle, MongoDB, Cassandra, ScyllaDB, Elasticsearch, OpenSearch, Redis, Valkey, RisingWave, Materialize, StarRocks, Trino, BigQuery, Snowflake, SAP HANA and IBM Db2**: read-only connections are protected by the extension alone, since these databases have no read-only session.
- **RisingWave and Materialize**: tables are browsed and queried, but rows and structure are not edited on the table screen, because their writes do not fit a saved transaction. RisingWave shows no indexes.
- **StarRocks**: tables are browsed and queried without editing, because the primary keys of StarRocks tables do not show in the catalog the extension reads.
- **TimescaleDB**: the schemas of the extension itself (`_timescaledb_*`) are left out of the tree.
- **QuestDB and CrateDB**: they speak the PostgreSQL protocol but lack catalog functions the extension reads, so they are not supported yet.
- **Cassandra and ScyllaDB**: keyspaces are shown as namespaces. CQL has no OFFSET, so a page of the table screen reads the rows before it too, and no order outside one partition, so the table screen does not sort. A filter on a column outside the primary key adds `ALLOW FILTERING`, and text filters need an index on the column. Rows are edited by their whole primary key with lightweight transactions (`IF EXISTS`, `IF NOT EXISTS`), and a save runs statement by statement, since CQL has no transactions. Cancelling stops reading further pages; the query running on the server finishes. There is no **Explain Query**.
- **Elasticsearch and OpenSearch**: the cluster is shown as one namespace, with its indexes and data streams as tables and its aliases as views; the columns are the top-level fields of the mapping, with objects shown as JSON. Queries are requests as written in the Dev Tools console, such as `GET /orders/_search` followed by its JSON body, with `#` comments and `"""` strings; SQL goes through `POST /_sql` on Elasticsearch and `POST /_plugins/_sql` on OpenSearch. The table screen filters with the Query DSL, sorts a text field by its keyword subfield and pages with `from` and `size`, so it reaches the first 10,000 hits of an index (`index.max_result_window`); exports read every hit with the scroll API. Documents are edited by `_id` with `_create`, `_update` and `DELETE`, one request at a time, since there are no transactions. **Explain Query** shows the Lucene query of a search from `_validate/query` and what a SQL query becomes. A container of the official image is reached with the `elastic` or `admin` user and the password of its environment, over HTTPS without checking the certificate unless the container turns TLS off. OpenSearch SQL returns at most 200 rows unless the request sets `fetch_size`.
- **Redis and Valkey**: the numbered databases are the namespaces (`db0`, `db1`...), showing the ones that hold keys and the one of the connection. Keys are grouped by the prefix before their first colon, as `user:*` for `user:42`, and the `*` group holds every key. The editor runs redis-cli commands, one per line, with its quotes and escapes; `SELECT 3` picks the database of the commands that follow. The table screen shows the key, its type, TTL, size and value: a string as text, a hash and a sorted set as a JSON object (member and score for the sorted set), a list and a set as a JSON array, a RedisJSON document as its JSON, and the first 1,000 entries of a stream, which is read-only. SCAN has no offset, so a page reads the names of every matching key, up to 100,000, and the details of its own keys only; keys are filtered by name and type, or by a pattern typed in the filter bar, and sorted by name. A new key takes its name, type, value and TTL; an update renames the key (`RENAMENX`), writes the value again keeping the TTL, or changes the TTL, but never changes the type. Keys are saved one by one, with no transaction across them, and a key that is gone, has another type or whose new name is taken stops the save. There is no **Explain Query**, and cancelling cannot stop a command the server is running. A container of the official image is reached with the password of `--requirepass` in its command, or of `REDIS_PASSWORD` or `VALKEY_PASSWORD`.
- **BigQuery**: the project is the database and its datasets are the namespaces. The form asks for the project and a credentials file in place of a user and password: a service account key in JSON, or nothing to use the default credentials of the machine, as `gcloud auth application-default login` creates them; the project may be left empty with a key, which names its own. The extension signs in with them itself, over the REST API, with no Google library. The table screen only reads, since queries are billed by the bytes they read; the editor runs any statement, each as a job that cancelling stops on the server. **Explain Query** runs a dry run, which tells how many bytes the statement would read without running it. Columns, keys and references come from the API at no cost; keys are kept by BigQuery without being enforced. Structs and arrays show as JSON, and INT64 values beyond 2^53 as text. A container of the goccy emulator is found with the project of its `--project` flag.
- **Snowflake** (preview): the databases of the account are listed, and the schemas of the database of the connection are its namespaces. The host is the one of the account, as `myorg-myaccount.snowflakecomputing.com`. Single-factor password sign-in is being retired by Snowflake, so the form asks for a programmatic access token in place of the password, or for the private key of a key pair, whose passphrase then goes in that field; the warehouse and the role are optional and default to those of the user. The extension speaks the SQL API itself, with no Snowflake library, and signs the JWT of a key pair with Node.js. Each statement runs in a session of its own, so `USE WAREHOUSE`, `USE ROLE`, `USE DATABASE` and `USE SCHEMA` are kept by the extension and sent with the statements after them, and the table screen only reads, as a save could not run in one transaction. **Explain Query** draws the tabular plan as a tree, with the partitions and bytes each step reads. Keys come from `SHOW PRIMARY KEYS` and `SHOW IMPORTED KEYS`; Snowflake keeps them without enforcing them. It is a preview because it has not been checked against an account yet: the tests run against a stand-in for the SQL API.
- **SAP HANA** (preview): schemas are the namespaces. HANA Cloud answers on port 443 over TLS; an on-premise system on the SQL port of its tenant database, or on the port of its system database with the tenant named in the database field. The extension uses hdb, the pure JavaScript client of SAP, bundled, so nothing needs to be installed. Columns, keys, references, indexes and view definitions come from the SYS views, saves run in one transaction, and **Explain Query** draws `EXPLAIN PLAN` as a tree with the estimated rows and the share of the cost of each step. SQLScript blocks (`DO BEGIN … END`, procedures, functions and triggers) run as one statement. hdb cannot cancel a statement, so cancelling closes the session and the next query opens another. Containers of `saplabs/hanaexpress` are found with the password of `--master-password`. It is a preview because it has not been checked against a running server yet: HANA express needs more memory than the test machine has.
- **ClickHouse**: the extension uses the HTTP interface (port 8123, or 8443 with TLS), not the native protocol on 9000. Databases are shown as namespaces. Tables are browsed and queried without editing, because updates and deletes are mutations that ClickHouse applies later in the background. The primary key shown is the sorting key, which does not make rows unique, and **Explain Query** shows the plan as text.
- **Trino**: catalogs are shown as databases and their schemas as namespaces. Tables are browsed and queried without editing, since writes depend on the connector behind each catalog and run without a transaction. Trino has no keys, indexes or read-only session, a filter of the table screen matches case as typed, and **Explain Query** shows the plan as text.
- **Oracle**: the extension uses node-oracledb in its thin mode, pure JavaScript, [downloaded on first use](#drivers-downloaded-on-first-use) (about 1.2 MB), which reaches Oracle Database 12.1 and later without the Oracle Client. The database field takes the service name, such as `FREEPDB1`, the default; SIDs are not supported. Schemas are the users of the database. PL/SQL blocks and stored units run whole when they end with a line holding `/`, as in SQL*Plus. A filter of the table screen matches case as typed, and **Explain Query** shows the plan of `DBMS_XPLAN` as text. With TLS, the CA file is the trust store of the driver, which presents no client certificate.
- **IBM Db2**: schemas are the namespaces of the database the connection names, which the form asks for. The extension uses ibm_db, the library of IBM, with the CLI driver it needs, both [downloaded on first use](#drivers-downloaded-on-first-use): about 29 MB on Windows x64, 2.6 MB of npm packages and the CLI driver from the site of IBM, pinned by a checksum the extension measured, since IBM publishes none. Columns, keys, references, indexes and views come from SYSCAT, saves run in one transaction, cancelling stops the statement on the server, and SQL PL blocks (`BEGIN … END`, procedures, functions and triggers) run as one statement. **Explain Query** is not offered, as Db2 shows plans only through explain tables created in the database. ibm_db reads `DECIMAL` values as JavaScript numbers, exact to about 15 significant digits; `BIGINT` keeps every digit. Builds exist for Windows x64, Linux x64 and macOS; checked against Db2 12.1 on Windows and Linux, while macOS, where the build is pointed at the CLI driver and signed again ad hoc, has not been run yet, and the CLI driver for Intel Macs needs the GCC runtime of Homebrew. On Linux the CLI driver needs `libxml2`, `libpam` and `libcrypt` from the system. Containers of `icr.io/db2_community/db2` are found with the user, password and database of their environment.
- **DuckDB**: its library is native, so it is [downloaded on first use](#drivers-downloaded-on-first-use), about 21 MB on Windows x64. DuckDB locks a file for the program that opens it, so a file another program is writing cannot be opened at the same time. A read-only connection opens the file in DuckDB's read-only mode.
- **SQLite**: SQLite comes with the Node.js of VS Code, so nothing needs to be installed, but the MCP server needs Node.js 22.13 or later to open a file. SQLite allows one writer at a time, so a write fails with `database is locked` while another program writes to the same file.
- **MongoDB**: the fields of a collection come from a sample, so a field present only in documents outside it does not show as a column. On a server without a replica set, the changes of a save run in order, without a transaction, and stop at the first failure. `mongodb+srv://` strings and lists of hosts are not supported yet: the extension connects straight to the host and port given.

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| `auraDataDockDb.readOnly` | `false` | Blocks any write statement on all connections, in the extension and in the database session itself |
| `auraDataDockDb.connections` | `[]` | Saved connections, without passwords. Only applies in user settings; manage it through the form |
| `auraDataDockDb.confirmDestructiveQueries` | `true` | Asks for confirmation before destructive statements |
| `auraDataDockDb.maxRows` | `500` | Limit of rows shown in the result |
| `auraDataDockDb.table.pageSize` | `100` | Rows per page in the data editor |
| `auraDataDockDb.codeLens.enabled` | `true` | Shows the file's database and the Run and Explain actions in SQL files |
| `auraDataDockDb.history.maxEntries` | `200` | How many queries to keep in the history; `0` turns it off |
| `auraDataDockDb.dockerHost` | empty | Docker endpoint; empty uses `DOCKER_HOST` or the system default |
| `auraDataDockDb.drivers.registry` | empty | npm registry for [drivers downloaded on first use](#drivers-downloaded-on-first-use); empty uses `https://registry.npmjs.org`. Only applies in user settings |
| `auraDataDockDb.ai.provider` | `vscode` | `claudeCode`, `codex`, `gemini`, `ollama`, `vscode`, `anthropic` or `openai` |
| `auraDataDockDb.ai.model` | empty | Provider model; empty uses the default |
| `auraDataDockDb.ai.ollamaUrl` | `http://localhost:11434` | Ollama address |
| `auraDataDockDb.mcp.enabled` | `false` | Exposes the databases to agents through MCP. Only applies in user settings |
| `auraDataDockDb.telemetry.enabled` | `true` | Sends usage statistics. See [Telemetry](#telemetry) |

The provider is chosen with **Aura DataDock DB: Choose AI Provider**, which lists the command line tools found on the PATH or carried by their desktop app, as the Codex app does, Ollama when installed, the models of VS Code when there are any, and the APIs. A command line tool runs once per request with the prompt on its standard input, under the account it is signed in with. API keys are saved with the same command or with **Aura DataDock DB: Set AI Provider API Key** and, like passwords, are kept in the system keychain, never in `settings.json`.

## Drivers downloaded on first use

Some drivers depend on large or native libraries that are not shipped with the extension. The first time a connection needs one, the extension asks before downloading it, saying its size and license. Then it:

- fetches the pinned version from the npm registry, and the files some drivers need from their vendor, as the CLI driver of IBM for Db2, only over HTTPS;
- checks every tarball and file against the sha512 checksum the extension pins, and refuses any that does not match;
- unpacks it into the global storage of the extension without running any install script, and keeps it for the next connections.

On a machine without internet, download the tarballs and files listed in [DOWNLOADED_DRIVERS.md](DOWNLOADED_DRIVERS.md) elsewhere and use **Install Driver from File…**: they are checked against the same checksums. **Remove Downloaded Drivers** deletes them all, and `auraDataDockDb.drivers.registry` points the download at a company mirror. The MCP server only uses drivers already downloaded in VS Code.

## Privacy

- To generate SQL, only the database structure (tables, columns, types and keys) is sent to the model. Row data never leaves your machine.
- With the `ollama` provider, nothing leaves your machine.
- The history keeps the query text locally, in VS Code storage. Set `auraDataDockDb.history.maxEntries` to `0` if they may contain sensitive data.
- Usage statistics are described in [Telemetry](#telemetry).

## Telemetry

The extension sends usage statistics to [PostHog](https://posthog.com), hosted in the European Union, to learn which features and databases are used. On first use, a notice explains this and offers to turn it off.

What is sent:

- That the extension started.
- The identifier of each command that runs, such as `runQuery` or `showDiagram`.
- When a connection opens: the database type (`postgres`, `mysql`, `mariadb`, `cockroachdb`, `yugabytedb`, `tidb`, `sqlserver`, `mongodb`, `sqlite`, `trino`, `clickhouse`, `duckdb`, `oracle`, `cassandra`, `scylladb`, `elasticsearch`, `opensearch`, `redis`, `valkey`, `bigquery`, `snowflake`, `hana`, `db2` or one of the PostgreSQL- and MySQL-compatible drivers), whether it came from Docker or a saved connection, and whether it uses SSH or is remote.
- The extension version, the editor (VS Code, Cursor and others), the operating system and the anonymous machine identifier that VS Code generates.

What is never sent: host, port, user, password, database, schema, table or column names, query text, row data, file paths and error messages.

To turn it off, set `auraDataDockDb.telemetry.enabled` to `false`. The extension also follows the `telemetry.telemetryLevel` setting of VS Code: any value other than `all` stops the statistics. The list of events is in [telemetry.json](telemetry.json).

## Security

- Settings that decide where the extension connects or sends data (`dockerHost`, `connections`, `ai.provider`, `ai.model`, `ai.ollamaUrl` and `mcp.enabled`) only apply from user settings. A repository cannot set them.
- A repository can turn on `readOnly` and `confirmDestructiveQueries`, but cannot turn them off.
- The extension does not run in a workspace you have not trusted.
- Read-only mode blocks writes and known functions that act on the server, and on Postgres each read runs in a read-only transaction that is rolled back. This reduces the risk but does not replace permissions: for a sensitive database, connect with a user that can only read what it needs.
- In CSV exports, a text cell that a spreadsheet would run as a formula starts with `'`. Other formats keep the exact value.
- The TLS mode **Required** encrypts without validating the certificate, so use **Verified** outside a trusted network. A `tcp://` Docker endpoint is not encrypted.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Using the MCP server outside VS Code

In VS Code, turn on `auraDataDockDb.mcp.enabled` in your user settings to register the server. To use it in other clients, point to the `dist/mcp-server.js` file of the installed extension. Example with Claude Code on Windows, where `0.3.0` is the installed version:

```bash
claude mcp add aura-datadock-db -- node "%USERPROFILE%\.vscode\extensions\lucascodev.aura-datadock-db-0.3.0\dist\mcp-server.js"
```

Available tools:

| Tool | What it does |
| --- | --- |
| `list_databases` | Lists the databases found in containers and whether they can be queried |
| `describe_schema` | Returns the tables, columns and foreign keys of a database |
| `run_query` | Runs one read query at a time and returns the rows as JSON |

The server rejects what it classifies as a write and reads inside a read-only session. Agents see every row they read, and they use the credentials of the container, which are often an administrator. Use it with development data. It only sees databases in Docker containers: saved connections are not available to agents.

## Development

```bash
npm install
npm run watch
```

Then press `F5` in VS Code to open a window with the extension loaded. Other commands:

| Command | Description |
| --- | --- |
| `npm run build` | Builds the extension, the MCP server and the webviews into `dist/` with esbuild |
| `npm run typecheck` | Type-checks the extension and the webviews with TypeScript |
| `npm test` | Runs the tests with Vitest |
| `npm run test:integration` | Starts temporary databases in Docker and tests the adapters against them |
| `npm run package` | Builds the `.vsix` file |

The code organization is explained in [docs/architecture.md](docs/architecture.md) and the contribution guide is in [CONTRIBUTING.md](CONTRIBUTING.md).

## Sponsor

If this extension helps you, you can support its development on [GitHub Sponsors](https://github.com/sponsors/lucascodev).

## License

[MIT](LICENSE). The extension bundles open source packages, with their own licenses, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
