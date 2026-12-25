/**
 * ALSHBAH — Storefront Application & Router
 * Arabic RTL Default + Pure White/Black Pixel Streetwear + 5-Tap Admin Lock + Cash/Wallet Checkout
 */

(function () {
  const Store = window.AlshbahStore;
  const I18N = window.ALSHBAH_I18N;
  const SIZES = window.ALSHBAH_DEFAULTS.sizes;

  const ui = {
    shopCategory: 'All',
    shopSize: 'All',
    shopSort: 'featured',
    shopSearch: '',
    shopFilterOpen: false,
    shopViewMode: 'grid',
    pdpImageIndex: 0,
    pdpSelectedSize: '',
    pdpQty: 1,
    checkoutPayment: 'cash',
    checkoutDraft: {
      name: '',
      whatsapp: '',
      email: '',
      country: 'Egypt',
      address: '',
      city: '',
      notes: '',
      senderPhone: '',
      paidAmount: '',
      proofImage: ''
    },
    lastOrder: null,
    manageTab: 'orders',
    editingProductId: null
  };

  let clockTimer = null;
  let tapCount = 0;
  let tapResetTimer = null;

  const els = {
    header: document.getElementById('site-header'),
    footer: document.getElementById('site-footer'),
    main: document.getElementById('app-main'),
    headerBrandTrigger: document.getElementById('header-brand-trigger'),
    mobileNavLinks: document.getElementById('mobile-nav-links'),
    mobileMenuTitle: document.getElementById('mobile-menu-title'),
    mobileFollowLabel: document.getElementById('mobile-follow-label'),
    langToggle: document.getElementById('lang-toggle'),
    mobileLangToggle: document.getElementById('mobile-lang-toggle'),
    searchClose: document.getElementById('search-close'),
    searchInput: document.getElementById('global-search-input'),
    cartCount: document.getElementById('cart-count'),
    cartDrawer: document.getElementById('cart-drawer'),
    cartBackdrop: document.getElementById('cart-backdrop'),
    cartDrawerTitle: document.getElementById('cart-drawer-title'),
    cartSubtitle: document.getElementById('cart-drawer-subtitle'),
    cartShippingBar: document.getElementById('cart-shipping-bar'),
    cartItems: document.getElementById('cart-items-container'),
    cartFooter: document.getElementById('cart-drawer-footer'),
    cartSubtotalLabel: document.getElementById('cart-subtotal-label'),
    cartSubtotal: document.getElementById('cart-subtotal'),
    cartDiscountRow: document.getElementById('cart-discount-row'),
    cartDiscountLabel: document.getElementById('cart-discount-label'),
    cartPromoLabel: document.getElementById('cart-promo-label'),
    cartDiscountAmount: document.getElementById('cart-discount-amount'),
    cartShipNoteLabel: document.getElementById('cart-ship-note-label'),
    cartShipNoteVal: document.getElementById('cart-ship-note-val'),
    cartCheckoutBtn: document.getElementById('cart-checkout-btn'),
    cartPromoForm: document.getElementById('cart-promo-form'),
    cartPromoInput: document.getElementById('cart-promo-input'),
    cartPromoApply: document.getElementById('cart-promo-apply'),
    mobileDrawer: document.getElementById('mobile-nav-drawer'),
    mobileBackdrop: document.getElementById('mobile-nav-backdrop'),
    searchOverlay: document.getElementById('search-overlay'),
    adminPinModal: document.getElementById('admin-pin-modal'),
    adminPinTitle: document.getElementById('admin-pin-title'),
    adminPinLabel: document.getElementById('admin-pin-label'),
    adminPinInput: document.getElementById('admin-pin-input'),
    adminPinError: document.getElementById('admin-pin-error'),
    adminPinSubmit: document.getElementById('admin-pin-submit'),
    adminPinForm: document.getElementById('admin-pin-form'),
    sizeGuideModal: document.getElementById('size-guide-modal'),
    sizeGuideKicker: document.getElementById('size-guide-kicker'),
    sizeGuideTitle: document.getElementById('size-guide-title'),
    sizeGuideDesc: document.getElementById('size-guide-desc'),
    sizeGuideTableWrap: document.getElementById('size-guide-table-wrap'),
    lightboxModal: document.getElementById('lightbox-modal'),
    lightboxImg: document.getElementById('lightbox-img'),
    toastContainer: document.getElementById('toast-container'),
    mobileSocials: document.getElementById('mobile-social-links')
  };

  function lang() {
    return Store.getLang();
  }

  function t() {
    return I18N[lang()] || I18N.ar;
  }

  function fmt(template, vars = {}) {
    let out = String(template || '');
    for (const [k, v] of Object.entries(vars)) {
      out = out.replace(`{${k}}`, v);
    }
    return out;
  }

  function pField(product, key) {
    if (!product) return '';
    if (lang() === 'ar') {
      const arKey = key + 'Ar';
      if (product[arKey]) return product[arKey];
    }
    return product[key] || '';
  }

  function catLabel(cat) {
    return (t().catNames && t().catNames[cat]) || cat;
  }

  function sizeDisplay(sz) {
    if (sz === 'XXL') return '2XL';
    return sz.toUpperCase();
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeWaPhone(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('01') && digits.length === 11) {
      digits = '2' + digits; // Egypt local 01xxxxxxxxx -> 201xxxxxxxxx
    } else if (digits.startsWith('00')) {
      digits = digits.slice(2);
    }
    return digits;
  }

  function waUrl(phone, text) {
    const clean = normalizeWaPhone(phone);
    if (!clean) return '#';
    return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
  }

  function paymentMethodLabel(method) {
    const tr = t();
    if (method === 'vodafone') return tr.payVodafone;
    if (method === 'orange') return tr.payOrange;
    if (method === 'etisalat') return tr.payEtisalat;
    return tr.payCash;
  }

  function statusLabel(status) {
    const tr = t();
    if (status === 'approved') return tr.statusApproved;
    if (status === 'rejected') return tr.statusRejected;
    return tr.statusPending;
  }

  function encodeOrderToken(order) {
    try {
      const compact = {
        ...order,
        paymentDetails: order.paymentDetails
          ? { ...order.paymentDetails, proofImage: '' }
          : undefined
      };
      return btoa(unescape(encodeURIComponent(JSON.stringify(compact))));
    } catch {
      return '';
    }
  }

  function decodeOrderToken(token) {
    try {
      return JSON.parse(decodeURIComponent(escape(atob(token))));
    } catch {
      return null;
    }
  }

  function formatInvoiceDate(iso) {
    const d = iso ? new Date(iso) : new Date();
    if (Number.isNaN(d.getTime())) return '____ / ____ / ______';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd} / ${mm} / ${yyyy}`;
  }

  function buildInvoiceText(order, forAdmin = false) {
    const isAr = lang() === 'ar';
    const itemsList = (order.items || []).map((i) => {
      const itemName = isAr ? (i.nameAr || i.name) : i.name;
      return `${itemName} (${sizeDisplay(i.size)})${order.items.length > 1 ? ` × ${i.quantity}` : ''}`;
    }).join(' + ');
    const totalQty = (order.items || []).reduce((sum, i) => sum + Number(i.quantity || 1), 0);
    const itemsPrice = Number(order.subtotal || 0) - Number(order.discount || 0);
    const shippingPrice = Number(order.shippingCost || 0);
    const totalPrice = Number(order.total || itemsPrice + shippingPrice);

    const lines = [
      'ALSHBAH STORE',
      '',
      'OFFICIAL INVOICE',
      '',
      '━━━━━━━━━━━━━━━━━━━━',
      '',
      `رقم الفاتورة: ${order.id}`,
      '',
      `التاريخ: ${formatInvoiceDate(order.createdAt)}`,
      '',
      `اسم العميل: ${order.customer.name}`,
      '',
      `رقم الهاتف: ${order.customer.whatsapp}`,
      '',
      `المنتج / الجهاز: ${itemsList}`,
      '',
      `الكمية: ${totalQty}`,
      '',
      `سعر المنتج: ${itemsPrice} جنيه`,
      '',
      `الشحن: ${shippingPrice} جنيه`,
      '',
      '━━━━━━━━━━━━━━━━━━━━',
      '',
      `الإجمالي: ${totalPrice} جنيه`,
      '',
      '━━━━━━━━━━━━━━━━━━━━',
      `الحالة: ${statusLabel(order.status)}`,
      `العنوان: ${order.customer.address}, ${order.customer.city}, ${order.customer.country}`,
      `طريقة الدفع: ${paymentMethodLabel(order.paymentMethod)}`
    ];

    if (order.paymentDetails && order.paymentDetails.senderPhone) {
      lines.push(`الرقم المحوّل منه: ${order.paymentDetails.senderPhone}`);
      lines.push(`المبلغ المحوّل: ${order.paymentDetails.paidAmount} جنيه`);
    }
    if (forAdmin && order.customer.notes) {
      lines.push(`ملاحظات: ${order.customer.notes}`);
    }
    return lines.join('\n');
  }

  function formatLiveClock() {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    let hrs = now.getHours();
    const ampm = hrs >= 12 ? 'p.m' : 'a.m';
    hrs = hrs % 12 || 12;
    const hh = String(hrs).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const sec = String(now.getSeconds()).padStart(2, '0');
    return `${dd}/${mm}/${yyyy} ${hh}:${min}:${sec} ${ampm}`;
  }

  function startClockTick() {
    if (clockTimer) clearInterval(clockTimer);
    const update = () => {
      document.querySelectorAll('[data-live-clock]').forEach((el) => {
        el.textContent = formatLiveClock();
      });
    };
    update();
    clockTimer = setInterval(update, 1000);
  }

  function showToast(message) {
    const node = document.createElement('div');
    node.className = 'toast';
    node.textContent = message;
    els.toastContainer.appendChild(node);
    setTimeout(() => {
      node.style.opacity = '0';
      node.style.transition = 'opacity 0.25s ease';
      setTimeout(() => node.remove(), 260);
    }, 2600);
  }

  function handleLogoTap() {
    tapCount += 1;
    clearTimeout(tapResetTimer);
    tapResetTimer = setTimeout(() => {
      tapCount = 0;
    }, 2500);

    if (tapCount >= 5) {
      tapCount = 0;
      clearTimeout(tapResetTimer);
      if (Store.isAdminUnlocked()) {
        window.location.hash = '#/manage';
      } else {
        openPinModal();
      }
    }
  }

  function openPinModal() {
    const isAr = lang() === 'ar';
    els.adminPinTitle.textContent = isAr ? 'دخول الإدارة' : 'admin access';
    els.adminPinLabel.textContent = isAr ? 'كلمة السر' : 'password';
    els.adminPinSubmit.textContent = isAr ? 'دخول' : 'unlock';
    els.adminPinError.hidden = true;
    els.adminPinInput.value = '';
    els.adminPinModal.hidden = false;
    setTimeout(() => els.adminPinInput.focus(), 50);
  }

  function closePinModal() {
    els.adminPinModal.hidden = true;
  }

  function socialIcons() {
    return {
      instagram: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.2" cy="6.8" r="1" fill="currentColor"></circle></svg>`,
      tiktok: `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>`,
      instagramSm: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.2" cy="6.8" r="1" fill="currentColor"></circle></svg>`,
      tiktokSm: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>`
    };
  }

  function logo3dSVG() {
    return `
      <svg class="gateway-logo-3d" id="gateway-logo-trigger" viewBox="0 0 420 120" fill="none" aria-label="ALSHBAH">
        <defs>
          <linearGradient id="chromeBlack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3a3a3a"/>
            <stop offset="40%" stop-color="#0a0a0a"/>
            <stop offset="70%" stop-color="#1c1c1c"/>
            <stop offset="100%" stop-color="#000000"/>
          </linearGradient>
        </defs>
        <text x="215" y="88" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="76" letter-spacing="-3" fill="#000000" opacity="0.22" transform="translate(5,7)">ALSHBAH</text>
        <text x="215" y="88" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="76" letter-spacing="-3" fill="#000000" transform="translate(3,4)">ALSHBAH</text>
        <text x="215" y="88" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="76" letter-spacing="-3" fill="url(#chromeBlack)" stroke="#000000" stroke-width="1.5">ALSHBAH</text>
      </svg>
    `;
  }

  function renderChrome(isHome = false) {
    const tr = t();
    const { brand } = Store.getState();
    const icons = socialIcons();
    document.title = tr.pageTitle;

    els.header.classList.toggle('is-hidden-on-home', isHome);
    els.footer.classList.toggle('is-hidden-on-home', isHome);

    // Public Navigation — NO Admin/Manage links exposed to customers!
    els.mobileNavLinks.innerHTML = `
      <a href="#/" class="mobile-link">${esc(tr.navHome)}</a>
      <a href="#/shop" class="mobile-link">${esc(tr.navShop)}</a>
      <a href="#/orders" class="mobile-link">${lang() === 'ar' ? 'طلباتي / الإشعارات' : 'my orders'}</a>
      <a href="#/shop?category=Hoodies" class="mobile-link">${esc(tr.navHoodies)}</a>
      <a href="#/shop?category=Tees" class="mobile-link">${esc(tr.navTees)}</a>
      <a href="#/shop?category=Bottoms" class="mobile-link">${esc(tr.navBottoms)}</a>
      <a href="#/shop?category=Outerwear" class="mobile-link">${esc(tr.navOuterwear)}</a>
      <a href="#/contact" class="mobile-link">${esc(tr.navContact)}</a>
    `;

    els.langToggle.textContent = tr.switchLangBtn;
    els.mobileLangToggle.textContent = tr.switchLangMobile;
    els.searchInput.placeholder = tr.searchPlaceholder;
    els.searchClose.textContent = tr.close;
    els.mobileMenuTitle.textContent = 'ALSHBAH';
    els.mobileFollowLabel.textContent = tr.socialsLabel;

    const pillSocialHtml = `
      <a class="social-pill" href="${esc(brand.instagramUrl)}" target="_blank" rel="noopener noreferrer">
        ${icons.instagramSm}
        <span>Instagram</span>
      </a>
      <a class="social-pill" href="${esc(brand.tiktokUrl)}" target="_blank" rel="noopener noreferrer">
        ${icons.tiktokSm}
        <span>TikTok</span>
      </a>
    `;
    if (els.mobileSocials) els.mobileSocials.innerHTML = pillSocialHtml;

    els.sizeGuideKicker.textContent = tr.sizeGuideKicker;
    els.sizeGuideTitle.textContent = tr.sizeGuideTitle;
    els.sizeGuideDesc.textContent = tr.sizeGuideDesc;
    els.sizeGuideTableWrap.innerHTML = `
      <table class="size-table">
        <thead>
          <tr>${tr.sgCols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>
        </thead>
        <tbody>
          <tr><td><strong>S</strong></td><td>58</td><td>68</td><td>54</td><td>28 - 30</td></tr>
          <tr><td><strong>M</strong></td><td>61</td><td>70</td><td>56</td><td>30 - 32</td></tr>
          <tr><td><strong>L</strong></td><td>64</td><td>72</td><td>58</td><td>32 - 34</td></tr>
          <tr><td><strong>XL</strong></td><td>67</td><td>74</td><td>60</td><td>34 - 36</td></tr>
          <tr><td><strong>2XL</strong></td><td>70</td><td>76</td><td>62</td><td>36 - 38</td></tr>
        </tbody>
      </table>
    `;

    els.footer.innerHTML = `
      <div class="footer-centered">
        <div class="social-icon-row">
          <a class="social-icon-link" href="${esc(brand.instagramUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
            ${icons.instagram}
          </a>
          <a class="social-icon-link" href="${esc(brand.tiktokUrl)}" target="_blank" rel="noopener noreferrer" aria-label="TikTok">
            ${icons.tiktok}
          </a>
        </div>
        <div class="footer-copy">${esc(fmt(tr.copyright, { year: new Date().getFullYear() }))}</div>
        <div class="footer-links-mini">
          <a href="#/">${esc(tr.navHome)}</a>
          <a href="#/shop">${esc(tr.navShop)}</a>
          <a href="#/orders">${lang() === 'ar' ? 'طلباتي' : 'my orders'}</a>
          <a href="#/contact">${esc(tr.navContact)}</a>
          <button type="button" id="footer-size-guide-btn">${esc(tr.sizeGuideBtn)}</button>
        </div>
      </div>
    `;

    document.getElementById('footer-size-guide-btn').addEventListener('click', openSizeGuide);
  }

  // ==========================================================================
  // Drawer & Modal Controls
  // ==========================================================================

  function openCart() {
    renderCart();
    els.cartBackdrop.hidden = false;
    els.cartDrawer.classList.add('open');
    els.cartDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    els.cartDrawer.classList.remove('open');
    els.cartDrawer.setAttribute('aria-hidden', 'true');
    els.cartBackdrop.hidden = true;
    document.body.style.overflow = '';
  }

  function openMobileNav() {
    els.mobileBackdrop.hidden = false;
    els.mobileDrawer.classList.add('open');
    els.mobileDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileNav() {
    els.mobileDrawer.classList.remove('open');
    els.mobileDrawer.setAttribute('aria-hidden', 'true');
    els.mobileBackdrop.hidden = true;
    document.body.style.overflow = '';
  }

  function openSizeGuide() {
    els.sizeGuideModal.hidden = false;
  }

  function closeSizeGuide() {
    els.sizeGuideModal.hidden = true;
  }

  function openLightbox(src, alt) {
    els.lightboxImg.src = src;
    els.lightboxImg.alt = alt || 'Product image';
    els.lightboxModal.hidden = false;
  }

  function closeLightbox() {
    els.lightboxModal.hidden = true;
  }

  // ==========================================================================
  // Cart Rendering (No automatic free shipping)
  // ==========================================================================

  function renderCart() {
    const tr = t();
    const { brand } = Store.getState();
    const totals = Store.getCartTotals();
    const fee = Number(brand.standardShippingFee ?? 75);

    els.cartDrawerTitle.textContent = tr.yourCart;
    els.cartCount.textContent = totals.itemCount;
    els.cartSubtitle.textContent = `${totals.itemCount} ${totals.itemCount === 1 ? tr.itemSingular : tr.itemPlural}`;

    els.cartPromoInput.placeholder = tr.promoPlaceholder;
    els.cartPromoApply.textContent = tr.apply;
    els.cartSubtotalLabel.textContent = tr.subtotal;
    els.cartDiscountLabel.textContent = tr.discount;
    els.cartShipNoteLabel.textContent = tr.shipping;
    els.cartShipNoteVal.textContent = fee === 0 ? tr.free : Store.formatMoney(fee);
    els.cartCheckoutBtn.textContent = tr.proceedCheckout;

    els.cartShippingBar.innerHTML = `
      <div class="shipping-text">
        ${fee === 0 ? esc(tr.freeByOwnerNote) : esc(fmt(tr.shippingBarText, { fee: Store.formatMoney(fee) }))}
      </div>
    `;

    if (!totals.items.length) {
      els.cartItems.innerHTML = `
        <div class="empty-state" style="margin-top: 20px;">
          <h3>${esc(tr.emptyBagTitle)}</h3>
          <p>${esc(tr.emptyBagDesc)}</p>
          <a href="#/shop" class="btn-primary" id="cart-empty-shop-btn">${esc(tr.exploreShop)}</a>
        </div>
      `;
      els.cartFooter.hidden = true;
      const emptyBtn = document.getElementById('cart-empty-shop-btn');
      if (emptyBtn) emptyBtn.addEventListener('click', closeCart);
      return;
    }

    els.cartFooter.hidden = false;
    els.cartItems.innerHTML = totals.items
      .map(
        (item) => `
        <div class="cart-item">
          <a href="#/product/${esc(item.productId)}" class="cart-item-img" data-cart-link>
            <img src="${esc(item.product.images[0])}" alt="${esc(pField(item.product, 'name'))}" />
          </a>
          <div class="cart-item-info">
            <div>
              <div class="cart-item-top">
                <a href="#/product/${esc(item.productId)}" class="cart-item-title" data-cart-link>${esc(pField(item.product, 'name'))}</a>
                <button type="button" class="btn-ghost-sm" data-cart-remove="${esc(item.productId)}" data-size="${esc(item.size)}" aria-label="حذف">✕</button>
              </div>
              <div class="pixel-label" style="margin-top: 4px;">${esc(tr.sizeLabel)}: ${esc(sizeDisplay(item.size))}</div>
            </div>
            <div class="cart-item-bottom">
              <div class="cart-mini-qty">
                <button type="button" data-cart-qty="-1" data-id="${esc(item.productId)}" data-size="${esc(item.size)}" aria-label="إنقاص">−</button>
                <span>${item.quantity}</span>
                <button type="button" data-cart-qty="1" data-id="${esc(item.productId)}" data-size="${esc(item.size)}" aria-label="زيادة">+</button>
              </div>
              <span class="mono-val">${Store.formatMoney(item.lineTotal)}</span>
            </div>
          </div>
        </div>
      `
      )
      .join('');

    els.cartSubtotal.textContent = Store.formatMoney(totals.subtotal);
    if (totals.discount > 0) {
      els.cartDiscountRow.hidden = false;
      els.cartPromoLabel.textContent = totals.promoCode;
      els.cartDiscountAmount.textContent = `-${Store.formatMoney(totals.discount)}`;
    } else {
      els.cartDiscountRow.hidden = true;
    }
    els.cartPromoInput.value = totals.promoCode || '';

    els.cartItems.querySelectorAll('[data-cart-qty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.updateCartQty(btn.dataset.id, btn.dataset.size, Number(btn.dataset.cartQty));
      });
    });

    els.cartItems.querySelectorAll('[data-cart-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.removeCartItem(btn.dataset.cartRemove, btn.dataset.size);
        showToast(t().removedFromBag);
      });
    });

    els.cartItems.querySelectorAll('[data-cart-link]').forEach((a) => {
      a.addEventListener('click', closeCart);
    });
  }

  // ==========================================================================
  // Product Card Template
  // ==========================================================================

  function productCardHTML(product) {
    const tr = t();
    const primary = product.images[0] || '';
    const secondary = product.images[1] || primary;
    const title = pField(product, 'name');
    const isOnSale = Boolean(product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price));

    return `
      <article class="product-card">
        <a href="#/product/${esc(product.id)}" class="product-card-media" aria-label="${esc(title)}">
          ${isOnSale ? `<span class="sale-tag">${esc(tr.saleLabel)}</span>` : ''}
          <img class="img-primary" src="${esc(primary)}" alt="${esc(title)}" loading="lazy" />
          ${secondary !== primary ? `<img class="img-secondary" src="${esc(secondary)}" alt="${esc(title)}" loading="lazy" />` : ''}
        </a>
        <a href="#/product/${esc(product.id)}" class="product-card-meta">
          <h3 class="product-card-title">${esc(title)}</h3>
          <div class="price-line">
            <span class="price-current">${Store.formatMoney(product.price)}</span>
            ${isOnSale ? `<span class="price-compare">${Store.formatMoney(product.compareAtPrice)}</span>` : ''}
          </div>
        </a>
      </article>
    `;
  }

  // ==========================================================================
  // Views
  // ==========================================================================

  function renderHome() {
    const tr = t();
    const { brand, myOrders } = Store.getState();
    const icons = socialIcons();
    const hasApproved = myOrders.some((o) => o.status === 'approved');

    // Public Gateway: NO Manage/Admin button visible! Tap ALSHBAH 5 times for admin.
    els.main.innerHTML = `
      <section class="gateway-page">
        <div class="gateway-top-bar">
          <button type="button" class="lang-toggle-btn" id="gateway-lang-toggle">${esc(tr.switchLangBtn)}</button>
        </div>

        <div class="gateway-center">
          ${logo3dSVG()}
          <div class="live-clock" data-live-clock dir="ltr">${esc(formatLiveClock())}</div>

          <nav class="gateway-menu" aria-label="Main Menu">
            <a href="#/" class="gateway-btn">${esc(tr.navHome)}</a>
            <a href="#/shop" class="gateway-btn">${esc(tr.navShop)}</a>
            <a href="#/orders" class="gateway-btn">${lang() === 'ar' ? (hasApproved ? 'طلباتي (تمت الموافقة ✓)' : 'طلباتي / حالة الطلب') : 'my orders'}</a>
            <a href="#/contact" class="gateway-btn">${esc(tr.navContact)}</a>
          </nav>
        </div>

        <div class="gateway-bottom">
          <div class="social-icon-row">
            <a class="social-icon-link" href="${esc(brand.instagramUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              ${icons.instagram}
            </a>
            <a class="social-icon-link" href="${esc(brand.tiktokUrl)}" target="_blank" rel="noopener noreferrer" aria-label="TikTok">
              ${icons.tiktok}
            </a>
          </div>
          <div class="footer-copy">${esc(fmt(tr.copyright, { year: new Date().getFullYear() }))}</div>
        </div>
      </section>
    `;

    document.getElementById('gateway-logo-trigger').addEventListener('click', handleLogoTap);
    document.getElementById('gateway-lang-toggle').addEventListener('click', () => {
      Store.toggleLang();
      router();
    });
    startClockTick();
  }

  function renderShop(queryParams) {
    const tr = t();
    if (queryParams.get('category')) {
      ui.shopCategory = queryParams.get('category');
    }
    if (queryParams.get('search') !== null) {
      ui.shopSearch = queryParams.get('search');
    }

    const categories = Store.getCategories();
    const { products } = Store.getState();

    let filtered = products.filter((p) => {
      const matchCat = ui.shopCategory === 'All' || p.category === ui.shopCategory;
      const matchSize = ui.shopSize === 'All' || (p.sizes && p.sizes[ui.shopSize]);
      const q = ui.shopSearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.nameAr || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return matchCat && matchSize && matchSearch;
    });

    if (ui.shopSort === 'price-asc') {
      filtered = [...filtered].sort((a, b) => a.price - b.price);
    } else if (ui.shopSort === 'price-desc') {
      filtered = [...filtered].sort((a, b) => b.price - a.price);
    } else if (ui.shopSort === 'featured') {
      filtered = [...filtered].sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    els.main.innerHTML = `
      <div class="shop-top-clock" data-live-clock dir="ltr">${esc(formatLiveClock())}</div>

      <div class="container">
        <div class="shop-toolbar">
          <button type="button" class="filter-trigger-btn" id="shop-filter-toggle">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <line x1="4" y1="6" x2="20" y2="6"></line>
              <line x1="7" y1="12" x2="17" y2="12"></line>
              <line x1="10" y1="18" x2="14" y2="18"></line>
            </svg>
            <span>${esc(tr.filterBtn)}</span>
          </button>

          <div class="view-mode-group">
            <button type="button" class="view-mode-btn ${ui.shopViewMode === 'single' ? 'active' : ''}" data-view-mode="single" aria-label="عرض عمود واحد">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <rect x="6" y="4" width="12" height="16" rx="1"></rect>
              </svg>
            </button>
            <button type="button" class="view-mode-btn ${ui.shopViewMode === 'grid' ? 'active' : ''}" data-view-mode="grid" aria-label="عرض شبكة">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <rect x="4" y="4" width="6.5" height="6.5"></rect>
                <rect x="13.5" y="4" width="6.5" height="6.5"></rect>
                <rect x="4" y="13.5" width="6.5" height="6.5"></rect>
                <rect x="13.5" y="13.5" width="6.5" height="6.5"></rect>
              </svg>
            </button>
          </div>
        </div>

        <div class="filter-drawer-panel" id="shop-filter-panel" ${ui.shopFilterOpen ? '' : 'hidden'}>
          <div class="filter-panel-row">
            <div class="filter-pills" id="shop-category-pills">
              ${categories
                .map(
                  (cat) => `
                  <button type="button" class="filter-pill ${ui.shopCategory === cat ? 'active' : ''}" data-cat="${esc(cat)}">${esc(catLabel(cat))}</button>
                `
                )
                .join('')}
            </div>

            <div class="shop-controls-right">
              <input type="search" class="input-minimal" id="shop-search-input" placeholder="${esc(tr.searchPiecesPlaceholder)}" value="${esc(ui.shopSearch)}" />
              <select class="select-minimal" id="shop-size-select" aria-label="تصفية بالمقاس">
                <option value="All" ${ui.shopSize === 'All' ? 'selected' : ''}>${esc(tr.allSizesOpt)}</option>
                ${SIZES.map((s) => `<option value="${s}" ${ui.shopSize === s ? 'selected' : ''}>${esc(tr.sizePrefix)} ${sizeDisplay(s)}</option>`).join('')}
              </select>
              <select class="select-minimal" id="shop-sort-select" aria-label="الترتيب">
                <option value="featured" ${ui.shopSort === 'featured' ? 'selected' : ''}>${esc(tr.sortFeatured)}</option>
                <option value="price-asc" ${ui.shopSort === 'price-asc' ? 'selected' : ''}>${esc(tr.sortLowHigh)}</option>
                <option value="price-desc" ${ui.shopSort === 'price-desc' ? 'selected' : ''}>${esc(tr.sortHighLow)}</option>
              </select>
            </div>
          </div>
        </div>

        ${
          filtered.length
            ? `<div class="product-grid ${ui.shopViewMode === 'single' ? 'single-col-view' : ''}" id="shop-product-grid">${filtered.map(productCardHTML).join('')}</div>`
            : `
              <div class="empty-state" style="margin-bottom:48px;">
                <h3>${esc(tr.noMatchTitle)}</h3>
                <p>${esc(tr.noMatchDesc)}</p>
                <button type="button" class="btn-primary" id="shop-reset-filters">${esc(tr.resetFilters)}</button>
              </div>
            `
        }
      </div>
    `;

    startClockTick();

    document.getElementById('shop-filter-toggle').addEventListener('click', () => {
      ui.shopFilterOpen = !ui.shopFilterOpen;
      document.getElementById('shop-filter-panel').hidden = !ui.shopFilterOpen;
    });

    document.querySelectorAll('[data-view-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.shopViewMode = btn.dataset.viewMode;
        renderShop(new URLSearchParams());
      });
    });

    document.querySelectorAll('#shop-category-pills [data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.shopCategory = btn.dataset.cat;
        window.location.hash = ui.shopCategory === 'All' ? '#/shop' : `#/shop?category=${encodeURIComponent(ui.shopCategory)}`;
      });
    });

    const sizeSel = document.getElementById('shop-size-select');
    if (sizeSel) {
      sizeSel.addEventListener('change', () => {
        ui.shopSize = sizeSel.value;
        renderShop(new URLSearchParams());
      });
    }

    const sortSel = document.getElementById('shop-sort-select');
    if (sortSel) {
      sortSel.addEventListener('change', () => {
        ui.shopSort = sortSel.value;
        renderShop(new URLSearchParams());
      });
    }

    const searchInput = document.getElementById('shop-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        ui.shopSearch = searchInput.value;
        renderShop(new URLSearchParams());
        const refocused = document.getElementById('shop-search-input');
        if (refocused) {
          refocused.focus();
          refocused.setSelectionRange(refocused.value.length, refocused.value.length);
        }
      });
    }

    const resetBtn = document.getElementById('shop-reset-filters');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        ui.shopCategory = 'All';
        ui.shopSize = 'All';
        ui.shopSearch = '';
        ui.shopSort = 'featured';
        window.location.hash = '#/shop';
      });
    }
  }

  function renderProductDetails(productId) {
    const tr = t();
    const { products } = Store.getState();
    const idx = products.findIndex((p) => p.id === productId);
    const product = idx >= 0 ? products[idx] : null;

    if (!product) {
      els.main.innerHTML = `
        <div class="container" style="padding: 64px 0;">
          <div class="empty-state">
            <h3>${esc(tr.pieceNotFound)}</h3>
            <p>${esc(tr.pieceNotFoundDesc)}</p>
            <a href="#/shop" class="btn-primary">${esc(tr.returnToShop)}</a>
          </div>
        </div>
      `;
      return;
    }

    const prevProd = products[(idx - 1 + products.length) % products.length];
    const nextProd = products[(idx + 1) % products.length];

    const images = product.images && product.images.length ? product.images : ['assets/images/hoodie-obsidian-front.jpg'];
    if (ui.pdpImageIndex >= images.length) ui.pdpImageIndex = 0;

    if (!ui.pdpSelectedSize || !(product.sizes && product.sizes[ui.pdpSelectedSize])) {
      ui.pdpSelectedSize = SIZES.find((s) => product.sizes && product.sizes[s]) || '';
    }

    const pTitle = pField(product, 'name');
    const isOnSale = Boolean(product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price));
    const specsList = (lang() === 'ar' && product.specsAr && product.specsAr.length)
      ? product.specsAr
      : (product.specs || [pField(product, 'fabric'), pField(product, 'fit')]);

    els.main.innerHTML = `
      <div class="pdp-shell">
        <div class="pdp-layout">
          <div class="pdp-gallery">
            <div class="pdp-main-image" id="pdp-zoom-trigger">
              <img src="${esc(images[ui.pdpImageIndex])}" alt="${esc(pTitle)}" id="pdp-main-img" />
            </div>
            ${
              images.length > 1
                ? `<div class="pdp-thumbs">
                    ${images
                      .map(
                        (img, i) => `
                        <button type="button" class="pdp-thumb ${i === ui.pdpImageIndex ? 'active' : ''}" data-thumb-idx="${i}" aria-label="صورة ${i + 1}">
                          <img src="${esc(img)}" alt="${esc(pTitle)} ${i + 1}" />
                        </button>
                      `
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </div>

          <div>
            <h1 class="pdp-title">${esc(lang() === 'en' ? pTitle.toUpperCase() : pTitle)}</h1>
            <div class="pdp-price-wrap">
              <div class="price-line">
                <span class="price-current">${Store.formatMoney(product.price)}</span>
                ${isOnSale ? `<span class="price-compare">${Store.formatMoney(product.compareAtPrice)}</span>` : ''}
              </div>
            </div>

            <hr class="pdp-divider" />

            <div class="pdp-size-header">
              <span>${esc(tr.sizeLabel)}</span>
              <button type="button" class="btn-ghost-sm" id="pdp-size-guide-btn">${esc(tr.sizeGuideBtn)}</button>
            </div>

            <div class="size-selector-grid">
              ${SIZES.map((sz) => {
                const avail = product.sizes && product.sizes[sz];
                const selected = ui.pdpSelectedSize === sz;
                return `<button type="button" class="size-btn ${selected ? 'selected' : ''}" data-pdp-size="${sz}" ${avail ? '' : 'disabled'}>${sizeDisplay(sz)}</button>`;
              }).join('')}
            </div>

            <div class="pdp-action-row">
              <div class="qty-stepper">
                <button type="button" id="pdp-qty-dec" aria-label="إنقاص">−</button>
                <span id="pdp-qty-val">${ui.pdpQty}</span>
                <button type="button" id="pdp-qty-inc" aria-label="زيادة">+</button>
              </div>
              <button type="button" class="add-to-cart-box" id="pdp-add-btn" ${!ui.pdpSelectedSize ? 'disabled' : ''}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M6 8h12l1 12H5L6 8z"></path>
                  <path d="M9 8V6a3 3 0 0 1 6 0v2"></path>
                </svg>
                <span>${ui.pdpSelectedSize ? esc(tr.addToCart) : esc(tr.outOfStock)}</span>
              </button>
            </div>

            <div class="pdp-prev-next">
              <a href="#/product/${esc(prevProd.id)}" class="prev-next-btn">${esc(tr.prevBtn)}</a>
              <a href="#/product/${esc(nextProd.id)}" class="prev-next-btn">${esc(tr.nextBtn)}</a>
            </div>

            <div class="pdp-specs-center">
              ${specsList.map((line) => `<div>${esc(line)}</div>`).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    document.querySelectorAll('[data-thumb-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.pdpImageIndex = Number(btn.dataset.thumbIdx);
        renderProductDetails(productId);
      });
    });

    document.getElementById('pdp-zoom-trigger').addEventListener('click', () => {
      openLightbox(images[ui.pdpImageIndex], pTitle);
    });

    document.getElementById('pdp-size-guide-btn').addEventListener('click', openSizeGuide);

    document.querySelectorAll('[data-pdp-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.pdpSelectedSize = btn.dataset.pdpSize;
        renderProductDetails(productId);
      });
    });

    document.getElementById('pdp-qty-dec').addEventListener('click', () => {
      ui.pdpQty = Math.max(1, ui.pdpQty - 1);
      renderProductDetails(productId);
    });
    document.getElementById('pdp-qty-inc').addEventListener('click', () => {
      ui.pdpQty = Math.min(10, ui.pdpQty + 1);
      renderProductDetails(productId);
    });

    document.getElementById('pdp-add-btn').addEventListener('click', () => {
      if (Store.addToCart(product.id, ui.pdpSelectedSize, ui.pdpQty)) {
        showToast(fmt(t().addedToast, { name: pTitle, size: sizeDisplay(ui.pdpSelectedSize) }));
        openCart();
      }
    });
  }

  function saveCheckoutDraftFromDOM() {
    const getVal = (id) => {
      const el = document.getElementById(id);
      return el ? el.value : undefined;
    };
    const fields = {
      name: getVal('chk-name'),
      whatsapp: getVal('chk-whatsapp'),
      email: getVal('chk-email'),
      country: getVal('chk-country'),
      address: getVal('chk-address'),
      city: getVal('chk-city'),
      notes: getVal('chk-notes'),
      senderPhone: getVal('chk-sender-phone'),
      paidAmount: getVal('chk-paid-amount')
    };
    Object.entries(fields).forEach(([k, v]) => {
      if (v !== undefined) ui.checkoutDraft[k] = v;
    });
  }

  function renderCheckout() {
    const tr = t();
    const totals = Store.getCartTotals();
    const { brand } = Store.getState();

    // Invoice / Pending Approval View after submitting order
    if (ui.lastOrder && !totals.items.length) {
      const order = ui.lastOrder;
      const statusCls =
        order.status === 'approved'
          ? 'status-approved'
          : order.status === 'rejected'
          ? 'status-rejected'
          : 'status-pending';

      const adminWaLink = waUrl(brand.ownerWhatsapp, buildInvoiceText(order, true));
      const clientWaLink = waUrl(order.customer.whatsapp, buildInvoiceText(order, false));
      const itemsText = (order.items || []).map((i) => `${lang() === 'ar' ? (i.nameAr || i.name) : i.name} (${sizeDisplay(i.size)})${order.items.length > 1 ? ` × ${i.quantity}` : ''}`).join(' + ');
      const totalQty = (order.items || []).reduce((sum, i) => sum + Number(i.quantity || 1), 0);
      const itemsPrice = Number(order.subtotal || 0) - Number(order.discount || 0);
      const shippingPrice = Number(order.shippingCost || 0);
      const totalPrice = Number(order.total || itemsPrice + shippingPrice);

      els.main.innerHTML = `
        <div class="container">
          <div class="order-confirm-box">
            <div style="font-weight:800; font-size:1.15rem; letter-spacing:0.12em;">ALSHBAH STORE</div>
            <div style="font-size:0.78rem; letter-spacing:0.22em; color:var(--ink-muted); margin-top:4px;">OFFICIAL INVOICE</div>
            <div style="margin:10px 0 14px;">
              <span class="status-badge ${statusCls}">${esc(statusLabel(order.status))}</span>
            </div>
            <p style="color:var(--ink-muted); margin-bottom: 16px; font-size:0.86rem;">
              ${esc(tr.orderPendingNotice)}
            </p>

            <div style="text-align:start; border-top:2px solid var(--ink); border-bottom:2px solid var(--ink); padding:16px 0; margin-bottom:20px; font-size:0.9rem; line-height:2;">
              <div style="display:flex; justify-content:space-between; gap:12px;"><strong>رقم الفاتورة:</strong> <span class="mono-val">${esc(order.id)}</span></div>
              <div style="display:flex; justify-content:space-between; gap:12px;"><strong>التاريخ:</strong> <span class="mono-val" dir="ltr">${esc(formatInvoiceDate(order.createdAt))}</span></div>
              <div style="display:flex; justify-content:space-between; gap:12px;"><strong>اسم العميل:</strong> <span>${esc(order.customer.name)}</span></div>
              <div style="display:flex; justify-content:space-between; gap:12px;"><strong>رقم الهاتف:</strong> <span class="mono-val" dir="ltr">${esc(order.customer.whatsapp)}</span></div>
              <div style="display:flex; justify-content:space-between; gap:12px;"><strong>المنتج / الجهاز:</strong> <span>${esc(itemsText)}</span></div>
              <div style="display:flex; justify-content:space-between; gap:12px;"><strong>الكمية:</strong> <span class="mono-val">${totalQty}</span></div>
              <div style="display:flex; justify-content:space-between; gap:12px;"><strong>سعر المنتج:</strong> <span class="mono-val">${itemsPrice} جنيه</span></div>
              <div style="display:flex; justify-content:space-between; gap:12px;"><strong>الشحن:</strong> <span class="mono-val">${shippingPrice} جنيه</span></div>
              <div style="display:flex; justify-content:space-between; gap:12px; margin-top:10px; padding-top:10px; border-top:2px solid var(--ink); font-weight:800; font-size:1rem;">
                <strong>الإجمالي:</strong>
                <span class="mono-val">${totalPrice} جنيه</span>
              </div>
            </div>

            <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:18px;">
              <a href="${esc(adminWaLink)}" target="_blank" rel="noopener noreferrer" class="whatsapp-btn">${esc(tr.sendToOwnerWaBtn)}</a>
              <a href="${esc(clientWaLink)}" target="_blank" rel="noopener noreferrer" class="whatsapp-btn-outline" style="margin-top:0;">${esc(tr.sendToClientWaBtn)}</a>
            </div>

            <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
              <button type="button" class="btn-outline" id="refresh-order-status-btn">${esc(tr.refreshStatusBtn)}</button>
              <button type="button" class="btn-outline" onclick="window.print()">${esc(tr.printReceipt)}</button>
              <a href="#/shop" class="btn-primary" id="confirm-continue-btn">${esc(tr.continueShopping)}</a>
            </div>
          </div>
        </div>
      `;

      document.getElementById('refresh-order-status-btn').addEventListener('click', async () => {
        const refreshed = await Store.refreshOrder(order.id);
        if (refreshed) {
          ui.lastOrder = refreshed;
          renderCheckout();
          showToast(statusLabel(refreshed.status));
        }
      });

      document.getElementById('confirm-continue-btn').addEventListener('click', () => {
        ui.lastOrder = null;
      });
      return;
    }

    if (!totals.items.length) {
      els.main.innerHTML = `
        <div class="container" style="padding: 64px 0;">
          <div class="empty-state">
            <h3>${esc(tr.emptyBagTitle)}</h3>
            <p>${esc(tr.checkoutEmptyDesc)}</p>
            <a href="#/shop" class="btn-primary">${esc(tr.returnToShop)}</a>
          </div>
        </div>
      `;
      return;
    }

    const isWallet = ui.checkoutPayment === 'vodafone' || ui.checkoutPayment === 'orange' || ui.checkoutPayment === 'etisalat';
    const activeWalletNumber =
      ui.checkoutPayment === 'vodafone'
        ? brand.vodafoneCashNumber
        : ui.checkoutPayment === 'orange'
        ? brand.orangeCashNumber
        : brand.etisalatCashNumber;

    const helpWaText =
      lang() === 'ar'
        ? `مرحباً ALSHBAH، أريد الاستفسار عن الطلب بقيمة ${Store.formatMoney(totals.total)} والدفع.`
        : `Hello ALSHBAH, I need help with payment for my order (${Store.formatMoney(totals.total)}).`;
    const helpWaLink = waUrl(brand.ownerWhatsapp, helpWaText);

    els.main.innerHTML = `
      <div class="page-hero-bar">
        <div class="container">
          <span class="pixel-label">${esc(tr.checkoutKicker)}</span>
          <h1>${esc(tr.checkoutTitle)}</h1>
        </div>
      </div>

      <div class="container">
        <form class="checkout-grid" id="checkout-form" novalidate>
          <div>
            <div class="panel-box">
              <h2 class="panel-heading">${esc(tr.step1Title)}</h2>
              <div class="form-grid-2">
                <div class="field">
                  <label for="chk-name">${esc(tr.fullName)}</label>
                  <input id="chk-name" required value="${esc(ui.checkoutDraft.name)}" placeholder="${esc(tr.fullNamePh)}" />
                </div>
                <div class="field">
                  <label for="chk-whatsapp">${esc(tr.whatsappLabel)}</label>
                  <input id="chk-whatsapp" type="tel" dir="ltr" required value="${esc(ui.checkoutDraft.whatsapp)}" placeholder="${esc(tr.whatsappPh)}" />
                </div>
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="chk-email">${esc(tr.email)}</label>
                  <input id="chk-email" type="email" dir="ltr" value="${esc(ui.checkoutDraft.email)}" placeholder="name@example.com" />
                </div>
                <div class="field">
                  <label for="chk-country">${esc(tr.country)}</label>
                  <select id="chk-country">
                    <option value="Egypt" ${ui.checkoutDraft.country === 'Egypt' ? 'selected' : ''}>مصر / Egypt</option>
                    <option value="UAE" ${ui.checkoutDraft.country === 'UAE' ? 'selected' : ''}>الإمارات / UAE</option>
                    <option value="Saudi Arabia" ${ui.checkoutDraft.country === 'Saudi Arabia' ? 'selected' : ''}>السعودية / KSA</option>
                    <option value="International" ${ui.checkoutDraft.country === 'International' ? 'selected' : ''}>International</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="chk-address">${esc(tr.address)}</label>
                <input id="chk-address" required value="${esc(ui.checkoutDraft.address)}" placeholder="${esc(tr.addressPh)}" />
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="chk-city">${esc(tr.city)}</label>
                  <input id="chk-city" required value="${esc(ui.checkoutDraft.city)}" placeholder="${esc(tr.cityPh)}" />
                </div>
                <div class="field">
                  <label for="chk-notes">${esc(tr.notes)}</label>
                  <input id="chk-notes" value="${esc(ui.checkoutDraft.notes)}" placeholder="${esc(tr.notesPh)}" />
                </div>
              </div>
            </div>

            <div class="panel-box">
              <h2 class="panel-heading">${esc(tr.step2Title)}</h2>
              <div class="radio-card-group">
                <label class="radio-card active">
                  <span class="radio-card-left">
                    <input type="radio" name="shippingMethod" value="standard" checked />
                    <span>
                      <strong>${esc(tr.stdShipping)}</strong>
                      <span class="mono-label" style="display:block;">${esc(tr.stdShippingDays)}</span>
                    </span>
                  </span>
                  <span class="mono-val">${totals.shippingCost === 0 ? esc(tr.free) : Store.formatMoney(totals.shippingCost)}</span>
                </label>
              </div>
            </div>

            <div class="panel-box">
              <h2 class="panel-heading">${esc(tr.step3Title)}</h2>
              <div class="radio-card-group">
                <label class="radio-card ${ui.checkoutPayment === 'cash' ? 'active' : ''}">
                  <span class="radio-card-left">
                    <input type="radio" name="paymentMethod" value="cash" ${ui.checkoutPayment === 'cash' ? 'checked' : ''} />
                    <span>
                      <strong>${esc(tr.payCash)}</strong>
                      <span class="mono-label" style="display:block;">${esc(tr.payCashSub)}</span>
                    </span>
                  </span>
                  <span class="pixel-label">CASH</span>
                </label>

                <label class="radio-card ${ui.checkoutPayment === 'vodafone' ? 'active' : ''}">
                  <span class="radio-card-left">
                    <input type="radio" name="paymentMethod" value="vodafone" ${ui.checkoutPayment === 'vodafone' ? 'checked' : ''} />
                    <span>
                      <strong>${esc(tr.payVodafone)}</strong>
                      <span class="mono-label" style="display:block;">${esc(tr.walletSub)}</span>
                    </span>
                  </span>
                  <span class="pixel-label">VF CASH</span>
                </label>

                <label class="radio-card ${ui.checkoutPayment === 'orange' ? 'active' : ''}">
                  <span class="radio-card-left">
                    <input type="radio" name="paymentMethod" value="orange" ${ui.checkoutPayment === 'orange' ? 'checked' : ''} />
                    <span>
                      <strong>${esc(tr.payOrange)}</strong>
                      <span class="mono-label" style="display:block;">${esc(tr.walletSub)}</span>
                    </span>
                  </span>
                  <span class="pixel-label">ORANGE</span>
                </label>

                <label class="radio-card ${ui.checkoutPayment === 'etisalat' ? 'active' : ''}">
                  <span class="radio-card-left">
                    <input type="radio" name="paymentMethod" value="etisalat" ${ui.checkoutPayment === 'etisalat' ? 'checked' : ''} />
                    <span>
                      <strong>${esc(tr.payEtisalat)}</strong>
                      <span class="mono-label" style="display:block;">${esc(tr.walletSub)}</span>
                    </span>
                  </span>
                  <span class="pixel-label">ETISALAT</span>
                </label>
              </div>

              ${
                isWallet
                  ? `
                  <div class="wallet-box">
                    <div class="pixel-label">${esc(tr.walletNumberLabel)}</div>
                    <div class="wallet-number-row">
                      <span class="wallet-number-val" dir="ltr" id="active-wallet-number">${esc(activeWalletNumber)}</span>
                      <button type="button" class="btn-outline-sm" id="copy-wallet-btn">${esc(tr.copyNumber)}</button>
                    </div>
                    <div class="form-grid-2">
                      <div class="field">
                        <label for="chk-sender-phone">${esc(tr.senderNumberLabel)}</label>
                        <input id="chk-sender-phone" type="tel" dir="ltr" value="${esc(ui.checkoutDraft.senderPhone)}" placeholder="${esc(tr.senderNumberPh)}" />
                      </div>
                      <div class="field">
                        <label for="chk-paid-amount">${esc(fmt(tr.transferAmountLabel, { total: Store.formatMoney(totals.total) }))}</label>
                        <input id="chk-paid-amount" type="number" step="0.01" dir="ltr" value="${esc(ui.checkoutDraft.paidAmount)}" placeholder="${esc(totals.total)}" />
                      </div>
                    </div>
                    <div class="field" style="margin-bottom:0;">
                      <label for="chk-proof-file">${esc(tr.transferProofLabel)}</label>
                      <input id="chk-proof-file" type="file" accept="image/*" />
                      ${
                        ui.checkoutDraft.proofImage
                          ? `<div><img src="${esc(ui.checkoutDraft.proofImage)}" alt="proof" class="proof-preview" /><div class="pixel-label" style="margin-top:4px;">${esc(tr.proofAttached)}</div></div>`
                          : ''
                      }
                    </div>
                  </div>
                `
                  : ''
              }

              <a href="${esc(helpWaLink)}" target="_blank" rel="noopener noreferrer" class="whatsapp-btn-outline">
                ${esc(tr.noCashBtn)}
              </a>
            </div>
          </div>

          <aside>
            <div class="panel-box" style="position:sticky; top:82px;">
              <h2 class="panel-heading">${esc(tr.orderSummary)} (${totals.itemCount})</h2>
              <div style="display:flex; flex-direction:column; gap:12px; margin-bottom:18px;">
                ${totals.items
                  .map(
                    (i) => `
                    <div style="display:flex; gap:10px; align-items:center;">
                      <img src="${esc(i.product.images[0])}" alt="${esc(pField(i.product, 'name'))}" style="width:52px; height:64px; object-fit:cover; filter:brightness(1.09) contrast(1.05);" />
                      <div style="flex:1;">
                        <div style="font-size:0.82rem;">${esc(pField(i.product, 'name'))}</div>
                        <div class="pixel-label">${esc(sizeDisplay(i.size))} × ${i.quantity}</div>
                      </div>
                      <span class="mono-val" style="font-size:0.78rem;">${Store.formatMoney(i.lineTotal)}</span>
                    </div>
                  `
                  )
                  .join('')}
              </div>

              <div class="cart-summary-rows" style="border-top:1px solid var(--border); padding-top:14px;">
                <div class="summary-row">
                  <span>${esc(tr.subtotal)}</span>
                  <span class="mono-val">${Store.formatMoney(totals.subtotal)}</span>
                </div>
                ${
                  totals.discount > 0
                    ? `<div class="summary-row"><span>${esc(tr.discount)} (${esc(totals.promoCode)})</span><span class="mono-val">-${Store.formatMoney(totals.discount)}</span></div>`
                    : ''
                }
                <div class="summary-row">
                  <span>${esc(tr.shipping)}</span>
                  <span class="mono-val">${totals.shippingCost === 0 ? esc(tr.free) : Store.formatMoney(totals.shippingCost)}</span>
                </div>
                <div class="summary-row" style="font-size:0.94rem; font-weight:700; border-top:1px solid var(--border); padding-top:10px; margin-top:4px;">
                  <span>${esc(tr.total)}</span>
                  <span class="mono-val">${Store.formatMoney(totals.total)}</span>
                </div>
              </div>

              <div id="checkout-error" class="error-text" hidden></div>
              <button type="submit" class="btn-primary btn-full" style="margin-top:10px;">${esc(tr.completeOrder)}</button>
              <p class="pixel-label" style="text-align:center; margin-top:10px;">${esc(tr.sslNote)}</p>
            </div>
          </aside>
        </form>
      </div>
    `;

    document.querySelectorAll('input[name="paymentMethod"]').forEach((r) => {
      r.addEventListener('change', () => {
        saveCheckoutDraftFromDOM();
        ui.checkoutPayment = r.value;
        renderCheckout();
      });
    });

    const copyBtn = document.getElementById('copy-wallet-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(activeWalletNumber);
          showToast(t().copiedToast);
        } catch {
          showToast(activeWalletNumber);
        }
      });
    }

    const proofInput = document.getElementById('chk-proof-file');
    if (proofInput) {
      proofInput.addEventListener('change', () => {
        const file = proofInput.files && proofInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const maxSide = 700;
            const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            saveCheckoutDraftFromDOM();
            ui.checkoutDraft.proofImage = canvas.toDataURL('image/jpeg', 0.8);
            renderCheckout();
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    document.getElementById('checkout-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      saveCheckoutDraftFromDOM();
      const errBox = document.getElementById('checkout-error');
      const showErr = (msg) => {
        errBox.textContent = msg;
        errBox.hidden = false;
        errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      errBox.hidden = true;

      const d = ui.checkoutDraft;
      if (!d.name.trim() || !d.address.trim() || !d.city.trim()) {
        showErr(lang() === 'ar' ? 'من فضلك أكمل الاسم والعنوان والمدينة.' : 'Please complete name, address, and city.');
        return;
      }
      if (!d.whatsapp.trim() || d.whatsapp.replace(/\D/g, '').length < 8) {
        showErr(tr.missingWhatsappErr);
        return;
      }

      const paymentDetails = { method: ui.checkoutPayment };
      if (isWallet) {
        if (!d.senderPhone.trim() || d.senderPhone.replace(/\D/g, '').length < 8) {
          showErr(tr.missingSenderErr);
          return;
        }
        const paidNum = Number(d.paidAmount);
        if (!Number.isFinite(paidNum) || Math.abs(paidNum - totals.total) > 0.01) {
          showErr(fmt(tr.amountMismatchErr, { total: Store.formatMoney(totals.total) }));
          return;
        }
        if (!d.proofImage) {
          showErr(tr.missingProofErr);
          return;
        }
        paymentDetails.walletNumberUsed = activeWalletNumber;
        paymentDetails.senderPhone = d.senderPhone.trim();
        paymentDetails.paidAmount = paidNum;
        paymentDetails.proofImage = d.proofImage;
      }

      const customer = {
        name: d.name.trim(),
        whatsapp: d.whatsapp.trim(),
        email: d.email.trim(),
        country: d.country,
        address: d.address.trim(),
        city: d.city.trim(),
        notes: d.notes.trim()
      };

      const order = await Store.placeOrder(customer, paymentDetails);
      if (order) {
        ui.lastOrder = order;
        ui.checkoutDraft.senderPhone = '';
        ui.checkoutDraft.paidAmount = '';
        ui.checkoutDraft.proofImage = '';
        showToast(fmt(t().orderSubmittedToast, { id: order.id }));
        renderCheckout();
      }
    });
  }

  function renderContact() {
    const tr = t();
    const { brand } = Store.getState();
    const icons = socialIcons();
    const loc = lang() === 'ar' ? brand.studioLocation : (brand.studioLocationEn || brand.studioLocation);

    els.main.innerHTML = `
      <div class="page-hero-bar">
        <div class="container">
          <span class="pixel-label">${esc(tr.contactKicker)} // ${esc(loc)}</span>
          <h1>${esc(tr.contactTitle)}</h1>
        </div>
      </div>

      <div class="container">
        <div class="contact-grid">
          <div class="panel-box">
            <h2 class="panel-heading">${esc(tr.directInquiry)}</h2>
            <p style="color:var(--ink-muted); margin-bottom:20px; font-size:0.88rem;">${esc(tr.directInquiryDesc)}</p>
            <form id="contact-form">
              <div class="form-grid-2">
                <div class="field">
                  <label for="cnt-name">${esc(tr.yourName)}</label>
                  <input id="cnt-name" required placeholder="${esc(tr.fullNamePh)}" />
                </div>
                <div class="field">
                  <label for="cnt-email">${esc(tr.whatsappLabel)}</label>
                  <input id="cnt-email" dir="ltr" required placeholder="01000000000" />
                </div>
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="cnt-subject">${esc(tr.topic)}</label>
                  <select id="cnt-subject">
                    ${tr.topics.map((topic) => `<option>${esc(topic)}</option>`).join('')}
                  </select>
                </div>
                <div class="field">
                  <label for="cnt-order">${esc(tr.orderRefOpt)}</label>
                  <input id="cnt-order" placeholder="ALSHBAH-123456" />
                </div>
              </div>
              <div class="field">
                <label for="cnt-message">${esc(tr.message)}</label>
                <textarea id="cnt-message" rows="4" required placeholder="${esc(tr.messagePh)}"></textarea>
              </div>
              <button type="submit" class="btn-primary">${esc(tr.sendMessage)}</button>
              <p id="contact-feedback" class="pixel-label" style="margin-top:12px; color:#000;" hidden></p>
            </form>
          </div>

          <div>
            <div class="panel-box">
              <h2 class="panel-heading">${esc(tr.studioChannels)}</h2>
              <div style="display:flex; flex-direction:column; gap:14px;">
                <div>
                  <span class="pixel-label">${esc(tr.clientSupport)}</span>
                  <div style="margin-top:4px; font-size:0.9rem;">${esc(brand.supportEmail)}</div>
                </div>
                <div>
                  <span class="pixel-label">${esc(tr.whatsappSupport)}</span>
                  <div style="margin-top:6px;">
                    <a href="${esc(waUrl(brand.ownerWhatsapp, lang() === 'ar' ? 'مرحباً ALSHBAH' : 'Hello ALSHBAH'))}" target="_blank" rel="noopener noreferrer" class="whatsapp-btn" style="padding:8px 14px; font-size:0.78rem;" dir="ltr">
                      WhatsApp: +${esc(normalizeWaPhone(brand.ownerWhatsapp))}
                    </a>
                  </div>
                </div>
                <div>
                  <span class="pixel-label">${esc(tr.studioHours)}</span>
                  <div style="margin-top:4px; color:var(--ink-muted); font-size:0.86rem;">${esc(tr.studioHoursVal)}</div>
                </div>
              </div>
            </div>

            <div class="panel-box">
              <h2 class="panel-heading">${esc(tr.officialSocials)}</h2>
              <p style="color:var(--ink-muted); font-size:0.86rem;">${esc(tr.socialsDesc)}</p>
              <div class="social-cards">
                <a class="social-card" href="${esc(brand.instagramUrl)}" target="_blank" rel="noopener noreferrer">
                  <div>
                    <span class="mono-label">instagram</span>
                    <div dir="ltr" style="font-weight:700; margin-top:4px; display:inline-block;">${esc(brand.instagramHandle)}</div>
                  </div>
                  ${icons.instagramSm}
                </a>
                <a class="social-card" href="${esc(brand.tiktokUrl)}" target="_blank" rel="noopener noreferrer">
                  <div>
                    <span class="mono-label">tiktok</span>
                    <div dir="ltr" style="font-weight:700; margin-top:4px; display:inline-block;">${esc(brand.tiktokHandle)}</div>
                  </div>
                  ${icons.tiktokSm}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('contact-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await Store.saveContactMessage({
        name: document.getElementById('cnt-name').value.trim(),
        email: document.getElementById('cnt-email').value.trim(),
        subject: document.getElementById('cnt-subject').value,
        orderRef: document.getElementById('cnt-order').value.trim(),
        message: document.getElementById('cnt-message').value.trim()
      });
      e.target.reset();
      const fb = document.getElementById('contact-feedback');
      fb.textContent = t().contactSuccess;
      fb.hidden = false;
      showToast(t().contactToast);
    });
  }

  function renderManage() {
    const tr = t();
    const isAr = lang() === 'ar';

    // PIN Gate: Cannot view admin without unlocking with 1234
    if (!Store.isAdminUnlocked()) {
      els.main.innerHTML = `
        <div class="container" style="padding: 64px 16px;">
          <div class="order-confirm-box" style="max-width:420px; margin:0 auto;">
            <span class="pixel-label">ALSHBAH</span>
            <h2>${isAr ? 'دخول الإدارة' : 'admin access'}</h2>
            <p style="color:var(--ink-muted); margin-bottom:20px;">${isAr ? 'أدخل كلمة السر للمتابعة' : 'enter password to continue'}</p>
            <form id="inline-pin-form">
              <div class="field">
                <input id="inline-pin-input" type="password" inputmode="numeric" dir="ltr" required placeholder="••••" autocomplete="off" />
              </div>
              <p id="inline-pin-err" class="error-text" hidden></p>
              <button type="submit" class="btn-primary btn-full">${isAr ? 'دخول' : 'unlock'}</button>
            </form>
          </div>
        </div>
      `;
      document.getElementById('inline-pin-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const pinVal = document.getElementById('inline-pin-input').value.trim();
        const ok = await Store.verifyAdminPin(pinVal);
        if (ok) {
          renderManage();
        } else {
          const err = document.getElementById('inline-pin-err');
          err.textContent = isAr ? 'كلمة السر غير صحيحة' : 'incorrect password';
          err.hidden = false;
        }
      });
      return;
    }

    const state = Store.getState();
    const editing = ui.editingProductId ? Store.getProductById(ui.editingProductId) : null;

    els.main.innerHTML = `
      <div class="page-hero-bar">
        <div class="container" style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-end; gap:14px;">
          <div>
            <span class="pixel-label">${esc(tr.mgrKicker)}</span>
            <h1>${esc(tr.mgrTitle)}</h1>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn-outline-sm" id="mgr-export-btn">${esc(tr.mgrDownload)}</button>
            <button type="button" class="btn-outline-sm" id="mgr-reset-btn">${esc(tr.mgrReset)}</button>
            <button type="button" class="btn-primary" style="padding:8px 14px; font-size:0.68rem;" id="mgr-lock-btn">${esc(tr.mgrLock)}</button>
          </div>
        </div>
      </div>

      <div class="container" style="padding: 32px 16px 72px;">
        <div class="manage-tabs">
          <button type="button" class="filter-pill ${ui.manageTab === 'orders' ? 'active' : ''}" data-mgr-tab="orders">${esc(tr.mgrTabOrders)} (${state.orders.length})</button>
          <button type="button" class="filter-pill ${ui.manageTab === 'products' ? 'active' : ''}" data-mgr-tab="products">${esc(tr.mgrTabProducts)} (${state.products.length})</button>
          <button type="button" class="filter-pill ${ui.manageTab === 'settings' ? 'active' : ''}" data-mgr-tab="settings">${esc(tr.mgrTabSettings)}</button>
          <button type="button" class="filter-pill ${ui.manageTab === 'messages' ? 'active' : ''}" data-mgr-tab="messages">${esc(tr.mgrTabMessages)} (${state.messages.length})</button>
        </div>

        <div id="manage-tab-body"></div>
      </div>
    `;

    document.querySelectorAll('[data-mgr-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.manageTab = btn.dataset.mgrTab;
        renderManage();
      });
    });

    document.getElementById('mgr-lock-btn').addEventListener('click', () => {
      Store.lockAdmin();
      window.location.hash = '#/';
    });

    document.getElementById('mgr-export-btn').addEventListener('click', () => {
      const content = Store.exportCatalogConfigText();
      const blob = new Blob([content], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'catalog.js';
      a.click();
      URL.revokeObjectURL(url);
      showToast(t().mgrExportToast);
    });

    document.getElementById('mgr-reset-btn').addEventListener('click', async () => {
      await Store.resetCatalogToDefaults();
      ui.editingProductId = null;
      showToast(t().mgrResetToast);
      renderManage();
    });

    const body = document.getElementById('manage-tab-body');

    if (ui.manageTab === 'orders') {
      body.innerHTML = state.orders.length
        ? `
          <div style="display:flex; flex-direction:column; gap:16px;">
            ${state.orders
              .map((o) => {
                const statusCls =
                  o.status === 'approved'
                    ? 'status-approved'
                    : o.status === 'rejected'
                    ? 'status-rejected'
                    : 'status-pending';
                const pd = o.paymentDetails || {};
                const waNotifyMsg =
                  o.status === 'approved'
                    ? (isAr
                        ? `أهلاً ${o.customer.name}، تمت الموافقة على طلبك رقم ${o.id} من ALSHBAH بقيمة ${Store.formatMoney(o.total)} وجاري تجهيزه للشحن!`
                        : `Hi ${o.customer.name}, your ALSHBAH order ${o.id} (${Store.formatMoney(o.total)}) has been APPROVED and is being prepared!`)
                    : o.status === 'rejected'
                    ? (isAr
                        ? `أهلاً ${o.customer.name}، نعتذر لك، تم رفض طلبك رقم ${o.id} من ALSHBAH. تواصل معنا للتفاصيل.`
                        : `Hi ${o.customer.name}, your ALSHBAH order ${o.id} was rejected. Please contact us.`)
                    : buildInvoiceText(o, false);
                const clientWa = waUrl(o.customer.whatsapp || '', waNotifyMsg);

                return `
                <div class="panel-box">
                  <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px;">
                    <div>
                      <strong class="mono-val">${esc(o.id)}</strong>
                      <div class="mono-label">${new Date(o.createdAt).toLocaleString()}</div>
                    </div>
                    <span class="status-badge ${statusCls}">${esc(statusLabel(o.status))}</span>
                  </div>

                  <div class="form-grid-2" style="margin-bottom:12px; font-size:0.86rem;">
                    <div>
                      <div><strong>${isAr ? 'العميل:' : 'Customer:'}</strong> ${esc(o.customer.name)}</div>
                      <div><strong>${isAr ? 'واتساب:' : 'WhatsApp:'}</strong> <span dir="ltr">${esc(o.customer.whatsapp || '-')}</span></div>
                      <div><strong>${isAr ? 'العنوان:' : 'Address:'}</strong> ${esc(o.customer.address)}, ${esc(o.customer.city)}</div>
                    </div>
                    <div>
                      <div><strong>${isAr ? 'الدفع:' : 'Payment:'}</strong> ${esc(paymentMethodLabel(o.paymentMethod))}</div>
                      ${pd.senderPhone ? `<div><strong>${isAr ? 'رقم المحوّل:' : 'Sender #:'}</strong> <span dir="ltr">${esc(pd.senderPhone)}</span></div>` : ''}
                      ${pd.paidAmount ? `<div><strong>${isAr ? 'المبلغ المحوّل:' : 'Amount:'}</strong> ${Store.formatMoney(pd.paidAmount)}</div>` : ''}
                      <div><strong>${isAr ? 'الإجمالي:' : 'Total:'}</strong> <strong>${Store.formatMoney(o.total)}</strong></div>
                    </div>
                  </div>

                  <div style="border-top:1px solid var(--border-light); padding-top:10px; margin-bottom:12px; font-size:0.85rem;">
                    ${o.items.map((i) => `<div>• ${esc(isAr ? (i.nameAr || i.name) : i.name)} (${esc(sizeDisplay(i.size))}) × ${i.quantity} — ${Store.formatMoney(i.lineTotal)}</div>`).join('')}
                  </div>

                  ${
                    pd.proofImage
                      ? `<div style="margin-bottom:12px;">
                          <div class="pixel-label" style="margin-bottom:4px;">${isAr ? 'صورة إثبات التحويل (اضغط للتكبير):' : 'Transfer proof (click to zoom):'}</div>
                          <img src="${esc(pd.proofImage)}" alt="proof" class="proof-thumb-sm" data-zoom-proof="${esc(pd.proofImage)}" />
                        </div>`
                      : ''
                  }

                  <div style="display:flex; flex-wrap:wrap; gap:8px;">
                    <button type="button" class="btn-primary" style="padding:8px 16px; font-size:0.74rem;" data-order-action="approved" data-order-id="${esc(o.id)}">
                      ${isAr ? '✓ موافقة على الطلب' : '✓ Approve'}
                    </button>
                    <button type="button" class="btn-outline-sm" data-order-action="rejected" data-order-id="${esc(o.id)}">
                      ${isAr ? '✕ رفض الطلب' : '✕ Reject'}
                    </button>
                    ${
                      o.customer.whatsapp
                        ? `<a href="${esc(clientWa)}" target="_blank" rel="noopener noreferrer" class="btn-outline-sm">${isAr ? 'إرسال الفاتورة / الرد للعميل واتساب' : 'Send Update on WhatsApp'}</a>`
                        : ''
                    }
                  </div>
                </div>
              `;
              })
              .join('')}
          </div>
        `
        : `<div class="empty-state"><h3>${isAr ? 'لا توجد طلبات حتى الآن' : 'no orders yet'}</h3></div>`;

      body.querySelectorAll('[data-zoom-proof]').forEach((img) => {
        img.addEventListener('click', () => openLightbox(img.dataset.zoomProof, 'Transfer Proof'));
      });

      body.querySelectorAll('[data-order-action]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.orderId;
          const nextStatus = btn.dataset.orderAction;
          const updated = await Store.updateOrderStatus(id, nextStatus);
          showToast(statusLabel(nextStatus));
          if (updated && updated.customer && updated.customer.whatsapp) {
            const msg =
              nextStatus === 'approved'
                ? (isAr
                    ? `أهلاً ${updated.customer.name}، تمت الموافقة على طلبك رقم ${updated.id} من ALSHBAH بقيمة ${Store.formatMoney(updated.total)} وجاري تجهيزه للشحن!`
                    : `Hi ${updated.customer.name}, your ALSHBAH order ${updated.id} (${Store.formatMoney(updated.total)}) has been APPROVED!`)
                : (isAr
                    ? `أهلاً ${updated.customer.name}، نعتذر لك، تم رفض طلبك رقم ${updated.id} من ALSHBAH. تواصل معنا للتفاصيل.`
                    : `Hi ${updated.customer.name}, your ALSHBAH order ${updated.id} was rejected.`);
            window.open(waUrl(updated.customer.whatsapp, msg), '_blank', 'noopener,noreferrer');
          }
          renderManage();
        });
      });
    } else if (ui.manageTab === 'products') {
      body.innerHTML = `
        <div class="panel-box" style="margin-bottom:24px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
            <h2 class="panel-heading" style="margin-bottom:0;">${editing ? (isAr ? `تعديل: ${esc(pField(editing, 'name'))}` : `edit: ${esc(editing.name)}`) : (isAr ? 'إضافة منتج' : 'add product')}</h2>
            ${editing ? `<button type="button" class="btn-ghost-sm" id="mgr-cancel-edit">${isAr ? 'إلغاء' : 'cancel'}</button>` : ''}
          </div>
          <form id="mgr-product-form">
            <div class="form-grid-2">
              <div class="field">
                <label for="mp-name">${isAr ? 'الاسم (إنجليزي)' : 'name (en)'}</label>
                <input id="mp-name" required value="${esc(editing ? editing.name : '')}" placeholder="black phantom hoodie" />
              </div>
              <div class="field">
                <label for="mp-name-ar">${isAr ? 'الاسم (عربي)' : 'name (ar)'}</label>
                <input id="mp-name-ar" value="${esc(editing ? editing.nameAr || '' : '')}" placeholder="هودي أسود" />
              </div>
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label for="mp-price">${isAr ? 'السعر الحالي' : 'price'} (${esc(state.brand.currencySymbol)})</label>
                <input id="mp-price" type="number" step="0.01" required value="${editing ? editing.price : 990}" />
              </div>
              <div class="field">
                <label for="mp-compare">${isAr ? 'السعر قبل الخصم (اختياري للخصم)' : 'old price for sale badge (empty = no sale)'}</label>
                <input id="mp-compare" type="number" step="0.01" value="${editing && editing.compareAtPrice ? editing.compareAtPrice : ''}" placeholder="${isAr ? 'اتركه فارغاً بدون خصم' : 'leave empty for no sale'}" />
              </div>
            </div>
            <div class="field">
              <label>${isAr ? 'تحكم سريع في الخصم' : 'quick discount'}</label>
              <div class="filter-pills">
                <button type="button" class="filter-pill" data-quick-disc="0.10">-10%</button>
                <button type="button" class="filter-pill" data-quick-disc="0.20">-20%</button>
                <button type="button" class="filter-pill" data-quick-disc="0.30">-30%</button>
                <button type="button" class="filter-pill" id="mp-clear-sale-btn">${isAr ? 'إلغاء الخصم' : 'remove sale'}</button>
              </div>
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label for="mp-category">${isAr ? 'الفئة' : 'category'}</label>
                <select id="mp-category">
                  ${['Hoodies', 'Tees', 'Bottoms', 'Outerwear']
                    .map((c) => `<option value="${c}" ${editing && editing.category === c ? 'selected' : ''}>${esc(catLabel(c))}</option>`)
                    .join('')}
                </select>
              </div>
              <div class="field">
                <label for="mp-sku">SKU</label>
                <input id="mp-sku" required value="${esc(editing ? editing.sku : 'ALS-NEW-007')}" />
              </div>
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label for="mp-images">${isAr ? 'مسارات الصور (مفصولة بفاصلة)' : 'images (comma separated)'}</label>
                <input id="mp-images" required value="${esc(editing ? editing.images.join(', ') : 'assets/images/hoodie-obsidian-front.jpg, assets/images/hoodie-obsidian-back.jpg')}" />
              </div>
              <div class="field">
                <label for="mp-file-upload">${isAr ? 'أو ارفع صورة من جهازك' : 'or upload photo from device'}</label>
                <input id="mp-file-upload" type="file" accept="image/*" />
              </div>
            </div>
            <div class="field">
              <label>${isAr ? 'المقاسات المتاحة' : 'sizes'}</label>
              <div class="size-check-row">
                ${SIZES.map((s) => {
                  const checked = editing ? Boolean(editing.sizes && editing.sizes[s]) : true;
                  return `<label class="size-check-pill"><input type="checkbox" name="mpSize" value="${s}" ${checked ? 'checked' : ''} /> ${sizeDisplay(s)}</label>`;
                }).join('')}
              </div>
            </div>
            <button type="submit" class="btn-primary">${editing ? (isAr ? 'حفظ' : 'save changes') : (isAr ? 'إضافة للمتجر' : 'add product')}</button>
          </form>
        </div>

        <div class="manage-table-wrap">
          <table class="manage-table">
            <thead>
              <tr>
                <th>${isAr ? 'صورة' : 'img'}</th>
                <th>${isAr ? 'القطعة' : 'item'}</th>
                <th>${isAr ? 'السعر' : 'price'}</th>
                <th>${isAr ? 'المقاسات' : 'sizes'}</th>
                <th>${isAr ? 'تحكم' : 'actions'}</th>
              </tr>
            </thead>
            <tbody>
              ${state.products
                .map((p) => {
                  const activeSizes = SIZES.filter((s) => p.sizes && p.sizes[s]).map(sizeDisplay).join(', ') || '-';
                  const hasSale = Boolean(p.compareAtPrice && Number(p.compareAtPrice) > Number(p.price));
                  return `
                  <tr>
                    <td><img class="manage-thumb" src="${esc(p.images[0])}" alt="${esc(pField(p, 'name'))}" /></td>
                    <td><strong>${esc(pField(p, 'name'))}</strong><div class="mono-label">${esc(p.sku)}</div></td>
                    <td class="mono-val">
                      ${Store.formatMoney(p.price)}
                      ${hasSale ? `<div class="price-compare" style="font-size:0.68rem;">${Store.formatMoney(p.compareAtPrice)}</div>` : ''}
                    </td>
                    <td class="pixel-label">${esc(activeSizes)}</td>
                    <td>
                      <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button type="button" class="btn-outline-sm" data-edit-prod="${esc(p.id)}">${isAr ? 'تعديل' : 'edit'}</button>
                        ${hasSale ? `<button type="button" class="btn-outline-sm" data-clear-sale-prod="${esc(p.id)}">${isAr ? 'حذف الخصم' : 'remove sale'}</button>` : ''}
                        <button type="button" class="btn-ghost-sm" data-del-prod="${esc(p.id)}">${isAr ? 'حذف' : 'delete'}</button>
                      </div>
                    </td>
                  </tr>
                `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `;

      const cancelBtn = document.getElementById('mgr-cancel-edit');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
          ui.editingProductId = null;
          renderManage();
        });
      }

      body.querySelectorAll('[data-quick-disc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pct = Number(btn.dataset.quickDisc);
          const priceInput = document.getElementById('mp-price');
          const cmpInput = document.getElementById('mp-compare');
          const base = Number(cmpInput.value) || Number(priceInput.value) || 0;
          if (base > 0) {
            cmpInput.value = base;
            priceInput.value = Math.round(base * (1 - pct));
          }
        });
      });

      const clearSaleBtn = document.getElementById('mp-clear-sale-btn');
      if (clearSaleBtn) {
        clearSaleBtn.addEventListener('click', () => {
          const priceInput = document.getElementById('mp-price');
          const cmpInput = document.getElementById('mp-compare');
          if (Number(cmpInput.value) > Number(priceInput.value)) {
            priceInput.value = cmpInput.value;
          }
          cmpInput.value = '';
        });
      }

      const fileUpload = document.getElementById('mp-file-upload');
      if (fileUpload) {
        fileUpload.addEventListener('change', () => {
          const file = fileUpload.files && fileUpload.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => {
              const maxSide = 800;
              const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
              const canvas = document.createElement('canvas');
              canvas.width = Math.round(img.width * scale);
              canvas.height = Math.round(img.height * scale);
              canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
              document.getElementById('mp-images').value = canvas.toDataURL('image/jpeg', 0.85);
              showToast(isAr ? 'تم رفع الصورة' : 'photo attached');
            };
            img.src = reader.result;
          };
          reader.readAsDataURL(file);
        });
      }

      document.getElementById('mgr-product-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('mp-name').value.trim();
        const nameAr = document.getElementById('mp-name-ar').value.trim();
        const id = editing
          ? editing.id
          : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now().toString().slice(-4);
        const sizesObj = {};
        SIZES.forEach((s) => {
          const box = document.querySelector(`input[name="mpSize"][value="${s}"]`);
          sizesObj[s] = Boolean(box && box.checked);
        });
        const images = document
          .getElementById('mp-images')
          .value.split(',')
          .map((x) => x.trim())
          .filter(Boolean);
        const cmpVal = Number(document.getElementById('mp-compare').value);

        await Store.upsertProduct({
          id,
          sku: document.getElementById('mp-sku').value.trim(),
          name,
          nameAr: nameAr || name,
          category: document.getElementById('mp-category').value,
          price: Number(document.getElementById('mp-price').value),
          compareAtPrice: cmpVal > 0 ? cmpVal : null,
          color: editing ? editing.color : 'Black',
          featured: true,
          specs: editing ? editing.specs : ['anti-pilling', '100% natural cotton'],
          specsAr: editing ? editing.specsAr : ['مضاد للوبرة', 'قطن طبيعي 100%'],
          fabric: editing ? editing.fabric : '100% natural cotton',
          fit: editing ? editing.fit : 'boxy oversized fit',
          care: editing ? editing.care : 'cold wash',
          description: editing ? editing.description : '',
          images: images.length ? images : ['assets/images/hoodie-obsidian-front.jpg'],
          sizes: sizesObj
        });

        ui.editingProductId = null;
        showToast(isAr ? 'تم حفظ المنتج' : 'saved product');
        renderManage();
      });

      body.querySelectorAll('[data-edit-prod]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ui.editingProductId = btn.dataset.editProd;
          renderManage();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      body.querySelectorAll('[data-clear-sale-prod]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const prod = Store.getProductById(btn.dataset.clearSaleProd);
          if (prod) {
            await Store.upsertProduct({ ...prod, compareAtPrice: null });
            showToast(isAr ? 'تم حذف الخصم' : 'sale removed');
            renderManage();
          }
        });
      });

      body.querySelectorAll('[data-del-prod]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await Store.deleteProduct(btn.dataset.delProd);
          showToast(isAr ? 'تم الحذف' : 'deleted');
          renderManage();
        });
      });
    } else if (ui.manageTab === 'settings') {
      body.innerHTML = `
        <div class="panel-box" style="max-width:740px;">
          <h2 class="panel-heading">${esc(tr.mgrTabSettings)}</h2>
          <form id="mgr-brand-form">
            <div class="form-grid-2">
              <div class="field">
                <label for="mb-std-ship">${isAr ? 'سعر الشحن العادي (اكتب 0 لو مجاني)' : 'standard shipping fee (0 = free)'}</label>
                <input id="mb-std-ship" type="number" step="0.01" min="0" value="${Number(state.brand.standardShippingFee ?? 75)}" />
              </div>
              <div class="field">
                <label for="mb-owner-wa">${isAr ? 'رقم واتساب الإدارة لاستقبال الطلبات والفواتير' : 'owner WhatsApp # (receives orders)'}</label>
                <input id="mb-owner-wa" dir="ltr" value="${esc(state.brand.ownerWhatsapp || '')}" placeholder="01000000000" />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="mb-vf-cash">${isAr ? 'رقم فودافون كاش' : 'Vodafone Cash number'}</label>
                <input id="mb-vf-cash" dir="ltr" value="${esc(state.brand.vodafoneCashNumber || '')}" placeholder="01000000000" />
              </div>
              <div class="field">
                <label for="mb-or-cash">${isAr ? 'رقم أورنج كاش' : 'Orange Cash number'}</label>
                <input id="mb-or-cash" dir="ltr" value="${esc(state.brand.orangeCashNumber || '')}" placeholder="01200000000" />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="mb-et-cash">${isAr ? 'رقم اتصالات كاش' : 'Etisalat Cash number'}</label>
                <input id="mb-et-cash" dir="ltr" value="${esc(state.brand.etisalatCashNumber || '')}" placeholder="01100000000" />
              </div>
              <div class="field">
                <label for="mb-currency">${isAr ? 'رمز العملة' : 'currency symbol'}</label>
                <input id="mb-currency" dir="ltr" value="${esc(state.brand.currencySymbol)}" />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="mb-ig-handle">Instagram Handle</label>
                <input id="mb-ig-handle" dir="ltr" value="${esc(state.brand.instagramHandle)}" />
              </div>
              <div class="field">
                <label for="mb-ig-url">Instagram URL</label>
                <input id="mb-ig-url" dir="ltr" value="${esc(state.brand.instagramUrl)}" />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="mb-tt-handle">TikTok Handle</label>
                <input id="mb-tt-handle" dir="ltr" value="${esc(state.brand.tiktokHandle)}" />
              </div>
              <div class="field">
                <label for="mb-tt-url">TikTok URL</label>
                <input id="mb-tt-url" dir="ltr" value="${esc(state.brand.tiktokUrl)}" />
              </div>
            </div>

            <div class="field">
              <label for="mb-promos">${isAr ? 'أكواد خصم السلة (مثال: ALSHBAH10:10 - اتركه فارغاً لإلغاء الأكواد)' : 'cart promo codes (e.g. ALSHBAH10:10 - empty to disable)'}</label>
              <input id="mb-promos" dir="ltr" value="${esc(Object.entries(state.brand.promoCodes || {}).map(([k, v]) => `${k}:${Math.round(v * 100)}`).join(', '))}" />
            </div>

            <button type="submit" class="btn-primary">${isAr ? 'حفظ الإعدادات' : 'save settings'}</button>
          </form>
        </div>
      `;

      document.getElementById('mgr-brand-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const promoRaw = document.getElementById('mb-promos').value;
        const promoCodes = {};
        promoRaw.split(',').forEach((pair) => {
          const [code, pct] = pair.split(':').map((x) => (x || '').trim());
          const num = Number(pct);
          if (code && num > 0 && num < 100) {
            promoCodes[code.toUpperCase()] = num / 100;
          }
        });
        await Store.updateBrandSettings({
          standardShippingFee: Math.max(0, Number(document.getElementById('mb-std-ship').value) || 0),
          ownerWhatsapp: document.getElementById('mb-owner-wa').value.trim(),
          vodafoneCashNumber: document.getElementById('mb-vf-cash').value.trim(),
          orangeCashNumber: document.getElementById('mb-or-cash').value.trim(),
          etisalatCashNumber: document.getElementById('mb-et-cash').value.trim(),
          currencySymbol: document.getElementById('mb-currency').value || 'LE ',
          instagramHandle: document.getElementById('mb-ig-handle').value.trim(),
          instagramUrl: document.getElementById('mb-ig-url').value.trim(),
          tiktokHandle: document.getElementById('mb-tt-handle').value.trim(),
          tiktokUrl: document.getElementById('mb-tt-url').value.trim(),
          promoCodes
        });
        showToast(isAr ? 'تم حفظ الإعدادات' : 'settings saved');
      });
    } else {
      body.innerHTML = state.messages.length
        ? `
          <div class="manage-table-wrap">
            <table class="manage-table">
              <thead>
                <tr>
                  <th>ref</th>
                  <th>${isAr ? 'المرسل' : 'from'}</th>
                  <th>${isAr ? 'الرسالة' : 'message'}</th>
                </tr>
              </thead>
              <tbody>
                ${state.messages
                  .map(
                    (m) => `
                    <tr>
                      <td class="mono-val">${esc(m.id)}</td>
                      <td><strong>${esc(m.name)}</strong><div class="mono-label">${esc(m.email)}</div></td>
                      <td>${esc(m.message)}</td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
        : `<div class="empty-state"><h3>${isAr ? 'لا توجد رسائل' : 'no messages yet'}</h3></div>`;
    }
  }

  function renderMyOrders() {
    const isAr = lang() === 'ar';
    const { myOrders } = Store.getState();

    els.main.innerHTML = `
      <div class="page-hero-bar">
        <div class="container" style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-end; gap:12px;">
          <div>
            <span class="pixel-label">ALSHBAH // ${isAr ? 'متابعة الطلبات' : 'order tracking'}</span>
            <h1>${isAr ? 'طلباتي وإشعارات الحالة' : 'my orders'}</h1>
          </div>
          <button type="button" class="btn-outline-sm" id="sync-my-orders-btn">${isAr ? 'تحديث الحالة الآن' : 'refresh status'}</button>
        </div>
      </div>

      <div class="container" style="padding: 28px 16px 72px; max-width:760px;">
        <form id="lookup-order-form" style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:24px;">
          <input id="lookup-order-input" class="input-minimal" style="flex:1; min-width:200px;" dir="ltr" placeholder="${isAr ? 'اكتب رقم الواتساب (010...) أو رقم الطلب (ALSHBAH-123456)' : 'WhatsApp phone or Order # (ALSHBAH-123456)'}" required />
          <button type="submit" class="btn-primary" style="padding:10px 18px;">${isAr ? 'بحث' : 'track'}</button>
        </form>

        <div id="my-orders-list">
          ${
            myOrders.length
              ? myOrders
                  .map((o) => {
                    const statusCls =
                      o.status === 'approved'
                        ? 'status-approved'
                        : o.status === 'rejected'
                        ? 'status-rejected'
                        : 'status-pending';
                    const noticeMsg =
                      o.status === 'approved'
                        ? (isAr ? '✓ تمت الموافقة على طلبك من الإدارة وجاري تجهيزه للشحن.' : '✓ Your order has been approved and is being prepared!')
                        : o.status === 'rejected'
                        ? (isAr ? '✕ نعتذر لك، تم رفض هذا الطلب. تواصل معنا عبر واتساب.' : '✕ This order was rejected. Please contact us.')
                        : (isAr ? '⏳ طلبك قيد المراجعة وفي انتظار موافقة الإدارة.' : '⏳ Waiting for admin approval.');
                    return `
                    <div class="panel-box" style="margin-bottom:16px;">
                      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
                        <strong class="mono-val">${esc(o.id)}</strong>
                        <span class="status-badge ${statusCls}">${esc(statusLabel(o.status))}</span>
                      </div>
                      <p style="font-size:0.9rem; font-weight:600; margin-bottom:10px;">${esc(noticeMsg)}</p>
                      <div style="font-size:0.84rem; color:var(--ink-muted);">
                        ${(o.items || []).map((i) => `<div>• ${esc(isAr ? (i.nameAr || i.name) : i.name)} (${esc(sizeDisplay(i.size))}) × ${i.quantity}</div>`).join('')}
                        <div style="margin-top:6px; color:#000;"><strong>${isAr ? 'الإجمالي:' : 'Total:'}</strong> ${Store.formatMoney(o.total)}</div>
                      </div>
                    </div>
                  `;
                  })
                  .join('')
              : `<div class="empty-state"><h3>${isAr ? 'لا توجد طلبات مسجلة على هذا الجهاز' : 'no orders yet'}</h3><p>${isAr ? 'يمكنك البحث برقم الطلب بالأعلى أو تصفح المتجر.' : 'enter an order # above or browse the shop.'}</p><a href="#/shop" class="btn-primary">${esc(t().exploreShop)}</a></div>`
          }
        </div>
      </div>
    `;

    document.getElementById('sync-my-orders-btn').addEventListener('click', async () => {
      await Store.syncMyOrders();
      renderMyOrders();
      showToast(isAr ? 'تم تحديث حالة الطلبات' : 'orders refreshed');
    });

    document.getElementById('lookup-order-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const raw = document.getElementById('lookup-order-input').value.trim();
      if (!raw) return;
      if (/^\+?[\d\s\-]{7,}$/.test(raw)) {
        const list = await Store.lookupOrdersByPhone(raw);
        if (list.length) {
          renderMyOrders();
          showToast(isAr ? `تم العثور على ${list.length} طلبات` : `Found ${list.length} orders`);
        } else {
          showToast(isAr ? 'لا توجد طلبات مسجلة لهذا الرقم' : 'no orders found for this phone');
        }
        return;
      }
      const id = raw.toUpperCase();
      const found = await Store.refreshOrder(id);
      if (found) {
        const { myOrders: list } = Store.getState();
        if (!list.some((x) => x.id === found.id)) {
          list.unshift(found);
        }
        renderMyOrders();
      } else {
        showToast(isAr ? 'لم يتم العثور على هذا الرقم' : 'order not found');
      }
    });
  }

  // ==========================================================================
  // Router & Global Boot
  // ==========================================================================

  function router() {
    const rawHash = window.location.hash || '#/';
    const clean = rawHash.slice(1);
    const [pathPart, queryStr] = clean.split('?');
    const path = pathPart || '/';
    const params = new URLSearchParams(queryStr || '');
    const isHome = path === '/' || path === '';

    closeMobileNav();
    renderChrome(isHome);
    renderCart();

    if (isHome) {
      renderHome();
    } else if (path === '/shop') {
      if (!params.get('category')) ui.shopCategory = 'All';
      renderShop(params);
    } else if (path.startsWith('/product/')) {
      const id = decodeURIComponent(path.replace('/product/', ''));
      ui.pdpImageIndex = 0;
      ui.pdpQty = 1;
      ui.pdpSelectedSize = '';
      renderProductDetails(id);
    } else if (path === '/checkout') {
      renderCheckout();
    } else if (path === '/orders') {
      Store.syncMyOrders().then(() => {
        if ((window.location.hash || '').startsWith('#/orders')) renderMyOrders();
      });
      renderMyOrders();
    } else if (path === '/contact') {
      renderContact();
    } else if (path === '/manage') {
      const imp = params.get('import');
      if (imp) {
        const importedOrder = decodeOrderToken(imp);
        if (importedOrder) Store.importOrderIfMissing(importedOrder);
      }
      renderManage();
    } else {
      renderHome();
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  async function init() {
    await Store.initSync();
    renderChrome(true);
    renderCart();

    Store.subscribe(() => {
      const isHome = (window.location.hash || '#/') === '#/';
      renderChrome(isHome);
      renderCart();
    });

    if (els.headerBrandTrigger) {
      els.headerBrandTrigger.addEventListener('click', handleLogoTap);
    }

    els.adminPinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pinVal = els.adminPinInput.value.trim();
      const ok = await Store.verifyAdminPin(pinVal);
      if (ok) {
        closePinModal();
        window.location.hash = '#/manage';
      } else {
        els.adminPinError.textContent = lang() === 'ar' ? 'كلمة السر غير صحيحة' : 'incorrect password';
        els.adminPinError.hidden = false;
      }
    });

    document.getElementById('admin-pin-close').addEventListener('click', closePinModal);
    els.adminPinModal.addEventListener('click', (e) => {
      if (e.target === els.adminPinModal) closePinModal();
    });

    els.langToggle.addEventListener('click', () => {
      Store.toggleLang();
      router();
    });

    els.mobileLangToggle.addEventListener('click', () => {
      Store.toggleLang();
      router();
    });

    document.getElementById('cart-toggle').addEventListener('click', openCart);
    document.getElementById('cart-close').addEventListener('click', closeCart);
    els.cartBackdrop.addEventListener('click', closeCart);
    els.cartCheckoutBtn.addEventListener('click', closeCart);

    els.cartPromoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = Store.applyPromo(els.cartPromoInput.value);
      showToast(res.message);
    });

    document.getElementById('mobile-menu-toggle').addEventListener('click', openMobileNav);
    document.getElementById('mobile-nav-close').addEventListener('click', closeMobileNav);
    els.mobileBackdrop.addEventListener('click', closeMobileNav);

    document.getElementById('search-toggle').addEventListener('click', () => {
      els.searchOverlay.hidden = !els.searchOverlay.hidden;
      if (!els.searchOverlay.hidden) els.searchInput.focus();
    });
    els.searchClose.addEventListener('click', () => {
      els.searchOverlay.hidden = true;
    });
    els.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        ui.shopSearch = els.searchInput.value;
        ui.shopCategory = 'All';
        ui.shopFilterOpen = true;
        els.searchOverlay.hidden = true;
        window.location.hash = `#/shop?search=${encodeURIComponent(ui.shopSearch)}`;
      }
    });

    document.getElementById('size-guide-close').addEventListener('click', closeSizeGuide);
    els.sizeGuideModal.addEventListener('click', (e) => {
      if (e.target === els.sizeGuideModal) closeSizeGuide();
    });

    document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
    els.lightboxModal.addEventListener('click', (e) => {
      if (e.target === els.lightboxModal) closeLightbox();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCart();
        closeMobileNav();
        closeSizeGuide();
        closeLightbox();
        closePinModal();
        els.searchOverlay.hidden = true;
      }
    });

    window.addEventListener('hashchange', router);
    router();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
