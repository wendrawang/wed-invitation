# Wendra & Licia — Cloudflare Wedding Invitation

Undangan pernikahan digital yang berjalan mandiri di Cloudflare. Setelah di-deploy, website tidak bergantung pada ChatGPT atau langganan ChatGPT Pro.

## Yang sudah tersedia

- Opening amplop dan photo strip photobooth berbasis CSS (ringan, tanpa video/Lottie untuk animasi pembuka)
- Pusat pengaturan nama, tanggal, alamat, warna, font, foto, video, rekening, dan gift registry di `app/wedding.config.ts`
- Tautan acak dan unik untuk setiap undangan
- Setiap undangan selalu untuk **2 orang**; nilai ini dikunci di UI, generator, API, dan database
- RSVP persisten di Cloudflare D1
- QR pass setelah RSVP hadir
- Halaman check-in petugas dengan passphrase dan perlindungan terhadap check-in ganda
- Sinkronisasi opsional D1 ke Google Sheets
- Video dari Cloudflare R2 yang baru dimuat setelah tombol Play ditekan
- Tombol Google Maps dan file kalender `.ics`
- Detail hadiah tersembunyi di balik tombol; rekening BCA/OCBC masih dummy

## Tech stack

- React 19 + TypeScript
- Vinext + Vite
- Cloudflare Workers + Static Assets
- Cloudflare D1 untuk RSVP dan check-in
- Cloudflare R2 untuk video/media besar
- Google Apps Script untuk mirror opsional ke Google Sheets

## Prasyarat lokal

Install:

- Node.js `22.13.0` atau lebih baru
- npm (sudah termasuk bersama Node.js)
- Git, jika mengambil source dari GitHub
- Akun Cloudflare gratis untuk deployment

Cek versi:

```bash
node --version
npm --version
```

## Menjalankan secara lokal

```bash
git clone https://github.com/wendrawang/wen-wed-inv.git
cd wen-wed-inv
npm ci
```

Salin `.dev.vars.example` menjadi `.dev.vars`, lalu ganti `CHECKIN_SECRET` dengan passphrase minimal 16 karakter. File `.dev.vars` diabaikan Git.

Siapkan database lokal:

```bash
npm run db:migrate:local
```

Buat `data/guests.txt` berdasarkan `data/guests.example.txt`, satu nama undangan per baris. Lalu buat record dan tautan lokal:

```bash
npm run invites:generate -- --site-url http://localhost:5173 --input data/guests.txt
npx wrangler d1 execute DB --local --file generated/invitations.sql
```

Jalankan website:

```bash
npm run dev
```

Buka salah satu URL dalam `generated/invitation-links.csv`. Untuk melihat desain tanpa database, gunakan:

```text
http://localhost:5173/?preview=1&to=Nama%20Tamu
```

Mode preview sengaja tidak dapat mengirim RSVP.

## Pusat pengaturan desain

Edit satu file:

```text
app/wedding.config.ts
```

| Bagian | Mengatur |
| --- | --- |
| `couple` | Nama pasangan dan monogram |
| `opening` | Teks opening dan tiga foto photobooth |
| `invitation` | Nama fallback; `partySize` harus tetap `2` |
| `event` | Tanggal, kota, Estate 89, alamat, Maps, serta waktu acara |
| `media` | Foto hero/portrait/detail, poster, dan URL video |
| `bankAccounts` | BCA, OCBC, nomor rekening, serta nama pemilik |
| `giftIdeas` | Nama barang dan link checkout resmi |
| `copy` | Kutipan dan teks undangan |
| `theme.colors` | Palet cool pastel |
| `theme.fonts` | Font display dan body |

Font Bodoni Moda dan Manrope sudah ikut sebagai dependency lokal, jadi browser tidak perlu mengambil Google Fonts. Jika menambah font, gunakan package `@fontsource` dan import hanya weight yang dipakai.

## Foto dan video yang ringan

Untuk foto kecil/menengah:

1. Simpan di `public/media`.
2. Gunakan WebP atau AVIF.
3. Targetkan foto photobooth di bawah 150 KB dan foto hero di bawah 350 KB.
4. Isi path seperti `heroPhoto: "/media/hero.webp"`.

Untuk video, gunakan H.264 MP4 720p, tanpa autoplay, plus poster WebP. Upload ke R2:

```bash
npx wrangler r2 object put wen-wed-inv-media/prewedding-v1.mp4 \
  --file ./prewedding-v1.mp4 \
  --content-type video/mp4
```

Kemudian atur:

```ts
media: {
  filmPoster: "/media/prewedding-poster.webp",
  filmVideo: "/media-r2/prewedding-v1.mp4",
  // ...
}
```

Gunakan nama file berversi (`-v1`, `-v2`) karena respons R2 di-cache lama. Video hanya diunduh setelah tamu menekan Play.

## Setup Cloudflare pertama kali

### 1. Login Wrangler

```bash
npx wrangler login
```

### 2. Buat D1

```bash
npx wrangler d1 create wen-wed-inv-db
```

Cloudflare akan menampilkan `database_id`. Tempel ID itu menggantikan UUID dummy pada bagian `d1_databases` di `wrangler.jsonc`.

### 3. Buat bucket R2

```bash
npx wrangler r2 bucket create wen-wed-inv-media
```

