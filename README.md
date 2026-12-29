# Bilas

Situs: https://bilaslaundry-pink.vercel.app/

Beranda berisi katalog geser dengan 10 kategori dan 21 layanan. Tombol Order sekarang dan tombol tiap kategori membuka formulir untuk menyusun pesan WhatsApp. Nota dibuat oleh staf setelah barang diterima.

Alur kerja:
1. Di beranda, isi nama, nomor WhatsApp, lalu pilih Minta jemput atau Antar sendiri. Kategori dari tombol kartu ikut masuk ke draf. Konfirmasi alamat dan waktu jemput lewat WhatsApp.
2. Staf masuk di `/ruang.html`, menimbang cucian, lalu mengisi nama, nomor WhatsApp, layanan, berat/jumlah, tarif, dan rencana diambil bila ada. Sistem membuat kode nota 8 karakter, menghitung total, dan estimasi selesai dari pengaturan "Estimasi selesai (hari)" per layanan.
3. Setelah nota disimpan, staf klik "Kirim nota". WhatsApp terbuka langsung di chat nomor customer dengan pesan singkat berisi tautan cek status dan terima kasih. Struk PNG otomatis diunduh untuk ditempel di chat tersebut. Menu "Struk" menyediakan pratinjau, unduh PNG, dan bagikan gambar + teks sekaligus.
4. Staf mengubah status: Diterima → Dicuci → Disetrika → Siap diambil → Selesai. Saat status Siap diambil, tombol kartu berubah menjadi "Kabari" dan membuka chat customer dengan pemberitahuan singkat serta struk PNG yang diunduh.
5. Pelanggan mengecek status di `/cek.html` dengan kode nota (atau tautan dari nota).
6. Setelah dibayar, staf klik "Tandai lunas". Pembayaran masuk ke bagian Laporan pembayaran (lunas hari ini, bulan ini, total, daftar nota lunas).

Pengaturan Firebase: Firebase Console → laundry-aa7b3 → Authentication → Sign-in method → aktifkan Email/Password. Di Users pilih Add user, buat akun staf dan salin UID. Jangan bagikan sandi.

Di Firestore Database buat database (default) Standard, mode Production bila belum ada. Di firestore.rules ganti GANTI_UID_ADMIN dengan UID akun staf. Publikasikan aturan di tab Rules. Jika sudah ada aturan aplikasi lain, gabungkan dengan hati-hati. Jangan izinkan akses umum ke orders. Pastikan tidak ada aturan luas lain yang memberi izin tambahan. Aturan tracking hanya mengizinkan dokumen berkode 8 karakter dari huruf/angka tertentu dan pemilik kode dapat membacanya sampai dokumen tracking dihapus.

Uji sebelum dipakai: masuk di /ruang.html, atur tarif dan estimasi hari, buat nota fiktif, klik Kirim Nota, lalu buka kode/tautan di browser kedua. Pastikan perubahan status tersinkron, tombol Kabari muncul saat Siap diambil, tandai lunas memunculkan nota di Laporan, dan pengguna lain tidak bisa membaca daftar nota. Untuk publikasi dari komputer dengan Firebase CLI yang sudah login: `firebase deploy --only hosting --project laundry-aa7b3` dari folder bilas setelah memeriksa target hosting. WhatsApp membuka draf yang perlu dikirim sendiri; lampirkan PNG yang sudah diunduh karena WhatsApp tidak mengizinkan web melampirkan gambar otomatis ke chat nomor tertentu. Tautan cek status di pesan WhatsApp memakai `siteURL` di `public/config.js`, jadi perbarui bila domain berubah.

Foto ilustrasi: https://www.pexels.com/photo/5591575/
