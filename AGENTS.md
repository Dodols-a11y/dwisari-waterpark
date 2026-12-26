# AGENTS.md

Static HTML/CSS/JS site for DwiSari Waterpark (Indonesian copy, `lang="id"`). No build step, package manager, linter, formatter, or test suite.

## Local preview

- Serve over HTTP from the repo root (do not open `index.html` via `file://`). `js/script.js` calls `fetch('events.json')`, which fails on `file://` and silently hides `#event-section`.
  - Example: `python -m http.server 8000`

## Structure & path conventions

- `index.html` lives at the repo root (`css/style.css`, `js/script.js`, `assets/...`, `html/...`).
- Subpages live in `html/` (`tentang.html`, `wahana.html`, `les-renang.html`, `info-kunjungan.html`, `lokasi.html`, `booking.html`) and use `../` prefixes for `css/`, `js/`, `assets/`, and `index.html`.
- Shared `<header>`, `<footer>`, and `.floating-whatsapp` markup is duplicated across all 7 HTML files with no templating. Update all 7 when changing nav, logo, footer, or floating WhatsApp links. Only `index.html` includes the `#galeri` nav link.
- `assets/img/` is split into `content/`, `galeri/`, `event/`, and `icon/` (`.ico`); photos and logos are `.webp`.
- `css/style.css` references `url("../assets/img/content/les-renang-fajar-aqua.webp")` directly on `.swimming-banner` (used by `html/tentang.html` with no `<img>` fallback). Keep it in sync when moving or renaming assets.

## Data, JS, and CSS gotchas

- **`events.json`**: Uses Indonesian keys (`judul`, `tanggal`, `gambar`, `deskripsi`). Image paths are relative to the repo root (e.g., `assets/img/event/event-1.webp`). An empty array or fetch error hides `#event-section`.
- **`fasilitas.json`**: Drives `html/wahana.html` (`#facilities-root`, `#facility-nav`). Array of sections with Indonesian keys (`id`, `judul`, `ikon`, `deskripsi`, `foto: [{ gambar, keterangan }]`); image paths are relative to the repo root (e.g., `assets/img/content/wahana-seluncuran.webp`) and `js/script.js` prepends `../` automatically for subpages. Adding a `.webp` plus one entry in `foto` renders it on reload with no HTML/JS edits.
- **Event grid width cap**: `css/style.css` sets `.event-grid:has(.event-card) { max-width: 520px; }`. Update that rule when displaying multiple event cards side by side.
- **Pricing is duplicated**: Ticket, tube rental, gazebo, and deposit amounts are hardcoded in `html/booking.html` labels, `js/script.js` (`calculateEstimate()` and WhatsApp submit message), and `html/info-kunjungan.html` (ticket teaser/card). Update all three together.
- **WhatsApp number**: All `wa.me` links, `data-whatsapp-number`, display text, and `events.json` use `6281213392013` (`0812 1339 2013`).
- **Operating hours vs weekday pricing**: `#opening-status` in `js/script.js` (and copy in `html/info-kunjungan.html` / `html/lokasi.html`) treats the park as open only Fri–Sun, 08.00–17.00 WIB (`Asia/Jakarta`), while `#booking-form` maps Mon–Fri to `weekday` (Rp20.000) and Sat–Sun to `weekend` (Rp25.000).
- **Lightbox DOM**: `html/wahana.html` pre-renders `<dialog id="lightbox">`; other pages rely on `js/script.js` creating it dynamically. Carousel prev/next/counter controls only activate when the clicked `[data-lightbox]` trigger is inside `[data-gallery-item]`.
- **Page-specific `<html>` class**: `index.html` requires `<html lang="id" class="portal-page">` for scroll-snap and `.portal-reveal` scroll-reveal styling.
- **Manual verification**: Check the browser console for failed `fetch('events.json')` or missing asset requests, and check responsive layouts across the main breakpoints in `css/style.css` (`900px`, `760px`, `420px`).

## Aturan Proyek dwisari-waterpark
- Website statis untuk GitHub Pages (`dodols-a11y.github.io/dwisari-waterpark/`).
- Wajib pakai path relatif tanpa garis miring di depan (contoh: `assets/img/galeri/01-kolam-anak-ember-tumpah.webp`), jangan `/assets/...`.
- Perhatikan huruf besar-kecil nama file karena GitHub Pages case-sensitive.
- Semua foto galeri sudah di `assets/img/galeri/` dalam format `.webp` (jangan diubah ke JPG/PNG).
- Pertahankan tema warna, font, navbar, dan footer yang sudah ada.
- Jangan jalankan `git commit` atau `git push` otomatis; biarkan user cek diff dulu.