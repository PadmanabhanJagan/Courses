# Learn SQL

An interactive SQL course that runs entirely in the browser. Each lesson moves through short steps beside a live diagram: the database tables, the query result, and an app screen that displays it. You can edit and run real queries, see which rows they pick, and check your answers in the "Your turn" exercises.

## What's covered

46 lessons in 9 chapters:

1. **Tables & Queries**: SELECT, expressions and aliases, WHERE, ORDER BY, LIMIT and OFFSET, DISTINCT, NULL, LIKE and IN, CASE
2. **Functions**: text functions, COALESCE and NULLIF, numbers, rounding and CAST, dates
3. **Joins**: foreign keys, INNER JOIN, table aliases, LEFT JOIN, finding missing rows, joining three tables, self joins
4. **Aggregation**: COUNT, SUM, AVG, GROUP BY, HAVING, aggregating joined data
5. **Combining Results**: UNION, UNION ALL, INTERSECT, EXCEPT
6. **Subqueries & CTEs**: subqueries in WHERE and FROM, WITH, correlated subqueries, EXISTS, ANY and ALL
7. **Window Functions**: OVER, PARTITION BY, ROW_NUMBER, RANK, DENSE_RANK, top N per group, running totals, LAG and LEAD
8. **Changing Data**: INSERT, UPDATE, DELETE, transactions (BEGIN, COMMIT, ROLLBACK)
9. **Designing Tables**: CREATE TABLE and data types, constraints (PRIMARY KEY, NOT NULL, UNIQUE, CHECK, FOREIGN KEY, DEFAULT), ALTER and DROP TABLE, views, indexes

## Features

- A night-time level map of every lesson, grouped into worlds, with XP, levels, badges and a daily streak (all saved in your browser)

- Pannable, zoomable diagram (drag, scroll or pinch; double-click to fit)
- Step-by-step explanations with Back/Next, autoplay and a step bar
- SQL editor with line numbers, Ctrl+Enter to run, several statements per run, friendly error messages, and "Runs as" chips showing the order clauses execute in
- Changes are shown on the tables: inserted rows in green, changed cells flashing, deleted rows struck through, plus a "rows read" note that shows what an index saves
- Exercises that check your result, with hints and answers
- Lesson list with progress (saved in your browser), lesson search (Ctrl+K)
- Links to any step, for example `#l11-s2`

## How it works

There's no server or database. `engine.js` is a small SQL interpreter written for teaching. It follows PostgreSQL's rules for the features above. The sample shop data and its schema in `lessons.js` (products, customers, orders) are made up. Every run starts again from that data, so learners can experiment freely.

| File | What it holds |
| --- | --- |
| `index.html` | Page layout and styles |
| `engine.js` | The SQL engine |
| `lessons.js` | Sample data and all lesson content |
| `game.js` | The level map, XP, levels, badges, streaks and celebrations (shared by both courses) |
| `app.js` | The page logic: diagram, steps, editor, search, progress |

## Run it locally

Open `index.html` in a browser. No build step is needed.

## Add a lesson

Add an entry to `LESSONS` in `lessons.js`. Each step has a title (`t`), a tag (`k`: concept, query, result, change or try), body HTML (`b`), and either the SQL to show (`sql`) or an exercise (`goal`, `start`, `sol`, `hint`). An optional `setup` script runs first, for example to create a table the step builds on. Exercises that change data or tables use `probes`: queries run on both the learner's database and the answer's database, whose results must match.
