const SCHEDULE_CONFIG = {
  timeZone: 'Asia/Jakarta',
  regular: {
    days: [5, 6, 0], // Jumat (5), Sabtu (6), Minggu (0)
    openTime: '08:00',
    closeTime: '17:00',
    label: 'Jumat–Minggu'
  },
  events: [
    {
      id: 'nataru-2026',
      title: 'Libur Natal & Tahun Baru',
      mode: 'buka', // 'buka' atau 'tutup'
      start: '2026-12-23',
      end: '2027-01-10',
      openTime: '08:00',
      closeTime: '17:00',
      dateLabel: '23 Des 2026 s.d. 10 Jan 2027',
      badge: 'Buka Setiap Hari Selama Liburan'
    }
  ]
};

const WEEKDAY_MAP = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6
};

const parseTimeToMinutes = (timeStr) => {
  const [hour, minute] = timeStr.split(':').map(Number);
  return hour * 60 + minute;
};

const formatTimeDot = (timeStr) => timeStr.replace(':', '.');

const formatEventRangeLabel = (event) => {
  if (event.dateLabel) return event.dateLabel.replace(/\s*s\.d\.\s*/i, '–');
  return `${event.start}–${event.end}`;
};

const getNextDateString = (dateStr) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return next.toISOString().slice(0, 10);
};

const getJakartaNow = (now = new Date()) => {
  const timeZone = SCHEDULE_CONFIG.timeZone;
  const dateParts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(now);

  const part = (type) => dateParts.find((item) => item.type === type).value;
  const hour = Number(part('hour')) % 24;
  const minute = Number(part('minute'));

  return {
    dateStr: `${part('year')}-${part('month')}-${part('day')}`,
    weekday: WEEKDAY_MAP[part('weekday')],
    hour,
    minute,
    minutesNow: hour * 60 + minute,
    timeLabel: `${String(hour).padStart(2, '0')}.${String(minute).padStart(2, '0')} WIB`
  };
};

const isEventActiveOnDate = (event, dateStr) => (
  Boolean(event && event.start && event.end)
  && dateStr >= event.start
  && dateStr <= event.end
);

const getActiveScheduleEvent = (dateStr) => {
  const matches = SCHEDULE_CONFIG.events.filter((event) => isEventActiveOnDate(event, dateStr));
  return matches.find((event) => event.mode === 'tutup') || matches[0] || null;
};

const getScheduleStatus = (now = new Date()) => {
  const current = getJakartaNow(now);
  const { regular } = SCHEDULE_CONFIG;
  const regOpenLabel = formatTimeDot(regular.openTime);
  const regCloseLabel = formatTimeDot(regular.closeTime);
  const activeEvent = getActiveScheduleEvent(current.dateStr);

  if (activeEvent) {
    const rangeLabel = formatEventRangeLabel(activeEvent);

    if (activeEvent.mode === 'tutup') {
      return {
        isOpen: false,
        activeEvent,
        dateStr: current.dateStr,
        statusText: `Tutup sementara · ${activeEvent.title} (${rangeLabel}) · ${current.timeLabel}`,
        hoursNote: `Jadwal khusus: Tutup sementara, ${rangeLabel} (${activeEvent.title}).`
      };
    }

    const openTime = activeEvent.openTime || regular.openTime;
    const closeTime = activeEvent.closeTime || regular.closeTime;
    const openMin = parseTimeToMinutes(openTime);
    const closeMin = parseTimeToMinutes(closeTime);
    const openLabel = formatTimeDot(openTime);
    const closeLabel = formatTimeDot(closeTime);
    const isOpen = current.minutesNow >= openMin && current.minutesNow < closeMin;
    const tomorrowStr = getNextDateString(current.dateStr);

    let closedDetail;
    if (current.minutesNow < openMin) {
      closedDetail = `buka hari ini ${openLabel} WIB (${activeEvent.title})`;
    } else if (tomorrowStr <= activeEvent.end) {
      closedDetail = `buka lagi besok ${openLabel} WIB (${activeEvent.title})`;
    } else {
      closedDetail = `jadwal berikutnya: ${regular.label}, ${regOpenLabel}–${regCloseLabel} WIB`;
    }

    return {
      isOpen,
      activeEvent,
      dateStr: current.dateStr,
      statusText: isOpen
        ? `Buka sekarang · ${activeEvent.title} (${openLabel}–${closeLabel} WIB) · ${current.timeLabel}`
        : `Tutup sekarang · ${closedDetail} · ${current.timeLabel}`,
      hoursNote: `Jadwal khusus: ${rangeLabel} (${openLabel}–${closeLabel} WIB).`
    };
  }

  const regOpenMin = parseTimeToMinutes(regular.openTime);
  const regCloseMin = parseTimeToMinutes(regular.closeTime);
  const isOpen = regular.days.includes(current.weekday)
    && current.minutesNow >= regOpenMin
    && current.minutesNow < regCloseMin;

  return {
    isOpen,
    activeEvent: null,
    dateStr: current.dateStr,
    statusText: isOpen
      ? `Buka sekarang · tutup pukul ${regCloseLabel} WIB · ${current.timeLabel}`
      : `Tutup sekarang · operasional ${regular.label}, ${regOpenLabel}–${regCloseLabel} WIB · ${current.timeLabel}`,
    hoursNote: `Jam operasional: ${regular.label}, ${regOpenLabel}–${regCloseLabel} WIB.`
  };
};

