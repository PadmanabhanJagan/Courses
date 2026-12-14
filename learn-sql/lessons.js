/* Learn SQL: sample data and lessons. The shop data is made up. */
(function (root) {
  const DATA = {
    products: [
      { id: 1, name: 'Lamp', category: 'Lighting', price: 40, rating: 4.6 },
      { id: 2, name: 'Desk', category: 'Furniture', price: 120, rating: 4.8 },
      { id: 3, name: 'Chair', category: 'Furniture', price: 75, rating: 4.1 },
      { id: 4, name: 'Mug', category: 'Kitchen', price: 12, rating: 4.9 },
      { id: 5, name: 'Rug', category: 'Decor', price: 60, rating: 3.9 },
      { id: 6, name: 'Shelf', category: 'Furniture', price: 90, rating: 4.3 },
      { id: 7, name: 'Vase', category: 'Decor', price: 25, rating: null },
      { id: 8, name: 'Kettle', category: 'Kitchen', price: 35, rating: 4.5 }
    ],
    customers: [
      { id: 1, name: 'Asha', city: 'Chennai', referred_by: null },
      { id: 2, name: 'Ben', city: 'London', referred_by: 1 },
      { id: 3, name: 'Chen', city: 'Singapore', referred_by: 1 },
      { id: 4, name: 'Dana', city: 'Chennai', referred_by: 3 },
      { id: 5, name: 'Eli', city: 'London', referred_by: 4 }
    ],
    orders: [
      { id: 1, customer_id: 1, product_id: 2, qty: 1, ordered_on: '2026-11-02' },
      { id: 2, customer_id: 1, product_id: 4, qty: 3, ordered_on: '2026-11-02' },
      { id: 3, customer_id: 2, product_id: 1, qty: 2, ordered_on: '2026-11-05' },
      { id: 4, customer_id: 3, product_id: 6, qty: 1, ordered_on: '2026-11-05' },
      { id: 5, customer_id: 2, product_id: 4, qty: 2, ordered_on: '2026-11-09' },
      { id: 6, customer_id: 4, product_id: 3, qty: 4, ordered_on: '2026-11-09' },
      { id: 7, customer_id: 3, product_id: 8, qty: 1, ordered_on: '2026-11-14' },
      { id: 8, customer_id: 1, product_id: 1, qty: 1, ordered_on: '2026-11-20' },
      { id: 9, customer_id: 4, product_id: 5, qty: 1, ordered_on: '2026-11-20' },
      { id: 10, customer_id: 2, product_id: 2, qty: 1, ordered_on: '2026-12-01' }
    ]
  };
  const SALE = { t: 'products', i: 0, c: 'price', v: 32 };
  const SCHEMA = `CREATE TABLE products (
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0), rating NUMERIC CHECK (rating BETWEEN 0 AND 5));
CREATE TABLE customers (
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, city TEXT,
  referred_by INTEGER REFERENCES customers(id));
CREATE TABLE orders (
  id SERIAL PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  qty INTEGER NOT NULL CHECK (qty > 0), ordered_on DATE NOT NULL);`;
  const CHAPTERS = ['Tables & Queries', 'Functions', 'Joins', 'Aggregation', 'Combining Results', 'Subqueries & CTEs', 'Window Functions', 'Changing Data', 'Designing Tables'];
  const C = [0, 2, 3, 5, 6];
  const L = (c, t, steps) => ({ c, t, steps });
  const LESSONS = [
    /* ===== 1. Tables & Queries ===== */
    L(C[0], 'How apps talk to databases', [
      { t: 'A page with nothing to show', k: 'concept', mode: 'none', b: `<p>You open a shop's product page. The frame is there: the title, a filter chip and empty card slots. But there are no products to put in them.</p><p>The products live in a table, <code>products</code>, inside the database. That's a separate program that may run on another machine entirely. The page can't reach in and grab them. It has to ask.</p>` },
      { t: 'The page sends a query', k: 'query', mode: 'sent', sql: 'SELECT * FROM products;', b: `<p>To get its products, the page sends a query over its connection to the database: <code>SELECT * FROM products</code>. It's plain text, a request for every column (<code>*</code>) of every row.</p><p>The database receives it and reads the table. The rows it reads light up. The page is still waiting, because nothing has come back yet.</p>` },
      { t: 'Rows come back', k: 'result', sql: 'SELECT * FROM products;', b: `<p>The database packs the rows it read into a <b>result set</b> and sends it back. The page turns each row into a card.</p><p>The result is a copy. From now on the page holds its own snapshot of the data.</p>` },
      { t: 'The data changes underneath', k: 'change', mode: 'stale', mut: SALE, sql: 'SELECT * FROM products;', b: `<p>Someone puts the lamp on sale. Its price in the table drops from 40 to 32.</p><p>The page still shows 40. Nothing told it about the change, so its snapshot is now out of date.</p>` },
      { t: 'Refresh asks again', k: 'query', mut: SALE, sql: 'SELECT * FROM products;', b: `<p>Refreshing simply sends the same query again. The database reads the table as it is now, so the new result carries the sale price.</p><p>That's the whole loop: ask, receive, display, and ask again when you need fresh data. Try editing the SQL below and pressing <b>Run</b>.</p>` }
    ]),
    L(C[0], 'Tables, rows & columns', [
      { t: 'A table is a grid', k: 'concept', sql: 'SELECT * FROM products;', b: `<p>Every table has named <b>columns</b>, each holding one kind of value: <code>id</code>, <code>name</code>, <code>category</code>, <code>price</code> and <code>rating</code>.</p><p>Each <b>row</b> is one thing, in this case one product.</p>` },
      { t: 'Pick only the columns you need', k: 'query', sql: 'SELECT name, price FROM products;', b: `<p>Replace <code>*</code> with a comma-separated list of columns. You still get every row, but only the columns you asked for, in the order you listed them.</p><p>Apps do this to send less data over the wire. The chosen columns are underlined in the table.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return each product\'s <b>name</b> and <b>category</b>.', start: 'SELECT \nFROM products;', sol: 'SELECT name, category FROM products', hint: 'List the two columns after SELECT, separated by a comma.' }
    ]),
    L(C[0], 'Expressions & aliases', [
      { t: 'Columns can be calculated', k: 'concept', sql: 'SELECT name, price * 1.2 FROM products;', b: `<p>A select list can hold expressions, not only column names. <code>price * 1.2</code> is worked out for each row.</p><p>The table itself doesn't change. Only the result does.</p>` },
      { t: 'Name it with AS', k: 'query', sql: 'SELECT name, price * 1.2 AS with_tax\nFROM products;', b: `<p>Calculated columns get an awkward default name. <code>AS</code> gives the result column a label your app can rely on.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return each product\'s name and its price in cents, in a column called <b>cents</b>.', start: 'SELECT name, \nFROM products;', sol: 'SELECT name, price * 100 AS cents FROM products', hint: 'Multiply price by 100, then add AS cents.' }
    ]),
    L(C[0], 'Filtering with WHERE', [
      { t: 'Keep only matching rows', k: 'concept', sql: "SELECT * FROM products\nWHERE category = 'Furniture';", b: `<p><code>WHERE</code> tests every row against a condition and keeps only the rows where it's true. Text values go in single quotes.</p><p>Watch the table: the highlighted rows passed the test.</p>` },
      { t: 'Compare numbers', k: 'query', sql: 'SELECT name, price FROM products\nWHERE price < 50;', b: `<p>Use <code>=</code>, <code>&lt;&gt;</code> (not equal), <code>&lt;</code>, <code>&gt;</code>, <code>&lt;=</code> and <code>&gt;=</code>. Numbers need no quotes.</p>` },
      { t: 'Combine with AND / OR', k: 'query', sql: "SELECT name, category, price FROM products\nWHERE category = 'Furniture' AND price < 100;", b: `<p><code>AND</code> needs both conditions to be true. <code>OR</code> needs at least one.</p><p>When you mix them, add parentheses so the meaning is clear.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Find every product in the <b>Kitchen</b> category, or that costs more than <b>100</b>. Return all columns.', start: 'SELECT * FROM products\nWHERE ', sol: "SELECT * FROM products WHERE category = 'Kitchen' OR price > 100", hint: 'Two conditions joined with OR. Kitchen needs quotes, 100 doesn\'t.' }
    ]),
    L(C[0], 'ORDER BY & LIMIT', [
      { t: 'Sort the result', k: 'concept', sql: 'SELECT name, price FROM products\nORDER BY price;', b: `<p>Without <code>ORDER BY</code>, a database may return rows in whatever order is convenient for it. <code>ORDER BY price</code> sorts from lowest to highest.</p>` },
      { t: 'Flip it with DESC', k: 'query', sql: 'SELECT name, rating FROM products\nORDER BY rating DESC;', b: `<p>Add <code>DESC</code> to put the highest first.</p><p>Notice where the missing rating lands: PostgreSQL treats NULL as larger than any value, so it comes first when sorting descending.</p>` },
      { t: 'Take the top few', k: 'query', sql: 'SELECT name, price FROM products\nORDER BY price DESC\nLIMIT 3;', b: `<p><code>LIMIT</code> stops the result after a number of rows. Together with ORDER BY, it answers "top 3" questions.</p>` },
      { t: 'Pages with OFFSET', k: 'query', sql: 'SELECT name, price FROM products\nORDER BY price\nLIMIT 3 OFFSET 3;', b: `<p><code>OFFSET</code> skips a number of rows before LIMIT starts counting. With 3 per page, page 2 is <code>LIMIT 3 OFFSET 3</code>, page 3 is <code>OFFSET 6</code>.</p><p>Always pair it with ORDER BY, or the pages can shuffle between requests.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return the <b>name</b> and <b>price</b> of the <b>2 cheapest</b> products, cheapest first.', start: 'SELECT name, price FROM products\n', sol: 'SELECT name, price FROM products ORDER BY price LIMIT 2', hint: 'Sort by price, then LIMIT.' }
    ]),
    L(C[0], 'DISTINCT', [
      { t: 'Repeated values', k: 'concept', sql: 'SELECT category FROM products;', b: `<p>Several products share a category, so this list has repeats.</p>` },
      { t: 'Remove duplicates', k: 'query', sql: 'SELECT DISTINCT category FROM products;', b: `<p><code>DISTINCT</code> keeps one copy of each different row in the result. It runs after SELECT has built the rows.</p>` },
      { t: 'Your turn', k: 'try', goal: 'List each different category <b>once</b>, in alphabetical order.', start: 'SELECT \nFROM products;', sol: 'SELECT DISTINCT category FROM products ORDER BY category', hint: 'DISTINCT category, then ORDER BY category.' }
    ]),
    L(C[0], 'Working with NULL', [
      { t: 'A missing value', k: 'concept', sql: 'SELECT name, rating FROM products;', b: `<p>Nobody has rated the vase yet, so its <code>rating</code> is <code>NULL</code>. That doesn't mean zero. It means "unknown".</p>` },
      { t: '= NULL finds nothing', k: 'query', sql: 'SELECT * FROM products\nWHERE rating = NULL;', b: `<p>Comparing anything with NULL gives "unknown", never true. So this returns no rows, not even the vase.</p>` },
      { t: 'Use IS NULL', k: 'query', sql: 'SELECT * FROM products\nWHERE rating IS NULL;', b: `<p><code>IS NULL</code> and <code>IS NOT NULL</code> are the right way to test for missing values.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return the name and rating of every product that <b>has</b> a rating.', start: 'SELECT name, rating FROM products\nWHERE ', sol: 'SELECT name, rating FROM products WHERE rating IS NOT NULL', hint: 'IS NOT NULL.' }
    ]),
    L(C[0], 'LIKE & IN', [
      { t: 'Match text patterns', k: 'concept', sql: "SELECT name FROM products\nWHERE name LIKE 'S%';", b: `<p>In a <code>LIKE</code> pattern, <code>%</code> stands for any run of characters and <code>_</code> for exactly one. <code>'S%'</code> means "starts with S".</p>` },
      { t: 'Match one of several values', k: 'query', sql: "SELECT name, category FROM products\nWHERE category IN ('Decor', 'Lighting');", b: `<p><code>IN (…)</code> is a tidy way to write several <code>=</code> tests joined by OR.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Find the products whose name <b>ends in "e"</b>. Return all columns.', start: 'SELECT * FROM products\nWHERE ', sol: "SELECT * FROM products WHERE name LIKE '%e'", hint: "Put % in front: '%e'." }
    ]),
    L(C[0], 'CASE: labels by rule', [
      { t: 'If this, then that', k: 'concept', sql: "SELECT name, price,\n  CASE WHEN price >= 80 THEN 'premium'\n       WHEN price >= 30 THEN 'standard'\n       ELSE 'budget'\n  END AS tier\nFROM products;", b: `<p><code>CASE</code> checks each <code>WHEN</code> from top to bottom and returns the <code>THEN</code> value of the first one that's true.</p><p><code>ELSE</code> catches everything else. Leave it out and those rows get NULL.</p>` },
      { t: 'CASE handles NULL too', k: 'query', sql: "SELECT name,\n  CASE WHEN rating IS NULL THEN 'not rated yet'\n       ELSE 'rated'\n  END AS status\nFROM products;", b: `<p>A WHEN can hold any condition, including <code>IS NULL</code>. This is a common way to turn missing values into friendly text for an app.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return each product\'s name and a column called <b>size</b>: \'big\' when the price is over 50, otherwise \'small\'.', start: 'SELECT name,\n  \nFROM products;', sol: "SELECT name, CASE WHEN price > 50 THEN 'big' ELSE 'small' END AS size FROM products", hint: "CASE WHEN price > 50 THEN 'big' ELSE 'small' END AS size" }
    ]),

    /* ===== 2. Joins ===== */
    L(C[1], 'Why data is split into tables', [
      { t: 'Orders point to other rows', k: 'concept', sql: 'SELECT * FROM orders;', b: `<p>An order doesn't copy the customer's name or the product's price. It stores <code>customer_id</code> and <code>product_id</code>: numbers that point at a row in another table.</p><p>Columns like these are called <b>foreign keys</b>. The <code>id</code> they point to is the other table's <b>primary key</b>.</p>` },
      { t: 'Each fact lives once', k: 'concept', sql: 'SELECT * FROM customers;', b: `<p>Each customer is stored once. If Asha moves city, one row changes, and all her orders still point to her.</p><p>Copying her city into every order would mean updating many rows, and missing one would leave the data disagreeing with itself.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Which customer placed order <b>6</b>? Return the <b>customer_id</b> of that order.', start: 'SELECT \nFROM orders\nWHERE ', sol: 'SELECT customer_id FROM orders WHERE id = 6', hint: 'SELECT customer_id … WHERE id = 6' }
    ]),
    L(C[1], 'INNER JOIN', [
      { t: 'Put two tables side by side', k: 'concept', sql: 'SELECT orders.id, customers.name, orders.qty\nFROM orders\nJOIN customers ON orders.customer_id = customers.id;', b: `<p><code>JOIN</code> pairs rows from two tables. <code>ON</code> says which pairs belong together: here, an order goes with the customer whose <code>id</code> matches its <code>customer_id</code>.</p><p>Rows used in the result light up in both tables.</p>` },
      { t: 'Say which table you mean', k: 'query', sql: 'SELECT orders.id, products.name, products.price\nFROM orders\nJOIN products ON orders.product_id = products.id;', b: `<p>Both tables have an <code>id</code> column, so a bare <code>id</code> would be ambiguous. Prefix it with the table name: <code>orders.id</code>.</p><p>Try deleting a prefix and running it to see the error.</p>` },
      { t: 'Calculate across tables', k: 'query', sql: 'SELECT products.name, orders.qty,\n       products.price * orders.qty AS total\nFROM orders\nJOIN products ON orders.product_id = products.id;', b: `<p>Once joined, columns from both tables can be used together in expressions, WHERE and ORDER BY, as if they were one wide table.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return each order\'s <b>id</b> and the <b>city</b> of the customer who placed it.', start: 'SELECT \nFROM orders\nJOIN customers ON ', sol: 'SELECT orders.id, customers.city FROM orders JOIN customers ON orders.customer_id = customers.id', hint: 'ON orders.customer_id = customers.id' }
    ]),
    L(C[1], 'Table aliases', [
      { t: 'Short names for tables', k: 'concept', sql: 'SELECT o.id, c.name, o.ordered_on\nFROM orders o\nJOIN customers c ON o.customer_id = c.id;', b: `<p>Writing <code>orders o</code> gives the table a short alias for the rest of the query. It saves typing and keeps long joins readable.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Using aliases, return the <b>product name</b> and <b>qty</b> of every order for more than one item.', start: 'SELECT \nFROM orders o\nJOIN products p ON ', sol: 'SELECT p.name, o.qty FROM orders o JOIN products p ON o.product_id = p.id WHERE o.qty > 1', hint: 'Join on o.product_id = p.id, then WHERE o.qty > 1.' }
    ]),
    L(C[1], 'LEFT JOIN', [
      { t: 'INNER JOIN drops lonely rows', k: 'concept', sql: 'SELECT c.name, o.id AS order_id\nFROM customers c\nJOIN orders o ON o.customer_id = c.id;', b: `<p>An inner join only keeps pairs that match. Eli has never ordered anything, so Eli doesn't appear at all.</p>` },
      { t: 'Keep every row on the left', k: 'query', sql: 'SELECT c.name, o.id AS order_id\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id;', b: `<p><code>LEFT JOIN</code> keeps every row from the left table. When there's no match, the right side's columns are filled with NULL.</p>` },
      { t: 'Your turn', k: 'try', goal: 'List every product\'s <b>name</b> with the <b>id</b> of each of its orders, keeping products that were never ordered.', start: 'SELECT p.name, o.id\nFROM products p\n', sol: 'SELECT p.name, o.id FROM products p LEFT JOIN orders o ON o.product_id = p.id', hint: 'LEFT JOIN orders o ON o.product_id = p.id' }
    ]),
    L(C[1], 'Finding what\'s missing', [
      { t: 'LEFT JOIN plus IS NULL', k: 'concept', sql: 'SELECT c.name\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.id IS NULL;', b: `<p>After a LEFT JOIN, rows without a match have NULL on the right side. Keeping only those rows answers "who has no orders?"</p>` },
      { t: 'Your turn', k: 'try', goal: 'Find the <b>names</b> of products that have <b>never been ordered</b>.', start: 'SELECT p.name\nFROM products p\n', sol: 'SELECT p.name FROM products p LEFT JOIN orders o ON o.product_id = p.id WHERE o.id IS NULL', hint: 'LEFT JOIN orders, then WHERE o.id IS NULL.' }
    ]),
    L(C[1], 'Joining three tables', [
      { t: 'Chain the joins', k: 'concept', sql: 'SELECT c.name AS customer, p.name AS product, o.qty\nFROM orders o\nJOIN customers c ON o.customer_id = c.id\nJOIN products p ON o.product_id = p.id;', b: `<p>Each extra <code>JOIN</code> adds another table to the growing row. The orders table sits in the middle, linking customers to products.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return the <b>customer name</b> and <b>product name</b> for every order placed by a customer in <b>Chennai</b>.', start: 'SELECT c.name, p.name\nFROM orders o\n', sol: "SELECT c.name, p.name FROM orders o JOIN customers c ON o.customer_id = c.id JOIN products p ON o.product_id = p.id WHERE c.city = 'Chennai'", hint: "Join customers and products, then WHERE c.city = 'Chennai'." }
    ]),

    /* ===== 3. Aggregation ===== */
    L(C[2], 'COUNT, SUM & AVG', [
      { t: 'Squash rows into one value', k: 'concept', sql: 'SELECT COUNT(*) FROM products;', b: `<p>Aggregate functions read many rows and return a single value. <code>COUNT(*)</code> counts rows.</p><p>Every row lights up, because every row was read to produce that one number.</p>` },
      { t: 'Add, average, find extremes', k: 'query', sql: 'SELECT SUM(price) AS total,\n       AVG(price) AS average,\n       MAX(price) AS highest\nFROM products;', b: `<p><code>SUM</code>, <code>AVG</code>, <code>MIN</code> and <code>MAX</code> work the same way. You can use several in one query.</p>` },
      { t: 'Aggregates skip NULL', k: 'query', sql: 'SELECT COUNT(*) AS products,\n       COUNT(rating) AS rated\nFROM products;', b: `<p><code>COUNT(column)</code> counts only non-NULL values, so the two counts differ here. AVG and SUM skip NULLs too.</p>` },
      { t: 'Your turn', k: 'try', goal: 'What is the <b>average price</b> of products in the <b>Furniture</b> category? Return one value.', start: 'SELECT \nFROM products\nWHERE ', sol: "SELECT AVG(price) FROM products WHERE category = 'Furniture'", hint: 'AVG(price), with a WHERE on category.' }
    ]),
    L(C[2], 'GROUP BY', [
      { t: 'One row per group', k: 'concept', sql: 'SELECT category, COUNT(*) AS items\nFROM products\nGROUP BY category;', b: `<p><code>GROUP BY</code> sorts the rows into piles by a column's value, then runs the aggregate once per pile.</p>` },
      { t: 'Grouped or aggregated', k: 'change', sql: 'SELECT category, name\nFROM products\nGROUP BY category;', b: `<p>This one fails, on purpose. A category holds several names, so which one should the database show?</p><p>Every column you select must either be in GROUP BY or be inside an aggregate like <code>COUNT()</code>.</p>` },
      { t: 'Sort the groups', k: 'query', sql: 'SELECT category, AVG(price) AS avg_price\nFROM products\nGROUP BY category\nORDER BY avg_price DESC;', b: `<p>ORDER BY runs after grouping, so it can sort by an aggregate's alias.</p>` },
      { t: 'Your turn', k: 'try', goal: 'For each category, return the category and its <b>highest</b> price.', start: 'SELECT category, \nFROM products\n', sol: 'SELECT category, MAX(price) FROM products GROUP BY category', hint: 'MAX(price), then GROUP BY category.' }
    ]),
    L(C[2], 'Filtering groups with HAVING', [
      { t: 'WHERE can\'t see groups', k: 'concept', sql: 'SELECT category, COUNT(*) AS items\nFROM products\nGROUP BY category\nHAVING COUNT(*) > 1;', b: `<p><code>WHERE</code> runs before grouping and looks at single rows. <code>HAVING</code> runs after, on whole groups, so it can test aggregates.</p>` },
      { t: 'The order SQL really runs in', k: 'concept', sql: 'SELECT category, SUM(price) AS total\nFROM products\nWHERE price > 20\nGROUP BY category\nHAVING SUM(price) > 50\nORDER BY total DESC\nLIMIT 2;', b: `<p>You write SELECT first, but the database runs it much later. The chips under the editor show the real order: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.</p><p>That's why WHERE can't use an alias from SELECT, but ORDER BY can.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return each category whose <b>total price is over 100</b>, together with that total.', start: 'SELECT category, SUM(price)\nFROM products\n', sol: 'SELECT category, SUM(price) FROM products GROUP BY category HAVING SUM(price) > 100', hint: 'GROUP BY category, then HAVING SUM(price) > 100.' }
    ]),
    L(C[2], 'Aggregating joined data', [
      { t: 'Join first, then group', k: 'concept', sql: 'SELECT c.name, SUM(o.qty) AS items\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\nGROUP BY c.name;', b: `<p>The join builds one wide row per order. GROUP BY then folds those rows into one per customer.</p>` },
      { t: 'Revenue per category', k: 'query', sql: 'SELECT p.category, SUM(p.price * o.qty) AS revenue\nFROM orders o\nJOIN products p ON o.product_id = p.id\nGROUP BY p.category\nORDER BY revenue DESC;', b: `<p>Aggregates can hold expressions. <code>price * qty</code> is worked out per order, then summed per category.</p>` },
      { t: 'Your turn', k: 'try', goal: 'For each customer, return their <b>name</b> and <b>how many orders</b> they placed, <b>including customers with zero orders</b>.', start: 'SELECT c.name, \nFROM customers c\n', sol: 'SELECT c.name, COUNT(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.name', hint: 'LEFT JOIN, then COUNT(o.id): it skips the NULL from customers without orders.' }
    ]),

    /* ===== 4. Subqueries & CTEs ===== */
    L(C[3], 'Subqueries in WHERE', [
      { t: 'A query inside a query', k: 'concept', sql: 'SELECT name, price FROM products\nWHERE price > (SELECT AVG(price) FROM products);', b: `<p>The part in parentheses is a <b>subquery</b>. It runs first and turns into a single value, the average price, which the outer query then compares against.</p>` },
      { t: 'IN with a subquery', k: 'query', sql: 'SELECT name FROM customers\nWHERE id IN (SELECT customer_id FROM orders WHERE qty >= 2);', b: `<p>A subquery that returns one column of many rows can feed <code>IN</code>. Here it lists the customers who bought two or more of something.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return the <b>name</b> of the most expensive product, using a subquery with <b>MAX</b>.', start: 'SELECT name FROM products\nWHERE price = ', sol: 'SELECT name FROM products WHERE price = (SELECT MAX(price) FROM products)', hint: 'WHERE price = (SELECT MAX(price) FROM products)' }
    ]),
    L(C[3], 'Subqueries in FROM', [
      { t: 'Query a result like a table', k: 'concept', sql: 'SELECT category, avg_price\nFROM (SELECT category, AVG(price) AS avg_price\n      FROM products GROUP BY category) AS t\nWHERE avg_price > 50;', b: `<p>A subquery in FROM produces a temporary table. Give it an alias, then filter or join it like any other table.</p><p>Here WHERE can use <code>avg_price</code>, because by now it's a real column of <code>t</code>.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Using a subquery in FROM that counts orders per <b>customer_id</b> (call the count <b>n</b>), return the customer_ids with <b>more than 2</b> orders.', start: 'SELECT customer_id\nFROM ( ) AS t\nWHERE ', sol: 'SELECT customer_id FROM (SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id) AS t WHERE n > 2', hint: '(SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id)' }
    ]),
    L(C[3], 'WITH: common table expressions', [
      { t: 'Name a step', k: 'concept', sql: 'WITH totals AS (\n  SELECT customer_id, SUM(qty) AS items\n  FROM orders GROUP BY customer_id\n)\nSELECT * FROM totals ORDER BY items DESC;', b: `<p><code>WITH name AS (…)</code> defines a named result, a <b>CTE</b>, that the main query can read like a table. It's the same idea as a subquery in FROM, but placed up front with a name.</p>` },
      { t: 'Build on it', k: 'query', sql: 'WITH totals AS (\n  SELECT customer_id, SUM(qty) AS items\n  FROM orders GROUP BY customer_id\n)\nSELECT c.name, t.items\nFROM totals t\nJOIN customers c ON c.id = t.customer_id;', b: `<p>CTEs make long queries read top to bottom, one step at a time. You can join them, filter them, and define several separated by commas.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Write a CTE called <b>cheap</b> holding the products under <b>40</b>, then select the <b>name</b> from it.', start: 'WITH cheap AS (\n  \n)\nSELECT ', sol: 'WITH cheap AS (SELECT * FROM products WHERE price < 40) SELECT name FROM cheap', hint: 'WITH cheap AS (SELECT * FROM products WHERE price < 40) SELECT name FROM cheap' }
    ]),
    L(C[3], 'Correlated subqueries & EXISTS', [
      { t: 'A subquery per row', k: 'concept', sql: 'SELECT name, category, price\nFROM products p\nWHERE price = (SELECT MAX(price) FROM products\n               WHERE category = p.category);', b: `<p>This subquery mentions <code>p.category</code> from the outer query, so it runs again for every outer row. Each product is compared with the top price <i>in its own category</i>.</p>` },
      { t: 'Does a match exist?', k: 'query', sql: 'SELECT name FROM customers c\nWHERE EXISTS (SELECT 1 FROM orders o\n              WHERE o.customer_id = c.id);', b: `<p><code>EXISTS</code> is true if the subquery returns at least one row. What it selects doesn't matter, so <code>SELECT 1</code> is common.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Using <b>NOT EXISTS</b>, find the names of customers who have <b>never</b> placed an order.', start: 'SELECT name FROM customers c\nWHERE ', sol: 'SELECT name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)', hint: 'NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)' }
    ]),

    /* ===== 5. Window Functions ===== */
    L(C[4], 'OVER(): totals that keep rows', [
      { t: 'An aggregate without collapsing', k: 'concept', sql: 'SELECT name, price,\n       AVG(price) OVER () AS avg_all\nFROM products;', b: `<p>Add <code>OVER ()</code> to an aggregate and it becomes a <b>window function</b>. It still looks at many rows, but every row stays in the result, each with the answer beside it.</p>` },
      { t: 'Compare each row to the whole', k: 'query', sql: 'SELECT name, price,\n       price - AVG(price) OVER () AS diff\nFROM products;', b: `<p>Because the rows stay, you can do maths with the window value: here, how far each price is from the average.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return each product\'s <b>name</b>, <b>price</b>, and the <b>sum of all prices</b> in a column called <b>total</b>, keeping every row.', start: 'SELECT name, price,\n       \nFROM products;', sol: 'SELECT name, price, SUM(price) OVER () AS total FROM products', hint: 'SUM(price) OVER () AS total' }
    ]),
    L(C[4], 'PARTITION BY', [
      { t: 'A window per group', k: 'concept', sql: 'SELECT name, category, price,\n       AVG(price) OVER (PARTITION BY category) AS cat_avg\nFROM products;', b: `<p><code>PARTITION BY</code> splits the rows into groups, like GROUP BY, but without folding them. Each row gets the value for its own group.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return each product\'s <b>name</b>, <b>category</b>, and the <b>number of products in its category</b>.', start: 'SELECT name, category,\n       \nFROM products;', sol: 'SELECT name, category, COUNT(*) OVER (PARTITION BY category) FROM products', hint: 'COUNT(*) OVER (PARTITION BY category)' }
    ]),
    L(C[4], 'ROW_NUMBER, RANK & DENSE_RANK', [
      { t: 'Number the rows', k: 'concept', sql: 'SELECT name, price,\n       ROW_NUMBER() OVER (ORDER BY price DESC) AS n\nFROM products;', b: `<p><code>ROW_NUMBER()</code> counts 1, 2, 3… in the order given inside OVER. That order is separate from the query's own ORDER BY.</p>` },
      { t: 'Ties: RANK vs DENSE_RANK', k: 'query', sql: 'SELECT name, category,\n       RANK() OVER (ORDER BY category) AS rnk,\n       DENSE_RANK() OVER (ORDER BY category) AS dense\nFROM products;', b: `<p>Rows that tie share a rank. <code>RANK</code> then skips numbers (1, 1, 3…). <code>DENSE_RANK</code> doesn't (1, 1, 2…). ROW_NUMBER never ties.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Number the products <b>within each category</b> from most to least expensive, in a column called <b>pos</b>. Also return name and category.', start: 'SELECT name, category,\n       \nFROM products;', sol: 'SELECT name, category, ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC) AS pos FROM products', hint: 'ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC) AS pos' }
    ]),
    L(C[4], 'Top N per group', [
      { t: 'Rank, then filter', k: 'concept', sql: 'WITH ranked AS (\n  SELECT name, category, price,\n    ROW_NUMBER() OVER (PARTITION BY category\n                       ORDER BY price DESC) AS pos\n  FROM products\n)\nSELECT name, category, price\nFROM ranked WHERE pos = 1;', b: `<p>Window functions run after WHERE, so you can't filter on them directly. Compute the rank in a CTE, then filter the CTE: this returns the priciest product in each category.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return the <b>cheapest</b> product in each category (<b>name</b> and <b>category</b>).', start: 'WITH r AS (\n  \n)\nSELECT name, category FROM r WHERE ', sol: 'WITH r AS (SELECT name, category, ROW_NUMBER() OVER (PARTITION BY category ORDER BY price) AS pos FROM products) SELECT name, category FROM r WHERE pos = 1', hint: 'Same pattern, but ORDER BY price (ascending).' }
    ]),
    L(C[4], 'Running totals', [
      { t: 'A window that grows', k: 'concept', sql: 'SELECT id, ordered_on, qty,\n       SUM(qty) OVER (ORDER BY id) AS running\nFROM orders;', b: `<p>With <code>ORDER BY</code> inside OVER, an aggregate only looks at rows up to the current one. SUM becomes a running total.</p>` },
      { t: 'Your turn', k: 'try', goal: 'For each order, return its <b>id</b>, <b>customer_id</b>, and a running total of <b>qty per customer</b> (in order of id), called <b>running</b>.', start: 'SELECT id, customer_id,\n       \nFROM orders;', sol: 'SELECT id, customer_id, SUM(qty) OVER (PARTITION BY customer_id ORDER BY id) AS running FROM orders', hint: 'SUM(qty) OVER (PARTITION BY customer_id ORDER BY id)' }
    ]),
    L(C[4], 'LAG & LEAD', [
      { t: 'Look at the previous row', k: 'concept', sql: 'SELECT id, qty,\n       LAG(qty) OVER (ORDER BY id) AS prev_qty,\n       qty - LAG(qty) OVER (ORDER BY id) AS change\nFROM orders;', b: `<p><code>LAG(col)</code> reads a value from the previous row in the window's order. The first row has no previous row, so it gets NULL. <code>LEAD</code> looks ahead instead.</p>` },
      { t: 'Your turn', k: 'try', goal: 'For each order, return its <b>id</b>, its <b>ordered_on</b> date, and the date of the <b>next</b> order (by id), called <b>next_date</b>.', start: 'SELECT id, ordered_on,\n       \nFROM orders;', sol: 'SELECT id, ordered_on, LEAD(ordered_on) OVER (ORDER BY id) AS next_date FROM orders', hint: 'LEAD(ordered_on) OVER (ORDER BY id) AS next_date' }
    ]),
    /* ===== 2. Functions ===== */
    L(1, 'Text functions', [
      { t: 'Change case, count letters', k: 'concept', sql: 'SELECT name,\n       UPPER(name) AS shout,\n       LOWER(category) AS cat,\n       LENGTH(name) AS letters\nFROM products;', b: `<p>Functions take a value and give back a new one, row by row. <code>UPPER</code> and <code>LOWER</code> change the case. <code>LENGTH</code> counts the characters.</p><p>The table is untouched: only the result changes.</p>` },
      { t: 'Glue text together with ||', k: 'query', sql: "SELECT name || ' (' || category || ')' AS label\nFROM products;", b: `<p><code>||</code> joins pieces of text into one. Numbers are turned into text on the way.</p><p>If any piece is NULL, the whole result is NULL. <code>CONCAT(a, b, …)</code> does the same job but skips NULLs.</p>` },
      { t: 'Cut and replace', k: 'query', sql: "SELECT name,\n       SUBSTRING(name, 1, 3) AS short,\n       REPLACE(category, 'Furniture', 'Furn.') AS cat\nFROM products;", b: `<p><code>SUBSTRING(text, start, length)</code> cuts out a piece. Positions count from 1. <code>REPLACE(text, find, with)</code> swaps every match.</p><p><code>TRIM</code> removes spaces at the ends, and <code>STRPOS(text, part)</code> finds where something appears.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return each customer\'s <b>name</b> and a column called <b>tag</b>: the first 3 letters of their city in capitals (Chennai becomes CHE).', start: 'SELECT name,\n       \nFROM customers;', sol: 'SELECT name, UPPER(SUBSTRING(city, 1, 3)) AS tag FROM customers', hint: 'Put SUBSTRING inside UPPER: UPPER(SUBSTRING(city, 1, 3)) AS tag' }
    ]),
    L(1, 'COALESCE & NULLIF', [
      { t: 'Fill in missing values', k: 'concept', sql: 'SELECT name,\n       COALESCE(rating, 0) AS rating\nFROM products;', b: `<p><code>COALESCE(a, b, …)</code> returns the first value that isn't NULL. Here the vase's missing rating shows as 0.</p><p>Choose the fallback with care: 0 says "rated zero", which isn't the same as "not rated".</p>` },
      { t: 'A friendlier fallback', k: 'query', sql: "SELECT name,\n       COALESCE(CAST(rating AS TEXT), 'not rated') AS rating\nFROM products;", b: `<p>Every value in a column must share one type, so a number column can't hold the text 'not rated'. Turn the number into text first with <code>CAST</code>, then fall back to the text.</p>` },
      { t: 'Turn a value into NULL', k: 'query', sql: "SELECT name,\n       NULLIF(category, 'Decor') AS category\nFROM products;", b: `<p><code>NULLIF(a, b)</code> is the opposite: it gives NULL when a equals b, and a otherwise.</p><p>A common use is avoiding division by zero: <code>total / NULLIF(count, 0)</code> gives NULL instead of an error.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return each customer\'s <b>name</b> and the id of who referred them, in a column called <b>referrer</b>, showing <b>0</b> when nobody did.', start: 'SELECT name,\n       \nFROM customers;', sol: 'SELECT name, COALESCE(referred_by, 0) AS referrer FROM customers', hint: 'COALESCE(referred_by, 0) AS referrer' }
    ]),
    L(1, 'Numbers, rounding & CAST', [
      { t: 'Whole-number division', k: 'concept', sql: 'SELECT 7 / 2 AS whole,\n       7 / 2.0 AS exact,\n       7 % 2 AS remainder;', b: `<p>In PostgreSQL, dividing one whole number by another gives a whole number: the fraction is thrown away, so 7 / 2 is 3. Make either side a decimal to keep it.</p><p><code>%</code> gives the remainder. A SELECT doesn't need a FROM when it only works out values.</p>` },
      { t: 'ROUND, CEIL and FLOOR', k: 'query', sql: 'SELECT name,\n       price * 1.18 AS raw,\n       ROUND(price * 1.18, 2) AS with_tax,\n       CEIL(price * 1.18) AS up,\n       FLOOR(price * 1.18) AS down\nFROM products;', b: `<p><code>ROUND(x, 2)</code> keeps two decimal places. <code>CEIL</code> always rounds up to a whole number, <code>FLOOR</code> always down.</p>` },
      { t: 'Change a type with CAST', k: 'query', sql: "SELECT name,\n       CAST(price AS TEXT) || ' USD' AS label,\n       rating::INTEGER AS stars\nFROM products;", b: `<p><code>CAST(value AS type)</code> converts a value. PostgreSQL also has a short form, <code>value::type</code>.</p><p>Casting 4.6 to INTEGER rounds it to 5. Text that doesn't look like a number can't be cast to one: that's an error.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return each product\'s <b>name</b> and its price split into <b>3 equal payments</b>, rounded to 2 decimal places, in a column called <b>instalment</b>.', start: 'SELECT name,\n       \nFROM products;', sol: 'SELECT name, ROUND(price / 3.0, 2) AS instalment FROM products', hint: 'price / 3 throws the fraction away. Divide by 3.0, then ROUND(…, 2).' }
    ]),
    L(1, 'Working with dates', [
      { t: 'Dates compare like numbers', k: 'concept', sql: "SELECT id, ordered_on\nFROM orders\nWHERE ordered_on >= '2026-11-10';", b: `<p><code>ordered_on</code> is a DATE column. Write dates as <code>'YYYY-MM-DD'</code>. Later dates count as bigger, so &gt;=, &lt; and BETWEEN work as you'd expect.</p>` },
      { t: 'Pull out parts', k: 'query', sql: 'SELECT id, ordered_on,\n       EXTRACT(MONTH FROM ordered_on) AS month,\n       EXTRACT(DOW FROM ordered_on) AS weekday\nFROM orders;', b: `<p><code>EXTRACT(part FROM date)</code> gives a number: YEAR, MONTH, DAY, QUARTER, or DOW (day of week, where 0 is Sunday).</p><p>Grouping by EXTRACT(MONTH …) is how monthly reports are made.</p>` },
      { t: 'Date arithmetic', k: 'query', sql: "SELECT id, ordered_on,\n       ordered_on + 7 AS deliver_by,\n       DATE '2026-12-31' - ordered_on AS days_left\nFROM orders;", b: `<p>Adding a number to a date moves it by that many days. Subtracting one date from another gives the number of days between them.</p><p><code>DATE '…'</code> marks a text value as a date, and <code>CURRENT_DATE</code> is today.</p>` },
      { t: 'Your turn', k: 'try', goal: 'How many orders were placed in <b>November</b>? Return a single count.', start: 'SELECT COUNT(*)\nFROM orders\nWHERE ', sol: 'SELECT COUNT(*) FROM orders WHERE EXTRACT(MONTH FROM ordered_on) = 11', hint: 'WHERE EXTRACT(MONTH FROM ordered_on) = 11' }
    ]),

    /* ===== Joins: self join ===== */
    L(2, 'Self joins', [
      { t: 'A table that points to itself', k: 'concept', sql: 'SELECT * FROM customers;', b: `<p><code>referred_by</code> holds the id of the customer who recommended the shop. It's a foreign key that points back into the same table.</p>` },
      { t: 'Join a table to itself', k: 'query', sql: 'SELECT c.name, r.name AS referred_by\nFROM customers c\nJOIN customers r ON c.referred_by = r.id;', b: `<p>Give the same table two aliases and the database treats it as two tables: <code>c</code> for the customer, <code>r</code> for the referrer.</p><p>Asha isn't listed: nobody referred her, and an inner join drops rows without a match.</p>` },
      { t: 'Your turn', k: 'try', goal: 'List every customer\'s <b>name</b> with their referrer\'s name in a column called <b>referrer</b>, <b>keeping</b> customers nobody referred.', start: 'SELECT c.name, \nFROM customers c\n', sol: 'SELECT c.name, r.name AS referrer FROM customers c LEFT JOIN customers r ON c.referred_by = r.id', hint: 'LEFT JOIN customers r ON c.referred_by = r.id' }
    ]),

    /* ===== 5. Combining Results ===== */
    L(4, 'UNION & UNION ALL', [
      { t: 'Stack two results', k: 'concept', sql: 'SELECT name FROM customers\nUNION\nSELECT name FROM products;', b: `<p><code>UNION</code> puts the rows of one query under the rows of another. Both must return the same number of columns, with matching types.</p><p>UNION also removes duplicate rows.</p>` },
      { t: 'Keep duplicates with UNION ALL', k: 'query', sql: 'SELECT category FROM products WHERE price < 40\nUNION ALL\nSELECT category FROM products WHERE rating > 4.5;', b: `<p><code>UNION ALL</code> keeps every row, repeats included, so Kitchen appears more than once. Swap in plain UNION to see the difference.</p><p>UNION ALL is also faster, because the database doesn't have to look for duplicates.</p>` },
      { t: 'Label each side', k: 'query', sql: "SELECT name, 'customer' AS kind FROM customers\nUNION ALL\nSELECT name, 'product' FROM products\nORDER BY name;", b: `<p>Add a fixed text column to show where each row came from. The column names come from the first query.</p><p>An ORDER BY at the end sorts the combined result.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return one column listing every <b>city</b> customers live in plus every product <b>category</b>, with no repeats.', start: 'SELECT city FROM customers\n', sol: 'SELECT city FROM customers UNION SELECT category FROM products', hint: 'UNION, then SELECT category FROM products.' }
    ]),
    L(4, 'INTERSECT & EXCEPT', [
      { t: 'Rows in both', k: 'concept', sql: 'SELECT id FROM customers\nINTERSECT\nSELECT customer_id FROM orders;', b: `<p><code>INTERSECT</code> keeps only the rows that appear in both results: here, the ids of customers who have placed an order.</p>` },
      { t: 'Rows in one but not the other', k: 'query', sql: 'SELECT id FROM customers\nEXCEPT\nSELECT customer_id FROM orders;', b: `<p><code>EXCEPT</code> keeps the rows of the first result that don't appear in the second. Only Eli's id is left: he has never ordered.</p><p>It's another way to write the LEFT JOIN … IS NULL pattern.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Using <b>EXCEPT</b>, return the <b>ids</b> of products that have never been ordered.', start: 'SELECT id FROM products\n', sol: 'SELECT id FROM products EXCEPT SELECT product_id FROM orders', hint: 'EXCEPT SELECT product_id FROM orders' }
    ]),

    /* ===== Subqueries: ANY & ALL ===== */
    L(5, 'ANY & ALL', [
      { t: 'Compare against every value', k: 'concept', sql: "SELECT name, price FROM products\nWHERE price > ALL (SELECT price FROM products\n                   WHERE category = 'Kitchen');", b: `<p><code>&gt; ALL (subquery)</code> is true when the value beats every value the subquery returns. Kitchen items cost 12 and 35, so this keeps products over 35.</p>` },
      { t: 'Compare against any value', k: 'query', sql: 'SELECT name FROM products\nWHERE id = ANY (SELECT product_id FROM orders\n                WHERE qty > 1);', b: `<p><code>= ANY (subquery)</code> is true if at least one value matches. It means the same as IN. ANY also works with &lt;, &gt; and the other comparisons.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Return the <b>name</b> and <b>price</b> of products that are cheaper than <b>every</b> Furniture product.', start: 'SELECT name, price FROM products\nWHERE ', sol: "SELECT name, price FROM products WHERE price < ALL (SELECT price FROM products WHERE category = 'Furniture')", hint: "price < ALL (SELECT price FROM products WHERE category = 'Furniture')" }
    ]),

    /* ===== 8. Changing Data ===== */
    L(7, 'INSERT: adding rows', [
      { t: 'Add a row', k: 'concept', sql: "INSERT INTO customers (name, city)\nVALUES ('Farah', 'Dubai');\n\nSELECT * FROM customers;", b: `<p><code>INSERT INTO</code> adds rows. List the columns you're filling, then the values in the same order. The new row is highlighted in green.</p><p><code>id</code> is a SERIAL column, so the database numbers it for you. <code>referred_by</code> was left out, so it's NULL.</p>` },
      { t: 'Several rows at once', k: 'query', sql: "INSERT INTO products (name, category, price)\nVALUES ('Clock', 'Decor', 30),\n       ('Pan', 'Kitchen', 22);\n\nSELECT * FROM products;", b: `<p>Separate rows with commas to add several in one statement. Every Run here starts again from the original data, so you can experiment freely.</p>` },
      { t: 'The rules still apply', k: 'change', sql: "INSERT INTO orders (customer_id, product_id, qty, ordered_on)\nVALUES (9, 1, 1, '2026-12-02');", b: `<p>This fails on purpose. <code>orders.customer_id</code> is a foreign key, and there's no customer 9, so the database refuses to store an order for nobody.</p><p>Change 9 to 5 and run it again.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Add an order for customer <b>5</b> (Eli): <b>2</b> of product <b>7</b> (the vase), ordered on <b>2026-12-03</b>.', start: 'INSERT INTO orders (customer_id, product_id, qty, ordered_on)\nVALUES ', sol: "INSERT INTO orders (customer_id, product_id, qty, ordered_on) VALUES (5, 7, 2, '2026-12-03')", probes: ['SELECT customer_id, product_id, qty, ordered_on FROM orders ORDER BY id'], hint: "VALUES (5, 7, 2, '2026-12-03')" }
    ]),
    L(7, 'UPDATE: changing rows', [
      { t: 'Change a value', k: 'concept', sql: "UPDATE products\nSET price = 35\nWHERE name = 'Lamp';\n\nSELECT * FROM products;", b: `<p><code>UPDATE</code> changes values in the rows that match WHERE. The changed cells flash.</p>` },
      { t: 'Use the current value', k: 'query', sql: "UPDATE products\nSET price = price + 5\nWHERE category = 'Kitchen';\n\nSELECT * FROM products;", b: `<p>The new value can be worked out from the row's current values. You can set several columns at once: <code>SET a = 1, b = 2</code>.</p>` },
      { t: 'Forgetting WHERE', k: 'change', sql: 'UPDATE products\nSET rating = 5;\n\nSELECT * FROM products;', b: `<p>Without WHERE, UPDATE changes <b>every</b> row. A real database would do exactly that, with no undo.</p><p>That's why people run a SELECT with the same WHERE first, or work inside a transaction.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Dana has moved: change her city to <b>London</b>.', start: 'UPDATE customers\nSET ', sol: "UPDATE customers SET city = 'London' WHERE name = 'Dana'", probes: ['SELECT * FROM customers ORDER BY id'], hint: "SET city = 'London' WHERE name = 'Dana'" }
    ]),
    L(7, 'DELETE: removing rows', [
      { t: 'Remove matching rows', k: 'concept', sql: 'DELETE FROM orders\nWHERE qty >= 3;\n\nSELECT * FROM orders;', b: `<p><code>DELETE FROM</code> removes the rows that match WHERE. Removed rows are shown struck through. As with UPDATE, leaving out WHERE removes every row.</p>` },
      { t: 'Rows that others depend on', k: 'change', sql: "DELETE FROM customers\nWHERE name = 'Ben';", b: `<p>This fails on purpose: Ben has orders, and they point to him through a foreign key. Deleting him would leave orphaned orders.</p><p>Delete his orders first, then Ben: <code>DELETE FROM orders WHERE customer_id = 2;</code> followed by the line above.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Delete customer <b>Eli</b>, who has no orders.', start: 'DELETE FROM customers\n', sol: "DELETE FROM customers WHERE name = 'Eli'", probes: ['SELECT * FROM customers ORDER BY id'], hint: "WHERE name = 'Eli'" }
    ]),
    L(7, 'Transactions', [
      { t: 'All or nothing', k: 'concept', sql: 'BEGIN;\nUPDATE products SET price = price - 10 WHERE id = 2;\nUPDATE products SET price = price + 10 WHERE id = 4;\nCOMMIT;\n\nSELECT * FROM products;', b: `<p>Statements between <code>BEGIN</code> and <code>COMMIT</code> form one <b>transaction</b>: they all take effect together, or none do. Nobody else sees a half-finished change.</p><p>The classic example is moving money: take it from one account and add it to another.</p>` },
      { t: 'Change your mind with ROLLBACK', k: 'query', sql: 'BEGIN;\nDELETE FROM orders;\nSELECT COUNT(*) AS during FROM orders;\nROLLBACK;\n\nSELECT COUNT(*) AS after FROM orders;', b: `<p>Inside the transaction every order is gone. <code>ROLLBACK</code> undoes everything since BEGIN, so afterwards all 10 are back. The messages above the result show each step.</p>` },
      { t: 'Your turn', k: 'try', goal: 'In one transaction, add customer <b>Gita</b> from <b>Delhi</b> and an order for her (customer id <b>6</b>): product <b>1</b>, qty <b>1</b>, on <b>2026-12-05</b>. Then COMMIT.', start: 'BEGIN;\n\nCOMMIT;', sol: "BEGIN; INSERT INTO customers (name, city) VALUES ('Gita', 'Delhi'); INSERT INTO orders (customer_id, product_id, qty, ordered_on) VALUES (6, 1, 1, '2026-12-05'); COMMIT;", probes: ['SELECT c.name, c.city, o.product_id, o.qty, o.ordered_on FROM orders o JOIN customers c ON c.id = o.customer_id ORDER BY o.id'], hint: 'Two INSERTs between BEGIN and COMMIT: first into customers, then into orders.' }
    ]),

    /* ===== 9. Designing Tables ===== */
    L(8, 'CREATE TABLE & data types', [
      { t: 'Make a new table', k: 'concept', sql: 'CREATE TABLE reviews (\n  id SERIAL PRIMARY KEY,\n  product_id INTEGER,\n  stars INTEGER,\n  comment TEXT,\n  posted_on DATE\n);\n\nSELECT * FROM reviews;', b: `<p><code>CREATE TABLE</code> names the columns and gives each a <b>type</b>: INTEGER for whole numbers, NUMERIC for decimals, TEXT or VARCHAR(n) for text, DATE, and BOOLEAN for true/false.</p><p>SERIAL is an integer the database fills in, counting up. A new table starts empty.</p>` },
      { t: 'Types are enforced', k: 'change', setup: 'CREATE TABLE reviews (id SERIAL PRIMARY KEY, product_id INTEGER, stars INTEGER, comment TEXT, posted_on DATE);', sql: "INSERT INTO reviews (product_id, stars, comment, posted_on)\nVALUES (1, 'five', 'Lovely lamp', '2026-12-01');\n\nSELECT * FROM reviews;", b: `<p>This fails on purpose: <code>stars</code> is an INTEGER, and 'five' isn't a number. The database checks every value against its column's type.</p><p>Change 'five' to 5 and run it again.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Create a table called <b>suppliers</b> with <b>id</b> (SERIAL, primary key), <b>name</b> (TEXT) and <b>country</b> (VARCHAR(40)).', start: 'CREATE TABLE suppliers (\n  \n);', sol: 'CREATE TABLE suppliers (id SERIAL PRIMARY KEY, name TEXT, country VARCHAR(40))', probes: ["INSERT INTO suppliers (name, country) VALUES ('Acme', 'India'); SELECT * FROM suppliers", "INSERT INTO suppliers (name, country) VALUES ('Too long', 'A country name far too long for forty characters')", "INSERT INTO suppliers (id, name) VALUES (1, 'A'), (1, 'B')"], hint: 'id SERIAL PRIMARY KEY, name TEXT, country VARCHAR(40)' }
    ]),
    L(8, 'Constraints', [
      { t: 'Rules the database enforces', k: 'concept', sql: "CREATE TABLE reviews (\n  id SERIAL PRIMARY KEY,\n  product_id INTEGER NOT NULL REFERENCES products(id),\n  stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),\n  comment TEXT DEFAULT 'No comment',\n  posted_on DATE NOT NULL\n);\n\nINSERT INTO reviews (product_id, stars, posted_on)\nVALUES (1, 5, '2026-12-01');\n\nSELECT * FROM reviews;", b: `<p><b>Constraints</b> are rules checked on every change. <code>NOT NULL</code> forbids empty values. <code>CHECK</code> tests a condition. <code>REFERENCES</code> makes a foreign key. <code>DEFAULT</code> fills in a value when none is given.</p><p><code>PRIMARY KEY</code> means NOT NULL and UNIQUE: one id per row.</p>` },
      { t: 'Break a rule', k: 'change', setup: "CREATE TABLE reviews (id SERIAL PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id), stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5), comment TEXT DEFAULT 'No comment', posted_on DATE NOT NULL);", sql: "INSERT INTO reviews (product_id, stars, posted_on)\nVALUES (1, 6, '2026-12-01');", b: `<p>Six stars breaks the CHECK rule, so the row is refused with a reason.</p><p>Try the other rules too: product 99 (no such product), or leave out <code>posted_on</code> (NOT NULL).</p>` },
      { t: 'UNIQUE values', k: 'change', sql: "CREATE TABLE coupons (\n  code VARCHAR(12) PRIMARY KEY,\n  percent_off INTEGER CHECK (percent_off BETWEEN 1 AND 50)\n);\n\nINSERT INTO coupons VALUES ('WELCOME', 10), ('WELCOME', 20);", b: `<p>A primary key, or any column marked <code>UNIQUE</code>, can't hold the same value twice. The second 'WELCOME' is refused, and because one statement is all or nothing, the first row isn't kept either.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Create a table <b>tags</b> with a <b>tag</b> column (TEXT, primary key) and a <b>uses</b> column (INTEGER) that defaults to <b>0</b> and must never be negative.', start: 'CREATE TABLE tags (\n  \n);', sol: 'CREATE TABLE tags (tag TEXT PRIMARY KEY, uses INTEGER DEFAULT 0 CHECK (uses >= 0))', probes: ["INSERT INTO tags (tag) VALUES ('sale'); SELECT * FROM tags", "INSERT INTO tags VALUES ('bad', -1)", "INSERT INTO tags VALUES ('x', 1), ('x', 2)", "INSERT INTO tags (uses) VALUES (3)"], hint: 'tag TEXT PRIMARY KEY, uses INTEGER DEFAULT 0 CHECK (uses >= 0)' }
    ]),
    L(8, 'ALTER TABLE & DROP TABLE', [
      { t: 'Add a column', k: 'concept', sql: 'ALTER TABLE customers\nADD COLUMN email TEXT;\n\nSELECT * FROM customers;', b: `<p><code>ALTER TABLE</code> changes a table's design without losing its rows. A new column starts as NULL in every existing row, unless it has a DEFAULT.</p>` },
      { t: 'Defaults and renames', k: 'query', sql: 'ALTER TABLE products\nADD COLUMN in_stock BOOLEAN DEFAULT true;\n\nALTER TABLE products\nRENAME COLUMN rating TO stars;\n\nSELECT * FROM products;', b: `<p>With a DEFAULT, existing rows get that value straight away. <code>RENAME COLUMN</code> changes a name, and <code>DROP COLUMN</code> removes a column and its data.</p>` },
      { t: 'DROP TABLE', k: 'change', sql: 'DROP TABLE customers;', b: `<p><code>DROP TABLE</code> deletes a table and every row in it. Here it's refused: orders has a foreign key pointing at customers.</p><p>Dropping both together works: <code>DROP TABLE orders, customers;</code></p>` },
      { t: 'Your turn', k: 'try', goal: 'Add a column <b>phone</b> (VARCHAR(20)) to customers, and remove the <b>city</b> column.', start: 'ALTER TABLE customers\n', sol: 'ALTER TABLE customers ADD COLUMN phone VARCHAR(20); ALTER TABLE customers DROP COLUMN city;', probes: ['SELECT * FROM customers ORDER BY id'], hint: 'Two statements: ADD COLUMN phone VARCHAR(20); then ALTER TABLE customers DROP COLUMN city;' }
    ]),
    L(8, 'Views: saved queries', [
      { t: 'Save a query under a name', k: 'concept', sql: 'CREATE VIEW order_details AS\nSELECT o.id, c.name AS customer,\n       p.name AS product, o.qty\nFROM orders o\nJOIN customers c ON o.customer_id = c.id\nJOIN products p ON o.product_id = p.id;\n\nSELECT * FROM order_details WHERE qty > 1;', b: `<p>A <b>view</b> stores a query, not data. Reading it runs the query again, so you can treat a complicated join like a simple table.</p>` },
      { t: 'Views stay up to date', k: 'query', setup: 'CREATE VIEW order_details AS SELECT o.id, c.name AS customer, p.name AS product, o.qty FROM orders o JOIN customers c ON o.customer_id = c.id JOIN products p ON o.product_id = p.id;', sql: 'UPDATE orders SET qty = 5 WHERE id = 1;\n\nSELECT * FROM order_details WHERE qty > 1;', b: `<p>The view was created before this change, yet it shows Asha's desk order with the new qty. Views always reflect the tables as they are now.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Create a view called <b>cheap_products</b> showing the <b>name</b> and <b>price</b> of products under <b>40</b>.', start: 'CREATE VIEW cheap_products AS\n', sol: 'CREATE VIEW cheap_products AS SELECT name, price FROM products WHERE price < 40', probes: ['SELECT * FROM cheap_products ORDER BY name'], hint: 'CREATE VIEW cheap_products AS SELECT name, price FROM products WHERE price < 40' }
    ]),
    L(8, 'Indexes: finding rows fast', [
      { t: 'Reading every row', k: 'concept', sql: "SELECT * FROM products\nWHERE name = 'Shelf';", b: `<p>To find Shelf, the database has to read every row and test it: a <b>full scan</b>. The note under the result says how many rows were read.</p><p>With 8 rows that's nothing. With 8 million it's slow.</p>` },
      { t: 'Create an index', k: 'query', sql: "CREATE INDEX products_name_idx\nON products (name);\n\nSELECT * FROM products\nWHERE name = 'Shelf';", b: `<p>An <b>index</b> is a sorted list of a column's values, each pointing at its row, like the index at the back of a book. Now the database jumps straight to Shelf: 1 row read instead of 8.</p>` },
      { t: 'Indexes have a cost', k: 'concept', sql: 'SELECT * FROM products\nWHERE id = 6;', b: `<p>Primary keys get an index automatically (<code>products_pkey</code>), which is why looking up by id is fast.</p><p>Indexes aren't free: every INSERT and UPDATE has to keep them up to date, and they take space. Add them for the columns you search by often.</p>` },
      { t: 'Your turn', k: 'try', goal: 'Customers are often looked up by city. Create an index on <b>customers (city)</b>, then select the customers in <b>London</b>.', start: 'CREATE INDEX \n\nSELECT ', sol: "CREATE INDEX customers_city_idx ON customers (city); SELECT * FROM customers WHERE city = 'London'", probes: ['?index customers city', "SELECT * FROM customers WHERE city = 'London'"], hint: "CREATE INDEX customers_city_idx ON customers (city); then SELECT * FROM customers WHERE city = 'London';" }
    ])

  ];
  LESSONS.sort((a, b) => a.c - b.c);
  const API = { DATA, SCHEMA, CHAPTERS, LESSONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.COURSE = API;
})(this);
