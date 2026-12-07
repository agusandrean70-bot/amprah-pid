# Amprah PID — GitHub + Vercel + Google Apps Script

Paket ini mempertahankan antarmuka HTML asli dan backend Google Apps Script.
GitHub menyimpan source code, Vercel menjadi hosting frontend/API proxy, sedangkan
Google Apps Script tetap menjadi penghubung resmi ke Google Spreadsheet. Tidak
memerlukan Google Cloud Service Account, JSON key, atau Google Sheets API.

## Mode kompatibilitas dua platform
- Jika dibuka melalui Google Apps Script, halaman mendeteksi `google.script.run` native dan tidak menimpanya. Backend Apps Script asli berjalan seperti sebelumnya.
- Jika dibuka melalui Vercel, bridge menyediakan API yang meneruskan request ke `/api/gas`, lalu ke Web App Google Apps Script.
- Gunakan URL `/dev` hanya untuk pengujian editor Apps Script; untuk Vercel gunakan URL deployment Web App `/exec` pada `GAS_WEB_APP_URL`.

## Struktur
- `public/index.html` — antarmuka aplikasi asli dengan bridge kompatibilitas `google.script.run`.
- `api/gas.js` — Vercel Serverless Function yang meneruskan request ke Apps Script.
- `google-apps-script/code.gs` — backend asli ditambah endpoint `doPost` JSON.
- `google-apps-script/setup.gs` — skrip setup database yang diberikan bersama source.

## A. Siapkan Apps Script (dikerjakan satu kali)
1. Buka Google Spreadsheet database Amprah PID.
2. Pilih Extensions → Apps Script.
3. Salin isi `google-apps-script/code.gs` ke file `Code.gs` di editor Apps Script. Pastikan kode backend lama diganti dengan versi pada paket ini (jangan tempel doPost dua kali).
4. Untuk memperbaiki error 404 pada pengujian Apps Script, buka file HTML bernama `index` di editor Apps Script dan ganti isinya dengan `public/index.html` dari paket ini. Jika belum ada, buat file HTML baru bernama `index` (Apps Script akan menampilkannya sebagai `index.html`). Bridge baru akan memakai `google.script.run` native saat dijalankan di Apps Script, dan hanya memakai `/api/gas` saat dijalankan di Vercel.
5. Jika database belum memiliki sheet dan header, jalankan `setupDatabase()` dari file `setup.gs` satu kali. Periksa data contoh sebelum menjalankan: fungsi setup ini memasukkan dummy data jika sheet PENGAMPRAHAN masih kosong.
6. Pada fungsi `setAmprahApiSecret()`, ganti placeholder dengan secret acak panjang (minimal 32 karakter). Simpan kode lalu jalankan fungsi itu satu kali dari editor Apps Script dan setujui otorisasi.
7. Deploy → New deployment → Select type: Web app.
8. Execute as: **Me**. Who has access: **Anyone**. Deploy dan salin URL Web App yang berakhiran `/exec`.
   - URL Web App memang dapat diakses publik, tetapi endpoint menolak request tanpa secret yang cocok. Jangan bagikan secret.
9. Setiap kali mengubah backend Apps Script, buat deployment version baru: Deploy → Manage deployments → Edit → New version → Deploy.

## B. Masukkan source ke GitHub
1. Buat repository baru, misalnya `amprah-pid-sman1banjar`.
2. Upload semua isi folder paket ini ke root repository (folder `public`, `api`, `google-apps-script`, serta `package.json` dan `vercel.json`).
3. Jangan mengunggah secret API ke repository. Secret hanya disimpan di Apps Script Script Properties dan Vercel Environment Variables.

## C. Hubungkan GitHub ke Vercel
1. Buka https://vercel.com dan login.
2. Klik Add New → Project.
3. Import repository `amprah-pid-sman1banjar`.
4. Framework Preset: Other.
5. Root Directory: `./`.
6. Build Command: kosongkan / None.
7. Output Directory: `public`.
8. Klik Deploy.

## D. Environment Variables di Vercel
Buka Project → Settings → Environment Variables. Tambahkan dua variabel berikut:

- `GAS_WEB_APP_URL` = URL deployment Apps Script yang berakhiran `/exec`
- `GAS_API_SECRET` = secret yang sama persis dengan nilai di fungsi `setAmprahApiSecret()`

Pilih Production (tambahkan Preview jika diperlukan), Save, lalu buka Deployments dan lakukan Redeploy agar variabel diterapkan.

## E. Pengujian
1. Buka domain Vercel.
2. Periksa apakah master lokasi dan Dashboard PID termuat.
3. Uji pengamprahan menggunakan data uji.
4. Pastikan baris baru masuk ke sheet PENGAMPRAHAN.
5. Uji histori, analitik, pencarian, dan pembatalan dengan NIP/NIK yang sesuai.

## Catatan keamanan dan operasional
- Jangan pernah menyimpan `GAS_API_SECRET` di file frontend, GitHub, atau HTML.
- Jangan mengirim file kredensial atau secret ke chat.
- Endpoint Web App Apps Script disetel Anyone agar Vercel dapat mengaksesnya; secret memproteksi aksi API. Batasi akses ke domain Vercel tidak dapat dilakukan dengan CORS karena panggilan backend-ke-backend.
- Kode asli memakai LockService pada operasi submit dan cancel untuk mencegah bentrok penjadwalan.
- `setup.gs` berisi data dummy yang hanya ditambahkan bila sheet PENGAMPRAHAN kosong. Tinjau isi fungsi sebelum menjalankannya.
- Jangan menjalankan setupDatabase berulang kali jika tidak diperlukan.
