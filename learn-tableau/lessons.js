/* Learn Tableau: lessons. Facts follow Tableau's official help (help.tableau.com), linked per lesson. */
(function (root) {
  const H = 'https://help.tableau.com/current/pro/desktop/en-us/';
  const SRC = {
    publish: ['Publish Data Sources and Workbooks · Tableau Help', H + 'publish_overview.htm'],
    docs: ['Tableau documentation (all products) · Tableau', 'https://www.tableau.com/docs'],
    roles: ['Dimensions and Measures, Blue and Green · Tableau Help', H + 'datafields_typesandroles.htm'],
    convert: ['Convert Fields between Discrete and Continuous · Tableau Help', H + 'datafields_typesandroles_convertdisctocont.htm'],
    shelves: ['Shelves and Cards Reference · Tableau Help', H + 'buildmanual_shelves.htm'],
    marks: ['Control the Appearance of Marks in the View · Tableau Help', H + 'viewparts_marks_markproperties.htm'],
    extracts: ['Test Your Data and Use Extracts · Tableau Help', H + 'perf_extracts.htm'],
    relate: ['Relate Your Data · Tableau Help', H + 'relate_tables.htm'],
    relvsjoin: ['How Relationships Differ from Joins · Tableau Help', H + 'datasource_relationships_learnmorepage.htm'],
    modelfaq: ['Questions about Relationships, the Data Model, and Data Sources · Tableau Help', H + 'datasource_datamodel_faq.htm'],
    order: ["Tableau's Order of Operations · Tableau Help", H + 'order_of_operations.htm'],
    logical: ['Logical Functions · Tableau Help', H + 'functions_functions_logical.htm'],
    dates: ['Date Functions · Tableau Help', H + 'functions_functions_date.htm'],
    allfns: ['Tableau Functions (Alphabetical) · Tableau Help', H + 'functions_all_alphabetical.htm'],
    tcalc: ['Transform Values with Table Calculations · Tableau Help', H + 'calculations_tablecalculations.htm'],
    tctypes: ['Table Calculation Types · Tableau Help', H + 'calculations_tablecalculations_definebasic_runningtotal.htm'],
    quicktc: ['Quick Table Calculations · Tableau Help', H + 'calculations_tablecalculations_quick.htm'],
    tcfns: ['Table Calculation Functions · Tableau Help', H + 'functions_functions_tablecalculation.htm'],
    lod: ['Create Level of Detail Expressions in Tableau · Tableau Help', H + 'calculations_calculatedfields_lod.htm'],
    lodfilters: ['Filters and Level of Detail Expressions · Tableau Help', H + 'calculations_calculatedfields_lod_filters.htm'],
    params: ['Create Parameters · Tableau Help', H + 'parameters_create.htm'],
    sets: ['Create Sets · Tableau Help', H + 'sortgroup_sets_create.htm'],
    actions: ['Actions · Tableau Help', H + 'actions.htm'],
    dashactions: ['Actions and Dashboards · Tableau Help', H + 'actions_dashboards.htm'],
    publishsteps: ['Comprehensive Steps to Publish a Workbook · Tableau Help', H + 'publish_workbooks_howto.htm']
  };
  const d = (f, dp) => dp ? { f, dp, dim: true } : { f, dim: true }, m = (f, agg) => agg ? { f, agg } : { f };
  const L = (c, t, src, steps) => ({ c, t, src, steps });
  const Q = (q, opts, ans, why) => ({ type: 'quiz', q, opts, ans, why });
  const CHAPTERS = ['Tableau Basics', 'Connecting Data', 'Building Charts', 'Filters & Order', 'Calculated Fields', 'Table Calculations', 'LOD Expressions', 'Interactivity', 'Share & Publish'];

  const LESSONS = [
    /* ===== 1. Tableau Basics ===== */
    L(0, 'The Tableau family', [SRC.publish, SRC.docs], [
      { t: 'Products and workflow', k: 'concept', v: { rows: [d('Category')], cols: [m('Sales')] }, b: `<p>Tableau is a family of tools for visual analysis:</p><ul><li><b>Tableau Desktop</b>: connect to data and build views, dashboards and stories.</li><li><b>Tableau Prep Builder</b>: clean and shape data before analysis.</li><li><b>Tableau Server</b> (hosted by your organization) and <b>Tableau Cloud</b> (hosted by Tableau): publish and share with your team in a browser or the mobile app.</li><li><b>Tableau Public</b>: a free cloud service where everything you publish is publicly visible.</li></ul><p>This course uses a made-up <b>Orders</b> data source: 220 order lines from a store, with Sales, Profit, Quantity and Discount. The view on the left is a first chart.</p>` },
      { t: 'Check yourself', k: 'try', v: { rows: [d('Category')], cols: [m('Sales')] }, tool: Q('You want to share a workbook with confidential sales data with colleagues only. Which is NOT suitable?', ['Tableau Public', 'Tableau Cloud', 'Tableau Server'], 0, 'Anything published to Tableau Public is publicly accessible; use Tableau Server or Cloud for private data.') }
    ]),
    L(0, 'Dimensions, measures, blue & green', [SRC.roles, SRC.convert], [
      { t: 'Two roles', k: 'concept', ws: true, v: { rows: [d('Region')], cols: [m('Sales')] }, b: `<p>In the Data pane, Tableau sorts every field into a role:</p><ul><li><b>Dimensions</b> hold categories, like Region or Customer. They split the view into groups.</li><li><b>Measures</b> hold numbers you can measure, like Sales. When you drag a measure into the view, Tableau <b>aggregates</b> it, by default with SUM.</li></ul><p>Look at the shelves in the side panel: <code>Region</code> on Rows and <code>SUM(Sales)</code> on Columns.</p>` },
      { t: 'Blue means discrete, green continuous', k: 'query', ws: true, v: { cols: [d('Order Date', 'TMONTH')], rows: [m('Sales')] }, b: `<p>Pill colour isn't about dimension or measure: <b>blue</b> pills are <b>discrete</b> and create <b>headers</b>; <b>green</b> pills are <b>continuous</b> and create an <b>axis</b>.</p><p>Here <code>MONTH(Order Date)</code> is continuous (green), so the dates form a timeline axis. Click the pill in the Columns shelf and change it to the discrete <b>MONTH</b>: the axis becomes 12 month headers. Text and true/false fields can't be continuous.</p>` },
      { t: 'Check yourself', k: 'try', ws: true, v: { cols: [d('Order Date', 'TMONTH')], rows: [m('Sales')] }, tool: Q('What does a green pill on Columns create?', ['A continuous axis', 'A header for each value', 'A filter'], 0, 'Continuous (green) fields create axes; discrete (blue) fields create headers.') }
    ]),
    L(0, 'Your first viz', [SRC.shelves], [
      { t: 'Drag fields onto shelves', k: 'concept', ws: true, v: { rows: [d('Category')], cols: [m('Sales')] }, b: `<p>You build a view by dragging fields onto <b>shelves</b>: <b>Columns</b> and <b>Rows</b> set the structure, and the <b>Marks card</b> controls colour, size, labels and detail.</p><p>A dimension on Rows and a measure on Columns gives a horizontal bar chart. In the side panel, drag fields from the Data pane onto the shelves, or tap a field and pick a shelf. Try swapping Rows and Columns with ⇄.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [], cols: [] }, sol: { rows: [d('Sub-Category')], cols: [m('Profit')] }, goal: 'Build a bar chart of <b>SUM(Profit)</b> for each <b>Sub-Category</b>.', hint: 'Sub-Category on Rows, Profit on Columns.' }
    ]),
    L(0, 'The Marks card', [SRC.marks, SRC.shelves], [
      { t: 'Colour, size, label', k: 'concept', ws: true, v: { rows: [d('Region')], cols: [m('Sales')], color: d('Category'), label: null }, b: `<p>Fields on the <b>Marks card</b> encode extra information on each mark. A discrete field such as Category on <b>Color</b> breaks the marks out by category and gives each one a colour: stacked bars. A continuous field like SUM(Profit) on Color would shade marks on a gradient instead.</p><p><b>Label</b> writes values on the marks, <b>Size</b> scales them, and <b>Detail</b> adds a dimension without encoding it visually.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [d('Category')], cols: [m('Sales')] }, sol: { rows: [d('Category')], cols: [m('Sales')], color: d('Segment') }, goal: 'Split each Category bar by <b>Segment</b>, using <b>Color</b>.', hint: 'Drag Segment onto Color.' }
    ]),

    /* ===== 2. Connecting Data ===== */
    L(1, 'Live vs extract', [SRC.extracts], [
      { t: 'Two ways to connect', k: 'concept', v: { rows: [d('Region')], cols: [m('Sales')] }, b: `<p>On the data source page you choose a connection type. A <b>live</b> connection queries the data source directly, so views reflect the source as it is now. An <b>extract</b> is a compressed snapshot of the data, stored locally and loaded into memory as needed. Extracts are often faster, but only as fresh as their last refresh.</p>` },
      { t: 'Check yourself', k: 'try', v: { rows: [d('Region')], cols: [m('Sales')] }, tool: Q('A dashboard of hospital admissions must show changes within seconds. Which connection fits?', ['A live connection', 'An extract refreshed weekly', 'A packaged workbook'], 0, 'Live connections query the source directly, so they show current data.') }
    ]),
    L(1, 'Relationships & joins', [SRC.relate, SRC.relvsjoin, SRC.modelfaq], [
      { t: 'The logical layer', k: 'concept', v: { rows: [d('Region')], cols: [m('Sales')] }, b: `<p>Since Tableau 2020.2, a data source has two layers. In the top, <b>logical</b> layer you combine tables with <b>relationships</b> (the "noodles"): the tables stay separate, and Tableau chooses the right join type for each view based on the fields you use. Relationships can be many-to-many, support full outer joins, and don't drop unmatched measure values.</p><p>In the <b>physical</b> layer (double-click a logical table) you can still <b>join</b> or union tables. Joined tables merge into one fixed table, which can drop unmatched values or duplicate aggregates when tables are at different levels of detail. <b>Blends</b>, an older option, only support left joins and are set up per sheet.</p>` },
      { t: 'Check yourself', k: 'try', v: { rows: [d('Region')], cols: [m('Sales')] }, tool: Q('Orders (one row per order line) is joined to a Targets table with one row per region. What risk does the join bring?', ['Duplicated target values when summed', 'Tableau can\'t show Region any more', 'Nothing: joins never change totals'], 0, 'A join at a different level of detail repeats the target on every order line, so SUM(Target) is inflated. Relationships avoid this.') }
    ]),

    /* ===== 3. Building Charts ===== */
    L(2, 'Bar charts & sorting', [SRC.shelves, SRC.marks], [
      { t: 'Sort to find the story', k: 'concept', ws: true, v: { rows: [d('Sub-Category')], cols: [m('Profit')], sort: { dir: 'desc' } }, b: `<p>Bars are best for comparing categories. Sorting makes the comparison easy: here sub-categories are in descending order of profit, and the loss-makers stand out at the bottom.</p><p>Use the sort buttons in the side panel to switch between ascending, descending and the default (alphabetical) order.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [d('Customer')], cols: [m('Sales')] }, sol: { rows: [d('Customer')], cols: [m('Sales')], sort: { dir: 'desc' } }, sorted: true, goal: 'Sort the customers so the <b>biggest Sales</b> is at the top.', hint: 'Press the descending sort button.' }
    ]),
    L(2, 'Lines & dates', [SRC.roles, SRC.dates], [
      { t: 'Discrete vs continuous dates', k: 'concept', ws: true, v: { cols: [d('Order Date', 'TMONTH')], rows: [m('Sales')] }, b: `<p>Dates can be used two ways. A <b>continuous</b> date like <code>MONTH(Order Date)</code> (green) draws one point per month along a timeline: the classic line chart of a trend.</p><p>A <b>discrete</b> date part like <code>YEAR</code> or <code>MONTH</code> (blue) creates headers instead, useful to compare the same month across years.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { cols: [], rows: [] }, sol: { cols: [d('Order Date', 'TMONTH')], rows: [m('Profit')], color: d('Category') }, goal: 'Build a line chart of <b>SUM(Profit)</b> over continuous <b>MONTH(Order Date)</b>, with one line per <b>Category</b>.', hint: 'Order Date on Columns (set it to continuous Month), Profit on Rows, Category on Color.' }
    ]),
    L(2, 'Text tables', [SRC.shelves], [
      { t: 'Crosstabs', k: 'concept', ws: true, v: { rows: [d('Category')], cols: [d('Order Date', 'YEAR')], label: m('Sales') }, b: `<p>With only discrete fields on Rows and Columns, there's no axis: Tableau draws a <b>text table</b> (crosstab), with the measure on the Marks card's <b>Text/Label</b>. Each cell is the measure for one combination.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [], cols: [] }, sol: { rows: [d('Region')], cols: [d('Segment')], label: m('Profit') }, goal: 'Build a text table of <b>SUM(Profit)</b> with <b>Region</b> on Rows and <b>Segment</b> on Columns.', hint: 'Region on Rows, Segment on Columns, Profit on Label.' }
    ]),
    L(2, 'Scatter plots', [SRC.shelves, SRC.marks], [
      { t: 'Two measures', k: 'concept', ws: true, v: { cols: [m('Sales')], rows: [m('Profit')], detail: [d('Customer')] }, b: `<p>Put measures on <b>both</b> Columns and Rows and you get a scatter plot. Without a dimension it's a single mark (all the data aggregated); adding <code>Customer</code> to <b>Detail</b> raises the level of detail to one mark per customer.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { cols: [m('Sales')], rows: [m('Profit')] }, sol: { cols: [m('Sales')], rows: [m('Profit')], detail: [d('Sub-Category')] }, goal: 'Show one mark per <b>Sub-Category</b> in this scatter plot.', hint: 'Drag Sub-Category to Detail.' }
    ]),

    /* ===== 4. Filters & Order ===== */
    L(3, 'Dimension filters', [SRC.order], [
      { t: 'Keep some members', k: 'concept', ws: true, ops: true, v: { rows: [d('Sub-Category')], cols: [m('Sales')], filters: [{ f: 'Category', values: ['Technology', 'Furniture'] }] }, b: `<p>Drag a dimension to the <b>Filters</b> shelf and pick the members to keep. A dimension filter removes rows before anything is aggregated. The order-of-operations panel shows how many order lines are left.</p>` },
      { t: 'Your turn', k: 'try', ws: true, ops: true, v: { rows: [d('Customer')], cols: [m('Sales')] }, sol: { rows: [d('Customer')], cols: [m('Sales')], filters: [{ f: 'Region', values: ['East'] }] }, goal: 'Show only customers in the <b>East</b> region, using a filter.', hint: 'Drag Region to Filters and keep only East.' }
    ]),
    L(3, 'Measure filters', [SRC.order], [
      { t: 'Filter on an aggregate', k: 'concept', ws: true, ops: true, v: { rows: [d('Sub-Category')], cols: [m('Profit')], filters: [{ measure: 'SUM([Profit])', max: 0 }] }, b: `<p>A <b>measure filter</b> keeps marks by an <b>aggregated</b> value: here, sub-categories whose SUM(Profit) is at most 0. It's applied after the data is aggregated to the level of the view, so the same filter on a different view can keep different things.</p>` },
      { t: 'Your turn', k: 'try', ws: true, ops: true, v: { rows: [d('Customer')], cols: [m('Sales')] }, sol: { rows: [d('Customer')], cols: [m('Sales')], filters: [{ measure: 'SUM([Sales])', min: 10000 }] }, goal: 'Keep only customers with <b>SUM(Sales) of at least 10,000</b>.', hint: 'Drag Sales to Filters, choose Sum and set the minimum to 10000.' }
    ]),
    L(3, 'Top N filters', [SRC.order], [
      { t: 'The best few', k: 'concept', ws: true, ops: true, v: { rows: [d('Customer')], cols: [m('Sales')], filters: [{ f: 'Customer', top: 5, by: 'SUM([Sales])' }], sort: { dir: 'desc' } }, b: `<p>A <b>Top N</b> filter is a dimension filter that keeps the N members with the highest value of a measure, here the 5 biggest customers by sales.</p>` },
      { t: 'Your turn', k: 'try', ws: true, ops: true, v: { rows: [d('Sub-Category')], cols: [m('Profit')] }, sol: { rows: [d('Sub-Category')], cols: [m('Profit')], filters: [{ f: 'Sub-Category', top: 3, by: 'SUM([Profit])' }] }, goal: 'Show only the <b>top 3</b> sub-categories by <b>SUM(Profit)</b>.', hint: 'Add a Top filter on Sub-Category: Top 3 by Sum of Profit.' }
    ]),
    L(3, 'Context filters', [SRC.order, SRC.lodfilters], [
      { t: 'When Top N goes wrong', k: 'change', ws: true, ops: true, v: { rows: [d('Customer')], cols: [m('Sales')], filters: [{ f: 'Customer', top: 3, by: 'SUM([Sales])' }, { f: 'Region', values: ['West'] }] }, b: `<p>We want the top 3 customers <i>in the West</i>, but the view is empty. Both filters are dimension filters, applied at the same step: Tableau finds the top 3 customers <b>overall</b>, and none of them are in the West.</p>` },
      { t: 'Add to Context', k: 'query', ws: true, ops: true, v: { rows: [d('Customer')], cols: [m('Sales')], filters: [{ f: 'Customer', top: 3, by: 'SUM([Sales])' }, { f: 'Region', values: ['West'], ctx: true }] }, b: `<p>Tableau's <b>order of operations</b> runs: extract filters → data source filters → <b>context filters</b> → dimension filters (including Top N) → measure filters → table calculation filters.</p><p>Making Region a <b>context filter</b> (right-click › Add to Context; the pill turns grey) runs it first, so Top N is computed only within the West. The panel shows the rows left at each stage.</p>` },
      { t: 'Your turn', k: 'try', ws: true, ops: true, v: { rows: [d('Sub-Category')], cols: [m('Sales')], filters: [{ f: 'Sub-Category', top: 2, by: 'SUM([Sales])' }, { f: 'Segment', values: ['Home Office'] }] }, sol: { rows: [d('Sub-Category')], cols: [m('Sales')], filters: [{ f: 'Sub-Category', top: 2, by: 'SUM([Sales])' }, { f: 'Segment', values: ['Home Office'], ctx: true }] }, goal: 'Fix the view so it shows the top 2 sub-categories <b>within the Home Office segment</b>.', hint: 'Click the Segment filter pill and choose Add to Context.' }
    ]),

    /* ===== 5. Calculated Fields ===== */
    L(4, 'Row-level calculations', [SRC.allfns], [
      { t: 'A new field from a formula', k: 'concept', ws: true, calcs: [['Unit Price', '[Sales] / [Quantity]']], v: { rows: [d('Sub-Category')], cols: [m('Unit Price', 'AVG')] }, ed: { name: 'Unit Price', demo: '[Sales] / [Quantity]' }, b: `<p>A <b>calculated field</b> is a new field defined by a formula (Analysis › Create Calculated Field). Field names go in square brackets. A <b>row-level</b> calculation is computed for every row of data, then aggregated in the view like any measure: here <code>AVG(Unit Price)</code>.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [d('Region')], cols: [m('Cost', 'SUM')] }, ed: { name: 'Cost', start: '', sol: '[Sales] - [Profit]' }, goal: 'Create a calculated field <b>Cost</b>: Sales minus Profit.', hint: '[Sales] - [Profit]' }
    ]),
    L(4, 'IF, ELSEIF & CASE', [SRC.logical], [
      { t: 'Logical calculations', k: 'concept', ws: true, calcs: [['Order Size', 'IF [Sales] >= 500 THEN "Large"\nELSEIF [Sales] >= 100 THEN "Medium"\nELSE "Small"\nEND']], v: { rows: [d('Order Size')], cols: [m('Sales', 'COUNT')] }, ed: { name: 'Order Size', demo: 'IF [Sales] >= 500 THEN "Large"\nELSEIF [Sales] >= 100 THEN "Medium"\nELSE "Small"\nEND' }, b: `<p>Tableau's IF reads <code>IF test THEN value [ELSEIF test THEN value…] [ELSE value] END</code>. It returns the value of the first true test. Without ELSE, rows that match nothing get Null.</p><p><code>CASE [field] WHEN value THEN result … ELSE result END</code> compares one field against a list. The result here is a new dimension you can put on Rows.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [d('Discount Band')], cols: [m('Profit')] }, ed: { name: 'Discount Band', start: 'IF ', sol: 'IF [Discount] = 0 THEN "No discount"\nELSEIF [Discount] <= 0.1 THEN "Small"\nELSE "Large"\nEND' }, goal: 'Create <b>Discount Band</b>: "No discount" when Discount is 0, "Small" when it\'s 0.1 or less, otherwise "Large".', hint: 'IF [Discount] = 0 THEN "No discount" ELSEIF [Discount] <= 0.1 THEN "Small" ELSE "Large" END' }
    ]),
    L(4, 'Aggregate calculations', [SRC.allfns], [
      { t: 'Ratios need aggregates', k: 'change', ws: true, calcs: [['Row Ratio', '[Profit] / [Sales]'], ['Profit Ratio', 'SUM([Profit]) / SUM([Sales])', '%']], v: { rows: [d('Category')], cols: [m('Row Ratio', 'SUM'), m('Profit Ratio')] }, b: `<p>Two attempts at a profit ratio. <b>Row Ratio</b> divides on every row, and then the view SUMs those ratios: meaningless numbers far above 100%. <b>Profit Ratio</b> = <code>SUM([Profit]) / SUM([Sales])</code> aggregates first, then divides, which is what you want.</p><p>An aggregate calculation is computed at the level of detail of the view. Tableau won't let you mix the two kinds: <code>[Profit] / SUM([Sales])</code> is an error.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [d('Segment')], cols: [m('Avg Discount Rate')] }, ed: { name: 'Avg Discount Rate', start: '', sol: 'AVG([Discount])', fmt: '%' }, goal: 'Create an aggregate calculation <b>Avg Discount Rate</b>: the average of Discount.', must: ['AVG'], hint: 'AVG([Discount])' }
    ]),
    L(4, 'Dates & strings', [SRC.dates, SRC.allfns], [
      { t: 'DATEPART and DATETRUNC', k: 'concept', ws: true, calcs: [['Order Year', 'DATEPART("year", [Order Date])'], ['Order Month', 'DATETRUNC("month", [Order Date])']], v: { rows: [d('Order Year')], cols: [m('Sales')] }, b: `<p><code>DATEPART('year', [Order Date])</code> returns the year as an <b>integer</b> (2024). <code>DATETRUNC('month', [Order Date])</code> keeps a <b>date</b> but rounds it down to the first of the month. Date literals are written between hashes: <code>#2025-01-31#</code>.</p><p>String functions include <code>LEFT</code>, <code>UPPER</code>, <code>CONTAINS</code>, <code>SPLIT</code> and <code>+</code> to join text.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [d('First Name')], cols: [m('Sales')] }, ed: { name: 'First Name', start: '', sol: 'SPLIT([Customer], " ", 1)' }, goal: 'Create <b>First Name</b>: the part of Customer before the space.', hint: 'SPLIT([Customer], " ", 1)' }
    ]),

    /* ===== 6. Table Calculations ===== */
    L(5, 'Running totals', [SRC.tcalc, SRC.quicktc], [
      { t: 'Calculations on the view', k: 'concept', ws: true, v: { cols: [d('Order Date', 'TMONTH')], rows: [{ f: 'Sales', tc: { type: 'RT' } }] }, b: `<p><b>Table calculations</b> transform the values that are already in the view: a virtual table defined by the dimensions in the view. They're computed on this local data, after filters and aggregation.</p><p>A <b>running total</b> adds each month to all the months before it. The △ on the pill marks a table calculation. Click the pill to switch it off and compare.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { cols: [d('Order Date', 'TMONTH')], rows: [m('Profit')] }, sol: { cols: [d('Order Date', 'TMONTH')], rows: [{ f: 'Profit', tc: { type: 'RT' } }] }, goal: 'Turn SUM(Profit) into a <b>running total</b> over time.', hint: 'Click the Profit pill › Quick table calculation › Running total.' }
    ]),
    L(5, 'Percent of total', [SRC.tctypes, SRC.quicktc], [
      { t: 'Shares of a whole', k: 'concept', ws: true, v: { rows: [d('Category')], cols: [{ f: 'Sales', tc: { type: 'PCT' } }] }, b: `<p><b>Percent of Total</b> divides each mark by the total of its partition. By default the whole table is one partition, so the bars add up to 100%.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [d('Region')], cols: [m('Sales')] }, sol: { rows: [d('Region')], cols: [{ f: 'Sales', tc: { type: 'PCT' } }] }, goal: 'Show each region\'s <b>percent of total</b> sales.', hint: 'Profit pill menu: Quick table calculation › Percent of total.' }
    ]),
    L(5, 'Compute using', [SRC.tcalc, SRC.tctypes], [
      { t: 'Addressing and partitioning', k: 'concept', ws: true, v: { rows: [d('Category')], cols: [d('Order Date', 'YEAR')], label: { f: 'Sales', tc: { type: 'PCT', by: 'Category' } } }, b: `<p>With several dimensions, a table calculation needs to know which direction to run. <b>Compute Using</b> sets the <b>addressing</b> field (what the calculation moves along); the remaining dimensions <b>partition</b> the table into separate pieces.</p><p>Here Percent of Total is computed along <b>Category</b>, so each year's column adds up to 100%. Change Compute Using to <b>Table</b> and every cell becomes a share of the grand total instead.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [d('Category')], cols: [d('Order Date', 'YEAR')], label: { f: 'Sales', tc: { type: 'PCT' } } }, sol: { rows: [d('Category')], cols: [d('Order Date', 'YEAR')], label: { f: 'Sales', tc: { type: 'PCT', by: 'Order Date@YEAR' } } }, goal: 'Change the calculation so each <b>Category row</b> adds up to 100% across the years.', hint: 'Compute using: YEAR(Order Date).' }
    ]),
    L(5, 'Table calc functions', [SRC.tcfns], [
      { t: 'RANK, RUNNING_SUM, LOOKUP', k: 'concept', ws: true, calcs: [['Profit Rank', 'RANK(SUM([Profit]))'], ['Change vs Prior', 'SUM([Sales]) - LOOKUP(SUM([Sales]), -1)']], v: { rows: [d('Sub-Category')], cols: [m('Profit'), m('Profit Rank')] }, ed: { name: 'Profit Rank', demo: 'RANK(SUM([Profit]))' }, b: `<p>You can also write table calculations yourself. Their arguments are aggregates. <code>RANK(SUM([Profit]))</code> ranks each mark (descending by default); <code>RUNNING_SUM</code>, <code>WINDOW_AVG</code> and <code>LOOKUP(expr, -1)</code> (the previous mark's value) are other common ones.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { cols: [d('Order Date', 'TMONTH')], rows: [m('Sales'), m('Avg of All Months')] }, ed: { name: 'Avg of All Months', start: '', sol: 'WINDOW_AVG(SUM([Sales]))' }, goal: 'Create <b>Avg of All Months</b>: the average monthly sales across the whole view (a flat reference line).', must: ['WINDOW_AVG'], hint: 'WINDOW_AVG(SUM([Sales]))' }
    ]),

    /* ===== 7. LOD Expressions ===== */
    L(6, 'FIXED', [SRC.lod], [
      { t: 'A level of your choosing', k: 'concept', ws: true, calcs: [['Customer Total', '{FIXED [Customer] : SUM([Sales])}']], v: { rows: [d('Region')], cols: [m('Sales'), m('Customer Total', 'AVG')] }, ed: { name: 'Customer Total', demo: '{FIXED [Customer] : SUM([Sales])}' }, b: `<p><b>Level of detail (LOD) expressions</b> compute an aggregate at a granularity you choose: <code>{FIXED | INCLUDE | EXCLUDE [dims] : aggregate}</code>.</p><p><code>{FIXED [Customer] : SUM([Sales])}</code> computes each customer's total, independent of the view. <code>AVG(Customer Total)</code> by Region is then the average customer's sales in each region. A FIXED expression gives the same result whatever the view.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [d('Category')], cols: [m('Sales'), m('Region Sales', 'MAX')] }, ed: { name: 'Region Sales', start: '{FIXED ', sol: '{FIXED [Region] : SUM([Sales])}' }, goal: 'Create <b>Region Sales</b>: total sales per <b>Region</b>, as a FIXED LOD.', hint: '{FIXED [Region] : SUM([Sales])}' }
    ]),
    L(6, 'INCLUDE', [SRC.lod], [
      { t: 'Finer than the view', k: 'concept', ws: true, calcs: [['Avg Customer Sales', 'AVG({INCLUDE [Customer] : SUM([Sales])})']], v: { rows: [d('Segment')], cols: [m('Sales'), m('Avg Customer Sales')] }, b: `<p><code>INCLUDE</code> computes using the listed dimensions <b>in addition</b> to those in the view, which is useful for a dimension that isn't in the view. <code>AVG({INCLUDE [Customer] : SUM([Sales])})</code> totals sales per customer within each segment, then averages those totals.</p><p>INCLUDE and EXCLUDE expressions are always measures, and their result changes with the view.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [d('Region')], cols: [m('Biggest Order')] }, ed: { name: 'Biggest Order', start: 'MAX({INCLUDE ', sol: 'MAX({INCLUDE [Order ID] : SUM([Sales])})' }, goal: 'Create <b>Biggest Order</b>: the largest total of any single <b>Order ID</b> in each mark.', hint: 'MAX({INCLUDE [Order ID] : SUM([Sales])})' }
    ]),
    L(6, 'EXCLUDE', [SRC.lod], [
      { t: 'Coarser than the view', k: 'concept', ws: true, calcs: [['Region Total', 'SUM({EXCLUDE [Category] : SUM([Sales])})']], v: { rows: [d('Region'), d('Category')], cols: [m('Sales'), m('Region Total')] }, b: `<p><code>EXCLUDE</code> removes dimensions from the view's level of detail. With Region and Category in the view, <code>{EXCLUDE [Category] : SUM([Sales])}</code> ignores Category and gives each region's total on every one of its rows: perfect for "share of region" calculations.</p>` },
      { t: 'Your turn', k: 'try', ws: true, v: { rows: [d('Region'), d('Category')], cols: [m('Share of Region')] }, ed: { name: 'Share of Region', start: 'SUM([Sales]) / ', sol: 'SUM([Sales]) / SUM({EXCLUDE [Category] : SUM([Sales])})', fmt: '%' }, goal: 'Create <b>Share of Region</b>: each row\'s sales divided by its region\'s total (exclude Category).', hint: 'SUM([Sales]) / SUM({EXCLUDE [Category] : SUM([Sales])})' }
    ]),
    L(6, 'LODs and filters', [SRC.lodfilters, SRC.order], [
      { t: 'FIXED ignores dimension filters', k: 'change', ws: true, ops: true, calcs: [['Region Sales', '{FIXED [Region] : SUM([Sales])}']], v: { rows: [d('Region')], cols: [m('Sales'), m('Region Sales', 'MAX')], filters: [{ f: 'Category', values: ['Technology'] }] }, b: `<p>In the order of operations, <b>FIXED</b> expressions are computed after context filters but <b>before dimension filters</b>. With Category filtered to Technology, SUM(Sales) shows technology sales, but Region Sales still shows each region's full total.</p><p>INCLUDE and EXCLUDE come after dimension filters, so they do respect them. To make a FIXED LOD respect a filter, add that filter to context.</p>` },
      { t: 'Your turn', k: 'try', ws: true, ops: true, calcs: [['Region Sales', '{FIXED [Region] : SUM([Sales])}']], v: { rows: [d('Region')], cols: [m('Sales'), m('Region Sales', 'MAX')], filters: [{ f: 'Category', values: ['Technology'] }] }, sol: { rows: [d('Region')], cols: [m('Sales'), m('Region Sales', 'MAX')], filters: [{ f: 'Category', values: ['Technology'], ctx: true }] }, goal: 'Make <b>Region Sales</b> respect the Category filter, so both columns match.', hint: 'Add the Category filter to context.' }
    ]),

    /* ===== 8. Interactivity ===== */
    L(7, 'Parameters', [SRC.params], [
      { t: 'A value the reader controls', k: 'concept', ws: true, ops: true, params: [['Top N', 5, { min: 1, max: 16 }]], v: { rows: [d('Customer')], cols: [m('Sales')], filters: [{ f: 'Customer', top: 'Top N', by: 'SUM([Sales])' }], sort: { dir: 'desc' } }, b: `<p>A <b>parameter</b> is a workbook variable, such as a number, date or string, that can replace a constant in a calculation, filter or reference line. Readers change it with a <b>parameter control</b> (or a parameter action).</p><p>This Top N filter uses the <b>Top N</b> parameter instead of a fixed 5. Move the slider.</p>` },
      { t: 'Your turn', k: 'try', ws: true, params: [['Target', 1000, { min: 0, max: 5000, step: 250 }]], v: { rows: [d('Customer')], cols: [m('Profit'), m('Above Target')] }, ed: { name: 'Above Target', start: '', sol: 'IF SUM([Profit]) >= [Target] THEN 1 ELSE 0 END' }, goal: 'Create <b>Above Target</b>: 1 when SUM(Profit) is at least the <b>[Target]</b> parameter, otherwise 0.', hint: 'IF SUM([Profit]) >= [Target] THEN 1 ELSE 0 END' }
    ]),
    L(7, 'Sets & groups', [SRC.sets], [
      { t: 'In or out', k: 'concept', ws: true, sets: [['Key Customers', 'Customer', ['Bruno Diaz', 'Jack Brown', 'Olivia Chen']]], groups: [['Product Group', 'Sub-Category', { 'Big ticket': ['Machines', 'Tables', 'Phones'], 'Everyday': ['Paper', 'Binders', 'Storage', 'Accessories', 'Chairs', 'Bookcases'] }]], v: { rows: [d('Key Customers')], cols: [m('Sales')], color: d('Product Group') }, b: `<p>A <b>set</b> is a custom field that splits members of a dimension into <b>In</b> and <b>Out</b>. Sets can be fixed (picked by hand) or dynamic (computed by a condition, such as top 3 by sales) so they update as the data changes.</p><p>A <b>group</b> combines members into higher-level categories: here sub-categories become "Big ticket" or "Everyday".</p>` },
      { t: 'Check yourself', k: 'try', ws: true, sets: [['Key Customers', 'Customer', ['Bruno Diaz', 'Jack Brown', 'Olivia Chen']]], v: { rows: [d('Key Customers')], cols: [m('Sales')] }, tool: Q('Which set updates by itself when new orders change who the top customers are?', ['A dynamic (computed) set', 'A fixed set picked by hand', 'A group'], 0, 'Dynamic sets are based on a condition or top N, so their members change with the data.') }
    ]),
    L(7, 'Dashboards & actions', [SRC.actions, SRC.dashactions], [
      { t: 'Use as filter', k: 'concept', dash: { a: { rows: [d('Region')], cols: [m('Sales')] }, b: { rows: [d('Sub-Category')], cols: [m('Profit')] }, act: 'filter' }, b: `<p>A <b>dashboard</b> combines several sheets. <b>Actions</b> make them work together:</p><ul><li><b>Filter</b>: use the data from one view to filter another.</li><li><b>Highlight</b>: colour the related marks and dim the rest.</li><li><b>Go to URL</b>, <b>Go to Sheet</b>, <b>Change Parameter</b> and <b>Change Set Values</b>.</li></ul><p>Click a region in the left sheet: the right sheet filters to that region (a sheet's <b>Use as Filter</b> option creates this action). Click again to clear.</p>` },
      { t: 'Highlight instead', k: 'query', dash: { a: { rows: [d('Region')], cols: [m('Sales')] }, b: { rows: [d('Customer')], cols: [m('Sales')] }, act: 'highlight' }, b: `<p>A <b>highlight</b> action keeps every mark but dims the ones that aren't related. Click a region: its customers stay bright.</p>` },
      { t: 'Check yourself', k: 'try', dash: { a: { rows: [d('Region')], cols: [m('Sales')] }, b: { rows: [d('Sub-Category')], cols: [m('Profit')] }, act: 'filter' }, tool: Q('Selecting a state on a map should show only that state\'s orders in a table on the same dashboard. Which action?', ['Filter', 'Highlight', 'Go to URL'], 0, 'Filter actions send the selected values as filters to the target sheet.') }
    ]),

    /* ===== 9. Share & Publish ===== */
    L(8, 'Publishing', [SRC.publish, SRC.publishsteps], [
      { t: 'Server, Cloud, Public', k: 'concept', v: { rows: [d('Category')], cols: [m('Sales')] }, b: `<p>To share with your team, publish to <b>Tableau Server</b> or <b>Tableau Cloud</b> (Server › Publish Workbook); people then open it in a browser or the Tableau mobile app. You need a site role that lets you publish, such as <b>Creator</b>.</p><p>Workbooks are <code>.twb</code> files (views plus a connection); a <b>packaged workbook</b> <code>.twbx</code> also bundles local data so someone without access to your files can open it. <b>Tableau Public</b> is free, but everything there is public.</p>` },
      { t: 'Check yourself', k: 'try', v: { rows: [d('Category')], cols: [m('Sales')] }, tool: Q('A colleague without access to your local Excel file needs to open your workbook in Tableau Desktop. What do you send?', ['A packaged workbook (.twbx)', 'A .twb workbook', 'A screenshot'], 0, 'A packaged workbook includes the local data with the workbook.') }
    ]),
    L(8, 'Project: profit drivers', [SRC.lod, SRC.order, SRC.tcalc], [
      { t: 'Put it together', k: 'concept', ws: true, ops: true, calcs: [['Profit Ratio', 'SUM([Profit]) / SUM([Sales])', '%'], ['Discount Band', 'IF [Discount] = 0 THEN "No discount" ELSEIF [Discount] <= 0.1 THEN "Small" ELSE "Large" END']], v: { rows: [d('Discount Band')], cols: [m('Profit Ratio'), { f: 'Sales', tc: { type: 'PCT' } }], filters: [{ f: 'Order Date', dp: 'YEAR', values: [2025] }] }, b: `<p>An analysis built from this course: a row-level calculation (Discount Band), an aggregate ratio (Profit Ratio), a percent-of-total table calculation, and a filter for 2025. The story is clear: big discounts wipe out profit.</p>` },
      { t: 'Your turn', k: 'try', ws: true, ops: true, calcs: [['Profit Ratio', 'SUM([Profit]) / SUM([Sales])', '%']], v: { rows: [], cols: [] }, sol: { rows: [d('Sub-Category')], cols: [m('Profit Ratio')], sort: { dir: 'asc' } }, sorted: true, goal: 'Show <b>Profit Ratio</b> for each <b>Sub-Category</b>, sorted with the <b>worst</b> ratio at the top.', hint: 'Sub-Category on Rows, Profit Ratio on Columns, sort ascending.' }
    ])
  ];
  const API = { CHAPTERS, LESSONS, SRC };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.COURSE = API;
})(this);