const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');

if (menuToggle && navLinks) {
  const closeMenu = () => {
    navLinks.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Buka menu');
  };

  menuToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Tutup menu' : 'Buka menu');
  });

  navLinks.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
}

const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let pageNavigationPending = false;

window.addEventListener('pageshow', () => {
  pageNavigationPending = false;
  document.documentElement.classList.remove('page-leaving');
});

if (!prefersReducedMotion) {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const target = event.target instanceof Element ? event.target : null;
    const link = target && target.closest('a');
    if (!link || link.target || link.hasAttribute('download')) return;

    const destination = new URL(link.href, window.location.href);
    const isLocalNavigation = destination.protocol === window.location.protocol
      && (destination.origin === window.location.origin || destination.protocol === 'file:')
      && destination.pathname !== window.location.pathname;

    if (!isLocalNavigation) return;

    event.preventDefault();
    if (pageNavigationPending) return;

    pageNavigationPending = true;
    document.documentElement.classList.add('page-leaving');
    window.setTimeout(() => window.location.assign(destination.href), 180);
  });
}

const revealItems = document.querySelectorAll('.portal-reveal, .reveal');

if (revealItems.length && 'IntersectionObserver' in window && !prefersReducedMotion) {
  document.documentElement.classList.add('has-scroll-reveal');

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });

  revealItems.forEach((item) => revealObserver.observe(item));
}

const galleryFilters = document.querySelectorAll('[data-gallery-filter]');
const galleryItems = document.querySelectorAll('[data-gallery-item]');
const galleryHideTimers = new WeakMap();

galleryFilters.forEach((filterButton) => {
  filterButton.addEventListener('click', () => {
    const selectedCategory = filterButton.dataset.galleryFilter;

    galleryFilters.forEach((button) => {
      const isActive = button === filterButton;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });

    galleryItems.forEach((item) => {
      const shouldShow = selectedCategory === 'all' || item.dataset.category === selectedCategory;
      const previousTimer = galleryHideTimers.get(item);
      if (previousTimer) window.clearTimeout(previousTimer);

      if (shouldShow) {
        if (item.hidden) {
          item.hidden = false;
          item.classList.add('is-hiding');
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => item.classList.remove('is-hiding'));
          });
        } else {
          item.classList.remove('is-hiding');
        }
      } else if (!item.hidden) {
        item.classList.add('is-hiding');
        const timer = window.setTimeout(() => {
          item.hidden = true;
          item.classList.remove('is-hiding');
          galleryHideTimers.delete(item);
        }, prefersReducedMotion ? 0 : 200);
        galleryHideTimers.set(item, timer);
      }
    });
  });
});

const bookingForm = document.querySelector('#booking-form');

