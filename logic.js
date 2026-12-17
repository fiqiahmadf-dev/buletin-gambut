// Perhitungan murni (tanpa DOM): parsing, imputasi, evaluasi, proyeksi, risiko.
const VARS = [
  { key: 'wt', label: 'Muka air tanah (m)' },
  { key: 'sm', label: 'Kelembapan tanah (%)' },
  { key: 'rf', label: 'Curah hujan' },
  { key: 'temp', label: 'Suhu permukaan (°C)' },
];
const LEVELS = ['Rendah', 'Sedang', 'Tinggi', 'Ekstrem'];

// CSV memakai desimal koma di dalam tanda kutip.
function parseCSV(text) {
  return text.trim().split(/\r*\n/).slice(1).filter(Boolean).map(line => {
    const c = line.match(/("[^"]*"|[^,]*)(,|$)/g).map(s => s.replace(/,$/, '').replace(/"/g, '').trim());
    const num = s => (s ? Number(s.replace(',', '.')) : null);
    return { day: Number(c[0]), temp: num(c[1]), wt: num(c[2]), sm: num(c[3]), rf: num(c[4]) };
  });
}

// Interpolasi linier; ujung deret diisi nilai terdekat.
function linear(a) {
  return a.map((v, i) => {
    if (v !== null) return v;
    let l = i - 1, r = i + 1;
    while (l >= 0 && a[l] === null) l--;
    while (r < a.length && a[r] === null) r++;
    if (l < 0) return a[r];
    if (r >= a.length) return a[l];
    return a[l] + (a[r] - a[l]) * (i - l) / (r - l);
  });
}

// Rata-rata bergerak terpusat: nilai asli dalam ±w hari (melebar bila kosong).
function moving(a, w = 3) {
  return a.map((v, i) => {
    if (v !== null) return v;
    for (let k = w; k < a.length; k++) {
      const near = a.slice(Math.max(0, i - k), i + k + 1).filter(x => x !== null);
      if (near.length) return near.reduce((s, x) => s + x, 0) / near.length;
    }
    return null;
  });
}
const METHODS = { 'Interpolasi linier': linear, 'Rata-rata bergerak ±3 hari': moving };

// Sembunyikan 10% nilai diketahui, 30 ulangan, benih tetap agar bisa diulang.
function evaluate(a) {
  let seed = 42;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const known = a.map((v, i) => (v === null ? -1 : i)).filter(i => i >= 0);
  const acc = Object.keys(METHODS).map(name => ({ name, se: 0, n: 0, ape: 0, m: 0 }));
  for (let rep = 0; rep < 30; rep++) {
    const pool = [...known], hidden = [], copy = [...a];
    while (hidden.length < Math.round(known.length * 0.1))
      hidden.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    hidden.forEach(i => (copy[i] = null));
    acc.forEach(s => {
      const out = METHODS[s.name](copy);
      hidden.forEach(i => {
        s.se += (out[i] - a[i]) ** 2; s.n++;
        if (a[i] !== 0) { s.ape += Math.abs((out[i] - a[i]) / a[i]); s.m++; }
      });
    });
  }
  return acc.map(s => ({ name: s.name, rmse: Math.sqrt(s.se / s.n), mape: 100 * s.ape / s.m }));
}

// Regresi linier pada n titik terakhir, diteruskan h langkah.
function project(a, n = 7, h = 4) {
  const y = a.slice(-n), mx = (y.length - 1) / 2;
  const my = y.reduce((s, v) => s + v, 0) / y.length;
  let num = 0, den = 0;
  y.forEach((v, i) => { num += (i - mx) * (v - my); den += (i - mx) ** 2; });
  const b = den ? num / den : 0;
  return Array.from({ length: h }, (_, k) => my + b * (y.length + k - mx));
}

// Aturan risiko: 0 Rendah, 1 Sedang, 2 Tinggi, 3 Ekstrem.
function risk(wt, sm, rain7) {
  if (wt >= -0.4) return 0;
  if (wt >= -0.7) return 1;
  return sm < 40 && rain7 < 0.1 ? 3 : 2;
}
