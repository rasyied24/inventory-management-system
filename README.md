# Inventory Management System – Toko ATK

## 1. Cara Menjalankan

### Tech stack dan versi
- Backend: Laravel 13 (REST API), Laravel Sanctum, PHP 8.5
- Frontend: React, TypeScript, Vite, Tailwind CSS 4, shadcn/ui
- Database: PostgreSQL 18

### Prasyarat yang harus terinstall
- PHP 8.4.1 atau lebih baru (extension: pdo_pgsql, mbstring, xml, curl)
- Composer 2
- Node.js 22.12 atau lebih baru (dikembangkan dengan Node 24) dan NPM
- PostgreSQL (dikembangkan dengan versi 18)
- Git

Nginx tidak diperlukan.

### Cara menyiapkan database
Jalankan di `psql` sebagai superuser PostgreSQL (Linux: `sudo -u postgres psql`):

```sql
CREATE USER inventory_user WITH PASSWORD 'ganti_password';
CREATE DATABASE inventory_management OWNER inventory_user;
CREATE DATABASE inventory_test OWNER inventory_user;  -- hanya untuk automated test
```

### Cara mengisi konfigurasi (.env)
```bash
git clone https://github.com/rasyied24/inventory-management-system.git
cd inventory-management-system/backend
composer install
cp .env.example .env
```

Buka `backend/.env`, isi `DB_PASSWORD` dengan password di atas, lalu:

```bash
php artisan key:generate
php artisan migrate --seed
```

Frontend tidak memerlukan file `.env`.

### Cara menjalankan aplikasi
Terminal 1 (backend), dari folder `backend`:

```bash
php artisan serve
```

Terminal 2 (frontend), dari folder utama project:

```bash
cd frontend
npm install
npm run dev
```

Buka **http://localhost:5173** (gunakan `localhost`, bukan `127.0.0.1`).

Automated test (opsional), dari folder `backend`: `php artisan test`

## 2. Akun Uji Coba

| Role | Email | Password | Yang bisa dilakukan |
| --- | --- | --- | --- |
| Owner | owner@tokoatk.test | password | Semua fitur, termasuk kelola barang dan pengguna |
| Staff | staff@tokoatk.test | password | Lihat barang, catat dan koreksi transaksi, lihat dashboard dan laporan |

## 3. Keputusan dan Asumsi

Kenapa memilih kasus ini: 
Saya memilih Kasus C — Stok Gudang Toko ATK karena kasus ini memberikan kesempatan untuk menerapkan kemampuan Full Stack Development dalam membangun aplikasi bisnis yang memiliki kebutuhan pengelolaan data dan transaksi secara terstruktur.

Selain relevan dengan pengalaman saya dalam pengembangan aplikasi berbasis Laravel, kasus ini juga memiliki tantangan teknis yang menarik, terutama dalam menjaga konsistensi dan integritas data persediaan.

Beberapa pertimbangan pemilihan kasus ini adalah:

Relevansi dengan Pengalaman: Sesuai dengan pengalaman saya dalam mengembangkan aplikasi bisnis menggunakan Laravel, pengelolaan database, serta implementasi business logic.

Tantangan Backend Engineering: Memberikan kesempatan untuk menerapkan database transaction, concurrency control, idempotency, validasi stok, dan audit trail agar setiap perubahan persediaan dapat diproses secara aman dan dapat ditelusuri.

Pengembangan Full Stack: Memungkinkan implementasi fitur secara menyeluruh, mulai dari backend, database, hingga antarmuka pengguna yang responsif dan mudah digunakan.

Penerapan Solusi Bisnis: Sistem yang dibangun tidak hanya berfokus pada pencatatan barang, tetapi juga membantu pemilik dan staf gudang memantau persediaan, mengurangi risiko kesalahan pencatatan, serta mempermudah penyusunan laporan stok.

Pengembangan Lebih Lanjut: Kasus ini memiliki potensi untuk dikembangkan menjadi aplikasi inventory management yang lebih lengkap dan dapat digunakan sebagai fondasi project portfolio.

Berdasarkan pertimbangan tersebut, saya menilai Kasus C merupakan pilihan yang tepat untuk menunjukkan kemampuan dalam merancang dan mengembangkan aplikasi bisnis yang tidak hanya berfungsi, tetapi juga memperhatikan integritas data, keamanan transaksi, dan kemudahan penggunaan.

| Hal yang kurang jelas | Keputusan saya | Alasannya |
| --- | --- | --- |
| Siapa yang mengelola data barang | Hanya owner; staff mencatat transaksi | Data induk tidak berubah-ubah |
| Kode barang | Otomatis (ATK-001), tidak bisa diedit | Menghindari kode ganda dan salah ketik |
| Nama barang yang sama | Ditolak, tanpa membedakan huruf besar/kecil | Mencegah data ganda |
| Stok awal | Dicatat sebagai transaksi penyesuaian | Semua angka stok punya riwayat |
| Cara mengoreksi | Transaksi baru sebesar selisihnya, merujuk transaksi asal, dengan alasan | Transaksi lama tidak pernah berubah |
| Koreksi lebih dari sekali | Boleh, dengan peringatan | Koreksi pertama bisa saja keliru |
| Tanggal transaksi | Boleh mundur, tidak boleh melewati hari ini | Petugas bisa terlambat mencatat |
| Dampak tanggal mundur | Ditolak jika membuat saldo minus di tanggal mana pun; laporan bulan lalu ikut berubah | Laporan mengikuti tanggal kejadian; waktu pencatatan asli tetap tersimpan |
| Tanggal koreksi | Selalu tanggal saat dikoreksi | Koreksi tidak mengubah periode lama secara diam-diam |
| Arti "di bawah minimum" | Stok lebih kecil dari stok minimum | Stok yang sama dengan minimum masih dianggap aman |
| Barang yang tidak dijual lagi | Dinonaktifkan (bukan dihapus), hanya jika stok 0, alasan wajib | Riwayat tetap utuh dan tidak ada stok tertahan |
| Koneksi putus saat menyimpan | Transaksi disimpan di browser dan dikirim ulang dengan kunci yang sama | Tidak tercatat dua kali |
| Pendaftaran akun | Tidak ada; owner yang membuat akun, akun baru selalu staff | Aplikasi internal toko |
| Lupa password | Owner menggantinya dari menu Pengguna | Tanpa layanan email |
| Arsitektur | Frontend React terpisah dari API Laravel | Sesuai cara kerja yang saya kuasai |

Cara data dijaga:
- Saldo hanya diubah lewat `StockTransactionService`, dalam satu database transaction dengan row lock.
- `Idempotency-Key` dan hash isi request mencegah transaksi dobel.
- Trigger database menolak ubah dan hapus transaksi; `CHECK` constraint menolak stok negatif.

## 4. Yang Belum Selesai

- Stock opname belum dibuat. Selisih hasil hitung fisik (misalnya barang rusak atau hilang)
  belum bisa dicatat sebagai penyesuaian tersendiri; sementara dicatat sebagai barang
  masuk atau keluar dengan catatan.