if (bookingForm) {
  const visitDate = bookingForm.querySelector('[name="tanggal"]');
  const bookingDateNote = document.querySelector('#booking-date-note');
  const dayType = bookingForm.querySelector('[name="hari"]');
  const priceNodes = {
    tickets: document.querySelector('#price-tickets'),
    rentals: document.querySelector('#price-rentals'),
    deposit: document.querySelector('#price-deposit'),
    total: document.querySelector('#price-total')
  };
  const fields = {
    adults: bookingForm.querySelector('[name="dewasa"]'),
    children: bookingForm.querySelector('[name="anak"]'),
    infants: bookingForm.querySelector('[name="bayi"]'),
    smallTubes: bookingForm.querySelector('[name="ban-kecil"]'),
    largeTubes: bookingForm.querySelector('[name="ban-besar"]'),
    gazebos: bookingForm.querySelector('[name="gazebo"]')
  };
  const formatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  });

  visitDate.min = getJakartaNow(new Date()).dateStr;

  const updateBookingDateNote = () => {
    if (!bookingDateNote) return;
    if (!visitDate.value) {
      bookingDateNote.textContent = `Operasional reguler: ${SCHEDULE_CONFIG.regular.label}, ${formatTimeDot(SCHEDULE_CONFIG.regular.openTime)}–${formatTimeDot(SCHEDULE_CONFIG.regular.closeTime)} WIB (kecuali jadwal khusus).`;
      return;
    }

    const selectedDate = new Date(`${visitDate.value}T12:00:00`);
    const weekday = selectedDate.getDay();
    const activeEvent = getActiveScheduleEvent(visitDate.value);

    if (activeEvent) {
      const rangeLabel = formatEventRangeLabel(activeEvent);
      if (activeEvent.mode === 'tutup') {
        bookingDateNote.textContent = `Perhatian: tutup sementara (${activeEvent.title}, ${rangeLabel}).`;
      } else {
        const openLabel = formatTimeDot(activeEvent.openTime || SCHEDULE_CONFIG.regular.openTime);
        const closeLabel = formatTimeDot(activeEvent.closeTime || SCHEDULE_CONFIG.regular.closeTime);
        bookingDateNote.textContent = `Buka jadwal khusus: ${activeEvent.title} (${rangeLabel}, ${openLabel}–${closeLabel} WIB).`;
      }
      return;
    }

    if (!SCHEDULE_CONFIG.regular.days.includes(weekday)) {
      bookingDateNote.textContent = `Perhatian: Senin–Kamis tutup pada jadwal reguler (buka ${SCHEDULE_CONFIG.regular.label}, ${formatTimeDot(SCHEDULE_CONFIG.regular.openTime)}–${formatTimeDot(SCHEDULE_CONFIG.regular.closeTime)} WIB). Konfirmasi admin terlebih dahulu.`;
      return;
    }

    bookingDateNote.textContent = `Jadwal reguler buka (${formatTimeDot(SCHEDULE_CONFIG.regular.openTime)}–${formatTimeDot(SCHEDULE_CONFIG.regular.closeTime)} WIB).`;
  };

  const count = (field) => Math.max(0, Number.parseInt(field.value, 10) || 0);
  const calculateEstimate = () => {
    const ticketPrice = dayType.value === 'weekend' ? 25000 : 20000;
    const ticketCost = (count(fields.adults) + count(fields.children)) * ticketPrice;
    const rentalCost = count(fields.smallTubes) * 15000
      + count(fields.largeTubes) * 25000
      + count(fields.gazebos) * 20000;
    const depositCost = count(fields.smallTubes) * 10000 + count(fields.largeTubes) * 15000;

    priceNodes.tickets.textContent = formatter.format(ticketCost);
    priceNodes.rentals.textContent = formatter.format(rentalCost);
    priceNodes.deposit.textContent = formatter.format(depositCost);
    priceNodes.total.textContent = formatter.format(ticketCost + rentalCost + depositCost);

    return { ticketCost, rentalCost, depositCost, total: ticketCost + rentalCost + depositCost };
  };

  visitDate.addEventListener('change', () => {
    if (visitDate.value) {
      const selectedDate = new Date(`${visitDate.value}T12:00:00`);
      const weekday = selectedDate.getDay();
      dayType.value = weekday === 0 || weekday === 6 ? 'weekend' : 'weekday';
    }
    updateBookingDateNote();
    calculateEstimate();
  });

  [dayType, ...Object.values(fields)].forEach((field) => {
    field.addEventListener('input', () => {
      fields.adults.setCustomValidity('');
      calculateEstimate();
    });
    field.addEventListener('change', () => {
      fields.adults.setCustomValidity('');
      calculateEstimate();
    });
  });

  updateBookingDateNote();
  calculateEstimate();

  bookingForm.addEventListener('submit', (event) => {
    event.preventDefault();

    if (count(fields.adults) + count(fields.children) <= 0) {
      fields.adults.setCustomValidity('Minimal 1 tiket dewasa atau anak (di atas 18 bulan).');
      fields.adults.reportValidity();
      return;
    }
    fields.adults.setCustomValidity('');

    const formData = new FormData(bookingForm);
    const estimate = calculateEstimate();
    const dateValue = String(formData.get('tanggal'));
    const formattedDate = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' })
      .format(new Date(`${dateValue}T12:00:00`));
    const notes = String(formData.get('catatan') || '').trim();
    const message = [
      'Halo admin DwiSari, saya ingin mengajukan booking kunjungan.',
      '',
      `Nama: ${String(formData.get('nama')).trim()}`,
      `Nomor WhatsApp: ${String(formData.get('telepon')).trim()}`,
      `Tanggal kunjungan: ${formattedDate}`,
      `Kategori harga: ${dayType.value === 'weekend' ? 'Weekend (Rp25.000/orang)' : 'Weekday (Rp20.000/orang)'}`,
      `Tiket dewasa: ${count(fields.adults)}`,
      `Tiket anak (di atas 18 bulan / 1,5 tahun): ${count(fields.children)}`,
      `Bayi (18 bulan atau kurang, gratis): ${count(fields.infants)}`,
      `Ban kecil: ${count(fields.smallTubes)} (biaya ${formatter.format(count(fields.smallTubes) * 15000)}, deposit ${formatter.format(count(fields.smallTubes) * 10000)})`,
      `Ban besar: ${count(fields.largeTubes)} (biaya ${formatter.format(count(fields.largeTubes) * 25000)}, deposit ${formatter.format(count(fields.largeTubes) * 15000)})`,
      `Gazebo: ${count(fields.gazebos)} (sepuasnya tanpa batas waktu, biaya ${formatter.format(count(fields.gazebos) * 20000)})`,
      `Estimasi tiket: ${formatter.format(estimate.ticketCost)}`,
      `Estimasi sewa fasilitas: ${formatter.format(estimate.rentalCost)}`,
      `Deposit ban yang dapat dikembalikan: ${formatter.format(estimate.depositCost)}`,
      `Estimasi pembayaran awal: ${formatter.format(estimate.total)}`,
      notes ? `Catatan: ${notes}` : ''
    ].filter(Boolean).join('\n');

    const number = bookingForm.dataset.whatsappNumber;
    const whatsappUrl = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
    const opened = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    if (!opened) {
      window.location.href = whatsappUrl;
    }
  });
}

