'use strict';
/* ==========================================================================
   Whatever Glitters — Catalog Data, Vouchers & Fashion Garment Artwork
   ========================================================================== */

const STORE_CONFIG = {
  NAME: 'Whatever Glitters',
  TAGLINE: 'Official Luxury Fashion Store',
  PROMPTPAY_ID: '0812345678',
  BANK_NAME: 'ธนาคารกสิกรไทย (KBank)',
  BANK_ACC: '123-4-56789-0',
  BANK_HOLDER: 'บจก. วอทเอเวอร์ กลิตเตอร์ส',
  FREE_SHIP_MIN: 990,
  STANDARD_SHIP: 45,
  EXPRESS_SHIP: 75,
  COD_FEE: 20,
  LINE_URL: 'https://line.me/ti/p/@whateverglitters',
};

const CATEGORIES = [
  { id: 'all', name: 'ทั้งหมด', icon: '✨' },
  { id: 'dress', name: 'เดรส & ชุดออกงาน', icon: '👗' },
  { id: 'top', name: 'เสื้อแฟชั่น', icon: '👚' },
  { id: 'bottom', name: 'กางเกง & กระโปรง', icon: '👖' },
  { id: 'outerwear', name: 'เบลเซอร์ & คลุม', icon: '🧥' },
  { id: 'set', name: 'เซ็ตชุดเข้าคู่', icon: '🎀' },
  { id: 'accessory', name: 'แอคเซสซอรี่', icon: '👜' },
];

const DEFAULT_VOUCHERS = [
  {
    code: 'WELCOME50',
    title: 'ลดทันที ฿50 ลูกค้าใหม่',
    desc: 'ขั้นต่ำ ฿390 ใช้ได้ทั้งร้าน',
    type: 'fixed',
    value: 50,
    minSpend: 390,
    badge: '฿50',
  },
  {
    code: 'GLITTER15',
    title: 'ลด 15% สูงสุด ฿300',
    desc: 'ขั้นต่ำ ฿890 เฉพาะ Whatever Glitters',
    type: 'percent',
    value: 15,
    maxDiscount: 300,
    minSpend: 890,
    badge: '15%',
  },
  {
    code: 'FREESHIP',
    title: 'โค้ดส่งฟรี Standard',
    desc: 'ขั้นต่ำ ฿299 ลดค่าจัดส่งทันที ฿45',
    type: 'shipping',
    value: 45,
    minSpend: 299,
    badge: 'ส่งฟรี',
  },
  {
    code: 'VIP200',
    title: 'ส่วนลด VIP ฿200',
    desc: 'เมื่อช้อปครบ ฿1,800 ขึ้นไป',
    type: 'fixed',
    value: 200,
    minSpend: 1800,
    badge: '฿200',
  },
];

