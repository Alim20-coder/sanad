/**
 * ==========================================================================
 * سَنَد (Sanad) — المحرك التفاعلي الشامل للموقع
 * - ربط أرقام الواتساب والاتصال الخاصة بكل خدمة تلقائياً
 * - الكشف التلقائي عن الصور والخلفيات المضافة (80 صورة) وإخفاء الإطارات الفارغة عند التحميل
 * - حركات التمرير، عدادات الإنجاز، الأكورديون، القائمة المتجاوبة، وحاسبة الواتساب السريعة
 * ==========================================================================
 */
(function () {
  'use strict';

  const cfg = window.SANAD_CONFIG || { services: {}, mainPhone: '0500000000', mainWhatsapp: '966500000000', mainMessage: '' };

  function buildWaUrl(number, message) {
    const clean = String(number || cfg.mainWhatsapp).replace(/[^\d]/g, '');
    const text = encodeURIComponent(message || cfg.mainMessage || '');
    return `https://wa.me/${clean}?text=${text}`;
  }

  /* Extension fallback: the site tries .jpg first, then other common extensions,
     so images can be .jpg / .jpeg / .png / .webp without editing any HTML */
  const IMG_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG', 'WEBP'];

  function nextExtensionUrl(url, tried) {
    const m = String(url).match(/^(.*)\.([A-Za-z0-9]+)$/);
    if (!m) return null;
    tried.add(m[2]);
    const next = IMG_EXTS.find((e) => !tried.has(e));
    return next ? `${m[1]}.${next}` : null;
  }

  /* 1. Sync Dedicated WhatsApp & Direct Call Links */
  function hydrateContactLinks() {
    document.querySelectorAll('[data-wa-service]').forEach((el) => {
      const key = el.getAttribute('data-wa-service');
      const customText = el.getAttribute('data-wa-text');
      const svc = cfg.services && cfg.services[key];
      if (svc) {
        el.setAttribute('href', buildWaUrl(svc.whatsapp, customText || svc.message));
      } else {
        el.setAttribute('href', buildWaUrl(cfg.mainWhatsapp, customText || cfg.mainMessage));
      }
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    });

    document.querySelectorAll('[data-tel-service]').forEach((el) => {
      const key = el.getAttribute('data-tel-service');
      const svc = cfg.services && cfg.services[key];
      const phone = svc ? svc.phone : cfg.mainPhone;
      el.setAttribute('href', `tel:${phone}`);
      const phoneLabel = el.querySelector('[data-phone-display]');
      if (phoneLabel) {
        phoneLabel.textContent = phone;
      }
    });
  }

  /* 2. Auto-detect Foreground Image Slots (.media-slot) */
  function hydrateImageSlots() {
    const slots = document.querySelectorAll('.media-slot');
    slots.forEach((slot) => {
      const img = slot.querySelector('img');
      if (!img) return;

      const markLoaded = () => {
        if (img.naturalWidth > 0) {
          slot.classList.remove('is-placeholder');
          slot.classList.add('has-image');
        } else {
          slot.classList.add('is-placeholder');
          slot.classList.remove('has-image');
        }
      };

      const triedExts = new Set();
      const markError = () => {
        const next = nextExtensionUrl(img.getAttribute('src'), triedExts);
        if (next) {
          img.removeAttribute('loading');
          img.setAttribute('src', next);
          return;
        }
        slot.classList.add('is-placeholder');
        slot.classList.remove('has-image');
      };

      img.addEventListener('load', markLoaded);
      img.addEventListener('error', markError);

      if (img.complete) {
        if (img.naturalWidth > 0) {
          markLoaded();
        } else {
          markError();
        }
      } else {
        slot.classList.add('is-placeholder');
      }
    });
  }

  /* 3. Auto-detect Section Background Slots ([data-bg-src]) */
  function hydrateBackgroundSlots() {
    document.querySelectorAll('[data-bg-src]').forEach((section) => {
      const src = section.getAttribute('data-bg-src');
      const layer = section.querySelector('.bg-media-layer');
      if (!src || !layer) return;

      const triedExts = new Set();
      const tryLoad = (url) => {
        const tester = new Image();
        tester.onload = function () {
          if (tester.naturalWidth > 0) {
            layer.style.backgroundImage = `url("${url}")`;
            section.classList.add('has-bg-image');
            section.classList.remove('is-bg-placeholder');
          }
        };
        tester.onerror = function () {
          const next = nextExtensionUrl(url, triedExts);
          if (next) {
            tryLoad(next);
          } else {
            section.classList.add('is-bg-placeholder');
            section.classList.remove('has-bg-image');
          }
        };
        tester.src = url;
      };
      tryLoad(src);
    });
  }

  /* 4. Header Scroll State, Progress Bar & Back-to-Top */
  function initScrollUI() {
    const header = document.querySelector('.site-header');
    const progressBar = document.querySelector('.scroll-progress__bar');
    const topBtn = document.querySelector('.fab-btn--top');

    const onScroll = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      if (header) {
        header.classList.toggle('is-scrolled', y > 24);
      }
      if (topBtn) {
        topBtn.classList.toggle('is-visible', y > 480);
      }
      if (progressBar) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
        progressBar.style.transform = `scaleX(${pct})`;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (topBtn) {
      topBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  /* 5. Mobile Drawer & Desktop Dropdown Accessibility */
  function initNavigation() {
    const openBtn = document.querySelector('[data-drawer-open]');
    const closeBtns = document.querySelectorAll('[data-drawer-close]');
    const drawer = document.getElementById('mobileDrawer');

    if (openBtn && drawer) {
      openBtn.addEventListener('click', () => {
        drawer.classList.add('is-open');
        drawer.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      });
    }

    const closeDrawer = () => {
      if (!drawer) return;
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    closeBtns.forEach((btn) => btn.addEventListener('click', closeDrawer));
    if (drawer) {
      drawer.addEventListener('click', (e) => {
        if (e.target === drawer) closeDrawer();
      });
    }

    // Desktop dropdown toggle on click/keyboard
    document.querySelectorAll('.nav-dropdown > button').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        const parent = trigger.closest('.nav-dropdown');
        const isOpen = parent.classList.toggle('is-open');
        trigger.setAttribute('aria-expanded', String(isOpen));
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.nav-dropdown')) {
        document.querySelectorAll('.nav-dropdown.is-open').forEach((d) => {
          d.classList.remove('is-open');
          const b = d.querySelector('button');
          if (b) b.setAttribute('aria-expanded', 'false');
        });
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDrawer();
        closeWaModal();
        closeOffersModal();
      }
    });
  }

  /* 6. Scroll Reveal & Animated Counters */
  function initRevealsAndCounters() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revealEls = document.querySelectorAll('.reveal');

    if (prefersReduced || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
      );
      revealEls.forEach((el) => observer.observe(el));
    }

    const counters = document.querySelectorAll('[data-count-to]');
    if (!counters.length) return;

    const runCounter = (el) => {
      const target = parseFloat(el.getAttribute('data-count-to'));
      const prefix = el.getAttribute('data-prefix') || '';
      const suffix = el.getAttribute('data-suffix') || '';
      const decimals = (el.getAttribute('data-count-to') || '').includes('.') ? 1 : 0;
      if (prefersReduced) {
        el.textContent = `${prefix}${target.toLocaleString('en-US')}${suffix}`;
        return;
      }
      const duration = 1200;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = target * eased;
        const formatted = decimals ? current.toFixed(decimals) : Math.round(current).toLocaleString('en-US');
        el.textContent = `${prefix}${formatted}${suffix}`;
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if ('IntersectionObserver' in window) {
      const cObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              runCounter(entry.target);
              cObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.25 }
      );
      counters.forEach((el) => cObs.observe(el));
    } else {
      counters.forEach(runCounter);
    }
  }

  /* 7. Accessible FAQ Accordion */
  function initFaqAccordions() {
    document.querySelectorAll('.faq-trigger').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const list = item.closest('.faq-list');
        const isOpen = item.classList.contains('is-open');

        if (list) {
          list.querySelectorAll('.faq-item.is-open').forEach((other) => {
            if (other !== item) {
              other.classList.remove('is-open');
              const t = other.querySelector('.faq-trigger');
              if (t) t.setAttribute('aria-expanded', 'false');
            }
          });
        }

        item.classList.toggle('is-open', !isOpen);
        btn.setAttribute('aria-expanded', String(!isOpen));
      });
    });
  }

  /* 8. Interactive Quick WhatsApp Booking Composer */
  function initQuoteComposer() {
    const form = document.getElementById('waQuoteForm');
    if (!form) return;

    const serviceKey = form.getAttribute('data-service-key');
    const districtSelect = form.querySelector('#quoteDistrict');
    const scopeSelect = form.querySelector('#quoteScope');
    const notesInput = form.querySelector('#quoteNotes');
    const serviceSelect = form.querySelector('#quoteServiceSelect');

    // Interactive district pills populate the select box on click
    document.querySelectorAll('.district-pill[data-district]').forEach((pill) => {
      pill.addEventListener('click', () => {
        const name = pill.getAttribute('data-district');
        if (districtSelect) {
          let matched = false;
          for (const opt of districtSelect.options) {
            if (opt.value === name) {
              opt.selected = true;
              matched = true;
              break;
            }
          }
          if (!matched) {
            const newOpt = new Option(name, name, true, true);
            districtSelect.add(newOpt);
          }
          form.scrollIntoView({ behavior: 'smooth', block: 'center' });
          districtSelect.focus();
        }
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const chosenKey = (serviceSelect && serviceSelect.value) || serviceKey;
      const svc = cfg.services && cfg.services[chosenKey];
      const waNum = svc ? svc.whatsapp : cfg.mainWhatsapp;
      const svcTitle = svc ? svc.title : 'خدمات سَنَد بالرياض';
      const district = districtSelect ? districtSelect.value : 'الرياض';
      const scope = scopeSelect ? scopeSelect.value : '';
      const notes = notesInput ? notesInput.value.trim() : '';

      const lines = [
        `السلام عليكم شركة سَنَد — طلب حجز / تسعير فوري`,
        `• القسم: ${svcTitle}`,
        `• الحي بالرياض: ${district}`,
        scope ? `• التفاصيل المطلوبة: ${scope}` : '',
        notes ? `• ملاحظات إضافية: ${notes}` : ''
      ].filter(Boolean);

      window.open(buildWaUrl(waNum, lines.join('\n')), '_blank', 'noopener');
    });
  }

  /* 9. Service WhatsApp Directory Modal (All 8 Dedicated WhatsApp Lines) */
  function openWaModal() {
    const modal = document.getElementById('waDirectoryModal');
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeWaModal() {
    const modal = document.getElementById('waDirectoryModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function initWaDirectoryModal() {
    const modal = document.getElementById('waDirectoryModal');
    if (!modal) return;

    document.querySelectorAll('[data-open-wa-modal]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openWaModal();
      });
    });

    modal.querySelectorAll('[data-close-wa-modal]').forEach((btn) => {
      btn.addEventListener('click', closeWaModal);
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeWaModal();
    });
  }

  /* 10. Per-Service Offers Rendering & Service Offers Modal */
  function createOfferCardElement(offer, svc) {
    const card = document.createElement('article');
    card.className = 'offer-card';

    const top = document.createElement('div');
    top.className = 'offer-card__top';

    const badge = document.createElement('span');
    badge.className = 'offer-card__badge';
    badge.textContent = offer.badge || 'عرض خاص';

    const discount = document.createElement('span');
    discount.className = 'offer-card__discount';
    discount.textContent = offer.discount || 'خصم حصري';

    top.appendChild(badge);
    top.appendChild(discount);

    const body = document.createElement('div');
    const title = document.createElement('h3');
    title.className = 'offer-card__title';
    title.textContent = offer.title;

    const desc = document.createElement('p');
    desc.className = 'offer-card__desc';
    desc.textContent = offer.desc;

    body.appendChild(top);
    body.appendChild(title);
    body.appendChild(desc);

    const cta = document.createElement('a');
    cta.className = 'btn btn-whatsapp offer-card__cta';
    cta.href = buildWaUrl(svc.whatsapp, offer.waText || svc.message);
    cta.target = '_blank';
    cta.rel = 'noopener noreferrer';
    cta.textContent = 'احجز العرض عبر واتساب القسم ←';

    card.appendChild(body);
    card.appendChild(cta);
    return card;
  }

  function hydrateServiceOffers() {
    document.querySelectorAll('[data-service-offers]').forEach((container) => {
      const key = container.getAttribute('data-service-offers') || document.body.getAttribute('data-service-theme');
      const svc = cfg.services && cfg.services[key];
      if (!svc || !Array.isArray(svc.offers)) return;
      container.innerHTML = '';
      svc.offers.forEach((offer) => {
        container.appendChild(createOfferCardElement(offer, svc));
      });
    });
  }

  function closeOffersModal() {
    const modal = document.getElementById('serviceOffersModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function openOffersModal(serviceKey) {
    const modal = document.getElementById('serviceOffersModal');
    const svc = cfg.services && cfg.services[serviceKey];
    if (!modal || !svc) return;

    modal.setAttribute('data-service-theme', serviceKey);
    const titleEl = modal.querySelector('#offersModalTitle');
    const subEl = modal.querySelector('#offersModalSub');
    const listEl = modal.querySelector('#serviceOffersList');
    const pageLink = modal.querySelector('#offersModalPageLink');

    if (titleEl) titleEl.textContent = `عروض قسم: ${svc.title}`;
    if (subEl) subEl.textContent = `اختر العرض المناسب واحجز مباشرة مع فريق ${svc.title} عبر الواتساب:`;
    if (pageLink) pageLink.setAttribute('href', svc.url || '#');

    if (listEl && Array.isArray(svc.offers)) {
      listEl.innerHTML = '';
      svc.offers.forEach((offer) => {
        listEl.appendChild(createOfferCardElement(offer, svc));
      });
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function initServiceOffersModal() {
    const modal = document.getElementById('serviceOffersModal');
    document.querySelectorAll('[data-open-offers]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const key = btn.getAttribute('data-open-offers');
        openOffersModal(key);
      });
    });

    if (!modal) return;
    modal.querySelectorAll('[data-close-offers-modal]').forEach((btn) => {
      btn.addEventListener('click', closeOffersModal);
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeOffersModal();
    });
  }

  function initOffersPageFilter() {
    const filterBtns = document.querySelectorAll('[data-offers-filter]');
    const groups = document.querySelectorAll('[data-offers-group]');
    if (!filterBtns.length || !groups.length) return;

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-offers-filter');
        filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        groups.forEach((group) => {
          const key = group.getAttribute('data-offers-group');
          group.hidden = target !== 'all' && key !== target;
        });
      });
    });
  }

  /* Boot */
  document.addEventListener('DOMContentLoaded', () => {
    hydrateContactLinks();
    hydrateImageSlots();
    hydrateBackgroundSlots();
    initScrollUI();
    initNavigation();
    initRevealsAndCounters();
    initFaqAccordions();
    initQuoteComposer();
    initWaDirectoryModal();
    hydrateServiceOffers();
    initServiceOffersModal();
    initOffersPageFilter();
  });
})();