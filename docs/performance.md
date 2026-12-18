# Performa TOKU-UP

## Hasil lokal 19 Desember 2026

Median tiga kali per kombinasi. Build produksi di server PHP lokal tanpa kompresi aset. Angka ini bukan hasil VPS. Variasi beban mesin, jaringan, isi database dan font eksternal memengaruhi skor. Jangan bandingkan langsung dengan skor 58 dari perangkat pengguna.

| Halaman | Mode | Performance | Request | Transfer MB | LCP detik | TBT ms |
|---|---|---:|---:|---:|---:|---:|
| Landing | Mobile | 36 ke 41 | 318 ke 53 | 8,03 ke 1,70 | 17,80 ke 11,68 | 839 ke 605 |
| Landing | Desktop | 62 ke 69 | 321 ke 56 | 8,08 ke 1,94 | 4,47 ke 2,66 | 38 ke 116 |
| Pra-rilis | Mobile | 49 ke 56 | 284 ke 20 | 6,67 ke 1,31 | 13,87 ke 8,33 | 338 ke 173 |
| Pra-rilis | Desktop | 78 ke 88 | 284 ke 20 | 6,67 ke 1,31 | 2,58 ke 1,55 | 0 ke 1 |

Target 90 belum tercapai. TBT desktop landing naik; ukur ulang pada runner yang tenang sebelum menyimpulkan penyebab. CLS di bawah 0,02. Aksesibilitas lokal tetap 92 pada landing (kontras dan target sentuh), 100 pada pra-rilis. Best Practices 100, SEO 69 pada konfigurasi tanpa indeks. Tidak mengubah aturan SEO beta.

Audit statis: 81 entri halaman. JS awal gzip landing 242 ke 222 KiB, roadmap 294 ke 273, presentasi siswa 459 ke 337, mode presentasi admin 469 ke 162, konten superadmin 482 ke 362. Pemuatan PDF, editor atau live class bisa menambah ukuran setelah fitur dibuka. Landing diperiksa di lima lebar layar tanpa overflow horizontal. Tiga dashboard diuji pada tingkat HTTP dan query dengan akun testing, bukan skor Lighthouse. Uji interaktif di bawah tetap diperlukan.

## Mengukur tanpa mengganggu Vite

- Jalankan `npm ci`, `npm run build`, lalu `npm run perf:audit`. Skrip membaca manifest produksi dan menghitung setiap dependensi statis sekali per halaman. Angka gzip adalah estimasi, bukan ukuran transfer VPS. Impor dinamis, font eksternal, gambar, dan audio tidak termasuk JS awal.
- Untuk Lighthouse, gunakan Chrome dan database MySQL lokal khusus `Project_japan_test` yang sudah dimigrasikan, konfigurasi Laravel testing, dan tanpa config cache produksi. Jangan jalankan bersamaan dengan tes yang me-refresh database. Server sementara hanya mendengarkan di 127.0.0.1:18941 dan mengabaikan public/hot. Tidak ada seeder produksi.
- Contoh PowerShell (untuk Linux sesuaikan direktori sementara dan CHROME_PATH seperti workflow):

```powershell
$env:PERF_TOOLS="$env:TEMP/toku-perf-tools"
npm install --prefix "$env:PERF_TOOLS" --ignore-scripts lighthouse@12.8.2 puppeteer-core@24.24.1
$env:CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe"
npm run perf:lighthouse
```

