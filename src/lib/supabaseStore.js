import { createClient } from '@supabase/supabase-js'

export const WG_SUPABASE_URL = 'https://pvamvqzpyeimrypwiepn.supabase.co'
export const WG_SUPABASE_KEY = 'sb_publishable_dTe9IXfud8n_um0KrMHgjA_Ni-rnkKd'

export const supabase = createClient(WG_SUPABASE_URL, WG_SUPABASE_KEY)

export const STORE_KEYS = {
  PRODUCTS: 'wg_shop_products_v1',
  ORDERS: 'wg_shop_orders_v1',
  USERS: 'wg_shop_users_v1',
  VOUCHERS: 'wg_shop_vouchers_v1',
  SETTINGS: 'wg_shop_settings_v1',
  HOMEPAGE: 'wg_shop_homepage_v1',
  PI_PRINTER: 'wg_shop_pi_printer_url_v1',
}

export const WG_STORE_KEY = STORE_KEYS.PRODUCTS

export const CATEGORIES = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'dress', label: 'เดรส' },
  { id: 'top', label: 'เสื้อแฟชั่น' },
  { id: 'blazer', label: 'เบลเซอร์' },
  { id: 'trousers', label: 'กางเกง/กระโปรง' },
  { id: 'set', label: 'เซ็ต 2 ชิ้น' },
  { id: 'bag', label: 'แอคเซสซอรี่' },
]

export const DEFAULT_STORE_SETTINGS = {
  storeName: 'Whatever Glitters',
  tagline: 'Atelier Bangkok — Official Luxury Fashion Store',
  promptPayId: '0812345678',
  bankName: 'ธนาคารกสิกรไทย (KBank)',
  bankAccount: '123-4-56789-0',
  bankHolder: 'บจก. วอทเอเวอร์ กลิตเตอร์ส',
  freeShipMin: 990,
  standardShip: 45,
  expressShip: 75,
  lineUrl: 'https://line.me/ti/p/@whateverglitters',
  lowStockAlert: 5,
}

export const PROMO_THEMES = {
  gold: {
    label: 'ทองแชมเปญ',
    topBg: 'bg-gradient-to-b from-[#FBF4E2] to-[#F3E5BE]',
    bottomBg: 'bg-gradient-to-br from-[#8F6422] via-[#B88A3E] to-[#634312]',
    accentText: 'text-[#6E4911]',
    swatch: '#B88A3E',
  },
  silver: {
    label: 'เงินแพลตตินัม',
    topBg: 'bg-gradient-to-b from-[#F4F5F8] to-[#E4E7EE]',
    bottomBg: 'bg-gradient-to-br from-[#525866] via-[#3A3F4B] to-[#23262E]',
    accentText: 'text-[#323741]',
    swatch: '#525866',
  },
  rose: {
    label: 'โรสโกลด์เบอร์รี',
    topBg: 'bg-gradient-to-b from-[#FAF0F3] to-[#F1DCE3]',
    bottomBg: 'bg-gradient-to-br from-[#7B284C] via-[#5C1A38] to-[#3B0E23]',
    accentText: 'text-[#6D2142]',
    swatch: '#7B284C',
  },
  obsidian: {
    label: 'ดำชาร์โคลทอง',
    topBg: 'bg-gradient-to-b from-[#F5F2EC] to-[#E7DFD2]',
    bottomBg: 'bg-gradient-to-br from-[#2B251E] via-[#1E1B18] to-[#0F0D0B]',
    accentText: 'text-[#3A2E1E]',
    swatch: '#1E1B18',
  },
}

