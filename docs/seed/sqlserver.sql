CREATE SCHEMA logistics;

CREATE TABLE logistics.warehouses (
  id INT IDENTITY(1,1) PRIMARY KEY,
  city VARCHAR(80) NOT NULL
);

-- SQL Server refuses ON DELETE SET NULL on a key that points to its own table.
CREATE TABLE customers (
  id INT IDENTITY(1,1) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  referred_by INT NULL REFERENCES customers(id),
  created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE customer_profiles (
  customer_id INT PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
  bio NVARCHAR(MAX),
  preferences NVARCHAR(MAX) NOT NULL DEFAULT '{}'
);

CREATE TABLE orders (
  id INT IDENTITY(1,1) PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(id),
  warehouse_id INT NULL REFERENCES logistics.warehouses(id),
  total DECIMAL(10, 2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE INDEX orders_status_idx ON orders (status);

CREATE TABLE products (
  id INT IDENTITY(1,1) PRIMARY KEY,
  sku VARCHAR(40) NOT NULL UNIQUE,
  title NVARCHAR(200) NOT NULL,
  tags NVARCHAR(200) NOT NULL DEFAULT '',
  image VARBINARY(MAX)
);

CREATE TABLE order_items (
  order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INT NOT NULL REFERENCES products(id),
  quantity INT NOT NULL DEFAULT 1,
  PRIMARY KEY (order_id, product_id)
);

CREATE TABLE audit_log (
  entry NVARCHAR(200) NOT NULL,
  recorded_at DATETIME2(0) NOT NULL DEFAULT '2024-01-02 03:04:05'
);

CREATE VIEW paid_orders AS
  SELECT id, customer_id, total FROM orders WHERE status = 'paid';

INSERT INTO logistics.warehouses (city) VALUES ('Santos'), ('Curitiba');

INSERT INTO customers (name, email, referred_by) VALUES
  ('Ana Souza', 'ana@example.com', NULL),
  ('Bruno Lima', 'bruno@example.com', 1),
  ('Carla Mendes', 'carla@example.com', 1);

INSERT INTO customer_profiles (customer_id, bio) VALUES (1, 'Early adopter');

INSERT INTO orders (customer_id, warehouse_id, total, status) VALUES
  (1, 1, 150.00, 'paid'),
  (1, 2, 89.90, 'pending'),
  (2, 1, 230.50, 'paid'),
  (3, NULL, 45.00, 'canceled');

INSERT INTO products (sku, title, tags, image) VALUES
  ('KB-01', 'Mechanical keyboard', 'peripherals', 0xdeadbeef),
  ('MS-02', 'Wireless mouse', 'peripherals,wireless', NULL);

INSERT INTO order_items (order_id, product_id, quantity) VALUES
  (1, 1, 1),
  (1, 2, 2),
  (3, 1, 3);

INSERT INTO audit_log (entry) VALUES ('seeded');
