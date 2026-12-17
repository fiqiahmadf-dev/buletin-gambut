const $ = id => document.getElementById(id);
const ACTIONS = [
  'Pantau rutin dan pastikan sekat kanal berfungsi.',
  'Periksa sekat kanal, mulai pembasahan di titik kering, tambah patroli mingguan.',
  'Patroli harian, siapkan pompa dan sumur bor, larang aktivitas berapi.',
  'Siagakan regu pemadam, lakukan pembasahan segera, koordinasikan dengan BPBD.',
];
const fmt = (v, d = 2) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
let raw, lin, mov;

function load(text) {
  raw = parseCSV(text);
  const fill = f => {
    const cols = VARS.map(v => f(raw.map(r => r[v.key])));
    return raw.map((r, i) => Object.fromEntries([['day', r.day], ...VARS.map((v, j) => [v.key, cols[j][i]])]));
  };
  lin = fill(linear); mov = fill(moving);
  const weeks = Math.ceil(raw.length / 7);
  $('week').innerHTML = Array.from({ length: weeks }, (_, i) =>
    `<option value="${i}">Minggu ${i + 1} (hari ${i * 7 + 1}–${Math.min(i * 7 + 7, raw.length)})</option>`).join('');
  $('week').value = weeks - 1;
  renderBulletin(); renderChart(); renderEval(); renderTable();
}

const rain7 = i => lin.slice(Math.max(0, i - 6), i + 1).reduce((s, r) => s + r.rf, 0);
const level = i => risk(lin[i].wt, lin[i].sm, rain7(i));
const badge = l => `<span class="badge l${l}">${LEVELS[l]}</span>`;

function renderBulletin() {
  const start = $('week').value * 7, end = Math.min(start + 7, raw.length) - 1;
  const idx = Array.from({ length: end - start + 1 }, (_, k) => start + k);
  const worst = Math.max(...idx.map(level));
  const avg = k => idx.reduce((s, i) => s + lin[i][k], 0) / idx.length;
  const below = idx.filter(i => lin[i].wt < -0.4).length;
  $('status').className = 'status l' + worst;
  $('status').innerHTML = `<p>Status risiko tertinggi, hari ${start + 1}–${end + 1}</p><strong>${LEVELS[worst]}</strong><p>${ACTIONS[worst]}</p>`;
  $('summary').textContent = `Muka air tanah rata-rata ${fmt(avg('wt'))} m dan berada di bawah ambang −0,4 m selama ${below} dari ${idx.length} hari. Kelembapan tanah rata-rata ${fmt(avg('sm'), 1)}%, suhu rata-rata ${fmt(avg('temp'), 1)} °C.`;
  $('daily').innerHTML = idx.map(i => {
    const cell = (k, d) => `<td class="${raw[i][k] === null ? 'filled' : ''}">${fmt(lin[i][k], d)}${raw[i][k] === null ? '*' : ''}</td>`;
    return `<tr><th>${raw[i].day}</th>${cell('wt', 2)}${cell('sm', 1)}${cell('rf', 3)}${cell('temp', 1)}<td>${badge(level(i))}</td></tr>`;
  }).join('');
  // Proyeksi hanya memakai data sampai akhir minggu terpilih.
  $('forecast').innerHTML = project(lin.slice(0, end + 1).map(r => r.wt)).map((wt, k) =>
    `<tr><th>+${k + 1} hari</th><td>${fmt(wt)}</td><td>${badge(risk(wt, lin[end].sm, rain7(end)))}</td></tr>`).join('');
}

function renderChart() {
  const k = $('variable').value, W = 720, H = 260, P = 44;
  const vals = [...lin, ...mov].map(r => r[k]);
  if (k === 'wt') vals.push(-0.4);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const x = i => P + i * (W - P - 8) / (raw.length - 1);
  const y = v => H - 24 - (v - lo) / (hi - lo || 1) * (H - 36);
  let path = '', pen = 'M', marks = '';
  raw.forEach((r, i) => {
    if (r[k] === null) {
      pen = 'M';
      marks += `<line class="gap" x1="${x(i)}" x2="${x(i)}" y1="12" y2="${H - 24}"/><circle class="pl" cx="${x(i)}" cy="${y(lin[i][k])}" r="4"/><rect class="pm" x="${x(i) - 3}" y="${y(mov[i][k]) - 3}" width="6" height="6"/>`;
    } else { path += `${pen}${x(i)} ${y(r[k])} `; pen = 'L'; }
  });
  const axis = [lo, (lo + hi) / 2, hi].map(v => `<text x="${P - 6}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join('');
  const limit = k === 'wt' ? `<line class="limit" x1="${P}" x2="${W}" y1="${y(-0.4)}" y2="${y(-0.4)}"/>` : '';
  $('chart').innerHTML = `${axis}<text x="${P}" y="${H - 6}">Hari ${raw[0].day}</text><text x="${W}" y="${H - 6}" text-anchor="end">Hari ${raw.at(-1).day}</text>${limit}<path d="${path}"/>${marks}`;
}

function renderEval() {
  $('eval').innerHTML = VARS.map(v => {
    const res = evaluate(raw.map(r => r[v.key]));
    const best = Math.min(...res.map(r => r.rmse));
    return res.map(r => `<tr class="${r.rmse === best ? 'best' : ''}"><th>${v.label}</th><td>${r.name}</td><td>${fmt(r.rmse, 4)}</td><td>${fmt(r.mape)}%</td></tr>`).join('');
  }).join('');
}

function renderTable() {
  $('all').innerHTML = raw.map(r => `<tr><th>${r.day}</th>${VARS.map(v =>
    r[v.key] === null ? '<td class="filled">hilang</td>' : `<td>${fmt(r[v.key], 3)}</td>`).join('')}</tr>`).join('');
}

function exportCSV() {
  const rows = ['hari,muka_air,kelembapan,hujan,suhu,risiko', ...lin.map((r, i) =>
    [r.day, r.wt, r.sm, r.rf, r.temp, LEVELS[level(i)]].join(','))];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' }));
  a.download = 'hasil-buletin.csv';
  a.click();
}

$('variable').innerHTML = VARS.map(v => `<option value="${v.key}">${v.label}</option>`).join('');
$('week').onchange = renderBulletin;
$('variable').onchange = renderChart;
$('print').onclick = () => window.print();
$('export').onclick = exportCSV;
$('upload').onchange = async e => e.target.files[0] && load(await e.target.files[0].text());
fetch('data.csv').then(r => { if (!r.ok) throw 0; return r.text(); }).then(load)
  .catch(() => ($('summary').textContent = 'Data gagal dimuat. Jalankan lewat server lokal atau unggah CSV.'));