const openingStatus = document.querySelector('#opening-status');
const openingHoursNote = document.querySelector('#opening-hours-note');
const regularHoursNote = document.querySelector('#regular-hours-note');
const scheduleEventNote = document.querySelector('#schedule-event-note');
const mobileHeaderStatus = document.querySelector('#mobile-header-status');
const mobileHeaderStatusText = mobileHeaderStatus
  ? mobileHeaderStatus.querySelector('.mobile-header-status-text')
  : null;
const statusEyebrowDots = Array.from(document.querySelectorAll('.eyebrow'))
  .filter((element) => (
    element.textContent.includes('CERITA DWISARI')
    || element.textContent.includes('DWISARI WATERPARK')
    || element.textContent.includes('SIAPKAN HARI SERUMU')
  ))
  .map((element) => element.querySelector('.eyebrow-dot'))
  .filter(Boolean);

if (openingStatus || statusEyebrowDots.length || mobileHeaderStatus) {
  const updateOpeningStatus = () => {
    const statusInfo = getScheduleStatus(new Date());

    if (openingStatus) {
      openingStatus.classList.toggle('is-open', statusInfo.isOpen);
      openingStatus.classList.toggle('is-closed', !statusInfo.isOpen);

      const statusTitle = openingStatus.querySelector('[data-status-title]');
      const statusDetail = openingStatus.querySelector('[data-status-detail]');
      if (statusTitle && statusDetail) {
        const statusParts = statusInfo.statusText.split(' · ');
        const timeLabel = statusParts[statusParts.length - 1];
        statusTitle.textContent = `${statusParts[0].toUpperCase()} · ${timeLabel}`;
        statusDetail.textContent = statusInfo.hoursNote.replace(/\.$/, '');
        openingStatus.setAttribute('aria-label', statusInfo.statusText);
      } else {
        openingStatus.textContent = statusInfo.statusText;
      }
    }

    if (openingHoursNote && openingHoursNote.closest('#opening-status') === null) {
      openingHoursNote.textContent = statusInfo.hoursNote;
    }

    if (regularHoursNote) {
      const { regular } = SCHEDULE_CONFIG;
      regularHoursNote.textContent = `Operasional Reguler: ${regular.label.replace('–', ' – ')} (${formatTimeDot(regular.openTime)} – ${formatTimeDot(regular.closeTime)} WIB)`;
    }

    if (scheduleEventNote) {
      const activeEvent = statusInfo.activeEvent;
      if (activeEvent) {
        const { regular } = SCHEDULE_CONFIG;
        const openLabel = formatTimeDot(activeEvent.openTime || regular.openTime);
        const closeLabel = formatTimeDot(activeEvent.closeTime || regular.closeTime);
        scheduleEventNote.hidden = false;
        scheduleEventNote.querySelector('[data-event-title]').textContent = `JADWAL KHUSUS: ${activeEvent.title.toUpperCase()}`;
        scheduleEventNote.querySelector('[data-event-detail]').textContent = `${formatEventRangeLabel(activeEvent)} (${openLabel}–${closeLabel} WIB)`;
        scheduleEventNote.querySelector('[data-event-badge]').textContent = activeEvent.mode === 'tutup'
          ? 'Tutup Sementara'
          : (activeEvent.badge || 'Buka Khusus Selama Periode Ini');
      } else {
        scheduleEventNote.hidden = true;
      }
    }

    if (mobileHeaderStatus) {
      mobileHeaderStatus.classList.toggle('is-open', statusInfo.isOpen);
      mobileHeaderStatus.classList.toggle('is-closed', !statusInfo.isOpen);
      mobileHeaderStatus.title = statusInfo.statusText;
      if (mobileHeaderStatusText) {
        mobileHeaderStatusText.textContent = statusInfo.isOpen ? 'Buka' : 'Tutup';
      }
    }

    statusEyebrowDots.forEach((dot) => {
      dot.classList.toggle('is-open', statusInfo.isOpen);
      dot.classList.toggle('is-closed', !statusInfo.isOpen);
    });
  };

  updateOpeningStatus();
  window.setInterval(updateOpeningStatus, 60000);
}

