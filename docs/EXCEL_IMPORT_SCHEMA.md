# Route Feedback — skema import Excel

## Keputusan import
- Mode import: append.
- Duplikasi: exact duplicate berdasarkan fingerprint SHA-256 atas seluruh kolom operasional yang disimpan.
- Baris dengan `Day` sama tetap valid. `Day` bukan key unik; ia harus cocok dengan hari pada `Tanggal`.
- Data dibaca berdasarkan rentang `visit_date` per bulan kalender. Bulan tanpa data menghasilkan empty state, bukan mengulang bulan sebelumnya.
- Data customer phone/mobile tidak disimpan. Kolom `Unique` dan `Unique2` adalah helper Excel dan tidak disimpan.

## Workbook yang diperiksa
- Sheet: `Sheet1`
- Header: baris pertama
- Jumlah kolom sumber: 35
- Kolom sumber yang dipetakan: 31 (dua kolom kontak dikecualikan dan dua helper `Unique/Unique2` tidak disimpan).
- Nama header harus cocok persis; perubahan header akan menghasilkan error validasi, bukan import parsial.
- Baris kosong penuh diabaikan.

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

## Catatan rumus Excel
Workbook contoh yang diterima berisi teks rumus literal pada beberapa kolom hasil (bukan hasil kalkulasi), termasuk lookup ke sheet OLAP yang tidak ikut disertakan. Importer wajib menolak nilai rumus yang tidak memiliki cached result. Jangan mengimpor teks `=VLOOKUP(...)` sebagai data. Sebelum upload, kolom hasil rumus harus dihitung Excel dan disimpan sebagai nilai (Paste Special → Values), atau lookup OLAP harus disertakan dalam rancangan tahap berikutnya.

## Struktur database
- `visit_records`: satu baris per kunjungan, typed columns, index tanggal/depo/sales.
- `import_batches`: audit setiap file yang diproses, jumlah baris diterima/duplikat, status dan nama file.
- `private.admin_users`: allowlist satu akun admin Supabase Auth. Tidak diekspos melalui API.
- RLS aktif. Anon tidak punya akses; authenticated hanya diizinkan bila `public.is_route_feedback_admin()` mengembalikan true.
- `public.import_visit_rows(batch_id, rows)` memasukkan satu batch secara atomik dan memakai unique fingerprint untuk mencegah race-condition duplikasi.

## Aktivasi admin
1. Buat satu akun melalui Supabase Auth (email/password) dan konfirmasi akun dari dashboard.
2. Ambil UUID akun tersebut dari Authentication → Users.
3. Jalankan SQL berikut satu kali, mengganti UUID dengan akun admin:
   `insert into private.admin_users (user_id) values ('<ADMIN_AUTH_USER_UUID>');`
4. Jangan menambahkan akun lain ke allowlist. Tidak ada halaman registrasi atau manajemen user.

## Catatan keamanan
- Jangan masukkan nomor telepon customer ke database atau log.
- Publishable key boleh berada di browser dengan RLS aktif. Secret/service-role key tidak boleh berada di browser atau repository.
- Simpan file Excel asli hanya pada proses upload; jangan commit file Excel atau JSON data ke repository publik.