R2 meminta billing profile meskipun pemakaian kecil biasanya masih berada dalam jatah gratis. Jika belum ingin mengaktifkan R2, hapus sementara binding `r2_buckets` dari `wrangler.jsonc` dan jangan memakai URL `/media-r2/...`.

### 4. Migrasi database produksi

```bash
npm run db:migrate:remote
```

### 5. Simpan secret check-in

Buat passphrase panjang yang hanya diketahui petugas:

```bash
npx wrangler secret put CHECKIN_SECRET
```

Jangan menaruh secret asli di `wrangler.jsonc`, source code, atau WhatsApp grup tamu.

### 6. Buat tautan tamu produksi

Setelah domain final diketahui:

```bash
npm run invites:generate -- \
  --site-url https://wendrafelicia.com \
  --input data/guests.txt

npx wrangler d1 execute DB --remote --file generated/invitations.sql
```

File `generated/invitation-links.csv` berisi daftar URL pribadi yang siap dikirim. Folder `generated` dan `data/guests.txt` diabaikan Git karena memuat data tamu.

Jika generator dijalankan dua kali, ia membuat token baru. Jangan mengimpor kedua file SQL untuk daftar tamu yang sama tanpa membersihkan/menentukan strateginya terlebih dahulu.

### 7. Build dan deploy

```bash
npm run typecheck
npm run lint
npm run deploy
```

Cloudflare memberi URL `*.workers.dev`. Website sudah public dan tidak membutuhkan ChatGPT untuk tetap aktif.

## Memasang custom domain

1. Tambahkan domain ke akun Cloudflare dan arahkan nameserver registrar ke Cloudflare jika domain dibeli di tempat lain.
2. Buka **Workers & Pages → wen-wed-inv → Settings → Domains & Routes**.
3. Pilih **Add → Custom Domain** lalu masukkan `wendrafelicia.com` (dan opsional `www.wendrafelicia.com`).
4. Ubah `PUBLIC_SITE_URL` pada `wrangler.jsonc` menjadi origin final, misalnya `https://wendrafelicia.com`.
5. Deploy ulang agar QR baru selalu memakai domain final.

Jangan menyebarkan link undangan sebelum domain final aktif, karena URL QR mengikuti `PUBLIC_SITE_URL` pada saat halaman dibuka.

## Alur RSVP dan QR

1. Tamu membuka URL `/?invite=TOKEN_ACAK`.
2. Worker mencari token di D1 dan menampilkan nama tamu.
3. RSVP tersimpan di D1. Jika hadir, server membuat QR pass acak.
4. QR mengarah ke `/check-in?pass=PASS_ACAK`; QR tidak memuat nama atau nomor rekening.
5. Petugas scan QR, login sekali dengan `CHECKIN_SECRET`, lalu mengonfirmasi check-in.
6. Pass yang sudah dipakai ditandai, sehingga scan berikutnya terlihat sebagai **sudah check-in**.

Tautan acak mencegah orang menebak undangan lain, tetapi seperti tiket digital lain, link yang sengaja diteruskan tetap dapat dibuka penerimanya. Jangan unggah daftar URL ke media sosial. Validasi QR dan status check-in mencegah satu pass dipakai berkali-kali di pintu acara.

## Mirror RSVP ke Google Sheets (opsional)

D1 adalah sumber data utama. Google Sheets hanya mirror agar mudah dibaca.

1. Buat Google Sheet kosong.
2. Buka **Extensions → Apps Script**.
3. Salin isi `integrations/google-apps-script/Code.gs` ke editor.
4. Di **Project Settings → Script properties**, buat `WEDDING_SHARED_SECRET` dengan string acak panjang.
5. Pilih **Deploy → New deployment → Web app**. Jalankan sebagai diri sendiri dan izinkan akses untuk siapa pun yang memiliki URL. Secret di payload tetap diwajibkan oleh script.
6. Salin URL deployment `/exec`.
7. Simpan kedua secret di Cloudflare:

```bash
npx wrangler secret put SHEETS_WEBHOOK_URL
npx wrangler secret put SHEETS_SHARED_SECRET
```

Nilai `SHEETS_SHARED_SECRET` harus sama persis dengan `WEDDING_SHARED_SECRET`. Deploy ulang Worker. RSVP/check-in berikutnya akan di-upsert ke tab `RSVP`.

Jika sinkronisasi Sheets gagal, RSVP tetap aman di D1 dan log error tersedia di Cloudflare. D1 tidak bergantung pada Sheets.

## Backup dan operasional

Export data sebelum acara dan beberapa kali selama periode RSVP:

```bash
npx wrangler d1 export wen-wed-inv-db --remote --output backup-rsvp.sql
```

Perintah berguna:

```bash
npm run dev
npm run typecheck
npm run lint
npm run build
npm test
npx wrangler tail
```

Sebelum menyebar undangan, uji dari ponsel sungguhan: satu RSVP hadir, satu tidak hadir, edit jawaban, scan QR, scan QR yang sama lagi, Maps, kalender, copy rekening, serta video pada koneksi seluler.

## File yang jangan dipublikasikan

- `.dev.vars`
- `data/guests.txt`
- `generated/invitations.sql`
- `generated/invitation-links.csv`
- hasil backup D1
- passphrase petugas dan shared secret Google Sheets

Semua path di atas sudah masuk `.gitignore`, kecuali backup dengan nama lain—simpan backup di lokasi privat.