let lightbox = document.querySelector('#lightbox');

if (!lightbox) {
  lightbox = document.createElement('dialog');
  lightbox.className = 'lightbox';
  lightbox.id = 'lightbox';
  lightbox.setAttribute('aria-label', 'Galeri foto');

  const closeButton = document.createElement('button');
  closeButton.className = 'lightbox-close';
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Tutup foto');
  closeButton.textContent = '×';

  const image = document.createElement('img');
  image.id = 'lightbox-image';
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  image.hidden = true;

  const caption = document.createElement('p');
  caption.className = 'lightbox-caption';
  caption.id = 'lightbox-caption';

  lightbox.append(closeButton, image, caption);
  document.body.append(lightbox);
}

const lightboxImage = lightbox.querySelector('#lightbox-image');
const lightboxCaption = lightbox.querySelector('#lightbox-caption');
const createLightboxButton = (className, label, content) => {
  let button = lightbox.querySelector(`.${className}`);
  if (!button) {
    button = document.createElement('button');
    button.className = className;
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.textContent = content;
    lightbox.append(button);
  }
  button.hidden = true;
  return button;
};
const lightboxPrevious = createLightboxButton('lightbox-previous', 'Foto sebelumnya', '‹');
const lightboxNext = createLightboxButton('lightbox-next', 'Foto berikutnya', '›');
let lightboxCounter = lightbox.querySelector('.lightbox-counter');
if (!lightboxCounter) {
  lightboxCounter = document.createElement('p');
  lightboxCounter.className = 'lightbox-counter';
  lightboxCounter.setAttribute('aria-live', 'polite');
  lightbox.append(lightboxCounter);
}
lightboxCounter.hidden = true;

let activeGalleryItems = [];
let currentGalleryIndex = -1;

const updateLightboxGalleryImage = () => {
  const item = activeGalleryItems[currentGalleryIndex];
  if (!item) return;

  const image = item.querySelector('img');
  const caption = item.querySelector('.gallery-caption');
  lightboxImage.src = image.currentSrc || image.src;
  lightboxImage.alt = image.alt;
  lightboxImage.hidden = false;
  lightboxCaption.textContent = caption ? caption.textContent : image.alt;
  lightboxCounter.textContent = `${currentGalleryIndex + 1} / ${activeGalleryItems.length}`;
};

const moveLightboxGallery = (step) => {
  if (!activeGalleryItems.length) return;
  currentGalleryIndex = (currentGalleryIndex + step + activeGalleryItems.length) % activeGalleryItems.length;
  updateLightboxGalleryImage();
};

