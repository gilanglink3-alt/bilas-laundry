# Bilas

Website publik hanya berisi daftar layanan dan harga (beranda) serta halaman Cek Status. Pelanggan memesan dengan "Minta Jemput" lewat WhatsApp atau datang langsung ke gerai; tidak ada keranjang atau formulir pesanan di website.

Alur kerja:
1. Pelanggan klik Minta Jemput (WhatsApp terbuka dengan template nama, alamat, jenis cucian, waktu jemput) atau antar sendiri ke gerai.
2. Staf masuk di `/public/ruang.html`, menimbang cucian, lalu mengisi nama, nomor WhatsApp, layanan, berat/jumlah, tarif, dan rencana diambil bila ada. Sistem membuat kode nota 8 karakter, menghitung total, dan estimasi selesai dari pengaturan "Estimasi selesai (hari)" per layanan.
3. Setelah nota disimpan, staf klik "Kirim Nota via WhatsApp" untuk membuka WhatsApp dengan pesan nota yang sudah terisi (kode, layanan, jumlah, total, estimasi, tautan cek status).
4. Staf mengubah status: Diterima → Dicuci → Disetrika → Siap diambil → Selesai. Saat status Siap diambil, tombol kartu berubah menjadi "Kabari siap diambil" dan membuka WhatsApp berisi pemberitahuan.
5. Pelanggan mengecek status di `/public/cek.html` dengan kode nota (atau tautan dari nota).
6. Setelah dibayar, staf klik "Tandai lunas". Pembayaran masuk ke bagian Laporan pembayaran (lunas hari ini, bulan ini, total, daftar nota lunas).

Pengaturan Firebase: Firebase Console → laundry-aa7b3 → Authentication → Sign-in method → aktifkan Email/Password. Di Users pilih Add user, buat akun staf dan salin UID. Jangan bagikan sandi.

Di Firestore Database buat database (default) Standard, mode Production bila belum ada. Di firestore.rules ganti GANTI_UID_ADMIN dengan UID akun staf. Publikasikan aturan di tab Rules. Jika sudah ada aturan aplikasi lain, gabungkan dengan hati-hati. Jangan izinkan akses umum ke orders. Pastikan tidak ada aturan luas lain yang memberi izin tambahan. Aturan tracking hanya mengizinkan dokumen berkode 8 karakter dari huruf/angka tertentu dan pemilik kode dapat membacanya sampai dokumen tracking dihapus.

Uji sebelum dipakai: masuk di /public/ruang.html, atur tarif dan estimasi hari, buat nota fiktif, klik Kirim Nota, lalu buka kode/tautan di browser kedua. Pastikan perubahan status tersinkron, tombol Kabari muncul saat Siap diambil, tandai lunas memunculkan nota di Laporan, dan pengguna lain tidak bisa membaca daftar nota. Untuk publikasi dari komputer dengan Firebase CLI yang sudah login: `firebase deploy --only hosting --project laundry-aa7b3` dari folder bilas setelah memeriksa target hosting. WhatsApp membuka draf yang perlu dikirim sendiri. Tautan cek status di pesan WhatsApp memakai `siteURL` di `public/config.js`, jadi perbarui bila domain berubah.

Foto ilustrasi: https://www.pexels.com/photo/5591575/
