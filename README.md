# Buletin Risiko Kebakaran Gambut Sabangau
Konsep 7 (NIM berakhiran 7): Buletin Risiko Mingguan, siap cetak/PDF. HTML, CSS, JavaScript tanpa pustaka.

## Menjalankan
`python -m http.server 8000`, lalu buka http://localhost:8000.

## Tangkapan layar
![halaman utama](halaman_utama.png)

## Ringkasan
RMSE (10% disembunyikan, 30 ulangan):

| Variabel | Linier | Rata-rata bergerak | Terbaik |
|---|---|---|---|
| Muka air (m) | 0,0346 | 0,0432 | Linier |
| Kelembapan (%) | 2,079 | 3,027 | Linier |
| Curah hujan | 0,0195 | 0,0179 | Rata-rata bergerak |
| Suhu (°C) | 1,328 | 1,265 | Rata-rata bergerak |

Buletin memakai interpolasi linier karena jauh lebih baik pada muka air, penentu utama risiko. MAPE curah hujan tidak bermakna karena nilainya mendekati nol.

Aturan risiko: Rendah bila muka air ≥ −0,4 m; Sedang bila ≥ −0,7 m; Tinggi bila < −0,7 m; Ekstrem bila < −0,7 m, kelembapan < 40%, dan hujan 7 hari < 0,1.

Keterbatasan: ambang selain −0,4 m adalah asumsi, data tanpa tanggal, proyeksi sederhana. Bukan alat peringatan resmi.

## Sumber
Data Sabangau dari dosen; Mahdiyasa dkk. (2025), doi:10.1016/j.ecoinf.2025.103532; Taufik dkk. (2022); Syam’ani (2025); github.com/mellygsln/peatfr (dipelajari, tidak disalin); PP No. 57 Tahun 2016. Dibuat dengan bantuan AI (Claude).