export const DEFAULT_HOMEPAGE_CONFIG = {
  sectionOrder: ['hero', 'categories', 'recommended', 'promos', 'catalog', 'banner'],
  sections: {
    hero: {
      visible: true,
      badge: 'Gold & Silver Glitter Edition · {count} แบบพร้อมส่ง',
      titleLine1: 'เปล่งประกายทุกค่ำคืน',
      titleLine2: 'ส่งตรงความวิ้งวับถึงหน้าบ้าน',
      subtitle:
        'รวมแฟชั่นชุดเดรสปักเลื่อม เสื้อกลิตเตอร์ และแอคเซสซอรี่สีทอง-เงินสุดหรู คัดสรรพร้อมส่งจากคลัง Whatever Glitters',
      primaryBtnText: 'ช้อปเลยตอนนี้',
      secondaryBtnText: 'ดูโปรโมชันวันนี้',
      featuredSlots: [
        { id: 'slot-1', productId: '', customImageUrl: '', badgeText: 'BEST SELLER', x: 52, y: 8, w: 22, h: 84 },
        { id: 'slot-2', productId: '', customImageUrl: '', badgeText: '', x: 76, y: 8, w: 21, h: 40 },
        { id: 'slot-3', productId: '', customImageUrl: '', badgeText: '', x: 76, y: 52, w: 21, h: 40 },
      ],
    },
    categories: {
      visible: true,
      showSeeAllCard: true,
      seeAllLabel: 'ดูทั้งหมด',
      items: [
        { id: 'cat-dress', categoryId: 'dress', title: 'เดรสออกงาน', subtitle: 'ปักเลื่อม & ราตรี', customImageUrl: '' },
        { id: 'cat-top', categoryId: 'top', title: 'เสื้อแฟชั่น', subtitle: 'กลิตเตอร์ & ครอป', customImageUrl: '' },
        { id: 'cat-bag', categoryId: 'bag', title: 'แอคเซสซอรี่', subtitle: 'ถุงมือ & พรอพวิ้งวับ', customImageUrl: '' },
        { id: 'cat-trousers', categoryId: 'trousers', title: 'กางเกง/กระโปรง', subtitle: 'เมทัลลิก & ลำลอง', customImageUrl: '' },
        { id: 'cat-blazer', categoryId: 'blazer', title: 'เบลเซอร์ & สูท', subtitle: 'คลุมหรูดูแพง', customImageUrl: '' },
      ],
    },
    recommended: {
      visible: true,
      eyebrow: 'Sparkle Picks',
      title: 'สินค้าแนะนำสำหรับคุณ',
      count: 10,
      pinnedProductIds: [],
    },
    promos: {
      visible: true,
      items: [
        {
          id: 'promo-200',
          label: 'ลดเลย',
          bigText: '฿200',
          desc: 'ช้อปครบ ฿1,500 ใช้โค้ด GLITTER200',
          btnText: 'กดรับสิทธิ์',
          theme: 'gold',
          actionType: 'voucher',
          actionValue: 'GLITTER200',
          productId: '',
          customImageUrl: '',
        },
        {
          id: 'promo-ship',
          label: 'ส่งฟรี',
          bigText: 'EMS',
          desc: 'เมื่อช้อปครบ ฿990 ทั่วไทย',
          btnText: 'กดรับสิทธิ์',
          theme: 'silver',
          actionType: 'voucher',
          actionValue: 'VIPFREE',
          productId: '',
          customImageUrl: '',
        },
        {
          id: 'promo-dress',
          label: 'ชุดปักเลื่อม',
          bigText: 'NEW',
          desc: 'คอลเลกชันเดรสออกงานวิ้งวับ',
          btnText: 'ดูคอลเลกชัน',
          theme: 'rose',
          actionType: 'category',
          actionValue: 'dress',
          productId: '',
          customImageUrl: '',
        },
        {
          id: 'promo-acc',
          label: 'แอคเซสซอรี่',
          bigText: 'GLOW',
          desc: 'ถุงมือหนัง เครื่องประดับ & พรอพ',
          btnText: 'ดูคอลเลกชัน',
          theme: 'obsidian',
          actionType: 'category',
          actionValue: 'bag',
          productId: '',
          customImageUrl: '',
        },
      ],
    },
    catalog: {
      visible: true,
      eyebrow: 'Whatever Glitters Collection',
      title: 'คอลเลกชันทั้งหมด',
      pageSize: 25,
    },
    banner: {
      visible: true,
      badge: 'VIP Concierge & Express Delivery',
      titleLine1: 'อยู่บ้านก็ช้อปชุดวิ้งวับได้!',
      titleLine2: 'ให้สไตลิสต์ช่วยเลือกไซส์และแมตช์ลุคให้ฟรี',
      subtitle:
        'สั่งซื้อผ่านหน้าเว็บหรือทักแชทสอบถามได้เลย จัดส่งพร้อมกล่องริบบิ้นซาตินและรับประกันเปลี่ยนไซส์ฟรีภายใน 7 วัน',
      primaryBtnText: 'แชทกับสไตลิสต์ทันที',
      secondaryBtnText: 'แอด LINE Official',
      trustItems: [
        { id: 't-1', icon: 'truck', title: 'ส่งด่วนทั่วไทย', desc: 'ส่งฟรี EMS เมื่อครบ ฿990' },
        { id: 't-2', icon: 'shield', title: 'เปลี่ยนไซส์ฟรี 7 วัน', desc: 'มั่นใจทุกชุด ใส่ไม่พอดีเปลี่ยนได้' },
        { id: 't-3', icon: 'gift', title: 'แพ็กเกจซิกเนเจอร์', desc: 'กล่องริบบิ้นซาตินพร้อมส่งทุกออเดอร์' },
      ],
    },
  },
}

