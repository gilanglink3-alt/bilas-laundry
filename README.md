# Bilas
Firebase Console → laundry-aa7b3 → Authentication → Sign-in method → aktifkan Email/Password. Di Users pilih Add user, buat akun staf dan salin UID. Jangan bagikan sandi.

Di Firestore Database buat database (default) Standard, mode Production bila belum ada. Di firestore.rules ganti GANTI_UID_ADMIN dengan UID akun staf. Publikasikan aturan di tab Rules. Jika sudah ada aturan aplikasi lain, gabungkan dengan hati-hati. Jangan izinkan akses umum ke orders. Pastikan tidak ada aturan luas lain yang memberi izin tambahan.

Uji sebelum dipakai: masuk di /ruang.html, buat nota fiktif, cek kode di browser kedua. Pastikan perubahan tahap tersinkron dan pengguna lain tidak bisa membaca daftar nota. Untuk publikasi dari komputer dengan Firebase CLI yang sudah login: `firebase deploy --only hosting --project laundry-aa7b3` dari folder bilas setelah memeriksa target hosting. Kode saja dikirim saat di localhost; tautan penuh tersedia sesudah publikasi. WhatsApp membuka draf yang perlu dikirim sendiri. Pemegang kode dapat melihat status sampai dokumen tracking dihapus.

Foto ilustrasi: https://www.pexels.com/photo/5591575/
