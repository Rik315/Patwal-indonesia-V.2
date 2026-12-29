# PATWAL INDONESIA · Lintas Kota V2

Versi uji simulator pengawalan pemain tunggal untuk browser desktop dan ponsel. Antarmuka berbahasa Indonesia, pejabat fiktif, dan kendaraan dibuat dengan geometri serta tekstur prosedural. Nama model dan pelat bersifat ilustratif. Ada efek strobo berkedip dan suara sirene.

## Mulai di VS Code

Gunakan Node.js 24 dan Chrome atau Edge dengan WebGL 2. Buka terminal di folder yang berisi package.json.

```sh
npm ci
npm run dev
```

Buka [localhost:4178](http://localhost:4178). Gunakan alamat yang dicetak Vite bila port sibuk. Berkas HTML memerlukan Vite atau hasil build yang dilayani server Node. Untuk menjalankan versi produksi di komputer sendiri, hentikan Vite dengan Ctrl+C lalu jalankan dua baris ini.

```sh
npm run build
npm start
```

Untuk uji lewat HP di Wi-Fi pribadi yang sama, jalankan build di laptop, lalu gunakan PowerShell.

```powershell
$env:HOST = "0.0.0.0"
npm start
```

Buka alamat IPv4 Wi-Fi laptop dengan port 4178 di HP, misalnya `http://192.168.1.10:4178`. Pilih grafis Low dan posisi mendatar bila FPS rendah. Hentikan server setelah pengujian. Variabel HOST bisa dihapus dengan `Remove-Item Env:HOST`.

## Skenario tester

1. Buka profil, pilih nama samaran, simpan. Di menu Peran pilih Petugas Patwal. Di Perjalanan pilih Jakarta, Hotel Menteng dan Monas.
2. Buka Rombongan untuk melihat pejabat 3D. Di Garasi bandingkan Lancer EX, Mazda 6, Vios, Galant dan ketiga motor. Ganti warna, jenis pelat dan teks pelat. Seret area 3D untuk memutar kamera.
3. Di Suasana centang Hujan dan pilih Kejar waktu. Tekan Berangkat. Tunggu adegan keberangkatan atau lewati. Coba sirene di dekat antrean dan amati reaksi pengemudi.
4. Ikuti minimap dan berhenti di penanda tujuan. Periksa waktu, bintang, gaji, bonus dan penalti. Untuk demo cepat pakai G. Misi dengan bantuan otomatis mendapat setengah imbalan dan hanya masuk riwayat lokal.
5. Ulangi secara manual di Kota Bekasi sebagai Sopir VIP. Coba filter peringkat berdasarkan wilayah, peran dan mode. Gunakan browser kedua pada server yang sama untuk memeriksa sinkronisasi. Uji juga ambulans, damkar dan jelajah bebas sebagai Patwal.

| Tombol | Fungsi |
| --- | --- |
| WASD atau panah, spasi | Kemudi, gas, rem dan mundur. Spasi mengerem tanpa mundur |
| C, V, F, M | Kamera kejar, kokpit, sinematik dan udara. Tampilan HUD, layar penuh dan suara |
| R, H, P atau Esc | Radio, klakson, jeda |
| B, G | Kembali ke jalur, bantuan otomatis pada misi |
| 1, L | Siklus sirene, strobo |
| 2, 3, 4, 5 | Tot-tot, tahan air horn, TOA, wut-wut |
| Q, E, X | Sein kiri, kanan dan hazard pada kendaraan VIP |

## Data pemain dan peringkat

Server Node menjalankan SQLite bawaan di `~/patwal-v2.sqlite`. Atur `DB_FILE` untuk memilih file lain. Semua browser yang terhubung ke server tersebut berbagi peringkat. Setiap instalasi lokal yang terpisah punya database sendiri. Identitas tamu diikat ke token acak di browser. Menghapus data situs atau berpindah browser menciptakan identitas baru. Nama samaran dapat sama. XP, uang, riwayat dan setelan tersimpan di browser.

Peringkat menampilkan satu hasil manual terbaik per pemain setelah filter, 20 pemain per halaman. Poin tertinggi diutamakan, waktu tercepat memecah seri. Data dimuat ulang tiap 15 detik. Jelajah bebas, kehabisan waktu dan bantuan otomatis tidak masuk peringkat. Jika server terputus, hasil lokal tidak otomatis dikirim ulang.

**Supabase opsional** untuk database bersama antarinstalasi. Jalankan supabase.sql pada proyek khusus lalu sediakan `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` sebagai variabel lingkungan proses Node. Jangan menaruh kunci di frontend, variabel VITE_ atau Git. Jalankan kembali server. Tanpa kedua variabel ini SQLite yang digunakan. Data SQLite lama tetap terpisah. Sajikan frontend dan /api melalui satu proses Node karena tiket misi berada di memori. Hosting statis saja tidak menyediakan API.

## Uji dan batasan

- `npm test` menjalankan simulasi misi, geometri, kamera dan API SQLite dalam memori.
- `npm run build` menjalankan pemeriksaan TypeScript dan build Vite.
- `npm run test:browser` membutuhkan server di 127.0.0.1:4178 dan Chrome. Atur CHROME_BIN ke executable Chrome jika berbeda dari /usr/bin/google-chrome. Gunakan DB_FILE=:memory: untuk server pengujian. Uji ini memakai Playwright dengan emulasi sentuhan.
- React, TypeScript, Tailwind dan Vite menangani menu. React Three Fiber menangani pratinjau pejabat. Three.js menangani dunia dan kendaraan, Rapier memeriksa kontak kendaraan. Suara dialog bergantung pada dukungan bahasa Indonesia di perangkat.
- Peta Jakarta dan Kota Bekasi memakai koridor pendek dan ikon kota yang disederhanakan. Bentuk jalan, jarak dan tata letak bukan peta navigasi. Model 3D, ekspresi, animasi naik mobil, fisika, dan perilaku lalu lintas masih berupa simulasi sederhana.
- Untuk pengujian terbatas. Server memvalidasi tiket sekali pakai dan rentang nilai, tetapi hasil permainan berasal dari klien. Belum ada akun lintas perangkat atau verifikasi anticheat untuk kompetisi publik.

## Galeri 3D dan pengujian visual

Dari menu utama tekan **Galeri 3D**. Tombol **Armada** menampilkan 13 kendaraan, **Sudut** beralih antara tampak depan serong, samping dan belakang serong. Tombol **Kota** membuka sepuluh sudut pandang Jakarta dan Bekasi. Gunakan panah untuk berpindah, lalu **Kembali** untuk kembali ke setelan misi. Galeri memotret dunia yang sama dengan permainan tanpa lalu lintas misi.

- Di Jakarta, coba berangkat dari Istana Merdeka ke Bundaran HI. Jalur GPS berbelok mengitari kolam. Di Bekasi, coba koridor Ahmad Yani, kawasan Stadion Patriot dan arah Summarecon.
- Coba pengaturan Sore, Hujan, grafis High atau Ultra untuk melihat pantulan permukaan jalan. Beralih ke kamera kokpit untuk memeriksa jarum instrumen dan penyeka kaca mobil. Pengaturan lebih rendah mengurangi jumlah tetesan hujan dan menonaktifkan pantulan planar.
- Pantau putaran mesin, perpindahan gigi, gerak suspensi, lampu rem dan jarak pengereman. Lihat animasi penumpang di awal dan akhir misi. Karakter dan bentuk kendaraan masih interpretasi 3D bergaya simulasi. Sejumlah kendaraan berbagi konstruksi dasar.
- Model Monas, Istana Merdeka, piramida Summarecon dan tugu bambu dibuat dari sumber orisinal di tools/landmarks.mjs. Skrip predev dan prebuild menghasilkan empat GLB lokal. Model lain, termasuk kendaraan, dibangun di Three.js saat bermain. Seluruh pemandangan merupakan rekonstruksi artistik ringkas.
- Untuk mereproduksi 49 gambar, jalankan server produksi pada port 4178. Di terminal kedua tetapkan CHROME_BIN bila perlu lalu jalankan `npm run gallery`. Hasil masuk ke screenshots. PHOTOS dapat berisi nomor gambar dipisah koma, misalnya `0,0-1,0-2,13`. Gunakan WIDTH untuk mengubah lebar. GitHub Actions juga menyimpan beberapa contoh dalam artefak patwal-preview selama 14 hari.