export function mergeHomepageConfig(raw) {
  if (!raw || typeof raw !== 'object') {
    return JSON.parse(JSON.stringify(DEFAULT_HOMEPAGE_CONFIG))
  }
  const def = DEFAULT_HOMEPAGE_CONFIG
  const validIds = new Set(def.sectionOrder)
  const rawOrder = Array.isArray(raw.sectionOrder) ? raw.sectionOrder.filter((id) => validIds.has(id)) : []
  const missing = def.sectionOrder.filter((id) => !rawOrder.includes(id))
  const s = raw.sections || {}

  return {
    sectionOrder: [...rawOrder, ...missing],
    sections: {
      hero: {
        ...def.sections.hero,
        ...(s.hero || {}),
        featuredSlots:
          Array.isArray(s.hero?.featuredSlots) && s.hero.featuredSlots.length > 0
            ? s.hero.featuredSlots
            : def.sections.hero.featuredSlots.map((x) => ({ ...x })),
      },
      categories: {
        ...def.sections.categories,
        ...(s.categories || {}),
        items: Array.isArray(s.categories?.items)
          ? s.categories.items
          : def.sections.categories.items.map((x) => ({ ...x })),
      },
      recommended: {
        ...def.sections.recommended,
        ...(s.recommended || {}),
        pinnedProductIds: Array.isArray(s.recommended?.pinnedProductIds) ? s.recommended.pinnedProductIds : [],
      },
      promos: {
        ...def.sections.promos,
        ...(s.promos || {}),
        items: Array.isArray(s.promos?.items)
          ? s.promos.items
          : def.sections.promos.items.map((x) => ({ ...x })),
      },
      catalog: {
        ...def.sections.catalog,
        ...(s.catalog || {}),
      },
      banner: {
        ...def.sections.banner,
        ...(s.banner || {}),
        trustItems: Array.isArray(s.banner?.trustItems)
          ? s.banner.trustItems
          : def.sections.banner.trustItems.map((x) => ({ ...x })),
      },
    },
  }
}

const CAT_MAP = {
  dress: { id: 'dress', label: 'เดรส' },
  top: { id: 'top', label: 'เสื้อแฟชั่น' },
  outerwear: { id: 'blazer', label: 'เบลเซอร์' },
  blazer: { id: 'blazer', label: 'เบลเซอร์' },
  bottom: { id: 'trousers', label: 'กางเกง/กระโปรง' },
  trousers: { id: 'trousers', label: 'กางเกง/กระโปรง' },
  set: { id: 'set', label: 'เซ็ต 2 ชิ้น' },
  accessory: { id: 'bag', label: 'แอคเซสซอรี่' },
  bag: { id: 'bag', label: 'แอคเซสซอรี่' },
}

export function formatTHB(n) {
  return `฿${Number(n || 0).toLocaleString('th-TH')}`
}

export function detectCategoryByName(name = '') {
  const t = String(name || '').toLowerCase()
  if (/เดรส|ชุดราตรี|ชุดออกงาน|ชุดแกสบี้|dress|gown/.test(t)) return 'dress'
  if (/เซ็ต|เซต|ชุดคู่|2\s*ชิ้น|set/.test(t)) return 'set'
  if (/เบลเซอร์|เสื้อคลุม|แจ็คเก็ต|สูท|คาร์ดิแกน|blazer|jacket|coat/.test(t)) return 'blazer'
  if (/กางเกง|กระโปรง|pants|trouser|skirt|jeans|shorts/.test(t)) return 'trousers'
  if (/กระเป๋า|แว่น|ถุงมือ|สร้อย|ต่างหู|หมวก|เข็มขัด|กิ๊บ|พรอพ|เครื่องประดับ|bag|glasses|gloves|hat|belt/.test(t)) return 'bag'
  if (/เสื้อ|ครอป|เชิ้ต|สายเดี่ยว|เกาะอก|top|shirt|blouse|tee/.test(t)) return 'top'
  return 'dress'
}

