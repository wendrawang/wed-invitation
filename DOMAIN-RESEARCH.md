# Riset domain `wendrafelicia` — 17 Agustus 2026

## Rekomendasi singkat

Gunakan **`wendrafelicia.com`**. Nama ini paling mudah dibaca, tidak terasa seperti domain template undangan, dan tetap masuk akal jika website dipertahankan sebagai album setelah acara.

Pemeriksaan web dan DNS pada 17 Agustus 2026 tidak menemukan website atau record DNS aktif untuk `wendrafelicia.com`, sehingga **indikasinya masih tersedia**. Ketersediaan domain berubah real-time dan baru definitif ketika registrar menerima pembayaran. Jangan menyebarkan nama domain sebelum pembelian selesai.

## Perbandingan harga `.com`

| Registrar | Registrasi tahun pertama | Renewal saat dicek | Catatan |
| --- | ---: | ---: | --- |
| Rumahweb | Rp129.500 | Rp201.000/tahun | Paling murah untuk tahun pertama dan pembayaran Indonesia mudah |
| Spaceship | US$8,88 + US$0,20 ICANN | US$9,98 + US$0,20 ICANN | Harga publik jangka panjang terendah dari opsi yang dibandingkan; perhatikan kurs/biaya kartu |
| Cloudflare Registrar | Harga registry + ICANN, tanpa markup | Sama-sama at-cost | Paling sederhana karena domain, DNS, SSL, dan Worker berada dalam satu akun; harga pasti tampil di checkout |
| Porkbun | US$11,08 | Lihat harga renewal live | Transparan dan privacy gratis, tetapi bukan yang termurah dalam pemeriksaan ini |

Harga dapat berubah, belum termasuk pajak atau biaya konversi bank. Domain premium juga dapat memiliki harga berbeda, walaupun nama panjang seperti ini biasanya bukan premium.

## Mana yang saya pilih untuk proyek ini?

- **Murni mengejar harga termurah jangka panjang:** beli di Spaceship, lalu ganti nameserver ke Cloudflare.
- **Ingin pembayaran lokal dan dukungan Indonesia:** beli di Rumahweb. Selisih total dua tahun terhadap registrar internasional cenderung kecil setelah kurs/biaya kartu.
- **Ingin setup paling sederhana:** beli langsung di Cloudflare Registrar.

Karena pernikahan berlangsung 11 Juli 2027 dan pembelian dilakukan sekitar Agustus 2026, sebaiknya ambil **2 tahun**, bukan 1 tahun. Masa satu tahun hanya menyisakan sekitar satu bulan setelah hari pernikahan; dua tahun memberi ruang untuk RSVP, perubahan jadwal, dan album setelah acara.

## Estimasi dua tahun berdasarkan harga publik saat riset

- Rumahweb: Rp129.500 + Rp201.000 = **Rp330.500**.
- Spaceship: US$18,54 untuk dua tahun + sekitar US$0,40 biaya ICANN = **US$18,94**, sebelum pajak/kurs kartu.
- Cloudflare: dua kali biaya registry + ICANN yang ditampilkan saat checkout.

## Menghubungkan domain registrar lain ke Cloudflare

1. Beli domain tanpa paket hosting tambahan.
2. Tambahkan domain ke Cloudflare Free.
3. Cloudflare memberikan dua nameserver.
4. Ganti nameserver di panel registrar (Rumahweb/Spaceship) ke dua nameserver Cloudflare.
5. Setelah status zone aktif, pasang custom domain pada Worker `wen-wed-inv`.

Tidak perlu membeli hosting cPanel dari registrar untuk proyek ini.

## Sumber harga dan kebijakan

- [Rumahweb — harga domain](https://www.rumahweb.com/domain-murah/)
- [Spaceship — harga `.com`](https://www.spaceship.com/domains/gtld/com/)
- [Porkbun — penjelasan harga `.com`](https://kb.porkbun.com/article/266-how-does-domain-pricing-work)
- [Cloudflare Registrar — at-cost registration dan renewal](https://developers.cloudflare.com/registrar/)
- [Cloudflare — cara mendaftarkan domain](https://developers.cloudflare.com/registrar/get-started/register-domain/)
