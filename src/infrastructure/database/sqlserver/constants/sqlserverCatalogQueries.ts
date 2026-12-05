// System databases that only hold server internals: master stays, since logins land there by default.
const HIDDEN_DATABASES = `('model', 'msdb', 'tempdb')`;

const USER_OBJECTS = `
    FROM sys.objects o
    JOIN sys.schemas s ON s.schema_id = o.schema_id
   WHERE s.name = @p1
     AND o.type IN ('U', 'V')
     AND o.is_ms_shipped = 0`;

export const LIST_DATABASES_SQL = `
  SELECT name AS database_name
    FROM sys.databases
   WHERE name NOT IN ${HIDDEN_DATABASES}
     AND state_desc = 'ONLINE'
     AND HAS_DBACCESS(name) = 1
   ORDER BY name`;

export const LIST_NAMESPACES_SQL = `
  SELECT s.name AS schema_name
    FROM sys.schemas s
   WHERE s.name NOT IN ('sys', 'INFORMATION_SCHEMA', 'guest')
     AND s.name NOT LIKE 'db[_]%'
   ORDER BY s.name`;

export const LIST_TABLES_SQL = `
  SELECT o.name AS table_name,
         RTRIM(o.type) AS object_type,
         CASE WHEN o.type = 'V' THEN OBJECT_DEFINITION(o.object_id) END AS view_definition
  ${USER_OBJECTS}
   ORDER BY o.name`;

export const LIST_COLUMNS_SQL = `
  SELECT o.name AS table_name,
         c.name AS column_name,
         TYPE_NAME(c.user_type_id) AS type_name,
         c.max_length,
         c.precision,
         c.scale,
         c.is_nullable,
         OBJECT_DEFINITION(c.default_object_id) AS column_default,
         CAST(ic.seed_value AS NVARCHAR(40)) AS identity_seed,
         CAST(ic.increment_value AS NVARCHAR(40)) AS identity_increment,
         c.is_computed
    FROM sys.columns c
    JOIN sys.objects o ON o.object_id = c.object_id
    JOIN sys.schemas s ON s.schema_id = o.schema_id
    LEFT JOIN sys.identity_columns ic ON ic.object_id = c.object_id AND ic.column_id = c.column_id
   WHERE s.name = @p1
     AND o.type IN ('U', 'V')
     AND o.is_ms_shipped = 0
   ORDER BY o.name, c.column_id`;

export const LIST_FOREIGN_KEYS_SQL = `
  SELECT parent.name AS table_name,
         fk.name AS constraint_name,
         pc.name AS column_name,
         rs.name AS referenced_namespace,
         referenced.name AS referenced_table,
         rc.name AS referenced_column,
         fk.delete_referential_action_desc AS delete_action,
         fk.update_referential_action_desc AS update_action
    FROM sys.foreign_keys fk
    JOIN sys.objects parent ON parent.object_id = fk.parent_object_id
    JOIN sys.schemas s ON s.schema_id = parent.schema_id
    JOIN sys.objects referenced ON referenced.object_id = fk.referenced_object_id
    JOIN sys.schemas rs ON rs.schema_id = referenced.schema_id
    JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id = fk.object_id
    JOIN sys.columns pc ON pc.object_id = fkc.parent_object_id AND pc.column_id = fkc.parent_column_id
    JOIN sys.columns rc ON rc.object_id = fkc.referenced_object_id AND rc.column_id = fkc.referenced_column_id
   WHERE s.name = @p1
   ORDER BY parent.name, fk.name, fkc.constraint_column_id`;

export const LIST_INDEXES_SQL = `
  SELECT o.name AS table_name,
         i.name AS index_name,
         i.is_unique,
         i.is_primary_key,
         c.name AS column_name
    FROM sys.indexes i
    JOIN sys.objects o ON o.object_id = i.object_id
    JOIN sys.schemas s ON s.schema_id = o.schema_id
    JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 0
    JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
   WHERE s.name = @p1
     AND o.type = 'U'
     AND o.is_ms_shipped = 0
     AND i.type > 0
   ORDER BY o.name, i.name, ic.key_ordinal`;
