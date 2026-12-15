/* Learn Tableau: sample "Orders" data (made up), in the style of a store's order lines. */
(function (root) {
  let seed = 42; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const SUB = {
    Furniture: [['Chairs', 180, 0.08], ['Tables', 420, -0.05], ['Bookcases', 260, 0.02]],
    'Office Supplies': [['Paper', 25, 0.4], ['Binders', 35, 0.3], ['Storage', 90, 0.12]],
    Technology: [['Phones', 380, 0.15], ['Accessories', 120, 0.22], ['Machines', 650, 0.06]]
  };
  const CUST = [['Aiko Mori', 'Consumer', 'West', 'Seattle'], ['Bruno Diaz', 'Corporate', 'East', 'Boston'], ['Chloe Martin', 'Consumer', 'South', 'Atlanta'], ['Dev Patel', 'Home Office', 'Central', 'Chicago'],
    ['Elena Rossi', 'Corporate', 'West', 'Denver'], ['Femi Adeyemi', 'Consumer', 'East', 'New York'], ['Grace Kim', 'Home Office', 'West', 'Portland'], ['Hugo Weber', 'Corporate', 'Central', 'Dallas'],
    ['Isha Nair', 'Consumer', 'South', 'Miami'], ['Jack Brown', 'Consumer', 'Central', 'Detroit'], ['Kara Lund', 'Corporate', 'East', 'Philadelphia'], ['Leo Santos', 'Home Office', 'South', 'Houston'],
    ['Maya Cohen', 'Consumer', 'West', 'San Diego'], ['Nils Berg', 'Corporate', 'Central', 'Minneapolis'], ['Olivia Chen', 'Consumer', 'East', 'Pittsburgh'], ['Pablo Ruiz', 'Home Office', 'South', 'Nashville']];
  const MODES = ['Standard Class', 'Standard Class', 'Second Class', 'First Class', 'Same Day'];
  const pad = n => String(n).padStart(2, '0');
  const rows = [];
  for (let k = 0; k < 220; k++) {
    const day = Math.floor(rnd() * 730); const d = new Date(Date.UTC(2024, 0, 1) + day * 864e5);
    const cat = pick(Object.keys(SUB)); const [sub, price, margin] = pick(SUB[cat]); const c = pick(CUST);
    const qty = 1 + Math.floor(rnd() * 6); const disc = pick([0, 0, 0, 0.1, 0.2, 0.3]);
    const sales = Math.round(price * qty * (1 - disc) * (0.8 + rnd() * 0.4) * 100) / 100;
    const profit = Math.round(sales * (margin - disc * 0.9 + (rnd() - 0.5) * 0.1) * 100) / 100;
    rows.push([null, `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`, pick(MODES), c[0], c[1], c[2], c[3], cat, sub, sales, qty, disc, profit]);
  }
  rows.sort((a, b) => a[1] < b[1] ? -1 : 1).forEach((r, i) => { r[0] = 'ORD-' + (1001 + i); });
  const FIELDS = [
    { name: 'Order ID', role: 'dim', type: 'str' }, { name: 'Order Date', role: 'dim', type: 'date' }, { name: 'Ship Mode', role: 'dim', type: 'str' },
    { name: 'Customer', role: 'dim', type: 'str' }, { name: 'Segment', role: 'dim', type: 'str' }, { name: 'Region', role: 'dim', type: 'str' }, { name: 'City', role: 'dim', type: 'str' },
    { name: 'Category', role: 'dim', type: 'str' }, { name: 'Sub-Category', role: 'dim', type: 'str' },
    { name: 'Sales', role: 'mea', type: 'num' }, { name: 'Quantity', role: 'mea', type: 'num', fmt: 'int' }, { name: 'Discount', role: 'mea', type: 'num', fmt: '%' }, { name: 'Profit', role: 'mea', type: 'num' }
  ];
  const TARGETS = [['Central', 30000], ['East', 30000], ['South', 25000], ['West', 35000]];
  const API = { DEF: () => ({ fields: FIELDS, rows: rows.map(r => r.slice()) }), TARGETS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TABDATA = API;
})(this);
