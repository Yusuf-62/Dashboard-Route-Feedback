# Route Feedback — skema import Excel

## Keputusan import
- Mode import: append.
- Duplikasi: exact duplicate berdasarkan fingerprint SHA-256 atas seluruh kolom operasional yang disimpan.
- Baris dengan `Day` sama tetap valid. `Day` bukan key unik; nilainya wajib sama dengan komponen hari pada `Tanggal`.
- Filter data memakai rentang `visit_date` per bulan kalender. Bulan tanpa data menghasilkan empty state.
- Nomor telepon customer tidak disimpan. Kolom `Unique` dan `Unique2` adalah helper Excel dan tidak disimpan.

## Workbook contoh yang diperiksa
- Sheet: `Sheet1`
- Header: baris pertama
- Jumlah kolom sumber: 35
- Kolom operasional yang dipetakan: 31
- Kolom kontak dan helper Excel dikecualikan.
- Header wajib harus cocok persis; perubahan header menghasilkan error validasi.
- Baris kosong penuh diabaikan.

### Temuan penting tentang Paste Values
File contoh yang dikirim belum memenuhi syarat Paste Values:
- Terdapat 45.248 formula cells.
- 53 formula cells tidak memiliki cached result pada file yang diterima.
- Semua 31 header yang dibutuhkan tersedia.
- Terdapat 2.828 baris data dan tidak ditemukan ketidaksesuaian antara `Day` dan tanggal.

Saya membuat salinan uji lokal dengan mengganti formula menggunakan cached values yang tersedia. Salinan ini hanya dipakai untuk pemeriksaan struktur dan tidak diunggah ke database. Sebelum upload sebenarnya, buka workbook di Excel dengan sumber lookup/OLAP yang benar, pastikan tidak ada error formula, lalu pilih seluruh area data dan gunakan Paste Special → Values. Simpan sebagai .xlsx. Importer menolak formula dan cell error dengan sengaja agar ekspresi seperti `=VLOOKUP(...)` atau `#N/A` tidak masuk sebagai nilai operasional.

## Pemetaan kolom
| Excel | Database |
|---|---|
| Region | region |
| KodeDepo | depot_code |
| Depo | depot_name |
| Tanggal | visit_date |
| szSalesId | sales_id |
| Sales | sales_name |
| szCustId | customer_id |
| Customer | customer_name |
| Payment | payment |
| Tipe Customer | customer_type |
| szReasonId | reason_id |
| Alasan | reason |
| Waktu Mulai | start_time |
| Waktu Akhir | end_time |
| Waktu Perjalanan | travel_time |
| Durasi | duration |
| Day | day |
| Kunjungan | visit_number |
| Toko Terakhir | last_store |
| Alasan 2 | outcome_reason |
| Tipe Sales | sales_type |
| EC | ec |
| Tgt EC | target_ec |
| Kurang 2 Menit | under_two_minutes |
| SKU/faktur | sku_per_invoice |
| Sdd | sdd |
| Cek | check_result |
| STD PC | std_pc |
| %PC | pc_percent |
| STD 1st Outlet | std_first_outlet |
| Status 1st Outlet | first_outlet_status |

## Struktur database
- `visit_records`: satu baris per kunjungan dengan kolom bertipe dan unique fingerprint.
- `import_batches`: audit file, total baris, baris masuk, duplikat, status dan waktu proses.
- `private.admin_users`: allowlist admin Supabase Auth, tidak diekspos ke API.
- RLS aktif. Akses data hanya untuk akun yang terdaftar sebagai admin.
- `public.import_visit_rows(batch_id, rows)` memasukkan satu batch secara atomik dan memakai unique fingerprint untuk mencegah race-condition duplikasi.

## Aktivasi admin
1. Buat satu akun melalui Supabase Auth menggunakan email internal `admin123@route-feedback.invalid`, password pilihan admin, dan status email confirmed.
2. Ambil UUID akun tersebut dari Authentication → Users.
3. Jalankan SQL berikut dengan UUID yang benar:
   `insert into private.admin_users (user_id, login_id) values ('<ADMIN_AUTH_USER_UUID>', 'Admin123');`
4. Jangan menambahkan akun lain ke allowlist.

## Catatan keamanan
- Jangan masukkan nomor telepon customer ke database, log, atau repository publik.
- Publishable key boleh berada di browser dengan RLS aktif. Secret/service-role key tidak boleh berada di browser atau repository.
- Simpan file Excel sumber di lokasi kerja yang aman; jangan commit workbook atau JSON berisi data operasional ke repository publik.
