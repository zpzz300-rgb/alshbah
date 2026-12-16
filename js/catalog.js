/**
 * ALSHBAH — STOREFRONT CONFIGURATION & CATALOG
 */

window.ALSHBAH_DEFAULTS = {
  brand: {
    name: 'ALSHBAH',
    currencySymbol: 'LE ',
    standardShippingFee: 75,
    ownerWhatsapp: '201000000000',
    vodafoneCashNumber: '01000000000',
    orangeCashNumber: '01200000000',
    etisalatCashNumber: '01100000000',
    supportEmail: 'care@alshbah.com',
    studioLocation: 'القاهرة // شحن لجميع المحافظات',
    studioLocationEn: 'Cairo // Egypt',
    instagramHandle: '@alshbah.official',
    instagramUrl: 'https://www.instagram.com/alshbah.official',
    tiktokHandle: '@alshbah.official',
    tiktokUrl: 'https://www.tiktok.com/@alshbah.official',
    promoCodes: {
      ALSHBAH10: 0.10
    }
  },

  sizes: ['S', 'M', 'L', 'XL', 'XXL'],

  products: [
    {
      id: 'black-phantom-hoodie',
      sku: 'ALS-HD-001',
      name: 'black phantom hoodie',
      nameAr: 'هودي فانتوم أسود',
      category: 'Hoodies',
      categoryAr: 'هوديز',
      price: 990,
      compareAtPrice: null,
      color: 'Obsidian Black',
      colorAr: 'أسود داكن',
      featured: true,
      specs: ['anti-pilling', '100% natural cotton', '500 gsm heavyweight'],
      specsAr: ['مضاد للوبرة', 'قطن طبيعي 100%', 'خامة ثقيلة 500 gsm'],
      fabric: '100% natural cotton — 500 gsm',
      fabricAr: 'قطن طبيعي 100% — 500 gsm',
      fit: 'boxy oversized streetwear fit',
      fitAr: 'قصة بوكسي أوفرسايز',
      care: 'cold wash inside out. lay flat to dry.',
      careAr: 'غسيل بارد مقلوباً ويجفف مفروداً.',
      description: 'anti-pilling heavyweight 100% natural cotton boxy hoodie.',
      descriptionAr: 'هودي بوكسي ثقيل مضاد للوبرة مصنوع من قطن طبيعي 100%.',
      images: [
        'assets/images/hoodie-obsidian-front.jpg',
        'assets/images/hoodie-obsidian-back.jpg'
      ],
      sizes: { S: true, M: true, L: true, XL: true, XXL: true }
    },
    {
      id: 'black-esoteric-hoodie',
      sku: 'ALS-HD-002',
      name: 'black esoteric hoodie',
      nameAr: 'هودي إيزوتيريك أسود',
      category: 'Hoodies',
      categoryAr: 'هوديز',
      price: 990,
      compareAtPrice: 1100,
      color: 'Carbon Black',
      colorAr: 'أسود كربوني',
      featured: true,
      specs: ['anti-pilling', '100% natural cotton', '520 gsm spine seam'],
      specsAr: ['مضاد للوبرة', 'قطن طبيعي 100%', 'خامة 520 gsm'],
      fabric: '100% natural cotton — 520 gsm',
      fabricAr: 'قطن طبيعي 100% — 520 gsm',
      fit: 'relaxed boxy silhouette with center-back seam',
      fitAr: 'قصة بوكسي واسعة بدرزة خلفية',
      care: 'cold wash inside out.',
      careAr: 'غسيل بارد مقلوباً.',
      description: 'exposed spine-seam oversized hoodie in heavyweight washed black cotton.',
      descriptionAr: 'هودي أوفرسايز بدرزة خلفية بارزة من قطن أسود مغسول ثقيل.',
      images: [
        'assets/images/hoodie-obsidian-back.jpg',
        'assets/images/hoodie-obsidian-front.jpg'
      ],
      sizes: { S: true, M: true, L: true, XL: true, XXL: true }
    },
    {
      id: 'eclipse-tactical-cargo',
      sku: 'ALS-BT-003',
      name: 'eclipse baggy cargo',
      nameAr: 'بنطلون كارجو واسع إكليبس',
      category: 'Bottoms',
      categoryAr: 'بناطيل',
      price: 1150,
      compareAtPrice: null,
      color: 'Matte Black',
      colorAr: 'أسود مطفي',
      featured: true,
      specs: ['ripstop weave', 'wide-leg boxy cut', '3d utility pockets'],
      specsAr: ['نسيج ريبستوب متين', 'قصة واسعة باجي', 'جيوب جانبية عملية'],
      fabric: 'technical cotton ripstop — 310 gsm',
      fabricAr: 'قطن ريبستوب تقني — 310 gsm',
      fit: 'wide baggy leg with ankle toggles',
      fitAr: 'أرجل واسعة بأربطة تعديل',
      care: 'cold gentle wash.',
      careAr: 'غسيل بارد لطيف.',
      description: 'wide-leg matte black tactical cargo pants.',
      descriptionAr: 'بنطلون كارجو أسود بقصة واسعة مريحة.',
      images: [
        'assets/images/cargo-tactical-black.jpg',
        'assets/images/hero-campaign.jpg'
      ],
      sizes: { S: true, M: true, L: true, XL: true, XXL: true }
    },
    {
      id: 'monolith-wool-bomber',
      sku: 'ALS-OW-004',
      name: 'monolith cropped jacket',
      nameAr: 'جاكيت بومبر كروبد مونوليث',
      category: 'Outerwear',
      categoryAr: 'جاكيتات',
      price: 1850,
      compareAtPrice: 2100,
      color: 'Void Black',
      colorAr: 'أسود داكن',
      featured: true,
      specs: ['heavy melton wool', 'cropped boxy cut', 'two-way metal zip'],
      specsAr: ['صوف ميلتون ثقيل', 'قصة كروبد بوكسي', 'سحاب معدني مزدوج'],
      fabric: 'heavyweight melton wool blend — 620 gsm',
      fabricAr: 'صوف ميلتون ثقيل — 620 gsm',
      fit: 'cropped architectural waist',
      fitAr: 'طول كروبد معماري',
      care: 'dry clean only.',
      careAr: 'تنظيف جاف فقط.',
      description: 'cropped boxy wool bomber jacket with silver two-way zip.',
      descriptionAr: 'جاكيت صوف كروبد بسحاب معدني مزدوج.',
      images: [
        'assets/images/jacket-cropped-black.jpg',
        'assets/images/lookbook-split.jpg'
      ],
      sizes: { S: true, M: true, L: true, XL: true, XXL: true }
    },
    {
      id: 'specter-bone-tee',
      sku: 'ALS-TS-005',
      name: 'bone boxy tee',
      nameAr: 'تيشيرت بوكسي أبيض عظمي',
      category: 'Tees',
      categoryAr: 'تيشيرتات',
      price: 550,
      compareAtPrice: null,
      color: 'Bone White',
      colorAr: 'أبيض عظمي',
      featured: true,
      specs: ['anti-pilling', '100% natural cotton', '320 gsm heavy jersey'],
      specsAr: ['مضاد للوبرة', 'قطن طبيعي 100%', 'خامة ثقيلة 320 gsm'],
      fabric: '100% combed cotton — 320 gsm',
      fabricAr: 'قطن ممشط 100% — 320 gsm',
      fit: 'boxy dropped shoulder',
      fitAr: 'قصة بوكسي بأكتاف ساقطة',
      care: 'cold wash.',
      careAr: 'غسيل بارد.',
      description: 'heavyweight bone-white boxy tee with thick ribbed collar.',
      descriptionAr: 'تيشيرت أبيض عظمي ثقيل بياقة سميكة.',
      images: [
        'assets/images/tee-ghost-white.jpg',
        'assets/images/tee-charcoal-front.jpg'
      ],
      sizes: { S: true, M: true, L: true, XL: true, XXL: true }
    },
    {
      id: 'wraith-washed-longsleeve',
      sku: 'ALS-TS-006',
      name: 'wraith washed longsleeve',
      nameAr: 'تيشيرت كم طويل مغسول',
      category: 'Tees',
      categoryAr: 'تيشيرتات',
      price: 680,
      compareAtPrice: 790,
      color: 'Charcoal Fade',
      colorAr: 'فحمي مغسول',
      featured: false,
      specs: ['acid-washed finish', '100% natural cotton', '330 gsm'],
      specsAr: ['غسيل فينتدج', 'قطن طبيعي 100%', 'خامة 330 gsm'],
      fabric: '100% heavy cotton jersey — 330 gsm',
      fabricAr: 'قطن ثقيل 100% — 330 gsm',
      fit: 'relaxed boxy longsleeve',
      fitAr: 'كم طويل بقصة بوكسي مريحة',
      care: 'cold wash separately.',
      careAr: 'غسيل بارد منفصل.',
      description: 'vintage-washed charcoal heavyweight longsleeve tee.',
      descriptionAr: 'تيشيرت كم طويل فحمي مغسول بخامة ثقيلة.',
      images: [
        'assets/images/tee-charcoal-front.jpg',
        'assets/images/tee-ghost-white.jpg'
      ],
      sizes: { S: true, M: true, L: true, XL: true, XXL: false }
    }
  ]
};