- Dua URL publik lokal: / (pra-rilis dimatikan di proses testing) dan /release-soon. PERF_PATHS menerima daftar path lokal dipisahkan koma. Tiga sesi Chrome baru per mode, median setiap metrik, tanpa cookie pengguna. Jangan masukkan halaman privat yang mengalihkan ke login. Audit ini tidak mengukur INP pengguna nyata.
- Laporan JSON di storage/logs/perf-*.json. Header Server-Timing hanya untuk router pengujian. Lihat waktu DB, jumlah query, waktu Laravel, dan ukuran HTML pada log. Untuk regresi data privat, jalankan `php artisan test tests/Feature/PagePerformanceTest.php` dengan DB testing terisolasi.
- CI mengunggah laporan selama 7 hari dan memberi peringatan jika JS naik lebih dari 10% atau skor median turun lebih dari 5 poin. Bandingkan mesin dan kondisi yang sama sebelum menyimpulkan regresi. Baseline awal dari Windows lokal, bukan runner GitHub atau VPS. Untuk kalibrasi ulang hanya setelah review: jalankan masing-masing perintah npm dengan `-- --baseline` dan tinjau diff kedua JSON di docs.
- Target: landing dan dashboard 90, halaman kompleks 85, LCP <= 2,5 detik, CLS <= 0,1, TBT <= 200 ms. Periksa INP p75 <= 200 ms dari data lapangan bila tersedia dan diizinkan. Jangan mengaktifkan indexing pada halaman privat atau saat pra-rilis demi skor.

## Verifikasi VPS setelah deploy

GET publik pada saat audit: aset JS 337.871 byte dan CSS 376.501 byte, tanpa Content-Encoding atau Cache-Control meski gzip dan br ditawarkan. Ini pemeriksaan dari luar, bukan inspeksi konfigurasi internal. Contoh opsional: [nginx-vite-assets.conf](nginx-vite-assets.conf). Tinjau lokasi yang sudah ada sebelum memasukkannya ke server HTTPS aplikasi, bukan LiveKit. Contoh memakai expires untuk menghasilkan max-age tanpa menimpa header keamanan. Jangan tempel jika ada lokasi yang bertentangan; gabungkan dengan konfigurasi aktif.

1. Periksa `sudo nginx -T` secara lokal di VPS, `php-fpm8.3 -i` untuk OPcache FPM, dan status PHP-FPM. Jangan bagikan keluaran berisi rahasia. Pastikan public/hot tidak ada dan public/build/manifest.json berasal dari commit yang sama.
2. Ambil URL JS/CSS ber-hash terbaru dari Network. Uji GET, bukan hanya HEAD:
   `curl -sS --compressed -D - -o /dev/null https://tokuup.com/build/assets/NAMA-FILE`.
   Periksa Content-Type, Content-Encoding, Vary, Cache-Control dan 200. Ulangi untuk HTML dan request X-Inertia. HTML dan data akun tidak boleh mendapat cache publik.
3. Bila belum ada, gabungkan gzip untuk application/javascript, text/javascript, text/css, image/svg+xml dan application/json dengan gzip_vary on pada konfigurasi yang berlaku. Brotli hanya jika modul tersedia. Hindari kompresi ulang WebP, audio dan video.
4. Hanya untuk aset Vite ber-hash di /build/assets/ gunakan max-age=31536000 pada respons sukses. Tambahkan immutable hanya jika kebijakan header yang ada dapat dipertahankan tanpa duplikasi. Pertahankan 404 untuk file hilang. Jangan gunakan untuk manifest, HTML, route Inertia, API, atau pembayaran. Jangan hapus chunk versi lama selama pengguna masih membuka sesi sebelumnya.
5. Simpan cadangan konfigurasi sebelum perubahan. Jalankan `sudo nginx -t` sebelum reload. Bila gagal atau header keliru, pulihkan konfigurasi sebelumnya, validasi dan reload. Rollback aplikasi dengan mengembalikan release PHP dan build yang berpasangan. Tidak ada migrasi skema untuk optimasi ini.

## Pemeriksaan manual sebelum rilis

Uji 360, 390, 768, 1366, dan 1920 px: hero dan navigasi guest, empat preset profil, pertukaran akun, chat dan status belum dibaca, Grammar dan Dokkai, audio/kanvas Moji-Goi, progres dan XP, editor berita, spreadsheet, navigasi ujian dan pembayaran sandbox. Uji juga pembukaan PDF, fullscreen, izin perangkat serta sesi LiveKit dengan dua klien. Pantau Console dan Network untuk 404 chunk, worker, dan kesalahan saat mengakses fitur pertama kali.
