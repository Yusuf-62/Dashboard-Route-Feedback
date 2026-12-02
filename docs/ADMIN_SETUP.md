# Setup admin Route Feedback

Aplikasi menampilkan form ID dan password saja. Supabase Auth tetap menjadi penyedia verifikasi password; ID admin dipetakan ke alamat internal yang tidak dipakai untuk email:
`<id-lowercase>@route-feedback.invalid`.

## Membuat admin pertama
1. Buka Supabase project `route-feedback-db` → Authentication → Users.
2. Tambahkan user dengan email internal `admin123@route-feedback.invalid`, password yang dipilih sendiri, dan tandai email sebagai confirmed.
3. Salin UUID user tersebut.
4. Jalankan SQL berikut di SQL Editor, ganti UUID dengan UUID user:
   `insert into private.admin_users(user_id,login_id) values ('<UUID>','Admin123');`
5. Jangan membuat akun admin lain kecuali memang diinginkan. Akun Auth yang tidak tercantum pada allowlist tidak memiliki akses data karena RLS.

## Reset akses
Untuk reset total, hapus user Auth lama, buat user Auth baru dengan email internal yang sama, kemudian daftarkan UUID baru pada `private.admin_users`. Password hanya disetel di Supabase Auth, tidak disimpan oleh aplikasi.

## Environment Vercel
Tambahkan:
- `NEXT_PUBLIC_SUPABASE_URL`: URL project Supabase Route Feedback.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: publishable key project Route Feedback.

Jangan pernah menaruh secret/service-role key di environment variable berawalan `NEXT_PUBLIC_` atau di browser.

## Import Excel
- File .xlsx, sheet `Sheet1` atau sheet pertama.
- Header wajib sesuai `docs/EXCEL_IMPORT_SCHEMA.md`.
- Gunakan Paste Values; formula Excel ditolak.
- Kolom nomor telepon dan helper `Unique` / `Unique2` tidak disimpan.
- Mode append; baris identik dilewati berdasarkan fingerprint SHA-256.
- `Day` tidak unik, tetapi wajib sesuai dengan komponen hari pada `Tanggal`.
