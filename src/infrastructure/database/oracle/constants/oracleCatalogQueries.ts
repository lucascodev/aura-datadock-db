// The ALL_* views list what the user may see in a schema; dropped tables in the recycle bin are left out.
export const LIST_ORACLE_TABLES_SQL = `SELECT table_name AS name, 'table' AS kind FROM all_tables WHERE owner = :owner AND dropped = 'NO' AND nested = 'NO' AND secondary = 'N' AND iot_name IS NULL
  UNION ALL SELECT view_name, 'view' FROM all_views WHERE owner = :owner ORDER BY 1`;

export const LIST_ORACLE_COLUMNS_SQL = `SELECT table_name, column_name, data_type, data_length, char_length, char_used, data_precision, data_scale, nullable, data_default, identity_column, virtual_column
  FROM all_tab_cols WHERE owner = :owner AND hidden_column = 'NO' ORDER BY table_name, column_id`;

export const LIST_ORACLE_CONSTRAINTS_SQL = `SELECT c.table_name, c.constraint_name, c.constraint_type, cc.column_name, r.owner AS referenced_owner, r.table_name AS referenced_table, rc.column_name AS referenced_column, c.delete_rule
  FROM all_constraints c
  JOIN all_cons_columns cc ON cc.owner = c.owner AND cc.constraint_name = c.constraint_name
  LEFT JOIN all_constraints r ON r.owner = c.r_owner AND r.constraint_name = c.r_constraint_name
  LEFT JOIN all_cons_columns rc ON rc.owner = r.owner AND rc.constraint_name = r.constraint_name AND rc.position = cc.position
  WHERE c.owner = :owner AND c.constraint_type IN ('P', 'U', 'R') ORDER BY c.table_name, c.constraint_name, cc.position`;

export const LIST_ORACLE_INDEXES_SQL = `SELECT i.table_name, i.index_name, i.uniqueness, ic.column_name
  FROM all_indexes i JOIN all_ind_columns ic ON ic.index_owner = i.owner AND ic.index_name = i.index_name
  WHERE i.table_owner = :owner AND i.index_type <> 'LOB' ORDER BY i.table_name, i.index_name, ic.column_position`;

// Every user created in the database, and the one connected even when Oracle maintains it, as SYSTEM.
export const LIST_ORACLE_SCHEMAS_SQL = "SELECT username FROM all_users WHERE oracle_maintained = 'N' OR username = USER ORDER BY username";