const closeLightbox = () => lightbox.close();

lightbox.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
lightboxPrevious.addEventListener('click', () => moveLightboxGallery(-1));
lightboxNext.addEventListener('click', () => moveLightboxGallery(1));
lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});
lightbox.addEventListener('close', () => {
  lightbox.classList.remove('lightbox-gallery');
  activeGalleryItems = [];
  currentGalleryIndex = -1;
});

document.addEventListener('keydown', (event) => {
  if (!lightbox.open || !lightbox.classList.contains('lightbox-gallery')) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closeLightbox();
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    moveLightboxGallery(-1);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    moveLightboxGallery(1);
  }
});

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const trigger = target && target.closest('[data-lightbox], [data-lightbox-src], [data-lightbox-placeholder]');
  if (!trigger) return;

  event.preventDefault();
  const imageTrigger = trigger instanceof HTMLImageElement ? trigger : trigger.querySelector('img');
  const source = trigger.dataset.lightboxSrc || (imageTrigger && (imageTrigger.currentSrc || imageTrigger.src));
  const placeholder = trigger.dataset.lightboxPlaceholder;

  const galleryItem = trigger.closest('[data-gallery-item]');
  activeGalleryItems = galleryItem
    ? [...document.querySelectorAll('[data-gallery-item]:not([hidden])')]
    : [];
  currentGalleryIndex = activeGalleryItems.indexOf(galleryItem);
  const isGalleryLightbox = currentGalleryIndex !== -1;
  lightbox.classList.toggle('lightbox-gallery', isGalleryLightbox);
  lightboxPrevious.hidden = !isGalleryLightbox;
  lightboxNext.hidden = !isGalleryLightbox;
  lightboxCounter.hidden = !isGalleryLightbox;

  if (isGalleryLightbox) {
    updateLightboxGalleryImage();
    lightbox.showModal();
    return;
  }

  if (source) {
    lightboxImage.src = source;
    lightboxImage.alt = trigger.dataset.lightboxAlt || (imageTrigger && imageTrigger.alt) || '';
    lightboxImage.hidden = false;
    lightboxCaption.textContent = lightboxImage.alt;
  } else {
    lightboxImage.removeAttribute('src');
    lightboxImage.alt = '';
    lightboxImage.hidden = true;
    lightboxCaption.textContent = placeholder || (imageTrigger && imageTrigger.alt) || 'Foto DwiSari Waterpark';
  }

  lightbox.showModal();
});

const eventSection = document.querySelector('#event-section');
const eventContainer = document.querySelector('#event-container');