export function cleanShopeeTitle(raw = '') {
  return String(raw || '')
    .replace(/\(สินค้าในไทย[^)]*\)/gi, '')
    .replace(/\[[^\]]*พร้อมส่ง[^\]]*\]/gi, '')
    .replace(/พร้อมส่ง\s*🇹🇭|สินค้าพร้อมส่ง|ส่งไวในไทย|ส่งจากไทย/gi, '')
    .replace(/[🔥✨⚡💥🎉⭐️🌟💯🇹🇭]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export const DEFAULT_SHIPPING_OPTIONS = [
  { id: 'standard', group: 'Standard', name: 'Standard Delivery - ส่งธรรมดาในประเทศ', fee: 29, enabled: true },
  { id: 'instant', group: 'Instant', name: 'Instant Delivery - ส่งทันที (แพ็ก 30 นาที)', fee: 30, enabled: true },
  { id: 'express', group: 'Express', name: 'Express Delivery - ส่งด่วน', fee: 29, enabled: false },
]

export const DEFAULT_SPEC_TEMPLATES = [
  'แบรนด์',
  'วัสดุ',
  'เพศ',
  'ประเทศต้นกำเนิดสินค้า',
  'ลวดลาย',
  'ประเภทของหนัง',
  'ความยาว',
  'Custom Product',
  'Model',
]

export function normalizeProduct(raw, idx = 0) {
  const mapped = CAT_MAP[raw?.category] || { id: 'dress', label: 'เดรส' }
  const images =
    Array.isArray(raw?.images) && raw.images.length
      ? raw.images.filter(Boolean)
      : raw?.imageUrl || raw?.image
      ? [raw.imageUrl || raw.image]
      : []
  const coverImage = raw?.coverImage || images[0] || ''
  const price = Math.max(0, Math.round(Number(raw?.price) || 0))
  const orig = Math.round(Number(raw?.originalPrice) || 0)
  const costPrice = Math.max(0, Math.round(Number(raw?.costPrice ?? price) || 0))
  const models = Array.isArray(raw?.models)
    ? raw.models.map((m) => ({
        name: String(m?.name || 'มาตรฐาน'),
        imageUrl: m?.imageUrl || m?.image_url || '',
        originalPrice: Math.max(0, Math.round(Number(m?.originalPrice ?? orig ?? 0) || 0)),
        price: Math.max(0, Math.round(Number(m?.price ?? price) || 0)),
        costPrice: Math.max(0, Math.round(Number(m?.costPrice ?? costPrice) || 0)),
        stock: Math.max(0, parseInt(m?.stock ?? 0, 10) || 0),
        sku: String(m?.sku || '').trim(),
        gtin: String(m?.gtin || '').trim(),
      }))
    : []
  const sizes = models.length
    ? models.map((m) => m.name).filter(Boolean)
    : Array.isArray(raw?.sizes) && raw.sizes.length
    ? raw.sizes
    : ['Freesize']

  const parcel = raw?.parcelDimensions || {}
  const shippingOptions =
    Array.isArray(raw?.shippingOptions) && raw.shippingOptions.length
      ? raw.shippingOptions
      : DEFAULT_SHIPPING_OPTIONS.map((o) => ({ ...o }))

  return {
    id: String(raw?.id || raw?.sku || `sp-${idx}`),
    sku: String(raw?.sku || raw?.id || ''),
    itemid: String(raw?.itemid || ''),
    name: String(raw?.name || 'สินค้าไม่มีชื่อ'),
    category: mapped.id,
    categoryLabel: mapped.label,
    categoryPath: String(raw?.categoryPath || '').trim(),
    price,
    originalPrice: orig > price ? orig : null,
    costPrice,
    stock: Math.max(0, parseInt(raw?.stock ?? 10, 10) || 0),
    sold: Math.max(0, parseInt(raw?.sold ?? 0, 10) || 0),
    tag: raw?.sold > 0 ? `ขายแล้ว ${Number(raw.sold).toLocaleString('th-TH')}` : 'พร้อมส่ง',
    image: coverImage,
    imageUrl: coverImage,
    coverImage,
    imageRatio: raw?.imageRatio === '3:4' ? '3:4' : '1:1',
    images,
    videoUrl: String(raw?.videoUrl || '').trim(),
    variationName: String(raw?.variationName || 'สี').trim(),
    models,
    sizes,
    specifications: Array.isArray(raw?.specifications) ? raw.specifications : [],
    sizeChartUrl: String(raw?.sizeChartUrl || '').trim(),
    minOrderQty: Math.max(1, parseInt(raw?.minOrderQty ?? 1, 10) || 1),
    maxOrderQty: raw?.maxOrderQty ? Math.max(1, parseInt(raw.maxOrderQty, 10) || 0) : null,
    wholesaleTiers: Array.isArray(raw?.wholesaleTiers) ? raw.wholesaleTiers : [],
    weightKg: raw?.weightKg !== undefined && raw?.weightKg !== '' ? Number(raw.weightKg) || 0 : 0.2,
    parcelDimensions: {
      width: Number(parcel.width) || 0,
      length: Number(parcel.length) || 0,
      height: Number(parcel.height) || 0,
    },
    shippingOptions,
    rackLocation: String(raw?.rackLocation || '').trim(),
    rackNote: String(raw?.rackNote || '').trim(),
    description: String(raw?.description || '').trim() || 'สินค้าพร้อมส่งจากคลัง Whatever Glitters',
    careInstructions: String(raw?.careInstructions || '').trim(),
    sourceUrl: raw?.sourceUrl || '',
    source: raw?.source || 'manual',
    updatedAt: raw?.updatedAt || new Date().toISOString(),
  }
}

export async function fetchSettingValue(key, fallback = []) {
  const res = await fetch(
    `${WG_SUPABASE_URL}/rest/v1/system_settings?select=value&key=eq.${encodeURIComponent(key)}`,
    {
      headers: {
        apikey: WG_SUPABASE_KEY,
        Authorization: `Bearer ${WG_SUPABASE_KEY}`,
      },
    },
  )
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const rows = await res.json()
  const val = rows?.[0]?.value
  return val !== undefined && val !== null ? val : fallback
}

// ดึงเฉพาะ timestamp updated_at (~55 ไบต์) เพื่อเช็กว่ามีออเดอร์ใหม่หรือไม่โดยแทบไม่กิน Egress
export async function fetchSettingUpdatedAt(key) {
  const res = await fetch(
    `${WG_SUPABASE_URL}/rest/v1/system_settings?select=updated_at&key=eq.${encodeURIComponent(key)}`,
    {
      headers: {
        apikey: WG_SUPABASE_KEY,
        Authorization: `Bearer ${WG_SUPABASE_KEY}`,
      },
    },
  )
  if (!res.ok) return null
  const rows = await res.json()
  return rows?.[0]?.updated_at || null
}

export async function saveSettingValue(key, value) {
  const res = await fetch(`${WG_SUPABASE_URL}/rest/v1/system_settings`, {
    method: 'POST',
    headers: {
      apikey: WG_SUPABASE_KEY,
      Authorization: `Bearer ${WG_SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      key,
      value,
      updated_at: new Date().toISOString(),
    }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return true
}

export async function fetchRawCloudProducts() {
  const val = await fetchSettingValue(STORE_KEYS.PRODUCTS, [])
  return Array.isArray(val) ? val : []
}

export async function saveRawCloudProducts(list) {
  return saveSettingValue(STORE_KEYS.PRODUCTS, Array.isArray(list) ? list : [])
}

export function exportProductsToCsv(products) {
  const header = ['SKU', 'ชื่อสินค้า', 'หมวดหมู่', 'ราคาทุน', 'ราคาขาย', 'สต็อก', 'ขายแล้ว', 'จำนวนรูป', 'ตัวเลือก', 'ลิงก์ Shopee']
  const rows = products.map((p) => [
    p.sku || p.id,
    `"${String(p.name || '').replace(/"/g, '""')}"`,
    p.categoryLabel || p.category,
    p.costPrice ?? p.price,
    p.price,
    p.stock,
    p.sold || 0,
    p.images?.length || 0,
    `"${(p.sizes || []).join(', ').replace(/"/g, '""')}"`,
    p.sourceUrl || '',
  ])
  const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `whatever-glitters-products-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
