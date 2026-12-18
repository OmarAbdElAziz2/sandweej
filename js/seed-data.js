/* ============================================================
   SANDWEEJ — seed data
   One canonical dataset. The static demo reads it through
   js/store.js; server/seed.js loads the same module into MongoDB.
   ============================================================ */

const SANDWEEJ_SEED = {
  settings: {
    brand: 'SANDWEEJ',
    brandSub: 'سندويتش و نص',
    currency: 'د.ك',
    deliveryFee: 0.5,
    freeDeliveryOver: 10,
    minOrder: 2,
    phone: '+965 2200 4477',
    whatsapp: '+965 9001 2233',
    email: 'hello@sandweej.com',
    instagram: '@sandweej.kw',
    instagramUrl: 'https://instagram.com/sandweej.kw',
    openHours: 'يومياً من 11:00 ص إلى 1:00 ص',
    deliveryMinutes: 25,
    marquee: ['SANDWEEJ', 'سندويتش و نص', 'YUMMY!', 'طازج كل يوم', 'SANDWEEJ', 'توصيل 25 دقيقة'],
    promo: {
      label: 'عرض اليوم',
      title: '3 سندويتش',
      subtitle: '+ بطاطا + مشروب',
      badge: '5.900',
      cta: 'اطلب العرض',
      productSlug: 'lunch-box',
      image: 'img/offer.jpg',
      note: 'العرض متوفر يومياً حتى منتصف الليل'
    }
  },

  categories: [
    { id: 'sandwiches', name: 'سندويتشات', tagline: 'الكل يجي مع نص بطاطا مجاناً', order: 1 },
    { id: 'boxes', name: 'بوكسات', tagline: 'للعزيمة أو الدوام', order: 2 },
    { id: 'sides', name: 'مقبلات', tagline: 'تكمّل الطلب', order: 3 },
    { id: 'drinks', name: 'مشروبات', tagline: 'باردة وطازجة', order: 4 }
  ],

  products: [
    {
      id: 'baguette-grilled-chicken',
      name: 'باقيت دجاج مشوي',
      description: 'باقيت طازج، دجاج مشوي، جبنة شيدر وصوص الثوم',
      price: 3.75,
      image: 'img/sub.jpg',
      category: 'sandwiches',
      rating: 4.8,
      ratingCount: 214,
      badge: 'الأكثر طلباً',
      calories: 620,
      featured: true,
      available: true,
      order: 1
    },
    {
      id: 'beef-shawarma',
      name: 'شاورما لحم',
      description: 'لحم مشوي على السيخ، طحينة، مخلل وبطاطا داخل الخبز',
      price: 3.25,
      image: 'img/wrap.jpg',
      category: 'sandwiches',
      rating: 4.9,
      ratingCount: 388,
      calories: 590,
      featured: true,
      available: true,
      order: 2
    },
    {
      id: 'club-sandwich',
      name: 'كلوب ساندويتش',
      description: 'دجاج، بيض، خس وطماطم بين ثلاث طبقات توست محمص',
      price: 2.5,
      image: 'img/club.jpg',
      category: 'sandwiches',
      rating: 4.6,
      ratingCount: 156,
      calories: 540,
      featured: true,
      available: true,
      order: 3
    },
    {
      id: 'cheese-steak',
      name: 'ستيك بالجبن',
      description: 'ستيك متبل، جبنة ذائبة، فلفل مشوي وصوص البيت',
      price: 3.9,
      image: 'img/hero.jpg',
      category: 'sandwiches',
      rating: 4.9,
      ratingCount: 271,
      badge: 'توصية الشيف',
      calories: 710,
      featured: true,
      available: true,
      order: 4
    },
    {
      id: 'halloumi-toast',
      name: 'توست حلوم',
      description: 'حلوم مشوي، زعتر، طماطم وخيار مخلل',
      price: 3.5,
      image: 'img/grill.jpg',
      category: 'sandwiches',
      rating: 4.7,
      ratingCount: 132,
      calories: 480,
      featured: true,
      available: true,
      order: 5
    },
    {
      id: 'crispy-chicken',
      name: 'دجاج مقرمش',
      description: 'دجاج مقرمش، كولسلو، خس وصوص حار خفيف',
      price: 3.9,
      image: 'img/crispy.jpg',
      category: 'sandwiches',
      rating: 4.8,
      ratingCount: 203,
      calories: 660,
      featured: true,
      available: true,
      order: 6
    },
    {
      id: 'lunch-box',
      name: 'بوكس الغداء',
      description: 'سندويتشين + بطاطا + مشروب + صوصين',
      price: 5.9,
      oldPrice: 7.4,
      image: 'img/two-subs.jpg',
      category: 'boxes',
      rating: 4.9,
      ratingCount: 341,
      badge: 'عرض الصفقة',
      calories: 1180,
      featured: true,
      available: true,
      order: 7
    },
    {
      id: 'sharing-box',
      name: 'بوكس المشاركة',
      description: 'أربع سندويتشات صغيرة + مقبلات + بطاطا كبيرة',
      price: 6.5,
      image: 'img/platter2.jpg',
      category: 'boxes',
      rating: 4.8,
      ratingCount: 188,
      calories: 1560,
      available: true,
      order: 8
    },
    {
      id: 'crispy-fries',
      name: 'بطاطا مقرمشة',
      description: 'بطاطا مقطعة يدوياً مع ملح البحر',
      price: 1.0,
      image: 'img/fries.jpg',
      category: 'sides',
      rating: 4.7,
      ratingCount: 421,
      calories: 320,
      available: true,
      order: 9
    },
    {
      id: 'cheese-fries',
      name: 'بطاطا بالجبن',
      description: 'بطاطا مغطاة بصوص الجبن الشيدر',
      price: 1.75,
      image: 'img/loaded.jpg',
      category: 'sides',
      rating: 4.8,
      ratingCount: 265,
      calories: 540,
      showInSides: true,
      available: true,
      order: 10
    },
    {
      id: 'green-salad',
      name: 'سلطة خضراء',
      description: 'خس، طماطم، خيار ودبس الرمان',
      price: 1.25,
      image: 'img/salad.jpg',
      category: 'sides',
      rating: 4.5,
      ratingCount: 97,
      calories: 180,
      showInSides: true,
      available: true,
      order: 11
    },
    {
      id: 'cream-soup',
      name: 'شوربة كريمة',
      description: 'شوربة كريمة بالمشروم مع خبز محمص',
      price: 1.5,
      image: 'img/soup.jpg',
      category: 'sides',
      rating: 4.6,
      ratingCount: 143,
      calories: 260,
      showInSides: true,
      available: true,
      order: 12
    },
    {
      id: 'mixed-appetizers',
      name: 'مقبلات مشكلة',
      description: 'تشكيلة مقبلات باردة + خبز محمص',
      price: 2.25,
      image: 'img/platter.jpg',
      category: 'sides',
      rating: 4.7,
      ratingCount: 112,
      calories: 430,
      showInSides: true,
      available: true,
      order: 13
    },
    {
      id: 'lemon-mint',
      name: 'ليمون بالنعناع',
      description: 'ليمون طازج مع نعناع وثلج',
      price: 0.75,
      image: 'img/lemonmint.jpg',
      category: 'drinks',
      rating: 4.9,
      ratingCount: 302,
      calories: 120,
      available: true,
      order: 14
    },
    {
      id: 'mojito',
      name: 'موهيتو',
      description: 'نعناع، ليمون وسفن أب',
      price: 0.9,
      image: 'img/mojito.jpg',
      category: 'drinks',
      rating: 4.7,
      ratingCount: 176,
      calories: 140,
      available: true,
      order: 15
    },
    {
      id: 'lemonade',
      name: 'ليموناضة',
      description: 'ليموناضة مثلجة على الطريقة الكويتية',
      price: 1.0,
      image: 'img/lemonade.jpg',
      category: 'drinks',
      rating: 4.6,
      ratingCount: 129,
      calories: 160,
      available: true,
      order: 16
    }
  ],

  branches: [
    {
      id: 'salmiya',
      name: 'فرع السالمية',
      area: 'السالمية',
      address: 'شارع سالم المبارك، مقابل مجمع السلام',
      phone: '+965 2200 4477',
      hours: 'يومياً من 11:00 ص إلى 1:00 ص',
      deliveryMinutes: 25,
      mapsUrl: 'https://maps.google.com/?q=Salmiya+Kuwait'
    },
    {
      id: 'jabriya',
      name: 'فرع الجابرية',
      area: 'الجابرية',
      address: 'قطعة 8، شارع 2، بجانب جمعية الجابرية',
      phone: '+965 2200 4488',
      hours: 'يومياً من 11:00 ص إلى 12:30 ص',
      deliveryMinutes: 30,
      mapsUrl: 'https://maps.google.com/?q=Jabriya+Kuwait'
    },
    {
      id: 'hawally',
      name: 'فرع حولي',
      area: 'حولي',
      address: 'شارع ابن خلدون، مقابل مجمع الحمرا',
      phone: '+965 2200 4499',
      hours: 'يومياً من 12:00 م إلى 2:00 ص',
      deliveryMinutes: 20,
      mapsUrl: 'https://maps.google.com/?q=Hawally+Kuwait'
    }
  ],

  reviews: [
    {
      id: 'rev-1',
      name: 'يعقوب العلي',
      area: 'السالمية',
      avatar: 'img/man1.jpg',
      rating: 5,
      text: 'أفضل شاورما جربتها في الكويت، الخبز طازج والصوص يفرق.',
      approved: true,
      order: 1
    },
    {
      id: 'rev-2',
      name: 'دانة الفهد',
      area: 'الجابرية',
      avatar: 'img/woman1.jpg',
      rating: 5,
      text: 'طلبت بوكس الغداء للدوام، وصل بسرعة والبطاطا كانت مقرمشة.',
      approved: true,
      order: 2
    },
    {
      id: 'rev-3',
      name: 'عبدالله الرشيد',
      area: 'حولي',
      avatar: 'img/man2.jpg',
      rating: 5,
      text: 'الستيك بالجبن صار طلبي الثابت كل خميس. السعر معقول والكمية كبيرة.',
      approved: true,
      order: 3
    },
    {
      id: 'rev-4',
      name: 'نورة السبيعي',
      area: 'السالمية',
      avatar: 'img/woman1.jpg',
      rating: 4,
      text: 'التوست حلوم لذيذ، بس أتمنى يزيدون كمية الصوص.',
      approved: false,
      order: 4
    }
  ],

  users: [
    {
      id: 'user-admin',
      name: 'مشرف سندويج',
      email: 'admin@sandweej.com',
      phone: '+965 2200 4477',
      password: 'Admin@2026',
      role: 'admin'
    },
    {
      id: 'user-demo',
      name: 'عمر',
      email: 'demo@sandweej.com',
      phone: '+965 9001 2233',
      password: 'Demo@2026',
      role: 'customer'
    }
  ],

  orders: [
    {
      id: 'order-seed-1',
      orderNumber: 'SJ-261218-1042',
      userEmail: 'demo@sandweej.com',
      customer: {
        name: 'عمر العبدالعزيز',
        phone: '+965 9001 2233',
        area: 'السالمية',
        address: 'شارع سالم المبارك، بناية 12، الدور 3',
        notes: 'بدون بصل'
      },
      items: [
        { product: 'beef-shawarma', name: 'شاورما لحم', price: 3.25, qty: 2 },
        { product: 'crispy-fries', name: 'بطاطا مقرمشة', price: 1.0, qty: 1 }
      ],
      subtotal: 7.5,
      deliveryFee: 0.5,
      total: 8.0,
      paymentMethod: 'cash',
      status: 'delivering',
      createdAt: '2026-12-18T12:10:00.000Z'
    },
    {
      id: 'order-seed-2',
      orderNumber: 'SJ-261218-1058',
      userEmail: null,
      customer: {
        name: 'شهد الأنصاري',
        phone: '+965 9887 6543',
        area: 'الجابرية',
        address: 'قطعة 8، شارع 2، بناية 4',
        notes: ''
      },
      items: [
        { product: 'lunch-box', name: 'بوكس الغداء', price: 5.9, qty: 2 },
        { product: 'lemon-mint', name: 'ليمون بالنعناع', price: 0.75, qty: 2 }
      ],
      subtotal: 13.3,
      deliveryFee: 0,
      total: 13.3,
      paymentMethod: 'card',
      status: 'new',
      createdAt: '2026-12-18T12:58:00.000Z'
    }
  ],

  messages: [
    {
      id: 'msg-seed-1',
      name: 'فهد المطيري',
      phone: '+965 9555 1234',
      subject: 'طلب عرض للشركات',
      body: 'السلام عليكم، نحتاج عرض أسعار لـ 40 وجبة أسبوعياً لمكتبنا في السالمية.',
      read: false,
      createdAt: '2026-12-18T09:30:00.000Z'
    }
  ]
};

if (typeof window !== 'undefined') window.SANDWEEJ_SEED = SANDWEEJ_SEED;
if (typeof module !== 'undefined' && module.exports) module.exports = SANDWEEJ_SEED;
