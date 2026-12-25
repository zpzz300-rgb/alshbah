/**
 * ALSHBAH — State, Persistence & Live Cloud Sync (Supabase Edge Function)
 */

(function () {
  const CLOUD_API = 'https://tkkykwbmryrzqmjdlreg.supabase.co/functions/v1/alshbah-api';

  const KEYS = {
    LANG: 'alshbah_lang_v4',
    BRAND: 'alshbah_brand_v4',
    PRODUCTS: 'alshbah_products_v4',
    CART: 'alshbah_cart_v4',
    PROMO: 'alshbah_promo_v4',
    ORDERS: 'alshbah_orders_v4',
    MY_ORDERS: 'alshbah_my_orders_v4',
    MESSAGES: 'alshbah_messages_v4',
    ADMIN_PIN: 'alshbah_admin_pin_v4'
  };

  function safeParse(raw, fallback) {
    if (!raw) return structuredClone(fallback);
    try {
      return JSON.parse(raw);
    } catch {
      return structuredClone(fallback);
    }
  }

  function loadLang() {
    const saved = localStorage.getItem(KEYS.LANG);
    return saved === 'en' ? 'en' : 'ar';
  }

  function loadBrand() {
    return {
      ...structuredClone(window.ALSHBAH_DEFAULTS.brand),
      ...safeParse(localStorage.getItem(KEYS.BRAND), {})
    };
  }

  function loadProducts() {
    const stored = localStorage.getItem(KEYS.PRODUCTS);
    if (!stored) return structuredClone(window.ALSHBAH_DEFAULTS.products);
    const parsed = safeParse(stored, window.ALSHBAH_DEFAULTS.products);
    return Array.isArray(parsed) && parsed.length ? parsed : structuredClone(window.ALSHBAH_DEFAULTS.products);
  }

  const state = {
    lang: loadLang(),
    brand: loadBrand(),
    products: loadProducts(),
    cart: safeParse(localStorage.getItem(KEYS.CART), []),
    promoCode: localStorage.getItem(KEYS.PROMO) || '',
    orders: safeParse(localStorage.getItem(KEYS.ORDERS), []),
    myOrders: safeParse(localStorage.getItem(KEYS.MY_ORDERS), []),
    messages: safeParse(localStorage.getItem(KEYS.MESSAGES), []),
    adminPin: sessionStorage.getItem(KEYS.ADMIN_PIN) || ''
  };

  function syncDocumentDirection() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  }
  syncDocumentDirection();

  const listeners = new Set();

  function notify() {
    listeners.forEach((fn) => fn(state));
  }

  function persistLocal() {
    localStorage.setItem(KEYS.LANG, state.lang);
    localStorage.setItem(KEYS.BRAND, JSON.stringify(state.brand));
    localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(state.products));
    localStorage.setItem(KEYS.CART, JSON.stringify(state.cart));
    localStorage.setItem(KEYS.PROMO, state.promoCode || '');
    localStorage.setItem(KEYS.ORDERS, JSON.stringify(state.orders));
    localStorage.setItem(KEYS.MY_ORDERS, JSON.stringify(state.myOrders));
    localStorage.setItem(KEYS.MESSAGES, JSON.stringify(state.messages));
    syncDocumentDirection();
    notify();
  }

  async function cloudRequest(subPath, options = {}) {
    try {
      const headers = { ...(options.headers || {}) };
      if (options.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
      if (state.adminPin) {
        headers['x-admin-pin'] = state.adminPin;
      }
      const res = await fetch(`${CLOUD_API}${subPath}`, { ...options, headers });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        return { _error: true, status: res.status, ...errBody };
      }
      return await res.json();
    } catch {
      return null;
    }
  }

  window.AlshbahStore = {
    getState() {
      return state;
    },

    getLang() {
      return state.lang;
    },

    setLang(lang) {
      state.lang = lang === 'en' ? 'en' : 'ar';
      persistLocal();
    },

    toggleLang() {
      this.setLang(state.lang === 'ar' ? 'en' : 'ar');
    },

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    async initSync() {
      const pub = await cloudRequest('/public');
      if (pub && !pub._error) {
        if (pub.brand) {
          state.brand = { ...structuredClone(window.ALSHBAH_DEFAULTS.brand), ...pub.brand };
        }
        if (Array.isArray(pub.products)) {
          state.products = pub.products;
        }
        persistLocal();
      }
      if (state.adminPin) {
        await this.loadAdminData();
      }
    },

    isAdminUnlocked() {
      return Boolean(state.adminPin);
    },

    async verifyAdminPin(pin) {
      const cleaned = String(pin || '').trim();
      const res = await cloudRequest('/admin/verify', {
        method: 'POST',
        body: JSON.stringify({ pin: cleaned })
      });
      if (res && res._error) {
        return false;
      }
      if ((res && res.ok) || (res === null && cleaned === '1234')) {
        state.adminPin = cleaned;
        sessionStorage.setItem(KEYS.ADMIN_PIN, cleaned);
        await this.loadAdminData();
        notify();
        return true;
      }
      return false;
    },

    lockAdmin() {
      state.adminPin = '';
      sessionStorage.removeItem(KEYS.ADMIN_PIN);
      notify();
    },

    async loadAdminData() {
      if (!state.adminPin) return;
      const data = await cloudRequest('/admin/data');
      if (data && !data._error) {
        if (data.brand) {
          state.brand = { ...structuredClone(window.ALSHBAH_DEFAULTS.brand), ...data.brand };
        }
        if (Array.isArray(data.products)) {
          state.products = data.products;
        }
        if (Array.isArray(data.orders)) {
          state.orders = data.orders;
        }
        if (Array.isArray(data.messages)) {
          state.messages = data.messages;
        }
        persistLocal();
      }
    },

    formatMoney(amount) {
      const symbol = state.brand.currencySymbol ?? 'LE ';
      const formatted = Number(amount || 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
      return `${symbol}${formatted}`;
    },

    getProductById(id) {
      return state.products.find((p) => p.id === id) || null;
    },

    getCategories() {
      const cats = new Set(state.products.map((p) => p.category));
      return ['All', ...Array.from(cats)];
    },

    addToCart(productId, size, quantity = 1) {
      const product = this.getProductById(productId);
      if (!product) return false;
      if (!product.sizes || !product.sizes[size]) return false;

      const existing = state.cart.find(
        (item) => item.productId === productId && item.size === size
      );
      if (existing) {
        existing.quantity = Math.min(10, existing.quantity + quantity);
      } else {
        state.cart.push({
          productId,
          size,
          quantity: Math.max(1, Math.min(10, quantity))
        });
      }
      persistLocal();
      return true;
    },

    updateCartQty(productId, size, delta) {
      const idx = state.cart.findIndex(
        (item) => item.productId === productId && item.size === size
      );
      if (idx === -1) return;
      const next = state.cart[idx].quantity + delta;
      if (next <= 0) {
        state.cart.splice(idx, 1);
      } else {
        state.cart[idx].quantity = Math.min(10, next);
      }
      persistLocal();
    },

    removeCartItem(productId, size) {
      state.cart = state.cart.filter(
        (item) => !(item.productId === productId && item.size === size)
      );
      persistLocal();
    },

    clearCart() {
      state.cart = [];
      state.promoCode = '';
      persistLocal();
    },

    applyPromo(code) {
      const normalized = (code || '').trim().toUpperCase();
      if (!normalized) {
        state.promoCode = '';
        persistLocal();
        return { valid: false, message: state.lang === 'ar' ? 'تم مسح كود الخصم.' : 'Promo code cleared.' };
      }
      const codes = state.brand.promoCodes || {};
      if (codes[normalized]) {
        state.promoCode = normalized;
        persistLocal();
        return {
          valid: true,
          message: state.lang === 'ar'
            ? `تم تطبيق ${normalized} (خصم ${Math.round(codes[normalized] * 100)}%)`
            : `${normalized} (${Math.round(codes[normalized] * 100)}% off)`
        };
      }
      return {
        valid: false,
        message: state.lang === 'ar' ? 'كود الخصم غير صحيح.' : 'Invalid promo code.'
      };
    },

    getCartTotals() {
      let itemCount = 0;
      let subtotal = 0;
      const enriched = [];

      for (const item of state.cart) {
        const product = this.getProductById(item.productId);
        if (!product) continue;
        itemCount += item.quantity;
        const lineTotal = product.price * item.quantity;
        subtotal += lineTotal;
        enriched.push({
          ...item,
          product,
          lineTotal
        });
      }

      const promoRate = (state.brand.promoCodes && state.brand.promoCodes[state.promoCode]) || 0;
      const discount = subtotal * promoRate;
      const afterDiscount = Math.max(0, subtotal - discount);

      const shippingFee = Number(state.brand.standardShippingFee ?? 75);
      const shippingCost = afterDiscount > 0 ? Math.max(0, shippingFee) : 0;

      return {
        items: enriched,
        itemCount,
        subtotal,
        promoCode: promoRate > 0 ? state.promoCode : '',
        promoRate,
        discount,
        afterDiscount,
        shippingCost,
        total: afterDiscount + shippingCost
      };
    },

    async placeOrder(customerInfo, paymentDetails) {
      const totals = this.getCartTotals();
      if (!totals.items.length) return null;

      const orderNumber = 'ALSHBAH-' + Math.floor(100000 + Math.random() * 900000);
      const order = {
        id: orderNumber,
        createdAt: new Date().toISOString(),
        customer: customerInfo,
        shippingMethod: 'standard',
        paymentMethod: paymentDetails.method,
        paymentDetails,
        items: totals.items.map((i) => ({
          productId: i.productId,
          name: i.product.name,
          nameAr: i.product.nameAr || i.product.name,
          sku: i.product.sku,
          size: i.size,
          quantity: i.quantity,
          unitPrice: i.product.price,
          lineTotal: i.lineTotal
        })),
        subtotal: totals.subtotal,
        discount: totals.discount,
        shippingCost: totals.shippingCost,
        total: totals.total,
        status: 'pending'
      };

      const res = await cloudRequest('/orders', {
        method: 'POST',
        body: JSON.stringify(order)
      });
      const savedOrder = (res && res.order) ? res.order : order;

      // Save to customer's own order tracker list
      state.myOrders.unshift(savedOrder);
      if (state.adminPin) {
        state.orders.unshift(savedOrder);
      }
      state.cart = [];
      state.promoCode = '';
      persistLocal();
      return savedOrder;
    },

    async syncMyOrders() {
      if (!state.myOrders.length) return [];
      const updated = [];
      for (const o of state.myOrders.slice(0, 10)) {
        const res = await cloudRequest(`/orders/${encodeURIComponent(o.id)}`);
        updated.push((res && res.order) ? res.order : o);
      }
      state.myOrders = updated;
      persistLocal();
      return state.myOrders;
    },

    async refreshOrder(orderId) {
      const res = await cloudRequest(`/orders/${encodeURIComponent(orderId)}`);
      if (res && res.order) {
        const myIdx = state.myOrders.findIndex((o) => o.id === orderId);
        if (myIdx >= 0) {
          state.myOrders[myIdx] = res.order;
          persistLocal();
        }
        return res.order;
      }
      return state.myOrders.find((o) => o.id === orderId) || state.orders.find((o) => o.id === orderId) || null;
    },

    async lookupOrdersByPhone(phone) {
      const res = await cloudRequest(`/orders/by-phone/${encodeURIComponent(phone)}`);
      if (res && Array.isArray(res.orders)) {
        res.orders.forEach((o) => {
          const idx = state.myOrders.findIndex((x) => x.id === o.id);
          if (idx >= 0) state.myOrders[idx] = o;
          else state.myOrders.push(o);
        });
        state.myOrders.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        persistLocal();
        return res.orders;
      }
      return [];
    },

    importOrderIfMissing(order) {
      if (!order || !order.id) return;
      const exists = state.orders.some((o) => o.id === order.id);
      if (!exists) {
        state.orders.unshift(order);
        persistLocal();
      }
    },

    async updateOrderStatus(orderId, status) {
      const res = await cloudRequest(`/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      const idx = state.orders.findIndex((o) => o.id === orderId);
      if (idx >= 0) {
        state.orders[idx] = (res && res.order) ? res.order : { ...state.orders[idx], status };
        persistLocal();
      }
      return state.orders[idx] || null;
    },

    async saveContactMessage(msg) {
      const entry = {
        id: 'MSG-' + Date.now().toString().slice(-6),
        createdAt: new Date().toISOString(),
        ...msg
      };
      await cloudRequest('/messages', {
        method: 'POST',
        body: JSON.stringify(entry)
      });
      if (state.adminPin) {
        state.messages.unshift(entry);
      }
      persistLocal();
      return entry;
    },

    async upsertProduct(productData) {
      const res = await cloudRequest('/admin/product', {
        method: 'PUT',
        body: JSON.stringify(productData)
      });
      const saved = (res && res.product) ? res.product : productData;
      const idx = state.products.findIndex((p) => p.id === saved.id);
      if (idx >= 0) {
        state.products[idx] = saved;
      } else {
        state.products.unshift(saved);
      }
      persistLocal();
    },

    async deleteProduct(productId) {
      await cloudRequest(`/admin/product/${encodeURIComponent(productId)}`, {
        method: 'DELETE'
      });
      state.products = state.products.filter((p) => p.id !== productId);
      state.cart = state.cart.filter((c) => c.productId !== productId);
      persistLocal();
    },

    async updateBrandSettings(updates) {
      state.brand = {
        ...state.brand,
        ...updates
      };
      const res = await cloudRequest('/admin/brand', {
        method: 'PUT',
        body: JSON.stringify(state.brand)
      });
      if (res && res.brand) {
        state.brand = { ...state.brand, ...res.brand };
      }
      persistLocal();
    },

    async resetCatalogToDefaults() {
      const defaults = structuredClone(window.ALSHBAH_DEFAULTS);
      state.brand = defaults.brand;
      state.products = defaults.products;
      persistLocal();
      if (state.adminPin) {
        await cloudRequest('/admin/brand', {
          method: 'PUT',
          body: JSON.stringify(state.brand)
        });
        for (const p of state.products) {
          await cloudRequest('/admin/product', {
            method: 'PUT',
            body: JSON.stringify(p)
          });
        }
      }
    },

    exportCatalogConfigText() {
      const payload = {
        brand: state.brand,
        sizes: window.ALSHBAH_DEFAULTS.sizes,
        products: state.products
      };
      return `window.ALSHBAH_DEFAULTS = ${JSON.stringify(payload, null, 2)};\n`;
    }
  };
})();
