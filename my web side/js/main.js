/* ==========================================================================
   NAKAYA — SECURITY-HARDENED STOREFRONT & SPRING-DAMPED 60/120FPS MOTION
   ========================================================================== */

(() => {
  'use strict';

  const WHATSAPP_NUMBER = '94702645068';
  const EXPECTED_WA_PREFIX = `https://wa.me/${WHATSAPP_NUMBER}?text=`;
  const REVIEWS_KEY = 'nakaya_reviews_v2';
  const ORDER_COOLDOWN_MS = 3200;
  const REVIEW_COOLDOWN_MS = 6000;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Immutable Product Catalog (Tamper-Resistant) ---------- */
  const CATALOG = Object.freeze({
    gluta: Object.freeze({
      name: 'Nakaya Gluta Collagen',
      category: 'Cosmetics',
      price: 5300,
      negotiable: false,
      advance: false,
      inStock: true,
    }),
    coolvita: Object.freeze({
      name: 'Nakaya Cool Vita',
      category: 'Cosmetics',
      price: 3900,
      negotiable: false,
      advance: false,
      inStock: false,
    }),
    spices: Object.freeze({
      name: 'කුළු බඩු (Spices)',
      category: 'Spices / කුළු බඩු',
      price: null,
      negotiable: true,
      advance: true,
      inStock: true,
    }),
    clothing: Object.freeze({
      name: 'MAS Bottom - Track Pants (ඇඳුම්)',
      category: 'Clothing / ඇඳුම්',
      price: null,
      negotiable: true,
      advance: false,
      inStock: true,
    }),
    maluambul: Object.freeze({
      name: 'මාළු ඇඹුල් (Malu Ambul)',
      category: 'Malu Ambul / මාළු ඇඹුල්',
      price: null,
      negotiable: true,
      advance: true,
      inStock: true,
    }),
    polos: Object.freeze({
      name: 'පොලොස් මාළුව (Polos Maluwa)',
      category: 'Polos Maluwa / පොලොස් මාළුව',
      price: null,
      negotiable: true,
      advance: true,
      inStock: true,
    }),
  });

  /* ---------- Security & Sanitization Helpers ---------- */
  // Strips control chars, zero-width spoofing & Unicode bidi-override chars; caps codepoints cleanly
  const UNSAFE_CHARS_RE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

  function sanitizeText(raw, maxLen = 200) {
    if (typeof raw !== 'string') return '';
    const cleaned = raw.replace(UNSAFE_CHARS_RE, ' ').replace(/\s+/g, ' ').trim();
    return Array.from(cleaned).slice(0, maxLen).join('');
  }

  // Prevents WhatsApp markdown/line-injection spoofing inside user-supplied fields
  function sanitizeWhatsAppField(raw, maxLen = 200) {
    return sanitizeText(raw, maxLen).replace(/[*_~`]/g, '');
  }

  function formatLKR(n) {
    const safeNum = Number(n);
    if (!Number.isFinite(safeNum) || safeNum < 0) return 'Rs. 0';
    return `Rs. ${safeNum.toLocaleString('en-LK')}`;
  }

  function damp(current, target, lambda, dt) {
    return current + (target - current) * (1 - Math.exp(-lambda * dt));
  }

  // Enforce rel="noopener noreferrer" on all external target="_blank" links
  document.querySelectorAll('a[target="_blank"]').forEach((a) => {
    a.setAttribute('rel', 'noopener noreferrer');
  });

  /* ---------- 1. Preloader ---------- */
  const preloader = document.getElementById('preloader');
  function hidePreloader() {
    preloader?.classList.add('is-done');
  }
  window.addEventListener('load', () => setTimeout(hidePreloader, 180));
  setTimeout(hidePreloader, 850);

  /* ---------- 2. Image Fallbacks (Safe Relative Paths Only) ---------- */
  document.querySelectorAll('img[data-fallback]').forEach((img) => {
    img.addEventListener(
      'error',
      () => {
        const fb = img.getAttribute('data-fallback');
        if (fb && fb.startsWith('./') && img.getAttribute('src') !== fb) {
          img.setAttribute('src', fb);
        }
      },
      { once: true }
    );
  });

  /* ---------- 3. Sticky Header, Scroll Progress & Mobile Menu ---------- */
  const header = document.getElementById('header');
  const scrollBar = document.getElementById('scrollBar');
  const menuBtn = document.getElementById('menuBtn');
  const nav = document.getElementById('nav');

  function setMenu(open) {
    if (!menuBtn || !nav) return;
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  }

  menuBtn?.addEventListener('click', () => {
    setMenu(!nav?.classList.contains('is-open'));
  });

  nav?.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => setMenu(false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMenu(false);
  });

  /* ---------- 4. Unified Spring-Damped 60/120fps Motion Engine ---------- */
  const parallaxStates = [...document.querySelectorAll('[data-parallax]')].map((el) => ({
    el,
    speed: parseFloat(el.getAttribute('data-parallax') || '0.1'),
    cur: 0,
    target: 0,
  }));

  const tiltStates = [];
  const magneticStates = [];
  const cursorGlow = document.getElementById('cursorGlow');
  const cursorState = { x: -999, y: -999, tx: -999, ty: -999, active: false };

  let motionRunning = false;
  let lastFrameTime = performance.now() * 0.001;

  function wakeMotion() {
    if (prefersReduced || motionRunning) return;
    motionRunning = true;
    lastFrameTime = performance.now() * 0.001;
    requestAnimationFrame(stepMotion);
  }

  function updateScrollTargets() {
    const y = window.scrollY;
    header?.classList.toggle('is-scrolled', y > 24);

    if (scrollBar) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollBar.style.width = `${Math.min(100, (y / max) * 100).toFixed(2)}%`;
    }

    if (!prefersReduced && window.innerWidth >= 768) {
      parallaxStates.forEach((st) => {
        const rect = st.el.parentElement?.getBoundingClientRect();
        if (!rect || rect.bottom < -160 || rect.top > window.innerHeight + 160) return;
        st.target = (window.innerHeight * 0.5 - rect.top) * st.speed;
      });
      wakeMotion();
    }
  }

  window.addEventListener('scroll', updateScrollTargets, { passive: true });
  updateScrollTargets();

  if (!prefersReduced && window.matchMedia('(hover: hover)').matches) {
    if (cursorGlow) {
      window.addEventListener(
        'pointermove',
        (e) => {
          cursorState.tx = e.clientX - 210;
          cursorState.ty = e.clientY - 210;
          if (!cursorState.active) {
            cursorState.x = cursorState.tx;
            cursorState.y = cursorState.ty;
            cursorState.active = true;
          }
          wakeMotion();
        },
        { passive: true }
      );
    }

    document.querySelectorAll('[data-tilt]').forEach((card) => {
      const maxTilt = parseFloat(card.getAttribute('data-tilt') || '8');
      const state = {
        el: card,
        rx: 0,
        ry: 0,
        trx: 0,
        try: 0,
        gx: 30,
        gy: 25,
        tgx: 30,
        tgy: 25,
        sc: 1,
        tsc: 1,
      };
      tiltStates.push(state);

      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
        state.trx = (0.5 - py) * maxTilt * 1.85;
        state.try = (px - 0.5) * maxTilt * 1.85;
        state.tgx = px * 100;
        state.tgy = py * 100;
        state.tsc = 1.012;
        wakeMotion();
      });

      card.addEventListener('pointerleave', () => {
        state.trx = 0;
        state.try = 0;
        state.tsc = 1;
        wakeMotion();
      });
    });

    document.querySelectorAll('[data-magnetic]').forEach((btn) => {
      const state = { el: btn, x: 0, y: 0, tx: 0, ty: 0 };
      magneticStates.push(state);

      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        state.tx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        state.ty = (e.clientY - (r.top + r.height / 2)) * 0.24;
        wakeMotion();
      });

      btn.addEventListener('pointerleave', () => {
        state.tx = 0;
        state.ty = 0;
        wakeMotion();
      });
    });
  }

  function stepMotion(nowMs) {
    const now = nowMs * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, now - lastFrameTime));
    lastFrameTime = now;

    let stillMoving = false;

    if (cursorGlow && cursorState.active) {
      cursorState.x = damp(cursorState.x, cursorState.tx, 10, dt);
      cursorState.y = damp(cursorState.y, cursorState.ty, 10, dt);
      cursorGlow.style.transform = `translate3d(${cursorState.x.toFixed(1)}px, ${cursorState.y.toFixed(1)}px, 0)`;
      if (Math.abs(cursorState.x - cursorState.tx) > 0.3 || Math.abs(cursorState.y - cursorState.ty) > 0.3) {
        stillMoving = true;
      }
    }

    for (let i = 0; i < parallaxStates.length; i += 1) {
      const st = parallaxStates[i];
      if (Math.abs(st.cur - st.target) > 0.08) {
        st.cur = damp(st.cur, st.target, 8.5, dt);
        st.el.style.transform = `translate3d(0, ${st.cur.toFixed(2)}px, 0)`;
        stillMoving = true;
      }
    }

    for (let i = 0; i < tiltStates.length; i += 1) {
      const st = tiltStates[i];
      const dRx = Math.abs(st.rx - st.trx);
      const dRy = Math.abs(st.ry - st.try);
      const dSc = Math.abs(st.sc - st.tsc);
      if (dRx > 0.02 || dRy > 0.02 || dSc > 0.0005) {
        st.rx = damp(st.rx, st.trx, 11, dt);
        st.ry = damp(st.ry, st.try, 11, dt);
        st.sc = damp(st.sc, st.tsc, 11, dt);
        st.gx = damp(st.gx, st.tgx, 12, dt);
        st.gy = damp(st.gy, st.tgy, 12, dt);

        if (Math.abs(st.rx) < 0.02 && Math.abs(st.ry) < 0.02 && Math.abs(st.sc - 1) < 0.0005 && st.tsc === 1) {
          st.rx = 0;
          st.ry = 0;
          st.sc = 1;
          st.el.style.transform = '';
        } else {
          st.el.style.transform = `perspective(1000px) rotateX(${st.rx.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg) scale3d(${st.sc.toFixed(4)}, ${st.sc.toFixed(4)}, 1)`;
          st.el.style.setProperty('--gx', `${st.gx.toFixed(1)}%`);
          st.el.style.setProperty('--gy', `${st.gy.toFixed(1)}%`);
          stillMoving = true;
        }
      }
    }

    for (let i = 0; i < magneticStates.length; i += 1) {
      const st = magneticStates[i];
      if (Math.abs(st.x - st.tx) > 0.05 || Math.abs(st.y - st.ty) > 0.05) {
        st.x = damp(st.x, st.tx, 13, dt);
        st.y = damp(st.y, st.ty, 13, dt);
        if (Math.abs(st.x) < 0.05 && Math.abs(st.y) < 0.05 && st.tx === 0 && st.ty === 0) {
          st.x = 0;
          st.y = 0;
          st.el.style.transform = '';
        } else {
          st.el.style.transform = `translate3d(${st.x.toFixed(2)}px, ${st.y.toFixed(2)}px, 0)`;
          stillMoving = true;
        }
      }
    }

    if (stillMoving) {
      requestAnimationFrame(stepMotion);
    } else {
      motionRunning = false;
    }
  }

  /* ---------- 5. Active Nav Section Spy & Scroll Reveals ---------- */
  const navLinks = document.querySelectorAll('.nav__link[data-nav]');
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
            });
          }
        });
      },
      { rootMargin: '-38% 0px -52% 0px' }
    );
    ['home', 'worlds', 'cosmetics', 'spices', 'clothing', 'malu-ambul', 'polos', 'order'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }

  const reveals = document.querySelectorAll('.reveal');
  if (!prefersReduced && 'IntersectionObserver' in window) {
    const revIO = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    reveals.forEach((el) => revIO.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- 6. Smart Video Playback & Sound Toggle ---------- */
  const showreel = document.getElementById('showreel');
  const adVideo = document.getElementById('adVideo');
  const girlVideo = document.getElementById('girlVideo');
  const soundBtn = document.getElementById('soundBtn');

  if ('IntersectionObserver' in window) {
    const vidIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const v = entry.target;
          if (entry.isIntersecting) {
            const p = v.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } else {
            v.pause();
          }
        });
      },
      { threshold: 0.2 }
    );
    if (showreel) vidIO.observe(showreel);
    if (adVideo) vidIO.observe(adVideo);
    if (girlVideo) vidIO.observe(girlVideo);
  }

  if (soundBtn && adVideo) {
    soundBtn.addEventListener('click', () => {
      adVideo.muted = !adVideo.muted;
      soundBtn.setAttribute('aria-pressed', String(!adVideo.muted));
      if (!adVideo.muted) {
        const p = adVideo.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    });
  }

  /* ---------- 7. Smooth Product Gallery Thumbnails & Hover/Touch 3D Convergence ---------- */
  const glutaMate = document.getElementById('glutaMate');
  const coolMate = document.getElementById('coolMate');

  document.querySelectorAll('.thumbs').forEach((group) => {
    const targetId = group.getAttribute('data-target');
    const mainImg = targetId ? document.getElementById(targetId) : null;
    if (!mainImg) return;

    group.querySelectorAll('.thumb').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextSrc = btn.getAttribute('data-src');
        if (!nextSrc || !nextSrc.startsWith('./assets/')) return;
        mainImg.style.opacity = '0.25';
        setTimeout(() => {
          mainImg.setAttribute('src', nextSrc);
          mainImg.style.opacity = '1';
          // Keep companion convergence image paired with a complementary view
          if (targetId === 'glutaMain' && glutaMate) {
            glutaMate.setAttribute(
              'src',
              nextSrc.includes('gluta-glass') ? './assets/img/products/gluta-pack.webp' : './assets/img/3d/gluta-glass.jpg'
            );
          } else if (targetId === 'coolMain' && coolMate) {
            coolMate.setAttribute(
              'src',
              nextSrc.includes('coolvita-2') ? './assets/img/products/coolvita-1.jpg' : './assets/img/products/coolvita-2.jpg'
            );
          }
        }, 120);
        group.querySelectorAll('.thumb').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
      });
    });
  });

  // Mouse + Finger-Touch activation for all 3D Product & Ice-Cube/Ingredient Convergence stages
  const fxCards = [...document.querySelectorAll('[data-fx-stage]')];
  fxCards.forEach((card) => {
    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
        card.classList.add('is-fx');
      }
    });
    card.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
        card.classList.remove('is-fx');
      }
    });
    card.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        if (e.target.closest('button, a, input')) return;
        const already = card.classList.contains('is-fx');
        fxCards.forEach((c) => c.classList.remove('is-fx'));
        if (!already) card.classList.add('is-fx');
      }
    });
  });

  /* ---------- 8. Hardened Multi-Category Order Form & Advance-Payment Checkout ---------- */
  const orderForm = document.getElementById('orderForm');
  const orderHp = document.getElementById('orderHp');
  const qtyInput = document.getElementById('qty');
  const qtyMinus = document.getElementById('qtyMinus');
  const qtyPlus = document.getElementById('qtyPlus');

  const sumStock = document.getElementById('sumStock');
  const sumName = document.getElementById('sumName');
  const sumUnit = document.getElementById('sumUnit');
  const sumQty = document.getElementById('sumQty');
  const sumPay = document.getElementById('sumPay');
  const sumTotal = document.getElementById('sumTotal');

  const advanceAlert = document.getElementById('advanceAlert');
  const agreeAdvance = document.getElementById('agreeAdvance');
  const agreeError = document.getElementById('agreeError');

  const cName = document.getElementById('cName');
  const cAddress = document.getElementById('cAddress');
  const cPhone = document.getElementById('cPhone');
  const cNote = document.getElementById('cNote');

  const nameError = document.getElementById('nameError');
  const addressError = document.getElementById('addressError');
  const phoneError = document.getElementById('phoneError');

  const redirectNote = document.getElementById('redirectNote');
  const waFallback = document.getElementById('waFallback');

  let lastOrderSubmitAt = 0;

  function currentProductKey() {
    const checked = document.querySelector('input[name="product"]:checked');
    const val = checked?.value || '';
    if (!checked || checked.disabled || !Object.prototype.hasOwnProperty.call(CATALOG, val)) {
      return 'gluta';
    }
    const item = CATALOG[val];
    return item.inStock ? val : 'gluta';
  }

  function currentQty() {
    const n = parseInt(qtyInput?.value || '1', 10);
    if (!Number.isInteger(n) || n < 1) return 1;
    if (n > 50) return 50;
    return n;
  }

  function syncOrderUI() {
    const key = currentProductKey();
    const item = CATALOG[key];
    const qty = currentQty();

    if (qtyInput) qtyInput.value = String(qty);
    if (sumName) sumName.textContent = item.name;
    if (sumQty) sumQty.textContent = String(qty);

    if (item.negotiable) {
      if (sumUnit) sumUnit.textContent = 'Negotiable';
      if (sumTotal) sumTotal.textContent = 'Negotiable';
    } else {
      if (sumUnit) sumUnit.textContent = formatLKR(item.price);
      if (sumTotal) sumTotal.textContent = formatLKR(item.price * qty);
    }

    if (item.advance) {
      if (sumPay) sumPay.textContent = 'Advance Payment Required';
      if (sumStock) {
        sumStock.textContent = 'Advance Payment';
        sumStock.className = 'stock stock--adv stock--xs';
      }
      if (advanceAlert) advanceAlert.hidden = false;
    } else {
      if (sumPay) sumPay.textContent = item.negotiable ? 'Confirm on WhatsApp' : 'Standard';
      if (sumStock) {
        sumStock.textContent = 'In Stock';
        sumStock.className = 'stock stock--in stock--xs';
      }
      if (advanceAlert) advanceAlert.hidden = true;
      if (agreeError) agreeError.hidden = true;
    }
  }

  document.querySelectorAll('input[name="product"]').forEach((r) => {
    r.addEventListener('change', () => {
      if (agreeAdvance) agreeAdvance.checked = false;
      syncOrderUI();
    });
  });

  qtyMinus?.addEventListener('click', () => {
    const q = currentQty();
    if (q > 1 && qtyInput) {
      qtyInput.value = String(q - 1);
      syncOrderUI();
    }
  });

  qtyPlus?.addEventListener('click', () => {
    const q = currentQty();
    if (q < 50 && qtyInput) {
      qtyInput.value = String(q + 1);
      syncOrderUI();
    }
  });

  document.querySelectorAll('[data-order]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-order') || '';
      if (Object.prototype.hasOwnProperty.call(CATALOG, key)) {
        const radio = document.querySelector(`input[name="product"][value="${key}"]`);
        if (radio && !radio.disabled) {
          radio.checked = true;
          if (agreeAdvance) agreeAdvance.checked = false;
          syncOrderUI();
        }
      }
      document.getElementById('order')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => {
        cName?.focus({ preventScroll: true });
      }, 550);
    });
  });

  function setError(input, errEl, msg) {
    if (!errEl) return;
    if (msg) {
      errEl.textContent = msg;
      errEl.hidden = false;
      input?.classList.add('is-invalid');
    } else {
      errEl.textContent = '';
      errEl.hidden = true;
      input?.classList.remove('is-invalid');
    }
  }

  [cName, cAddress, cPhone].forEach((el) => {
    el?.addEventListener('input', () => {
      if (el === cName) setError(cName, nameError, '');
      if (el === cAddress) setError(cAddress, addressError, '');
      if (el === cPhone) setError(cPhone, phoneError, '');
    });
  });

  agreeAdvance?.addEventListener('change', () => {
    if (agreeAdvance.checked && agreeError) {
      agreeError.textContent = '';
      agreeError.hidden = true;
    }
  });

  orderForm?.addEventListener('submit', (e) => {
    e.preventDefault();

    // Anti-bot honeypot trap
    if (orderHp && orderHp.value.trim() !== '') return;

    // Rate-limit rapid duplicate clicks
    const now = Date.now();
    if (now - lastOrderSubmitAt < ORDER_COOLDOWN_MS) return;

    const key = currentProductKey();
    const item = CATALOG[key];
    if (!item || !item.inStock) return;
    const qty = currentQty();

    let ok = true;
    const nameVal = sanitizeWhatsAppField(cName?.value || '', 80);
    const addrVal = sanitizeWhatsAppField(cAddress?.value || '', 240);
    const phoneRaw = sanitizeText(cPhone?.value || '', 20);
    const noteVal = sanitizeWhatsAppField(cNote?.value || '', 160);
    const digits = phoneRaw.replace(/\D/g, '');
    const phoneShapeOk = /^\+?[0-9\s()-]{9,20}$/.test(phoneRaw) && digits.length >= 9 && digits.length <= 15;

    if (item.advance && !agreeAdvance?.checked) {
      if (agreeError) {
        agreeError.textContent = 'කරුණාකර මුදල් කලින් ගෙවීමට එකඟ වන බව සලකුණු කරන්න.';
        agreeError.hidden = false;
      }
      ok = false;
    } else if (agreeError) {
      agreeError.hidden = true;
    }

    if (nameVal.length < 2) {
      setError(cName, nameError, 'කරුණාකර ඔබගේ සම්පූර්ණ නම ඇතුළත් කරන්න.');
      ok = false;
    } else {
      setError(cName, nameError, '');
    }

    if (addrVal.length < 5) {
      setError(cAddress, addressError, 'කරුණාකර නිවැරදි බෙදාහැරීමේ ලිපිනය ඇතුළත් කරන්න.');
      ok = false;
    } else {
      setError(cAddress, addressError, '');
    }

    if (!phoneShapeOk) {
      setError(cPhone, phoneError, 'කරුණාකර වලංගු දුරකථන අංකයක් ඇතුළත් කරන්න (උදා: 0702645068).');
      ok = false;
    } else {
      setError(cPhone, phoneError, '');
    }

    if (!ok) return;
    lastOrderSubmitAt = now;

    const unitStr = item.negotiable ? 'Negotiable' : formatLKR(item.price);
    const totalStr = item.negotiable ? 'Negotiable' : formatLKR(item.price * qty);
    const paymentStr = item.advance
      ? 'Advance Payment Agreed (මුදල් කලින් ගෙවීමට එකඟයි)'
      : 'Standard Order';

    const lines = [
      '*New Order - NAKAYA*',
      '',
      `- *Category:* ${item.category}`,
      `- *Product:* ${item.name}`,
      `- *Unit Price:* ${unitStr}`,
      `- *Quantity:* ${qty}`,
      `- *Total Price:* ${totalStr}`,
      `- *Payment:* ${paymentStr}`,
    ];

    if (noteVal) {
      lines.push(`- *Note:* ${noteVal}`);
    }

    lines.push(
      '',
      '*Customer Details:*',
      `- *Name:* ${nameVal}`,
      `- *Address:* ${addrVal}`,
      `- *Phone:* ${phoneRaw}`
    );

    const waUrl = `${EXPECTED_WA_PREFIX}${encodeURIComponent(lines.join('\n'))}`;
    if (!waUrl.startsWith(EXPECTED_WA_PREFIX)) return;

    if (waFallback) waFallback.setAttribute('href', waUrl);
    if (redirectNote) redirectNote.hidden = false;

    const win = window.open(waUrl, '_blank');
    if (win) {
      win.opener = null;
    } else {
      window.location.assign(waUrl);
    }
  });

  syncOrderUI();

  /* ---------- 9. Hardened Customer Reviews & Live Comment Form ---------- */
  const reviewsGrid = document.getElementById('reviewsGrid');
  const reviewForm = document.getElementById('reviewForm');
  const reviewHp = document.getElementById('reviewHp');
  const rName = document.getElementById('rName');
  const rComment = document.getElementById('rComment');
  const starSelect = document.getElementById('starSelect');
  const starBtns = starSelect ? starSelect.querySelectorAll('button[data-v]') : [];
  const starText = document.getElementById('starText');
  const reviewError = document.getElementById('reviewError');
  const reviewOk = document.getElementById('reviewOk');

  let rating = 5;
  let lastReviewSubmitAt = 0;

  function paintStars(val) {
    const clamped = Math.min(5, Math.max(1, Math.round(Number(val) || 5)));
    starBtns.forEach((b) => {
      const v = Number(b.getAttribute('data-v'));
      b.classList.toggle('is-off', v > clamped);
      b.setAttribute('aria-checked', String(v === clamped));
    });
    if (starText) starText.textContent = `${clamped} / 5`;
  }

  starBtns.forEach((b) => {
    b.addEventListener('click', () => {
      rating = Math.min(5, Math.max(1, Number(b.getAttribute('data-v')) || 5));
      paintStars(rating);
    });
    b.addEventListener('mouseenter', () => {
      paintStars(Number(b.getAttribute('data-v')) || 5);
    });
  });

  starSelect?.addEventListener('mouseleave', () => paintStars(rating));
  paintStars(rating);

  function buildReviewCard({ name, stars, comment, meta }) {
    const safeName = sanitizeText(name, 60);
    const safeComment = sanitizeText(comment, 400);
    const safeMeta = sanitizeText(meta || 'Verified Review · NAKAYA', 60);
    const safeStars = Math.min(5, Math.max(1, Math.round(Number(stars) || 5)));

    const art = document.createElement('article');
    art.className = 'review reveal is-in';

    const top = document.createElement('div');
    top.className = 'review__top';

    const starsEl = document.createElement('span');
    starsEl.className = 'stars';
    starsEl.setAttribute('aria-label', `${safeStars} out of 5 stars`);
    starsEl.textContent = '★'.repeat(safeStars) + '☆'.repeat(5 - safeStars);

    const ver = document.createElement('span');
    ver.className = 'verified';
    ver.textContent = '✓ Verified Buyer';

    top.append(starsEl, ver);

    const p = document.createElement('p');
    p.textContent = `"${safeComment}"`;

    const who = document.createElement('div');
    who.className = 'review__who';

    const av = document.createElement('span');
    av.className = 'avatar';
    av.textContent = Array.from(safeName)[0] || 'N';

    const info = document.createElement('div');
    const b = document.createElement('b');
    b.textContent = safeName;
    const sm = document.createElement('small');
    sm.textContent = safeMeta;
    info.append(b, sm);

    who.append(av, info);
    art.append(top, p, who);
    return art;
  }

  try {
    const raw = localStorage.getItem(REVIEWS_KEY);
    if (raw && raw.length < 32000 && reviewsGrid) {
      const saved = JSON.parse(raw);
      if (Array.isArray(saved)) {
        saved.slice(-15).forEach((item) => {
          if (
            item &&
            typeof item === 'object' &&
            typeof item.name === 'string' &&
            typeof item.comment === 'string'
          ) {
            const cleanName = sanitizeText(item.name, 60);
            const cleanComment = sanitizeText(item.comment, 400);
            if (cleanName.length >= 2 && cleanComment.length >= 4) {
              reviewsGrid.appendChild(
                buildReviewCard({
                  name: cleanName,
                  stars: item.stars,
                  comment: cleanComment,
                  meta: typeof item.meta === 'string' ? item.meta : 'Verified Review · NAKAYA',
                })
              );
            }
          }
        });
      }
    }
  } catch {
    // Ignore storage parse errors
  }

  reviewForm?.addEventListener('submit', (e) => {
    e.preventDefault();

    if (reviewHp && reviewHp.value.trim() !== '') return;

    const now = Date.now();
    if (now - lastReviewSubmitAt < REVIEW_COOLDOWN_MS) {
      if (reviewError) {
        reviewError.textContent = 'කරුණාකර තත්පර කිහිපයකට පසු නැවත උත්සාහ කරන්න.';
        reviewError.hidden = false;
      }
      return;
    }

    const name = sanitizeText(rName?.value || '', 60);
    const comment = sanitizeText(rComment?.value || '', 400);

    if (reviewError) reviewError.hidden = true;
    if (reviewOk) reviewOk.hidden = true;

    if (name.length < 2) {
      if (reviewError) {
        reviewError.textContent = 'කරුණාකර ඔබගේ නම ඇතුළත් කරන්න.';
        reviewError.hidden = false;
      }
      rName?.focus();
      return;
    }

    if (comment.length < 4) {
      if (reviewError) {
        reviewError.textContent = 'කරුණාකර ඔබගේ අදහස ඇතුළත් කරන්න.';
        reviewError.hidden = false;
      }
      rComment?.focus();
      return;
    }

    lastReviewSubmitAt = now;

    const entry = {
      name,
      stars: rating,
      comment,
      meta: 'Just now · NAKAYA',
    };

    const card = buildReviewCard(entry);
    reviewsGrid?.appendChild(card);

    try {
      const prev = JSON.parse(localStorage.getItem(REVIEWS_KEY) || '[]');
      const arr = Array.isArray(prev) ? prev.slice(-14) : [];
      arr.push(entry);
      localStorage.setItem(REVIEWS_KEY, JSON.stringify(arr));
    } catch {
      // Ignore storage quota errors
    }

    reviewForm.reset();
    rating = 5;
    paintStars(5);

    if (reviewOk) {
      reviewOk.textContent = 'ස්තූතියි! ඔබගේ අදහස සාර්ථකව එක් කරන ලදී.';
      reviewOk.hidden = false;
    }

    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
