/* =========================================================
   NAKAYA PRODUCTS — INTERACTIVE STOREFRONT & APPLE MOTION
   ========================================================= */

(() => {
  'use strict';

  const WHATSAPP_NUMBER = '94702645068';
  const REVIEWS_STORAGE_KEY = 'nakaya_customer_reviews_v1';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Utilities ---------- */
  function formatLKR(amount) {
    return `Rs. ${Number(amount).toLocaleString('en-LK')}`;
  }

  function getFirstChar(name) {
    const trimmed = (name || '').trim();
    return trimmed ? Array.from(trimmed)[0] : 'N';
  }

  /* ---------- 1. Sticky Navbar & Mobile Menu ---------- */
  const navbar = document.getElementById('navbar');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const menuIconOpen = document.getElementById('menuIconOpen');
  const menuIconClose = document.getElementById('menuIconClose');

  function updateNavbarScroll() {
    if (!navbar) return;
    navbar.classList.toggle('scrolled', window.scrollY > 18);
  }

  function setMobileMenuOpen(isOpen) {
    if (!mobileMenu || !mobileMenuBtn) return;
    mobileMenu.classList.toggle('hidden', !isOpen);
    mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    if (menuIconOpen && menuIconClose) {
      menuIconOpen.classList.toggle('hidden', isOpen);
      menuIconClose.classList.toggle('hidden', !isOpen);
    }
  }

  if (mobileMenuBtn && mobileMenu) {
    mobileMenuBtn.addEventListener('click', () => {
      const isCurrentlyHidden = mobileMenu.classList.contains('hidden');
      setMobileMenuOpen(isCurrentlyHidden);
    });

    document.querySelectorAll('.mobile-nav-link').forEach((link) => {
      link.addEventListener('click', () => setMobileMenuOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    });
  }

  window.addEventListener('scroll', updateNavbarScroll, { passive: true });
  updateNavbarScroll();

  /* ---------- 2. Apple-Style Scroll Reveals (IntersectionObserver) ---------- */
  const revealElements = document.querySelectorAll('.reveal-up');

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -36px 0px',
      }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- 3. Subtle Hero Parallax ---------- */
  const parallaxElements = document.querySelectorAll('[data-parallax]');
  let parallaxTicking = false;

  function applyParallax() {
    parallaxTicking = false;
    if (prefersReducedMotion || window.innerWidth < 768) {
      parallaxElements.forEach((el) => {
        el.style.transform = '';
      });
      return;
    }

    const scrollY = window.scrollY;
    if (scrollY > 900) return;

    parallaxElements.forEach((el) => {
      const speed = parseFloat(el.getAttribute('data-parallax') || '0');
      const offset = scrollY * speed;
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    });
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!parallaxTicking) {
        window.requestAnimationFrame(applyParallax);
        parallaxTicking = true;
      }
    },
    { passive: true }
  );

  /* ---------- 4. Hero Luminous Glass-Skin Motes Canvas ---------- */
  const heroCanvas = document.getElementById('heroSparkles');
  const heroVideo = document.getElementById('heroVideo');

  if (heroVideo) {
    const playPromise = heroVideo.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Fallback poster image remains visible automatically if autoplay is restricted
      });
    }
  }

  if (heroCanvas && !prefersReducedMotion) {
    const ctx = heroCanvas.getContext('2d');
    if (ctx) {
      let width = 0;
      let height = 0;
      const motes = Array.from({ length: 22 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 1.5 + Math.random() * 3.5,
        vx: (Math.random() - 0.5) * 0.00025,
        vy: -0.00018 - Math.random() * 0.00025,
        alpha: 0.25 + Math.random() * 0.45,
        warm: Math.random() > 0.45,
      }));

      function resizeCanvas() {
        const rect = heroCanvas.parentElement?.getBoundingClientRect();
        if (!rect) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        heroCanvas.width = Math.floor(width * dpr);
        heroCanvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function renderMotes() {
        ctx.clearRect(0, 0, width, height);
        for (const m of motes) {
          m.x += m.vx;
          m.y += m.vy;
          if (m.y < -0.05) m.y = 1.05;
          if (m.x < -0.05) m.x = 1.05;
          if (m.x > 1.05) m.x = -0.05;

          const px = m.x * width;
          const py = m.y * height;
          const grad = ctx.createRadialGradient(px, py, 0, px, py, m.r * 2.4);
          if (m.warm) {
            grad.addColorStop(0, `rgba(255, 244, 224, ${m.alpha})`);
            grad.addColorStop(1, 'rgba(255, 244, 224, 0)');
          } else {
            grad.addColorStop(0, `rgba(255, 255, 255, ${m.alpha})`);
            grad.addColorStop(1, 'rgba(250, 218, 221, 0)');
          }

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, m.r * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        window.requestAnimationFrame(renderMotes);
      }

      resizeCanvas();
      window.addEventListener('resize', resizeCanvas, { passive: true });
      window.requestAnimationFrame(renderMotes);
    }
  }

  /* ---------- 5. Product Gallery Thumbnail Switcher ---------- */
  document.querySelectorAll('.thumb-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const nextSrc = btn.getAttribute('data-src');
      const targetImg = targetId ? document.getElementById(targetId) : null;
      if (!targetImg || !nextSrc) return;

      targetImg.style.opacity = '0.45';
      targetImg.src = nextSrc;
      window.setTimeout(() => {
        targetImg.style.opacity = '1';
      }, 120);

      const siblingButtons = btn.parentElement?.querySelectorAll('.thumb-btn') || [];
      siblingButtons.forEach((sib) => {
        sib.classList.remove('active', 'border-2', 'border-[#C06C84]');
        sib.classList.add('border', 'border-[#FADADD]');
      });
      btn.classList.add('active', 'border-2', 'border-[#C06C84]');
      btn.classList.remove('border', 'border-[#FADADD]');
    });
  });

  /* ---------- 6. Order Form, Quantity Calculation & WhatsApp Checkout ---------- */
  const orderForm = document.getElementById('orderForm');
  const productRadios = document.querySelectorAll('input[name="productChoice"]');
  const qtyInput = document.getElementById('quantityValue');
  const qtyMinusBtn = document.getElementById('qtyMinus');
  const qtyPlusBtn = document.getElementById('qtyPlus');

  const summaryProductName = document.getElementById('summaryProductName');
  const summaryUnitPrice = document.getElementById('summaryUnitPrice');
  const summaryQuantity = document.getElementById('summaryQuantity');
  const summaryTotalPrice = document.getElementById('summaryTotalPrice');

  const customerNameInput = document.getElementById('customerName');
  const customerAddressInput = document.getElementById('customerAddress');
  const customerPhoneInput = document.getElementById('customerPhone');

  const nameError = document.getElementById('nameError');
  const addressError = document.getElementById('addressError');
  const phoneError = document.getElementById('phoneError');

  const orderRedirectNotice = document.getElementById('orderRedirectNotice');
  const fallbackWaLink = document.getElementById('fallbackWaLink');

  function getSelectedProduct() {
    const checked = document.querySelector('input[name="productChoice"]:checked');
    if (!checked || checked.disabled) {
      return {
        value: 'gluta',
        name: 'Nakaya Gluta Collagen',
        price: 5300,
      };
    }
    return {
      value: checked.value,
      name: checked.getAttribute('data-name') || 'Nakaya Gluta Collagen',
      price: Number(checked.getAttribute('data-price') || 5300),
    };
  }

  function getQuantity() {
    const raw = parseInt(qtyInput?.value || '1', 10);
    if (Number.isNaN(raw) || raw < 1) return 1;
    if (raw > 20) return 20;
    return raw;
  }

  function updateOrderSummary() {
    const product = getSelectedProduct();
    const quantity = getQuantity();
    const total = product.price * quantity;

    if (qtyInput) qtyInput.value = String(quantity);
    if (summaryProductName) summaryProductName.textContent = product.name;
    if (summaryUnitPrice) summaryUnitPrice.textContent = formatLKR(product.price);
    if (summaryQuantity) summaryQuantity.textContent = String(quantity);
    if (summaryTotalPrice) summaryTotalPrice.textContent = formatLKR(total);
  }

  productRadios.forEach((radio) => {
    radio.addEventListener('change', updateOrderSummary);
  });

  if (qtyMinusBtn && qtyInput) {
    qtyMinusBtn.addEventListener('click', () => {
      const current = getQuantity();
      if (current > 1) {
        qtyInput.value = String(current - 1);
        updateOrderSummary();
      }
    });
  }

  if (qtyPlusBtn && qtyInput) {
    qtyPlusBtn.addEventListener('click', () => {
      const current = getQuantity();
      if (current < 20) {
        qtyInput.value = String(current + 1);
        updateOrderSummary();
      }
    });
  }

  // Buy Now buttons in Hero & Product Cards -> Select product, scroll to #order, focus Name
  document.querySelectorAll('[data-select-product]').forEach((btn) => {
    btn.addEventListener('click', (event) => {
      const targetVal = btn.getAttribute('data-select-product');
      const targetRadio = document.querySelector(`input[name="productChoice"][value="${targetVal}"]`);
      if (targetRadio && !targetRadio.disabled) {
        targetRadio.checked = true;
        updateOrderSummary();
      }

      if (btn.tagName === 'BUTTON') {
        event.preventDefault();
        const orderSection = document.getElementById('order');
        orderSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.setTimeout(() => {
          customerNameInput?.focus({ preventScroll: true });
        }, 550);
      }
    });
  });

  function setFieldError(inputEl, errorEl, message) {
    if (!inputEl || !errorEl) return;
    if (message) {
      errorEl.textContent = message;
      errorEl.classList.remove('hidden');
      inputEl.classList.add('border-rose-400');
    } else {
      errorEl.textContent = '';
      errorEl.classList.add('hidden');
      inputEl.classList.remove('border-rose-400');
    }
  }

  function validateOrderForm() {
    let isValid = true;
    const nameVal = (customerNameInput?.value || '').trim();
    const addressVal = (customerAddressInput?.value || '').trim();
    const phoneVal = (customerPhoneInput?.value || '').trim();
    const phoneDigits = phoneVal.replace(/\D/g, '');

    if (nameVal.length < 2) {
      setFieldError(customerNameInput, nameError, 'කරුණාකර ඔබගේ සම්පූර්ණ නම ඇතුළත් කරන්න.');
      isValid = false;
    } else {
      setFieldError(customerNameInput, nameError, '');
    }

    if (addressVal.length < 5) {
      setFieldError(customerAddressInput, addressError, 'කරුණාකර නිවැරදි බෙදාහැරීමේ ලිපිනය ඇතුළත් කරන්න.');
      isValid = false;
    } else {
      setFieldError(customerAddressInput, addressError, '');
    }

    if (phoneDigits.length < 9 || phoneDigits.length > 15) {
      setFieldError(customerPhoneInput, phoneError, 'කරුණාකර වලංගු දුරකථන අංකයක් ඇතුළත් කරන්න (උදා: 0702645068).');
      isValid = false;
    } else {
      setFieldError(customerPhoneInput, phoneError, '');
    }

    return isValid;
  }

  [customerNameInput, customerAddressInput, customerPhoneInput].forEach((input) => {
    input?.addEventListener('input', () => {
      if (input === customerNameInput) setFieldError(customerNameInput, nameError, '');
      if (input === customerAddressInput) setFieldError(customerAddressInput, addressError, '');
      if (input === customerPhoneInput) setFieldError(customerPhoneInput, phoneError, '');
    });
  });

  if (orderForm) {
    orderForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!validateOrderForm()) return;

      const product = getSelectedProduct();
      const quantity = getQuantity();
      const totalPrice = product.price * quantity;

      const customerName = customerNameInput.value.trim();
      const customerAddress = customerAddressInput.value.trim();
      const customerPhone = customerPhoneInput.value.trim();

      const messageLines = [
        '*New Order - Nakaya Products*',
        '',
        `- *Product:* ${product.name}`,
        `- *Unit Price:* ${formatLKR(product.price)}`,
        `- *Quantity:* ${quantity}`,
        `- *Total Price:* ${formatLKR(totalPrice)}`,
        '',
        '*Customer Details:*',
        `- *Name:* ${customerName}`,
        `- *Address:* ${customerAddress}`,
        `- *Phone:* ${customerPhone}`,
      ];

      const encodedMessage = encodeURIComponent(messageLines.join('\n'));
      const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodedMessage}`;

      if (fallbackWaLink) fallbackWaLink.href = whatsappUrl;
      orderRedirectNotice?.classList.remove('hidden');

      const openedWindow = window.open(whatsappUrl, '_blank');
      if (openedWindow) {
        openedWindow.opener = null;
      } else {
        window.location.href = whatsappUrl;
      }
    });
  }

  updateOrderSummary();

  /* ---------- 7. Customer Reviews & Live Comment Submission ---------- */
  const reviewsGrid = document.getElementById('reviewsGrid');
  const reviewForm = document.getElementById('reviewForm');
  const reviewerNameInput = document.getElementById('reviewerName');
  const reviewCommentInput = document.getElementById('reviewComment');
  const starButtons = document.querySelectorAll('#starRatingSelector .star-btn');
  const ratingTextLabel = document.getElementById('ratingTextLabel');
  const reviewError = document.getElementById('reviewError');
  const reviewSuccess = document.getElementById('reviewSuccess');

  let selectedRating = 5;

  function renderStarButtons(rating) {
    starButtons.forEach((btn) => {
      const val = Number(btn.getAttribute('data-value'));
      const isActive = val <= rating;
      btn.classList.toggle('text-[#D4AF37]', isActive);
      btn.classList.toggle('text-[#D9CFD3]', !isActive);
      btn.setAttribute('aria-checked', String(val === rating));
    });
    if (ratingTextLabel) {
      ratingTextLabel.textContent = `${rating} / 5`;
    }
  }

  starButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedRating = Number(btn.getAttribute('data-value') || 5);
      renderStarButtons(selectedRating);
    });

    btn.addEventListener('mouseenter', () => {
      const hoverVal = Number(btn.getAttribute('data-value') || 5);
      renderStarButtons(hoverVal);
    });
  });

  document.getElementById('starRatingSelector')?.addEventListener('mouseleave', () => {
    renderStarButtons(selectedRating);
  });

  function createReviewCardElement({ name, rating, comment, label }) {
    const article = document.createElement('article');
    article.className = 'reveal-up is-visible glass-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-4';

    const topSection = document.createElement('div');
    topSection.className = 'space-y-3';

    const headerRow = document.createElement('div');
    headerRow.className = 'flex items-center justify-between gap-3';

    const starsDiv = document.createElement('div');
    starsDiv.className = 'flex items-center gap-0.5 text-base';
    starsDiv.setAttribute('aria-label', `${rating} out of 5 stars`);
    for (let i = 1; i <= 5; i += 1) {
      const star = document.createElement('span');
      star.textContent = '\u2605';
      star.className = i <= rating ? 'text-[#D4AF37]' : 'text-[#D9CFD3]';
      starsDiv.appendChild(star);
    }

    const badge = document.createElement('span');
    badge.className = 'verified-badge inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold';
    badge.innerHTML =
      '<svg class="w-3 h-3 text-emerald-600" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/></svg>';
    const badgeText = document.createTextNode(' Verified Buyer');
    badge.appendChild(badgeText);

    headerRow.appendChild(starsDiv);
    headerRow.appendChild(badge);

    const commentPara = document.createElement('p');
    commentPara.className = 'text-sm sm:text-[15px] font-medium leading-[1.85] text-[#352E31]';
    commentPara.textContent = `"${comment}"`;

    topSection.appendChild(headerRow);
    topSection.appendChild(commentPara);

    const footerRow = document.createElement('div');
    footerRow.className = 'flex items-center gap-3 pt-2 border-t border-[#FADADD]/60';

    const avatar = document.createElement('div');
    avatar.className =
      'h-10 w-10 rounded-full bg-gradient-to-br from-[#FADADD] to-[#C06C84] text-white font-bold text-sm flex items-center justify-center shrink-0';
    avatar.textContent = getFirstChar(name);

    const meta = document.createElement('div');
    const nameEl = document.createElement('p');
    nameEl.className = 'text-sm font-extrabold text-[#1D1D1F]';
    nameEl.textContent = name;

    const subEl = document.createElement('p');
    subEl.className = 'text-xs font-medium text-[#7A6B70]';
    subEl.textContent = label || 'Customer Feedback • Nakaya Products';

    meta.appendChild(nameEl);
    meta.appendChild(subEl);
    footerRow.appendChild(avatar);
    footerRow.appendChild(meta);

    article.appendChild(topSection);
    article.appendChild(footerRow);
    return article;
  }

  function loadStoredReviews() {
    if (!reviewsGrid) return;
    try {
      const saved = localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return;
      parsed.forEach((item) => {
        if (item && item.name && item.comment) {
          const card = createReviewCardElement({
            name: String(item.name),
            rating: Math.min(5, Math.max(1, Number(item.rating) || 5)),
            comment: String(item.comment),
            label: item.label || 'Verified Review • Nakaya Products',
          });
          reviewsGrid.appendChild(card);
        }
      });
    } catch {
      // Ignore storage read issues in restricted browser contexts
    }
  }

  function saveStoredReview(entry) {
    try {
      const existing = JSON.parse(localStorage.getItem(REVIEWS_STORAGE_KEY) || '[]');
      const list = Array.isArray(existing) ? existing : [];
      list.push(entry);
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(list.slice(-15)));
    } catch {
      // Ignore storage write issues
    }
  }

  if (reviewForm && reviewsGrid) {
    reviewForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = (reviewerNameInput?.value || '').trim();
      const comment = (reviewCommentInput?.value || '').trim();

      reviewError?.classList.add('hidden');
      reviewSuccess?.classList.add('hidden');

      if (name.length < 2) {
        if (reviewError) {
          reviewError.textContent = 'කරුණාකර ඔබගේ නම ඇතුළත් කරන්න.';
          reviewError.classList.remove('hidden');
        }
        reviewerNameInput?.focus();
        return;
      }

      if (comment.length < 4) {
        if (reviewError) {
          reviewError.textContent = 'කරුණාකර ඔබගේ අදහස ඇතුළත් කරන්න.';
          reviewError.classList.remove('hidden');
        }
        reviewCommentInput?.focus();
        return;
      }

      const newReview = {
        name,
        rating: selectedRating,
        comment,
        label: 'Just now • Nakaya Products',
      };

      const card = createReviewCardElement(newReview);
      reviewsGrid.appendChild(card);
      saveStoredReview(newReview);

      reviewForm.reset();
      selectedRating = 5;
      renderStarButtons(5);

      if (reviewSuccess) {
        reviewSuccess.textContent = 'ස්තූතියි! ඔබගේ අදහස සාර්ථකව එක් කරන ලදී.';
        reviewSuccess.classList.remove('hidden');
      }

      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  renderStarButtons(selectedRating);
  loadStoredReviews();

  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
