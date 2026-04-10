export function parseCSV(text) {
  const lines = text.trim().split('\n');
  if (lines.length === 0) return [];
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map(line => {
    const fields = [];
    let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') { inQ = !inQ; }
      else if (c === ',' && !inQ) { fields.push(cur); cur = ''; }
      else { cur += c; }
    }
    fields.push(cur);
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = (fields[i] || '').trim().replace(/^"|"$/g, '');
    });
    return obj;
  });
}

export function badgeClass(badge) {
  const b = (badge || '').toLowerCase();
  if (b.includes('насос') || b.includes('pump'))   return 'badge-pump';
  if (b.includes('чехол') || b.includes('cover'))  return 'badge-cover';
  if (b.includes('химия') || b.includes('ремонт') || b.includes('набор ухода')) return 'badge-chem';
  if (b.includes('лестница'))                       return 'badge-ladder';
  if (b.includes('фильтр') && !b.includes('насос')) return 'badge-sand';
  if (['лодочка','круг','жилет','нарукавники','очки','матрас','шарики','батут','бол-пит','аквапарк'].some(t => b.includes(t))) return 'badge-toy';
  if (b.includes('тент') || b.includes('пляжный'))  return 'badge-tent';
  return 'badge-pool';
}

export function fmtPrice(p) {
  return parseInt(p).toLocaleString('ru-RU');
}

export function stockInfo(s) {
  const n = parseInt(s);
  if (isNaN(n) || n === 0) return { label: 'Под заказ', cls: 'stock-order' };
  if (n <= 5)              return { label: `Осталось: ${n} шт`, cls: 'stock-low' };
  return                          { label: `${n} шт`, cls: 'stock-ok' };
}