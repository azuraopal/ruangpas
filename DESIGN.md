---
name: RuangPas Architectural Studio
description: Mobile-first tactile room photo sizer and 3D spatial clearance planner inspired by architectural scale models and Japanese-Nordic home manuals.
colors:
  plaster-ground: "#f4f2ed"
  plaster-recessed: "#eae6de"
  card-paper: "#fbfaf7"
  slate-ink: "#18191b"
  stone-muted: "#5c5b57"
  rule-line: "#d8d3c8"
  measure-terracotta: "#d94e28"
  measure-terracotta-deep: "#b63d1c"
  safe-emerald: "#1d6b48"
  warn-amber: "#c2410c"
typography:
  display:
    fontFamily: "Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.01em"
rounded:
  xs: "4px"
  sm: "6px"
  md: "10px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.slate-ink}"
    textColor: "{colors.card-paper}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
  button-accent:
    backgroundColor: "{colors.measure-terracotta}"
    textColor: "{colors.card-paper}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
---

## Overview

**Creative North Star: "The Pocket Architectural Maquette"**

RuangPas dirancang seperti alat ukur arsitek saku yang hangat, jernih, dan langsung dipahami siapa saja—menggabungkan kejelasan buku panduan perakitan perabot fungsional dengan maket kayu skala 1:20. Tidak ada gradasi neon, tidak ada jargon teknis yang membingungkan, dan seluruh kontrol dirancang untuk satu ibu jari di layar ponsel.

**The Always-Visible Stage Rule.** Di layar ponsel maupun desktop, kanvas ruangan 3D wajib tetap terlihat saat pengguna mengubah ukuran barang, memilih keramik, atau menggeser sudut perspektif. Panel kontrol bawah memakai *tabbed dock* padat tanpa memaksa pengguna melakukan *scroll* panjang yang menyembunyikan kanvas.

## Colors

- **Warm Plaster Ground (`{colors.plaster-ground}`) & Recessed Tray (`{colors.plaster-recessed}`):** Latar menyerupai dinding plester hangat dan meja maket arsitektur.
- **Architectural Slate Ink (`{colors.slate-ink}`) & Warm Stone (`{colors.stone-muted}`):** Kontras baca tinggi untuk angka sentimeter dan label kontrol di luar maupun di dalam ruangan.
- **Laser Measure Terracotta (`{colors.measure-terracotta}`):** Satu aksen fokus terukur untuk garis dimensi aktif, penanda perabot terpilih, dan aksi utama.
- **Clearance Emerald (`{colors.safe-emerald}`) & Collision Vermilion (`{colors.warn-amber}`):** Indikator status fungsional untuk hasil cek bukaan pintu dan batas dinding kamar.

## Typography

- **UI & Guidance (`Plus Jakarta Sans`):** Ramah, tajam di ukuran kecil ponsel, dan sangat terbaca untuk Bahasa Indonesia sehari-hari.
- **Centimeter & Tile Readouts (`JetBrains Mono` dengan `tabular-nums`):** Khusus untuk ukuran `P × L × T cm`, ukuran keramik `40×40 cm`, dan persentase luas lantai.

**The Self-Supporting Heading Rule.** Jangan pernah menaruh *eyebrow* atau *kicker* huruf kapital kecil di atas judul.

## Layout

- **Mobile (`<1024px`):** `100dvh` vertikal terbagi menjadi Header ringkas (`48px`), Panggung Foto/3D (`flex-1`, minimal `52%` tinggi layar), dan *Bottom Control Dock* bertab (`~42%` tinggi layar dengan *internal scroll* mulus dan `safe-area-inset-bottom`).
- **Desktop (`≥1024px`):** Panggung Foto/3D lebar di sisi kiri (`flex-1`) dan kolom kontrol arsitektur `410px` di sisi kanan, dipisahkan garis `1px` `{colors.rule-line}`.

## Elevation & Depth

- **Flat 2D Controls (`1px` Border) + Physical 3D Contact Shadows:** Panel 2D menggunakan garis batas `1px` `{colors.rule-line}` tanpa `box-shadow` bertumpuk. Di atas foto ruangan asli, perabot 3D menjatuhkan bayangan transparan langsung ke lantai foto menggunakan `ShadowMaterial` supaya perabot tampak benar-benar menapak di lantai kamar.

## Shapes

- **Tactile Architectural Radii:** Sudut komponen `6px–10px` dengan target sentuh minimal `40px–44px` di layar ponsel agar nyaman ditekan ibu jari.

## Do's and Don'ts

### Do's
- **Do** menjaga kanvas WebGL transparan (`alpha: true`) saat Mode Foto aktif sehingga foto asli pengguna terlihat utuh di belakang perabot dan bayangan 3D.
- **Do** mengunci `OrbitControls` secara sinkron saat jari pengguna sedang menggeser perabot di lantai agar kamera tidak ikut goyang.
- **Do** menghormati `prefers-reduced-motion` pada setiap transisi kamera dan perpindahan halaman `<ViewTransition>`.

### Don'ts
- **Don't** menggunakan gradasi ungu/pelangi, *glassmorphism* berlebihan yang menutupi foto kamar, atau istilah asing yang membingungkan pengguna awam.
- **Don't** menumpuk 4 formulir panjang ke bawah di layar HP yang membuat kanvas ruangan hilang saat pengguna mengetik ukuran barang.
