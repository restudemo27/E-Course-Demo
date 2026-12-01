# Syarifah Course — Versi Demo

Ini adalah **versi demo** aplikasi bimbel Syarifah Course. Tampilannya sama dengan web asli, tetapi:

- **tidak terhubung** ke Google Sheets, Google Drive, Apps Script, atau data asli,
- semua nama, nilai, jadwal, dan tagihan adalah **data contoh**,
- perubahan yang dibuat pengunjung hanya tersimpan di **browser pengunjung itu sendiri**.

Jadi demo ini aman dibagikan ke calon siswa, orang tua, atau rekan pengajar.

---

## Akun demo

Semua akun memakai kata sandi **`demo1234`**. Di halaman login juga ada tombol **Admin / Guru / Siswa** untuk masuk dengan sekali klik.

| Peran | Pilih tab | Nama pengguna |
|---|---|---|
| Admin | Guru / Pengelola | `admin@syarifah.demo` |
| Guru | Guru / Pengelola | `guru@syarifah.demo` |
| Siswa | Siswa | `SC26001` (nomor tahun mengikuti tahun berjalan, misalnya `SC27001` di tahun 2027) |

Di setiap halaman ada **tombol oranye "DEMO"** di pojok layar. Tombol itu dipakai untuk:

- pindah akun (Admin, Guru, atau Siswa),
- **Reset data demo**, yaitu mengembalikan semua data ke kondisi awal.

---

## Cara memasang di GitHub Pages (±10 menit, tanpa menulis kode)

> ⚠️ **Penting:** pasang demo di **repository baru**. Jangan memasukkan berkas demo ke folder atau repository web utama Syarifah Course.

1. Masuk ke https://github.com. Akun yang sama dengan web utama boleh dipakai.
2. Buka https://github.com/new, lalu isi:
   - **Repository name:** `syarifah-course-demo`
   - Pilih **Public**
   - **Jangan** centang "Add a README file"

   Klik **Create repository**.
3. Di halaman repository yang masih kosong, klik tautan **uploading an existing file**.
4. Buka folder `syarifah-course-demo` di komputer. Pilih **semua isinya** (tekan **Ctrl + A**), lalu seret ke area unggah di GitHub.
   - Yang diseret adalah **isi** foldernya (`index.html`, folder `css`, `js`, `demo`, berkas `.nojekyll`, dan `README.md`), **bukan** folder `syarifah-course-demo` itu sendiri.
   - Tunggu sampai semua berkas selesai terunggah. Ada sekitar 23 berkas.
5. Klik **Commit changes**.
6. Kalau berkas `.nojekyll` tidak ikut terunggah:
   1. Klik **Add file → Create new file**.
   2. Beri nama `.nojekyll`, biarkan isinya kosong.
   3. Klik **Commit changes**.
7. Buka **Settings → Pages**. Pada bagian **Build and deployment**, isi:
   - **Source:** Deploy from a branch
   - **Branch:** `main`, folder **`/ (root)`**

   Klik **Save**.
8. Tunggu 1–2 menit, lalu muat ulang halaman Settings → Pages. Alamat demo akan muncul, misalnya:
   `https://NAMA-AKUN-GITHUB.github.io/syarifah-course-demo/`

Bagikan alamat itu kepada siapa pun yang ingin mencoba aplikasinya.

### Cara lain: lewat PowerShell (bagi yang sudah terbiasa `git push`)

Jalankan di dalam folder `syarifah-course-demo`. Ganti `NAMA-AKUN-GITHUB` dengan nama akun Anda.

```
git init
git add -A
git commit -m "Demo Syarifah Course"
git branch -M main
git remote add origin https://github.com/NAMA-AKUN-GITHUB/syarifah-course-demo.git
git push -u origin main
```

Setelah itu lanjutkan dari langkah 7 di atas.

---

## Mencoba di komputer sendiri (tanpa GitHub)

Browser tidak bisa menjalankan demo dengan klik dua kali pada `index.html`. Jalankan ini di PowerShell, di dalam folder demo:

```
python -m http.server 8000
```

Lalu buka **http://localhost:8000** di Chrome atau Edge. Tekan **Ctrl + C** di PowerShell untuk menghentikannya.

---

## Batasan versi demo

- **Data hanya tersimpan di browser yang sedang dipakai.** Perangkat lain, atau browser lain, menampilkan data awal.
- **Data disegarkan otomatis.** Kalau belum ada yang diubah, data contoh dibuat ulang setiap hari agar jadwal dan tagihan selalu mengikuti tanggal hari ini. Kalau sudah ada perubahan, data dibuat ulang setelah 7 hari.
- **Import langsung dari Google Sheets tidak tersedia**, karena demo tidak terhubung ke akun Google. Import lewat berkas CSV tetap bisa dicoba.
- **Unggah materi** dibatasi 2 MB per berkas. Pratinjau tersedia untuk PDF dan gambar. Berkas Word, PowerPoint, dan Excel bisa diunduh, tetapi tidak bisa dipratinjau seperti di Google Drive.
- Tombol "Cetak / PDF" mengunduh berkas PDF materinya.
- **Jangan memasukkan data asli** (nama siswa sungguhan, nomor HP, atau data pembayaran) ke demo ini.

---

## Pertanyaan umum

**Apakah demo ini bisa mengubah data di web utama?**
Tidak. Demo tidak memiliki alamat server Apps Script dan tidak menyimpan apa pun di Google. Meskipun dipasang di akun GitHub yang sama, data demo disimpan dengan nama terpisah di browser, jadi tidak bercampur dengan login web utama.

**Pengunjung lupa sandi atau datanya berantakan?**
Klik tombol oranye **DEMO**, lalu pilih **Reset data demo**.

**Bagaimana memperbarui demo setelah web utama diperbarui?**
Minta Claude membuat ulang paket demo. Unggah berkas-berkas baru ke repository demo dengan cara yang sama (langkah 3–5), lalu buka demo dan tekan **Ctrl + F5**.

**Berkas apa saja yang ada di sini?**

| Berkas | Isi |
|---|---|
| `index.html`, `css/style.css`, `js/ui.js`, `js/api.js`, `js/siswa.js`, `js/guru.js`, `js/login-fx.js`, `js/app.js` | Tampilan aplikasi, sama persis dengan web utama |
| `js/demo-backend.js` | Salinan logika server aplikasi yang dijalankan di browser. Tidak berisi alamat server, kunci, atau sandi asli. |
| `js/demo.js`, `css/demo.css` | Mesin demo: data contoh, penyimpanan di browser, tombol DEMO, dan reset |
| `js/config.js` | Penanda mode demo. Tidak berisi alamat server. |
| `demo/viewer.html`, `demo/pdfjs/` | Penampil PDF agar materi bisa dibaca di HP. Memakai PDF.js dari Mozilla, lisensi Apache 2.0. |
| `demo/materi/` | Lima modul PDF contoh |
| `.nojekyll` | Agar GitHub Pages menyajikan semua berkas apa adanya |
