export const WG_SUPABASE_URL = 'https://pvamvqzpyeimrypwiepn.supabase.co'
export const WG_SUPABASE_KEY = 'sb_publishable_dTe9IXfud8n_um0KrMHgjA_Ni-rnkKd'

export const STORE_KEYS = {
  PRODUCTS: 'wg_shop_products_v1',
  ORDERS: 'wg_shop_orders_v1',
  USERS: 'wg_shop_users_v1',
  VOUCHERS: 'wg_shop_vouchers_v1',
  SETTINGS: 'wg_shop_settings_v1',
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

export function normalizeProduct(raw, idx = 0) {
  const mapped = CAT_MAP[raw?.category] || { id: 'dress', label: 'เดรส' }
  const images =
    Array.isArray(raw?.images) && raw.images.length
      ? raw.images.filter(Boolean)
      : raw?.imageUrl || raw?.image
      ? [raw.imageUrl || raw.image]
      : []
  const price = Math.max(0, Math.round(Number(raw?.price) || 0))
  const orig = Math.round(Number(raw?.originalPrice) || 0)
  const costPrice = Math.max(0, Math.round(Number(raw?.costPrice ?? price) || 0))
  const models = Array.isArray(raw?.models) ? raw.models : []
  const sizes = models.length
    ? models.map((m) => m.name).filter(Boolean)
    : Array.isArray(raw?.sizes) && raw.sizes.length
    ? raw.sizes
    : ['Freesize']

  return {
    id: String(raw?.id || raw?.sku || `sp-${idx}`),
    sku: String(raw?.sku || raw?.id || ''),
    itemid: String(raw?.itemid || ''),
    name: String(raw?.name || 'สินค้าไม่มีชื่อ'),
    category: mapped.id,
    categoryLabel: mapped.label,
    price,
    originalPrice: orig > price ? orig : null,
    costPrice,
    stock: Math.max(0, parseInt(raw?.stock ?? 10, 10) || 0),
    sold: Math.max(0, parseInt(raw?.sold ?? 0, 10) || 0),
    tag: raw?.sold > 0 ? `ขายแล้ว ${Number(raw.sold).toLocaleString('th-TH')}` : 'พร้อมส่ง',
    image: images[0] || '',
    imageUrl: images[0] || '',
    images,
    models,
    sizes,
    specifications: Array.isArray(raw?.specifications) ? raw.specifications : [],
    description: String(raw?.description || '').trim() || 'สินค้าพร้อมส่งจากคลัง Whatever Glitters',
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
