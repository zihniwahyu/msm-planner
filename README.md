# Mini Soccer Malang Planner

Aplikasi web sederhana untuk mengatur **pembagian tim**, **pembagian posisi (drag & drop)**, dan **jadwal pertandingan adil** untuk mini soccer. Dibangun dengan React, TypeScript, Vite, dan Tailwind CSS — siap langsung di-deploy ke **Vercel**.

## Fitur Utama

1. **Pembagian Tim (Step 1)**
   - Input jumlah tim (otomatis bernama **Tim A, B, C, ...** sesuai abjad).
   - Input jumlah pemain per tim & kustomisasi posisi (contoh: `2 CB, 1 Mid, 2 Winger, 1 Forward`).
   - Input **jumlah kiper (GK)** terpisah dari tabel pemain.
   - Tombol preset cepat (`6v6 Standar`, `7v7 Seimbang`, `8v8 Penuh`).
   - Info judul sesi & tanggal/venue untuk header hasil cetak gambar.

2. **Pembagian Posisi (Step 2)**
   - Tabel tim tampil berjejer (toggle **Berjejer / Grid**), setiap tim terpecah per posisi dari atas ke bawah.
   - Box paste list pemain (otomatis membersihkan nomor urut seperti `1. Budi`, `2) Andi`).
   - **Drag & Drop** + dukungan **klik-pilih-taruh** (ramah HP/tablet) untuk menempatkan atau menukar pemain antar posisi & tim.
   - Pool & Tabel Kiper (GK) **terpisah** dengan drag & drop khusus GK.
   - Fitur **Acak Slot Kosong** untuk pembagian cepat.
   - **Cetak Gambar Landscape (PNG)** resolusi tinggi siap dibagikan ke grup WhatsApp.

3. **Pembagian Jadwal (Step 3)**
   - Input jumlah tim & jatah main per tim (dengan validasi otomatis paritas genap).
   - Algoritma penjadwalan acak adil (Circle Method untuk tim genap & Walecki Hamiltonian Cycles untuk tim ganjil) + optimasi local search untuk meminimalkan **jeda tunggu terlama** dan menghilangkan **main beruntun**.
   - Peta timeline visual per tim untuk memastikan tidak ada tim menunggu lama.
   - Tukar urutan match manual dengan klik 2 kartu.
   - Ekspor ke **teks WhatsApp** & **Gambar PNG Landscape**.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

## Deploy ke Vercel

1. Push folder proyek ini ke repository GitHub/GitLab/Bitbucket Anda.
2. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih repository tersebut.
3. Framework preset otomatis terdeteksi sebagai **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Klik **Deploy**.

File `vercel.json` sudah disertakan di root proyek untuk mendukung routing SPA.