const DEFAULT_PRODUCTS = [
  {
    id: 'wg-01',
    name: 'เดรสซาตินคอถ่วง Midnight Champagne Satin Dress',
    category: 'dress',
    shape: 'dress',
    price: 890,
    originalPrice: 1390,
    stock: 24,
    sold: 412,
    rating: 4.9,
    isMall: true,
    isFlashSale: true,
    flashSoldPct: 82,
    createdAt: 1733500000000,
    colors: [
      { name: 'ดำ Midnight', hex: '#1c1b20' },
      { name: 'ทองแชมเปญ', hex: '#d8ba7c' },
      { name: 'แดงไวน์', hex: '#6e1d2a' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    description: 'เดรสผ้าซาตินเกรดพรีเมียมเนื้อนุ่มทิ้งตัวสวย คอถ่วงช่วยขับช่วงไหล่และลำคอ เหมาะสำหรับดินเนอร์ ปาร์ตี้ และงานแต่งงาน มีซับในเต็มตัว ไม่บาง',
    reviews: [
      { user: 'คุณแพรว***', rating: 5, text: 'ผ้าซาตินเงาสวยมากค่ะ ใส่แล้วดูแพงเกินราคา ส่งไวมาก', date: '2 วันที่แล้ว', variant: 'ทองแชมเปญ / M' },
      { user: 'คุณมิ้นท์***', rating: 5, text: 'ทรงเป๊ะมาก เก็บหุ่นดีสุดๆ ค่ะ', date: '5 วันที่แล้ว', variant: 'ดำ Midnight / S' },
    ],
  },
  {
    id: 'wg-02',
    name: 'เบลเซอร์ทวีดกระดุมทอง Chanel-Style Tweed Blazer',
    category: 'outerwear',
    shape: 'blazer',
    price: 1190,
    originalPrice: 1790,
    stock: 18,
    sold: 289,
    rating: 4.9,
    isMall: true,
    isFlashSale: true,
    flashSoldPct: 74,
    createdAt: 1733400000000,
    colors: [
      { name: 'ดำดิ้นทอง', hex: '#201f24' },
      { name: 'ครีมงาช้าง', hex: '#efe8da' },
      { name: 'น้ำตาลโกโก้', hex: '#5a4336' },
    ],
    sizes: ['S', 'M', 'L'],
    description: 'เสื้อคลุมผ้าทวีดทอแทรกดิ้นทองละเอียด แต่งกระดุมโลหะสีทองแชมเปญ บุซับในซาตินทั้งตัว ใส่ทำงานหรือแมตช์กับยีนส์ก็ดูหรู',
    reviews: [
      { user: 'คุณเบลล์***', rating: 5, text: 'ผ้าหนาอยู่ทรงสวยมากค่ะ กระดุมทองไม่ก๊องแก๊งเลย', date: '3 วันที่แล้ว', variant: 'ดำดิ้นทอง / M' },
    ],
  },
  {
    id: 'wg-03',
    name: 'เสื้อครอปผ้าซิลค์เปิดไหล่ Glitters Silk Off-Shoulder',
    category: 'top',
    shape: 'top',
    price: 490,
    originalPrice: 750,
    stock: 42,
    sold: 635,
    rating: 4.8,
    isMall: true,
    isFlashSale: true,
    flashSoldPct: 91,
    createdAt: 1733300000000,
    colors: [
      { name: 'ขาวมุก', hex: '#f5f2eb' },
      { name: 'ดำคลาสสิก', hex: '#1e1d22' },
      { name: 'โรสโกลด์', hex: '#d8a59e' },
    ],
    sizes: ['S', 'M', 'L'],
    description: 'เสื้อครอปผ้าซิลค์ผสมเนื้อลื่นเย็นสบาย แต่งดีเทลจีบช่วงอกช่วยเสริมทรง ใส่คู่กระโปรงเอวสูงหรือกางเกงทรงกระบอกสวยมาก',
    reviews: [
      { user: 'คุณนุ่น***', rating: 5, text: 'สีโรสโกลด์ขับผิวมากค่ะ ใส่สบายไม่ร้อน', date: '1 วันที่แล้ว', variant: 'โรสโกลด์ / S' },
    ],
  },
  {
    id: 'wg-04',
    name: 'กางเกงเอวสูงทรงกระบอกใหญ่ Tailored Wide-Leg Trousers',
    category: 'bottom',
    shape: 'pants',
    price: 590,
    originalPrice: 890,
    stock: 35,
    sold: 520,
    rating: 4.9,
    isMall: true,
    isFlashSale: false,
    flashSoldPct: 0,
    createdAt: 1733200000000,
    colors: [
      { name: 'ดำ Onyx', hex: '#1a1a1f' },
      { name: 'เบจแชมเปญ', hex: '#d9ccb8' },
      { name: 'เทาชาโคล', hex: '#494952' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    description: 'กางเกงขายาวเอวสูงเก็บพุง ตีเกล็ดหน้า 2 จีบช่วยให้ช่วงขาดูเรียวยาว ผ้าเปเป้พรีเมียมไม่ยับง่าย ใส่ได้ทุกวัน',
    reviews: [
      { user: 'คุณฝน***', rating: 5, text: 'ซื้อซ้ำตัวที่ 3 แล้วค่ะ ใส่แล้วสูงขึ้น 5 ซม. เลย', date: '4 วันที่แล้ว', variant: 'เบจแชมเปญ / M' },
    ],
  },
  {
    id: 'wg-05',
    name: 'เซ็ตเสื้อกั๊ก + กระโปรงพลีท Luxury 2-Piece Set',
    category: 'set',
    shape: 'set',
    price: 1090,
    originalPrice: 1590,
    stock: 15,
    sold: 198,
    rating: 5.0,
    isMall: true,
    isFlashSale: true,
    flashSoldPct: 68,
    createdAt: 1733600000000,
    colors: [
      { name: 'ดำ-ทอง', hex: '#1c1b20' },
      { name: 'ครีมลาเต้', hex: '#e2d4be' },
    ],
    sizes: ['S', 'M', 'L'],
    description: 'ชุดเซ็ต 2 ชิ้นสุดคุ้ม เสื้อกั๊กทรงเข้ารูปแต่งกระดุมทอง มาคู่กับกระโปรงทรงเออัดพลีทละเอียด พร้อมซับในกางเกงกันโป๊',
    reviews: [
      { user: 'คุณจอย***', rating: 5, text: 'ได้ครบเซ็ตไม่ต้องคิดเยอะ ใส่ไปคาเฟ่ถ่ายรูปขึ้นมาก', date: 'เมื่อวาน', variant: 'ดำ-ทอง / M' },
    ],
  },
  {
    id: 'wg-06',
    name: 'กระเป๋าสะพายไหล่โซ่ทอง Glitters Mini Chain Bag',
    category: 'accessory',
    shape: 'bag',
    price: 690,
    originalPrice: 1090,
    stock: 29,
    sold: 344,
    rating: 4.8,
    isMall: true,
    isFlashSale: true,
    flashSoldPct: 79,
    createdAt: 1733550000000,
    colors: [
      { name: 'ดำหนังแกะ PU', hex: '#18181c' },
      { name: 'แชมเปญเมทัลลิก', hex: '#d4b46a' },
      { name: 'ขาวครีม', hex: '#f2ece1' },
    ],
    sizes: ['Free Size'],
    description: 'กระเป๋าสะพายไหล่ทรงคลาสสิกแต่งอะไหล่โซ่สีทองด้าน จุของได้ครบทั้งมือถือรุ่น Pro Max ลิปสติก และกระเป๋าสตางค์ใบสั้น',
    reviews: [
      { user: 'คุณออย***', rating: 5, text: 'อะไหล่ทองสวยหรูมากค่ะ น้ำหนักเบา', date: '6 วันที่แล้ว', variant: 'ดำหนังแกะ PU / Free Size' },
    ],
  },
  {
    id: 'wg-07',
    name: 'เดรสสั้นกลิตเตอร์ปาร์ตี้ Starlight Sequin Mini Dress',
    category: 'dress',
    shape: 'dress',
    price: 990,
    originalPrice: 1490,
    stock: 14,
    sold: 176,
    rating: 4.9,
    isMall: true,
    isFlashSale: false,
    flashSoldPct: 0,
    createdAt: 1733580000000,
    colors: [
      { name: 'ทอง Starlight', hex: '#cfb062' },
      { name: 'ดำกลิตเตอร์', hex: '#23222a' },
      { name: 'เงินซิลเวอร์', hex: '#b8bcc4' },
    ],
    sizes: ['S', 'M', 'L'],
    description: 'เดรสสั้นปักเลื่อมละเอียดเล่นไฟสุดๆ บุซับในผ้านุ่มไม่คันผิว เหมาะสำหรับงานปาร์ตี้ วันเกิด หรือเคานต์ดาวน์',
    reviews: [
      { user: 'คุณพลอย***', rating: 5, text: 'เล่นไฟสวยมากค่ะ ซับในนุ่มไม่บาดผิวเลย', date: '3 วันที่แล้ว', variant: 'ทอง Starlight / S' },
    ],
  },
  {
    id: 'wg-08',
    name: 'เสื้อเชิ้ตซาตินแขนยาวเงาหรู Royal Satin Blouse',
    category: 'top',
    shape: 'top',
    price: 550,
    originalPrice: 790,
    stock: 50,
    sold: 480,
    rating: 4.8,
    isMall: true,
    isFlashSale: false,
    flashSoldPct: 0,
    createdAt: 1733100000000,
    colors: [
      { name: 'แชมเปญ', hex: '#e2cba0' },
      { name: 'ดำสนิท', hex: '#1c1b20' },
      { name: 'เขียวมรกต', hex: '#1e4d3b' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    description: 'เชิ้ตซาตินทรงหลวมเล็กน้อย ใส่ทำงานดูโปรเฟสชันนัลหรือปลดกระดุมบนใส่เที่ยวก็เซ็กซี่แบบมีระดับ',
    reviews: [],
  },
  {
    id: 'wg-09',
    name: 'กระโปรงซาตินทรงสอบผ่าข้าง Champagne Midi Skirt',
    category: 'bottom',
    shape: 'skirt',
    price: 520,
    originalPrice: 790,
    stock: 31,
    sold: 267,
    rating: 4.7,
    isMall: true,
    isFlashSale: false,
    flashSoldPct: 0,
    createdAt: 1733000000000,
    colors: [
      { name: 'ทองอ่อน', hex: '#dec592' },
      { name: 'ดำซาติน', hex: '#1b1a1f' },
      { name: 'น้ำตาลม็อคค่า', hex: '#6d5141' },
    ],
    sizes: ['S', 'M', 'L'],
    description: 'กระโปรงยาวทรงหางปลาอ่อนๆ เอวยางยืดซ่อนด้านหลัง ใส่สบายไม่อึดอัด แมตช์กับเสื้อยืดหรือเชิ้ตได้ง่าย',
    reviews: [],
  },
  {
    id: 'wg-10',
    name: 'เสื้อคลุมคาร์ดิแกนไหมพรมขอบทอง Gold-Trim Cardigan',
    category: 'outerwear',
    shape: 'blazer',
    price: 750,
    originalPrice: 1090,
    stock: 22,
    sold: 318,
    rating: 4.9,
    isMall: true,
    isFlashSale: false,
    flashSoldPct: 0,
    createdAt: 1733450000000,
    colors: [
      { name: 'ดำขอบครีม', hex: '#222128' },
      { name: 'ขาวขอบดำ', hex: '#f3efe6' },
    ],
    sizes: ['Free Size'],
    description: 'คาร์ดิแกนไหมพรมทอแน่นนุ่มสบายไม่เป็นขุย แต่งขอบตัดสีและกระดุมทองสไตล์ Old Money',
    reviews: [],
  },
];

/* --------------------------------------------------------------------------
   SVG Fashion Artwork Renderer (Dynamic Color + Studio Shimmer, 100% Offline)
   -------------------------------------------------------------------------- */
function renderGarmentSVG(product, colorHex, variantIndex = 0) {
  const c = colorHex || (product.colors && product.colors[0] ? product.colors[0].hex : '#1c1b20');
  const bgThemes = [
    ['#201d24', '#121116'],
    ['#28221a', '#161418'],
    ['#1d1e26', '#121216'],
  ];
  const [bg1, bg2] = bgThemes[variantIndex % bgThemes.length];
  const uid = `g_${product.id}_${variantIndex}_${Math.random().toString(36).slice(2, 6)}`;
  const shape = product.shape || 'top';

  let silhouette = '';
  if (shape === 'dress') {
    silhouette = `
      <path d="M128 72 Q150 96 172 72 L182 88 L174 134 L208 242 Q150 256 92 242 L126 134 L118 88 Z" fill="${c}" stroke="#e7c873" stroke-width="1.6"/>
      <path d="M126 134 Q150 144 174 134" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>
      <path d="M132 76 L132 58 M168 76 L168 58" stroke="#e7c873" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M136 146 L116 238 M164 146 L184 238" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>
    `;
  } else if (shape === 'blazer') {
    silhouette = `
      <path d="M108 76 L132 66 L150 108 L168 66 L192 76 L216 176 L190 184 L182 128 L184 232 L116 232 L118 128 L110 184 L84 176 Z" fill="${c}" stroke="#e7c873" stroke-width="1.6"/>
      <path d="M132 66 L150 124 L168 66" fill="none" stroke="#e7c873" stroke-width="2"/>
      <circle cx="142" cy="146" r="4" fill="#e7c873"/><circle cx="158" cy="146" r="4" fill="#e7c873"/>
      <circle cx="142" cy="172" r="4" fill="#e7c873"/><circle cx="158" cy="172" r="4" fill="#e7c873"/>
      <rect x="122" y="194" width="20" height="4" rx="2" fill="#e7c873"/>
      <rect x="158" y="194" width="20" height="4" rx="2" fill="#e7c873"/>
    `;
  } else if (shape === 'pants') {
    silhouette = `
      <path d="M114 70 L186 70 L196 244 L158 244 L150 132 L142 244 L104 244 Z" fill="${c}" stroke="#e7c873" stroke-width="1.6"/>
      <line x1="114" y1="84" x2="186" y2="84" stroke="#e7c873" stroke-width="1.5"/>
      <circle cx="150" cy="77" r="3" fill="#e7c873"/>
      <path d="M132 94 L126 238 M168 94 L174 238" stroke="rgba(255,255,255,0.14)" stroke-width="2"/>
    `;
  } else if (shape === 'skirt') {
    silhouette = `
      <path d="M118 82 L182 82 L208 236 Q150 250 92 236 Z" fill="${c}" stroke="#e7c873" stroke-width="1.6"/>
      <line x1="118" y1="95" x2="182" y2="95" stroke="#e7c873" stroke-width="2"/>
      <path d="M138 96 L124 236 M162 96 L176 236" stroke="rgba(255,255,255,0.14)" stroke-width="2"/>
    `;
  } else if (shape === 'set') {
    silhouette = `
      <path d="M122 68 L142 62 L150 86 L158 62 L178 68 L184 136 L116 136 Z" fill="${c}" stroke="#e7c873" stroke-width="1.5"/>
      <circle cx="150" cy="100" r="3.2" fill="#e7c873"/><circle cx="150" cy="118" r="3.2" fill="#e7c873"/>
      <path d="M116 144 L184 144 L204 236 Q150 246 96 236 Z" fill="${c}" stroke="#e7c873" stroke-width="1.5"/>
      <path d="M132 146 L122 236 M150 146 L150 238 M168 146 L178 236" stroke="rgba(231,200,115,0.28)" stroke-width="1.4"/>
    `;
  } else if (shape === 'bag') {
    silhouette = `
      <path d="M122 120 Q150 62 178 120" fill="none" stroke="#e7c873" stroke-width="4" stroke-dasharray="5 3"/>
      <rect x="96" y="118" width="108" height="92" rx="14" fill="${c}" stroke="#e7c873" stroke-width="2"/>
      <path d="M96 140 Q150 170 204 140" fill="none" stroke="#e7c873" stroke-width="2"/>
      <rect x="141" y="148" width="18" height="14" rx="4" fill="#e7c873"/>
    `;
  } else {
    // top / blouse
    silhouette = `
      <path d="M116 74 Q150 96 184 74 L214 114 L190 132 L178 112 L182 214 Q150 222 118 214 L122 112 L110 132 L86 114 Z" fill="${c}" stroke="#e7c873" stroke-width="1.6"/>
      <path d="M132 82 Q150 100 168 82" fill="none" stroke="rgba(255,255,255,0.26)" stroke-width="2"/>
      <circle cx="150" cy="118" r="3" fill="#e7c873"/><circle cx="150" cy="144" r="3" fill="#e7c873"/><circle cx="150" cy="170" r="3" fill="#e7c873"/>
    `;
  }

  return `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${product.name}">
    <defs>
      <radialGradient id="${uid}" cx="50%" cy="38%" r="65%">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </radialGradient>
    </defs>
    <rect width="300" height="300" fill="url(#${uid})"/>
    <circle cx="150" cy="150" r="106" fill="rgba(212,175,55,0.06)" stroke="rgba(212,175,55,0.16)" stroke-width="1"/>
    <g fill="#f0d78c" opacity="0.65">
      <circle cx="54" cy="58" r="1.8"/><circle cx="246" cy="72" r="2.2"/><circle cx="234" cy="236" r="1.6"/><circle cx="64" cy="222" r="2"/>
    </g>
    ${silhouette}
    <text x="150" y="278" text-anchor="middle" fill="rgba(240,215,140,0.55)" font-family="Georgia,serif" font-size="11" letter-spacing="2">WHATEVER GLITTERS</text>
  </svg>`;
}

function getProductVisualHTML(product, colorHex, variantIndex = 0) {
  if (product.imageUrl) {
    return `<img src="${product.imageUrl}" alt="${product.name}">`;
  }
  return renderGarmentSVG(product, colorHex, variantIndex);
}
