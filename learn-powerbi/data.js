/* Learn Power BI: sample data (made up). A small star schema: Sales facts with Product, Customer and Date dimensions. */
(function (root) {
  let seed = 13; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const PRODUCTS = [
    [1, 'Trail Bike', 'Bikes', 'Red', 520, 900], [2, 'City Bike', 'Bikes', 'Blue', 310, 600], [3, 'Kids Bike', 'Bikes', 'Red', 140, 250],
    [4, 'Helmet', 'Accessories', 'Black', 22, 60], [5, 'Bike Lock', 'Accessories', 'Black', 9, 25], [6, 'Water Bottle', 'Accessories', 'Blue', 2, 8],
    [7, 'Jersey', 'Clothing', 'Red', 18, 45], [8, 'Gloves', 'Clothing', 'Black', 6, 20]
  ];
  const CUSTOMERS = [
    [101, 'Asha Rao', 'Chennai', 'South', 'Consumer'], [102, 'Ben Okafor', 'Lagos', 'West', 'Business'], [103, 'Chen Li', 'Shanghai', 'East', 'Consumer'],
    [104, 'Dana Silva', 'Lisbon', 'West', 'Consumer'], [105, 'Eli Novak', 'Prague', 'North', 'Business'], [106, 'Fatima Zahra', 'Rabat', 'South', 'Consumer'],
    [107, 'Gita Patel', 'Pune', 'West', 'Business'], [108, 'Hiro Tanaka', 'Osaka', 'East', 'Consumer'], [109, 'Ines Duarte', 'Porto', 'South', 'Business'], [110, 'Jonas Berg', 'Oslo', 'North', 'Consumer']
  ];
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DATES = [];
  for (let t = Date.UTC(2024, 0, 1); t <= Date.UTC(2025, 11, 31); t += 864e5) { const d = new Date(t); const m = d.getUTCMonth(); DATES.push([iso(d), d.getUTCFullYear(), m + 1, MON[m], 'Q' + (Math.floor(m / 3) + 1), `${d.getUTCFullYear()}-${pad(m + 1)}`]); }
  const SALES = [];
  for (let k = 0; k < 110; k++) {
    const day = Math.floor(rnd() * 700) + 10; const d = new Date(Date.UTC(2024, 0, 1) + day * 864e5);
    const p = pick(PRODUCTS); const c = pick(CUSTOMERS); const q = p[2] === 'Bikes' ? 1 + Math.floor(rnd() * 2) : 1 + Math.floor(rnd() * 5);
    const ship = new Date(d.getTime() + (2 + Math.floor(rnd() * 6)) * 864e5);
    SALES.push([1001 + k, iso(d), iso(ship), p[0], c[0], q, p[5]]);
  }
  SALES.sort((a, b) => a[1] < b[1] ? -1 : 1).forEach((r, i) => { r[0] = 1001 + i; });
  const DEF = () => ({
    tables: {
      Sales: { cols: ['OrderID', 'OrderDate', 'ShipDate', 'ProductKey', 'CustomerKey', 'Quantity', 'UnitPrice'], rows: SALES.map(r => r.slice()) },
      Product: { cols: ['ProductKey', 'Product', 'Category', 'Color', 'Cost', 'ListPrice'], rows: PRODUCTS.map(r => r.slice()) },
      Customer: { cols: ['CustomerKey', 'Customer', 'City', 'Region', 'Segment'], rows: CUSTOMERS.map(r => r.slice()) },
      Date: { cols: ['Date', 'Year', 'MonthNum', 'Month', 'Quarter', 'YearMonth'], rows: DATES.map(r => r.slice()), sortBy: { Month: 'MonthNum' } }
    },
    rels: [
      { from: 'Sales[ProductKey]', to: 'Product[ProductKey]' },
      { from: 'Sales[CustomerKey]', to: 'Customer[CustomerKey]' },
      { from: 'Sales[OrderDate]', to: 'Date[Date]' },
      { from: 'Sales[ShipDate]', to: 'Date[Date]', active: false }
    ],
    dateTable: { t: 'Date', c: 'Date' }
  });
  const API = { DEF, PRODUCTS, CUSTOMERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.PBIDATA = API;
})(this);