if (eventSection && eventContainer) {
  const hideEventSection = () => {
    eventSection.style.display = 'none';
  };

  fetch('events.json', { cache: 'no-cache' })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} saat memuat events.json`);
      }
      return response.json();
    })
    .then((events) => {
      if (!Array.isArray(events) || events.length === 0) {
        hideEventSection();
        return;
      }

      const fragment = document.createDocumentFragment();

      events.forEach((item) => {
        const card = document.createElement('article');
        card.className = 'event-card';

        const media = document.createElement('div');
        media.className = 'event-card-media';

        const image = document.createElement('img');
        image.src = item.gambar || '';
        image.alt = item.judul || 'Poster Event DwiSari Waterpark';
        image.loading = 'lazy';
        image.decoding = 'async';
        image.setAttribute('data-lightbox', '');
        const setEventAspectRatio = () => {
          if (!image.naturalWidth || !image.naturalHeight) return;
          media.style.setProperty(
            '--event-aspect-ratio',
            `${image.naturalWidth} / ${image.naturalHeight}`
          );
        };
        image.addEventListener('load', setEventAspectRatio);
        if (image.complete) setEventAspectRatio();

        media.append(image);

        const body = document.createElement('div');
        body.className = 'event-card-body';

        const metaContainer = document.createElement('div');
        metaContainer.className = 'event-card-meta';

        if (item.tanggal) {
          const dateBadge = document.createElement('span');
          dateBadge.className = 'event-card-date';
          dateBadge.textContent = item.tanggal;
          metaContainer.append(dateBadge);
        }

        const currentJakartaDate = getJakartaNow(new Date()).dateStr;
        const matchingEvent = item.scheduleId
          ? SCHEDULE_CONFIG.events.find((ev) => ev.id === item.scheduleId)
          : null;
        const isLive = matchingEvent ? isEventActiveOnDate(matchingEvent, currentJakartaDate) : false;

        const liveBadge = document.createElement('span');
        liveBadge.className = 'event-card-live';
        liveBadge.textContent = 'Sedang Berlangsung';
        liveBadge.hidden = !isLive;
        metaContainer.append(liveBadge);

        if (metaContainer.childNodes.length > 0) {
          body.append(metaContainer);
        }

        if (item.judul) {
          const title = document.createElement('h3');
          title.className = 'event-card-title';
          title.textContent = item.judul;
          body.append(title);
        }

        if (item.deskripsi) {
          const description = document.createElement('p');
          description.className = 'event-card-description';
          description.textContent = item.deskripsi;
          body.append(description);
        }

        card.append(media, body);
        fragment.append(card);
      });

      eventContainer.append(fragment);
    })
    .catch((error) => {
      console.error('Gagal memuat daftar event:', error);
      hideEventSection();
    });
}

const facilityNav = document.querySelector('#facility-nav');
const facilitiesRoot = document.querySelector('#facilities-root');

if (facilitiesRoot) {
  const getCurrentDirectory = () => window.location.pathname.replace(/[^/]*$/, '');
  const rootPrefix = /(^|\/)html\/$/.test(getCurrentDirectory()) ? '../' : '';
  const getFacilityAssetPath = (path) => {
    const cleanPath = String(path || '').replace(/^\/+/, '');
    return cleanPath ? `${rootPrefix}${cleanPath}` : '';
  };

  const renderFacilities = (sections) => {
    facilitiesRoot.textContent = '';
    if (facilityNav) facilityNav.textContent = '';

    if (!Array.isArray(sections) || sections.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'container';
      const message = document.createElement('p');
      message.className = 'facility-message';
      message.textContent = 'Belum ada fasilitas yang ditampilkan.';
      empty.append(message);
      facilitiesRoot.append(empty);
      return;
    }

    const navFragment = document.createDocumentFragment();
    const contentFragment = document.createDocumentFragment();

    sections.forEach((section, index) => {
      const safeId = String(section.id || `section-${index}`).replace(/[^a-z0-9-]/gi, '') || `section-${index}`;
      const id = `fasilitas-${safeId}`;
      const title = section.judul || 'Fasilitas';
      const icon = section.ikon || '💦';
      const description = section.deskripsi || '';
      const photos = Array.isArray(section.foto)
        ? section.foto.filter((photo) => photo && photo.gambar)
        : [];

      const navLink = document.createElement('a');
      navLink.className = 'facility-nav-link';
      navLink.href = `#${id}`;
      navLink.setAttribute('aria-label', title);
      const navIcon = document.createElement('span');
      navIcon.className = 'facility-nav-icon';
      navIcon.setAttribute('aria-hidden', 'true');
      navIcon.textContent = icon;
      navLink.append(navIcon, document.createTextNode(title));
      navFragment.append(navLink);

      const article = document.createElement('section');
      article.className = 'facility-section';
      article.id = id;
      article.setAttribute('aria-labelledby', `${id}-title`);

      const container = document.createElement('div');
      container.className = 'container';

      const head = document.createElement('div');
      head.className = 'facility-section-head';
      const headIcon = document.createElement('span');
      headIcon.className = 'facility-section-icon';
      headIcon.setAttribute('aria-hidden', 'true');
      headIcon.textContent = icon;
      const headText = document.createElement('div');
      const heading = document.createElement('h2');
      heading.id = `${id}-title`;
      heading.textContent = title;
      headText.append(heading);
      if (description) {
        const paragraph = document.createElement('p');
        paragraph.textContent = description;
        headText.append(paragraph);
      }
      head.append(headIcon, headText);
      container.append(head);

      if (photos.length) {
        const grid = document.createElement('div');
        grid.className = 'facility-grid';
        grid.setAttribute('role', 'region');
        grid.setAttribute('aria-label', `Foto ${title} (digeser horizontal)`);
        grid.tabIndex = 0;

        photos.forEach((photo) => {
          const caption = photo.keterangan || title;
          const button = document.createElement('button');
          button.className = 'gallery-item';
          button.type = 'button';
          button.setAttribute('data-lightbox', '');
          button.setAttribute('data-gallery-item', '');
          button.setAttribute('data-lightbox-alt', caption);
          button.setAttribute('aria-label', `Lihat foto: ${caption}`);

          const image = document.createElement('img');
          image.src = getFacilityAssetPath(photo.gambar);
          image.alt = caption;
          image.loading = 'lazy';
          image.decoding = 'async';

          const label = document.createElement('span');
          label.className = 'gallery-caption';
          label.textContent = caption;

          button.append(image, label);
          grid.append(button);
        });

        container.append(grid);
      } else {
        const message = document.createElement('p');
        message.className = 'facility-message';
        message.textContent = 'Belum ada foto untuk fasilitas ini.';
        container.append(message);
      }

      article.append(container);
      contentFragment.append(article);
    });

    if (facilityNav) {
      facilityNav.append(navFragment);
      facilityNav.hidden = false;
    }
    facilitiesRoot.append(contentFragment);
  };

  fetch(`${rootPrefix}fasilitas.json`, { cache: 'no-cache' })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} saat memuat fasilitas.json`);
      }
      return response.json();
    })
    .then(renderFacilities)
    .catch((error) => {
      console.error('Gagal memuat daftar fasilitas:', error);
      if (facilityNav) facilityNav.hidden = true;
      facilitiesRoot.innerHTML = '<div class="container"><p class="facility-message">Maaf, daftar fasilitas belum bisa dimuat. Silakan coba muat ulang halaman.</p></div>';
    });
}

const mobileBottomItems = document.querySelectorAll('.mobile-bottom-item');

if (mobileBottomItems.length && 'IntersectionObserver' in window) {
  const navAnchors = [];
  mobileBottomItems.forEach((item) => {
    const href = item.getAttribute('href') || '';
    if (!href.startsWith('#')) return;
    const target = document.querySelector(href);
    if (target) navAnchors.push({ item, target });
  });

  if (navAnchors.length) {
    const setActiveNav = (activeItem) => {
      mobileBottomItems.forEach((item) => {
        item.classList.toggle('is-active', item === activeItem);
      });
    };

    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const match = navAnchors.find(({ target }) => target === entry.target);
        if (match) setActiveNav(match.item);
      });
    }, { threshold: 0.25, rootMargin: '-15% 0px -55% 0px' });

    navAnchors.forEach(({ target }) => navObserver.observe(target));
  }
}

const mobileMoreToggle = document.querySelector('.mobile-bottom-more-toggle');
const mobileMorePopover = mobileMoreToggle
  ? document.getElementById(mobileMoreToggle.getAttribute('aria-controls'))
  : null;

if (mobileMoreToggle && mobileMorePopover) {
  const mobileMoreDuration = prefersReducedMotion ? 0 : 220;
  let mobileMoreCloseTimer = null;

  const setMoreOpen = (isOpen) => {
    window.clearTimeout(mobileMoreCloseTimer);
    mobileMoreToggle.setAttribute('aria-expanded', String(isOpen));
    mobileMoreToggle.classList.toggle('is-open', isOpen);
    document.body.classList.toggle('more-popover-open', isOpen);

    if (isOpen) {
      mobileMorePopover.hidden = false;
      void mobileMorePopover.offsetWidth;
      mobileMorePopover.classList.add('is-open');
      return;
    }

    mobileMorePopover.classList.remove('is-open');
    if (prefersReducedMotion) {
      mobileMorePopover.hidden = true;
    } else {
      mobileMoreCloseTimer = window.setTimeout(() => {
        mobileMorePopover.hidden = true;
      }, mobileMoreDuration);
    }
  };

  if (mobileMorePopover.querySelector('[aria-current="page"], .is-current')) {
    mobileMoreToggle.classList.add('is-active');
  }

  mobileMoreToggle.addEventListener('click', (event) => {
    event.stopPropagation();
    setMoreOpen(mobileMoreToggle.getAttribute('aria-expanded') !== 'true');
  });

  document.addEventListener('click', (event) => {
    if (mobileMoreToggle.getAttribute('aria-expanded') !== 'true') return;
    const target = event.target instanceof Node ? event.target : null;
    if (target && (mobileMorePopover.contains(target) || mobileMoreToggle.contains(target))) return;
    setMoreOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileMoreToggle.getAttribute('aria-expanded') === 'true') {
      setMoreOpen(false);
      mobileMoreToggle.focus();
    }
  });

  mobileMorePopover.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', (event) => {
      const href = link.getAttribute('href') || '';
      if (href.startsWith('#')) {
        const target = document.querySelector(href);
        if (target) {
          event.preventDefault();
          target.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'start'
          });
        }
      }
      setMoreOpen(false);
    });
  });
}
