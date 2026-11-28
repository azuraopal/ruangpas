# RuangPas — Cek Ukuran & Pasang Perabot 3D di Foto Kamar

## 1. Masalah Nyata yang Diselesaikan
Saat ingin membeli meja kerja, kasur, lemari, atau rak di marketplace (Shopee, Tokopedia, IKEA), kebanyakan orang hanya menebak-nebak ukuran `120 × 60 × 75 cm` di kepala—lalu saat barang datang ternyata **kebesaran, membuat kamar sempit, atau menghalangi pintu kamar kos/rumah**.

**RuangPas** menyelesaikan masalah tersebut dalam kurang dari 30 detik langsung dari browser HP maupun laptop tanpa perlu aplikasi AR khusus:
1. **Mode Foto Kamar (Photo-Matched 3D Overlay):**
   - Pengguna memotret sudut ruangan langsung dengan kamera HP (atau mengunggah foto kamar dari galeri/iklan kos).
   - Menyamakan **Kisi Lantai Perspektif 3D** dengan garis ubin keramik asli di foto (`30×30`, `40×40`, `50×50`, atau `60×60 cm`) menggunakan pengatur kemiringan (*tilt*), tinggi kamera, dan putaran grid.
   - Menaruh perabot 3D realistis (Meja Kerja, Kasur, Lemari, Kursi, Rak, atau ukuran *custom* `P × L × T cm`) langsung di atas foto lengkap dengan bayangan lantai nyata (`ShadowMaterial`), menggesernya 1:1 dengan jari, memutar orientasi, dan menyimpan hasil fotonya sebagai gambar PNG.
2. **Mode Denah 3D & Cek Tabrakan Pintu (Architectural Maquette & Clearance Check):**
   - Beralih mulus (`<ViewTransition>`) ke maket kamar 3D berskala sentimeter sesuai ukuran Panjang × Lebar kamar dan posisi bukaan pintu (`80 cm`).
   - Mendeteksi otomatis apakah perabot **keluar batas dinding** atau **menabrak busur bukaan pintu**, serta menghitung persentase sisa ruang gerak.

## 2. Prinsip Mobile-First & Anti-AI-Slop
- **Satu Layar Penuh di HP (`100dvh` App Shell):** Kanvas Foto/3D selalu tampil di bagian atas (`~58%` layar) sementara panel kontrol bawah menggunakan *tabbed dock* ringkas sehingga pengguna tidak pernah kehilangan pandangan ke kamar 3D saat mengubah ukuran atau menggeser kalibrasi.
- **Penyimpanan Lokal Otomatis:** Ukuran kamar, kalibrasi grid, dan daftar barang tersimpan di perangkat (`localStorage`).
