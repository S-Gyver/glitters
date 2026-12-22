import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Gift,
  Heart,
  MessageCircle,
  Package,
  RefreshCw,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react'
import {
  CATEGORIES,
  DEFAULT_STORE_SETTINGS,
  STORE_KEYS,
  fetchRawCloudProducts,
  fetchSettingValue,
  formatTHB,
  normalizeProduct,
  saveRawCloudProducts,
  saveSettingValue,
} from './lib/supabaseStore'
import ProductModal from './components/ProductModal'
import AdminLayout from './components/admin/AdminLayout'

const INITIAL_VOUCHERS = [
  { id: 'v1', code: 'GLITTER200', title: 'ส่วนลด ฿200', desc: 'เมื่อช้อปครบ ฿1,500 ขึ้นไป', discount: 200, minSpend: 1500, claimed: false },
  { id: 'v2', code: 'VIPFREE', title: 'ส่งฟรี EMS ทั่วไทย', desc: 'ไม่มีขั้นต่ำสำหรับสมาชิก VIP', discount: 60, minSpend: 0, claimed: true },
]

export default function App() {
  // เปิดมาเข้าหน้าร้านขายสินค้าเป็นหน้าแรก (รองรับ #admin หรือ ?admin=1 เพื่อเข้าหลังบ้านตรง)
  const [viewMode, setViewMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const h = window.location.hash.toLowerCase()
      const q = new URLSearchParams(window.location.search)
      if (h === '#admin' || q.get('admin') === '1') return 'admin'
    }
    return 'store'
  }) // 'store' | 'admin'

  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [users, setUsers] = useState([])
  const [vouchers, setVouchers] = useState(INITIAL_VOUCHERS)
  const [storeSettings, setStoreSettings] = useState(DEFAULT_STORE_SETTINGS)
  const [loading, setLoading] = useState(true)

  // Storefront UI state
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('featured')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [wishlist, setWishlist] = useState([])
  const [cart, setCart] = useState([])
  const [activeProduct, setActiveProduct] = useState(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [wishOpen, setWishOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [chatMessages, setChatMessages] = useState([
    {
      from: 'bot',
      text: 'สวัสดีค่ะ ยินดีต้อนรับสู่ Whatever Glitters สอบถามไซส์ เนื้อผ้า หรือให้สไตลิสต์ช่วยแนะนำชุดได้เลยนะคะ',
    },
  ])
  const [toast, setToast] = useState('')

  const showToast = useCallback((msg) => {
    setToast(msg)
    clearTimeout(window.__wgToastTimer)
    window.__wgToastTimer = setTimeout(() => setToast(''), 2500)
  }, [])

  const syncAllFromSupabase = useCallback(
    async (notify = false) => {
      setLoading(true)
      try {
        const [prodRes, ordRes, usrRes, vouRes, cfgRes] = await Promise.allSettled([
          fetchRawCloudProducts(),
          fetchSettingValue(STORE_KEYS.ORDERS, []),
          fetchSettingValue(STORE_KEYS.USERS, []),
          fetchSettingValue(STORE_KEYS.VOUCHERS, null),
          fetchSettingValue(STORE_KEYS.SETTINGS, null),
        ])

        if (prodRes.status === 'fulfilled') {
          setProducts(prodRes.value.map((item, idx) => normalizeProduct(item, idx)))
        }
        if (ordRes.status === 'fulfilled' && Array.isArray(ordRes.value)) {
          setOrders(ordRes.value)
        }
        if (usrRes.status === 'fulfilled' && Array.isArray(usrRes.value)) {
          setUsers(usrRes.value)
        }
        if (vouRes.status === 'fulfilled' && Array.isArray(vouRes.value) && vouRes.value.length > 0) {
          setVouchers(vouRes.value)
        }
        if (cfgRes.status === 'fulfilled' && cfgRes.value && typeof cfgRes.value === 'object') {
          setStoreSettings({ ...DEFAULT_STORE_SETTINGS, ...cfgRes.value })
        }

        if (notify) {
          const count = prodRes.status === 'fulfilled' ? prodRes.value.length : products.length
          showToast(`ซิงก์ข้อมูลจาก Supabase เรียบร้อย (สินค้า ${count} รายการ)`)
        }
      } catch (err) {
        if (notify) showToast(`ซิงก์ไม่สำเร็จ: ${err.message}`)
      } finally {
        setLoading(false)
      }
    },
    [showToast, products.length],
  )

  useEffect(() => {
    syncAllFromSupabase(false)
  }, [])

  // ===== Product CRUD (Synced to Supabase) =====
  const handleAddProduct = async (newItem) => {
    try {
      const raw = await fetchRawCloudProducts()
      const next = [newItem, ...raw]
      await saveRawCloudProducts(next)
      setProducts(next.map((item, idx) => normalizeProduct(item, idx)))
      showToast('เพิ่มสินค้าใหม่ขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`เพิ่มสินค้าไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleEditProduct = async (id, patch) => {
    try {
      const raw = await fetchRawCloudProducts()
      const next = raw.map((item) =>
        String(item.id || item.sku) === String(id) ? { ...item, ...patch } : item,
      )
      await saveRawCloudProducts(next)
      setProducts(next.map((item, idx) => normalizeProduct(item, idx)))
      showToast('อัปเดตข้อมูลสินค้าขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`อัปเดตไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleUpdateProductField = async (id, field, val) => {
    try {
      const raw = await fetchRawCloudProducts()
      const target = raw.find((item) => String(item.id || item.sku) === String(id))
      if (!target) return
      target[field] = field === 'category' ? String(val) : Math.max(0, Number(val) || 0)
      target.updatedAt = new Date().toISOString()
      await saveRawCloudProducts(raw)
      setProducts(raw.map((item, idx) => normalizeProduct(item, idx)))
      showToast('บันทึกการเปลี่ยนแปลงขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`บันทึกไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleDeleteProduct = async (id) => {
    if (!confirm('ต้องการลบสินค้านี้ออกจากคลัง Supabase ใช่หรือไม่?')) return
    try {
      const raw = await fetchRawCloudProducts()
      const next = raw.filter((item) => String(item.id || item.sku) !== String(id))
      await saveRawCloudProducts(next)
      setProducts(next.map((item, idx) => normalizeProduct(item, idx)))
      showToast('ลบสินค้าออกจากคลัง Supabase แล้ว')
    } catch (err) {
      showToast(`ลบไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleBulkTransformProducts = async (transformFn, successMsg) => {
    try {
      const raw = await fetchRawCloudProducts()
      const next = transformFn(raw)
      await saveRawCloudProducts(next)
      setProducts(next.map((item, idx) => normalizeProduct(item, idx)))
      showToast(successMsg)
    } catch (err) {
      showToast(`ปรับแต่งไม่สำเร็จ: ${err.message}`)
    }
  }

  // ===== Orders / Users / Vouchers / Settings CRUD =====
  const handleSaveOrders = async (next) => {
    setOrders(next)
    try {
      await saveSettingValue(STORE_KEYS.ORDERS, next)
      showToast('อัปเดตคำสั่งซื้อขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`บันทึกออเดอร์ไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleSaveUsers = async (next) => {
    setUsers(next)
    try {
      await saveSettingValue(STORE_KEYS.USERS, next)
      showToast('บันทึกข้อมูลผู้ใช้ขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`บันทึกผู้ใช้ไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleSaveVouchers = async (next) => {
    setVouchers(next)
    try {
      await saveSettingValue(STORE_KEYS.VOUCHERS, next)
      showToast('บันทึกโค้ดส่วนลดขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`บันทึกโค้ดไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleSaveSettings = async (next) => {
    setStoreSettings(next)
    try {
      await saveSettingValue(STORE_KEYS.SETTINGS, next)
      showToast('บันทึกการตั้งค่าร้านค้าขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`บันทึกตั้งค่าไม่สำเร็จ: ${err.message}`)
    }
  }

  // ===== Storefront Helpers =====
  const filteredProducts = useMemo(() => {
    let list = [...products]
    if (category !== 'all') list = list.filter((p) => p.category === category)
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      list = list.filter(
        (p) => p.name.toLowerCase().includes(q) || p.categoryLabel.toLowerCase().includes(q),
      )
    }
    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price)
    else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price)
    return list
  }, [products, category, searchQuery, sort])

  const toggleWish = (id) => {
    setWishlist((prev) => {
      const exists = prev.includes(id)
      showToast(exists ? 'นำออกจากรายการที่ถูกใจแล้ว' : 'บันทึกไว้ในรายการที่ถูกใจแล้ว')
      return exists ? prev.filter((x) => x !== id) : [...prev, id]
    })
  }

  const addToCart = (id, size = 'Freesize', unitPrice = null) => {
    const prod = products.find((p) => p.id === id)
    if (!prod) return
    const price = unitPrice || prod.price
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.id === id && c.size === size)
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 }
        return next
      }
      return [...prev, { id, size, price, qty: 1 }]
    })
    showToast('เพิ่มสินค้าลงในถุงช้อปปิ้งแล้ว')
  }

  const updateCartQty = (idx, delta) => {
    setCart((prev) => {
      const next = [...prev]
      const nextQty = next[idx].qty + delta
      if (nextQty <= 0) next.splice(idx, 1)
      else next[idx] = { ...next[idx], qty: nextQty }
      return next
    })
  }

  const cartCount = cart.reduce((s, c) => s + c.qty, 0)
  const cartSubtotal = cart.reduce((s, c) => s + c.price * c.qty, 0)
  const claimedDiscount = vouchers.find((v) => v.claimed && cartSubtotal >= (v.minSpend || 0))?.discount || 0
  const cartTotal = Math.max(0, cartSubtotal - claimedDiscount)

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return
    const newOrder = {
      id: `WG-${Date.now().toString().slice(-6)}`,
      customerName: 'ลูกค้าหน้าเว็บ',
      items: cart,
      total: cartTotal,
      status: 'pending',
      tracking: '',
      createdAt: new Date().toISOString(),
    }
    await handleSaveOrders([newOrder, ...orders])
    setCart([])
    setCartOpen(false)
    showToast(`สร้างคำสั่งซื้อ #${newOrder.id} เรียบร้อยแล้ว`)
  }

  // ===== RENDER ADMIN MODE =====
  if (viewMode === 'admin') {
    return (
      <>
        <AdminLayout
          products={products}
          orders={orders}
          users={users}
          vouchers={vouchers}
          storeSettings={storeSettings}
          loading={loading}
          onSyncAll={() => syncAllFromSupabase(true)}
          onAddProduct={handleAddProduct}
          onEditProduct={handleEditProduct}
          onUpdateProductField={handleUpdateProductField}
          onDeleteProduct={handleDeleteProduct}
          onBulkTransformProducts={handleBulkTransformProducts}
          onSaveOrders={handleSaveOrders}
          onSaveUsers={handleSaveUsers}
          onSaveVouchers={handleSaveVouchers}
          onSaveSettings={handleSaveSettings}
          onOpenStorefront={() => setViewMode('store')}
        />
        {toast && (
          <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-sm border border-champagne/50 bg-primary px-5 py-2.5 text-xs font-medium text-on-primary shadow-xl">
            {toast}
          </div>
        )}
      </>
    )
  }

  // ===== RENDER STOREFRONT MODE =====
  const jumpCategory = (cat) => {
    setCategory(cat)
    document.getElementById('lookbookSection')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      {/* Announcement Bar */}
      <div className="border-b border-champagne/30 bg-primary text-on-primary">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-4 py-2 text-center text-xs text-platinum">
          <Sparkles className="h-3.5 w-3.5 text-gold-foil" />
          <p>
            ส่งฟรี EMS ทั่วไทยเมื่อช้อปครบ {formatTHB(storeSettings.freeShipMin)} · เปลี่ยนไซส์ฟรีภายใน 7 วัน · {storeSettings.storeName}
          </p>
          <Sparkles className="hidden h-3.5 w-3.5 text-gold-foil sm:inline" />
        </div>
      </div>

      {/* Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 lg:px-6">
          <nav className="hidden items-center gap-6 lg:flex">
            {[
              { id: 'all', label: 'New In' },
              { id: 'dress', label: 'Dresses' },
              { id: 'top', label: 'Tops' },
              { id: 'blazer', label: 'Blazers' },
              { id: 'bag', label: 'Accessories' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpCategory(item.id)}
                className="cursor-pointer text-sm font-medium text-on-surface transition-colors hover:text-secondary"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-outline-variant text-on-surface lg:hidden"
            aria-label="ค้นหาสินค้า"
          >
            <Search className="h-4 w-4" />
          </button>

          <a href="#top" className="flex items-center gap-2.5">
            <div className="glitter-shimmer relative flex h-9 w-9 items-center justify-center rounded-sm border border-champagne bg-primary text-gold-foil">
              <span className="font-display text-base">W</span>
            </div>
            <div className="flex flex-col">
              <span className="font-display text-xl leading-none tracking-tight text-on-surface">
                {storeSettings.storeName}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest text-secondary">
                Atelier Bangkok
              </span>
            </div>
          </a>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="hidden h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary lg:inline-flex"
              aria-label="ค้นหาสินค้า"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode('admin')}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-champagne bg-primary px-3.5 text-xs font-semibold text-gold-foil hover:bg-primary-container"
              title="เข้าสู่หน้าหลังบ้าน Admin"
            >
              <Settings className="h-4 w-4" />
              <span className="hidden md:inline">Admin</span>
            </button>

            <button
              type="button"
              onClick={() => setWishOpen(true)}
              className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary"
              aria-label="รายการที่ถูกใจ"
            >
              <Heart className="h-4 w-4" />
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-outline-variant bg-surface-container px-1 font-mono text-[10px] font-semibold">
                {wishlist.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-sm bg-primary px-4 py-2 text-sm font-medium text-on-primary transition-colors hover:bg-primary-container"
            >
              <ShoppingBag className="h-4 w-4 text-gold-foil" />
              <span className="hidden sm:inline">ถุงช้อปปิ้ง</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-champagne px-1 font-mono text-[11px] font-semibold text-on-champagne">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="border-t border-outline-variant bg-surface-container-low">
            <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3">
              <div className="relative flex flex-1 items-center">
                <Search className="absolute left-3 h-4 w-4 text-on-surface-variant" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาชื่อรุ่น หรือหมวดหมู่..."
                  className="w-full rounded-sm border border-outline-variant bg-surface-container-lowest py-2 pl-9 pr-3 text-sm text-on-surface outline-none focus:border-primary"
                />
              </div>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-outline-variant text-on-surface"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Storefront */}
      <main id="top" className="flex flex-1 flex-col">
        <section className="relative flex min-h-[440px] items-center overflow-hidden border-b border-champagne/40 bg-primary">
          <div className="absolute inset-0 bg-gradient-to-br from-[#1E1B18] via-[#2c251d] to-[#12100e]" aria-hidden="true" />
          <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-14 lg:px-6">
            <div className="flex max-w-xl flex-col items-start gap-4">
              <span className="metallic-silver-foil inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5 text-secondary" />
                Silver &amp; Gold Couture 2026
              </span>
              <h1 className="font-display text-4xl font-semibold leading-tight text-on-primary lg:text-5xl">
                Midnight Champagne Collection
              </h1>
              <p className="text-sm leading-relaxed text-platinum">
                เสน่ห์แห่งผ้าซาตินปักเลื่อมเงิน-ทองและแฟชั่นคัดสรร ตัดเย็บประณีตในทุกฝีเข็ม เพื่อค่ำคืนที่เปล่งประกายที่สุดของคุณ
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => document.getElementById('lookbookSection')?.scrollIntoView({ behavior: 'smooth' })}
                  className="metallic-gold-foil glitter-shimmer inline-flex cursor-pointer items-center gap-2 rounded-sm px-7 py-3 text-sm font-semibold"
                >
                  สำรวจคอลเลกชัน
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => document.getElementById('lookbookSection')?.scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-platinum/50 bg-primary/75 px-6 py-3 text-sm font-medium text-on-primary backdrop-blur-xs hover:bg-primary"
                >
                  <Package className="h-4 w-4 text-gold-foil" />
                  สินค้าพร้อมส่งทั้งหมด ({products.length})
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-outline-variant bg-surface-container-low">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 md:grid-cols-3 lg:px-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
              <div>
                <h2 className="text-sm font-semibold text-on-surface">คัดสรรระดับอาเตอลิเยร์</h2>
                <p className="text-xs text-on-surface-variant">อัปเดตสินค้าและสต็อกตรงจากคลัง Supabase เรียลไทม์</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
              <div>
                <h2 className="text-sm font-semibold text-on-surface">เปลี่ยนไซส์ฟรีใน 7 วัน</h2>
                <p className="text-xs text-on-surface-variant">มั่นใจทุกการสวมใส่ พร้อมบริการส่งเปลี่ยนไซส์ถึงหน้าบ้าน</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Gift className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
              <div>
                <h2 className="text-sm font-semibold text-on-surface">บรรจุภัณฑ์ซิกเนเจอร์</h2>
                <p className="text-xs text-on-surface-variant">จัดส่งพร้อมกล่องริบบิ้นซาตินและถุงผ้ากันฝุ่นทุกคำสั่งซื้อ</p>
              </div>
            </div>
          </div>
        </section>

        <section id="lookbookSection" className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-12 lg:px-6">
          <div className="flex flex-col justify-between gap-4 border-b border-outline-variant pb-4 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-secondary">The Midnight Edit</span>
              <h2 className="font-headline text-2xl font-semibold text-on-surface">คอลเลกชันคัดสรรประจำฤดูกาล</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      category === c.id
                        ? 'bg-primary text-on-primary'
                        : 'border border-outline-variant bg-surface-container-low text-on-surface hover:border-primary'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-xs text-on-surface outline-none focus:border-primary"
              >
                <option value="featured">แนะนำจากสไตลิสต์</option>
                <option value="price-asc">ราคา: ต่ำ–สูง</option>
                <option value="price-desc">ราคา: สูง–ต่ำ</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-sm text-on-surface-variant">กำลังโหลดสินค้าจากคลัง Supabase...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-sm border border-outline-variant bg-surface-container-low px-6 py-14 text-center">
              <p className="text-base font-semibold text-on-surface">ยังไม่มีสินค้าในหมวดนี้</p>
              <button
                type="button"
                onClick={() => syncAllFromSupabase(true)}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-primary px-5 py-2 text-xs font-semibold text-on-primary"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                ดึงสินค้าล่าสุดจาก Supabase
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((p) => {
                const wished = wishlist.includes(p.id)
                return (
                  <article key={p.id} className="group flex flex-col gap-2">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-sm border border-outline-variant bg-surface-container-low">
                      {p.image ? (
                        <img
                          src={p.image}
                          alt={p.name}
                          onClick={() => setActiveProduct(p)}
                          className="h-full w-full cursor-pointer object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div
                          onClick={() => setActiveProduct(p)}
                          className="flex h-full cursor-pointer items-center justify-center text-xs text-on-surface-variant"
                        >
                          ไม่มีรูปภาพ
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleWish(p.id)}
                        className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest/90 hover:border-primary"
                        aria-label="ถูกใจ"
                      >
                        <Heart className={`h-4 w-4 ${wished ? 'fill-secondary text-secondary' : 'text-on-surface'}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => addToCart(p.id, p.sizes?.[0] || 'Freesize', p.price)}
                        className="absolute bottom-3 left-3 right-3 cursor-pointer rounded-sm bg-primary/95 py-2.5 text-xs font-semibold text-on-primary opacity-0 transition-opacity duration-150 hover:bg-primary group-hover:opacity-100"
                      >
                        เพิ่มลงถุงช้อปปิ้งอย่างรวดเร็ว
                      </button>
                    </div>
                    <div className="flex flex-col gap-1 pt-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold uppercase tracking-wider text-secondary">{p.categoryLabel}</span>
                        <span className="text-on-surface-variant">{p.tag}</span>
                      </div>
                      <h3
                        onClick={() => setActiveProduct(p)}
                        className="line-clamp-2 cursor-pointer text-sm font-medium text-on-surface transition-colors hover:text-secondary"
                      >
                        {p.name}
                      </h3>
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-sm font-semibold text-on-surface tabular-nums">
                          {formatTHB(p.price)}
                        </span>
                        {p.originalPrice && (
                          <span className="font-mono text-xs text-on-surface-variant line-through tabular-nums">
                            {formatTHB(p.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="mt-auto border-t border-champagne/30 bg-primary py-8 text-center text-xs text-platinum">
        © 2026 {storeSettings.storeName} · React + Supabase Edition
      </footer>

      <ProductModal
        product={activeProduct}
        onAddToCart={addToCart}
        onClose={() => setActiveProduct(null)}
      />

      {/* Cart Drawer */}
      {cartOpen && (
        <div onClick={() => setCartOpen(false)} className="fixed inset-0 z-50 flex justify-end bg-primary/60 backdrop-blur-xs">
          <div onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-md flex-col bg-surface-container-lowest shadow-2xl">
            <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
              <h2 className="font-headline text-base font-semibold">ถุงช้อปปิ้ง ({cartCount})</h2>
              <button type="button" onClick={() => setCartOpen(false)} className="cursor-pointer rounded-full border border-outline-variant p-1.5">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <p className="py-10 text-center text-sm text-on-surface-variant">ยังไม่มีสินค้าในถุงช้อปปิ้ง</p>
              ) : (
                cart.map((item, idx) => {
                  const p = products.find((x) => x.id === item.id)
                  if (!p) return null
                  return (
                    <div key={`${item.id}-${item.size}`} className="flex gap-3 border-b border-outline-variant pb-4">
                      <img src={p.image} alt={p.name} className="h-24 w-20 shrink-0 rounded-sm border border-outline-variant object-cover" />
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <h4 className="line-clamp-2 text-sm font-medium text-on-surface">{p.name}</h4>
                          <span className="text-xs text-on-surface-variant">ตัวเลือก: {item.size}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-sm font-semibold">{formatTHB(item.price * item.qty)}</span>
                          <div className="flex items-center rounded-sm border border-outline-variant">
                            <button type="button" onClick={() => updateCartQty(idx, -1)} className="cursor-pointer px-2 py-0.5">-</button>
                            <span className="px-2.5 font-mono text-xs">{item.qty}</span>
                            <button type="button" onClick={() => updateCartQty(idx, 1)} className="cursor-pointer px-2 py-0.5">+</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
            {cart.length > 0 && (
              <div className="space-y-3 border-t border-outline-variant p-5">
                <div className="flex justify-between text-base font-semibold text-on-surface">
                  <span>ยอดสุทธิ</span>
                  <span className="font-mono">{formatTHB(cartTotal)}</span>
                </div>
                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  className="metallic-gold-foil glitter-shimmer w-full cursor-pointer rounded-sm py-3 text-sm font-semibold"
                >
                  ดำเนินการสั่งซื้อ
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Wishlist Drawer */}
      {wishOpen && (
        <div onClick={() => setWishOpen(false)} className="fixed inset-0 z-50 flex justify-end bg-primary/60 backdrop-blur-xs">
          <div onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-md flex-col bg-surface-container-lowest shadow-2xl">
            <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
              <h2 className="font-headline text-base font-semibold">รายการที่ถูกใจ ({wishlist.length})</h2>
              <button type="button" onClick={() => setWishOpen(false)} className="cursor-pointer rounded-full border border-outline-variant p-1.5">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {wishlist.length === 0 ? (
                <p className="py-10 text-center text-sm text-on-surface-variant">ยังไม่มีรายการที่ถูกใจ</p>
              ) : (
                wishlist.map((id) => {
                  const p = products.find((x) => x.id === id)
                  if (!p) return null
                  return (
                    <div key={id} className="flex gap-3 border-b border-outline-variant pb-4">
                      <img src={p.image} alt={p.name} className="h-24 w-20 shrink-0 rounded-sm border border-outline-variant object-cover" />
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <h4 className="line-clamp-2 text-sm font-medium">{p.name}</h4>
                          <span className="font-mono text-sm font-semibold">{formatTHB(p.price)}</span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => addToCart(p.id, p.sizes?.[0] || 'Freesize', p.price)}
                            className="cursor-pointer rounded-sm bg-primary px-3 py-1.5 text-xs font-medium text-on-primary"
                          >
                            เพิ่มลงถุง
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWish(p.id)}
                            className="cursor-pointer rounded-sm border border-outline-variant px-3 py-1.5 text-xs text-on-surface-variant"
                          >
                            ลบ
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Chat */}
      <button
        type="button"
        onClick={() => setChatOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-40 inline-flex cursor-pointer items-center gap-2 rounded-full border border-champagne/60 bg-primary px-4 py-2.5 text-xs font-semibold text-on-primary shadow-xl hover:bg-primary-container"
      >
        <MessageCircle className="h-4 w-4 text-gold-foil" />
        แชทกับสไตลิสต์
      </button>

      {chatOpen && (
        <div className="fixed bottom-16 right-5 z-40 flex w-80 flex-col overflow-hidden rounded-sm border border-outline-variant bg-surface-container-lowest shadow-2xl">
          <div className="flex items-center justify-between bg-primary px-4 py-3 text-on-primary">
            <span className="font-display text-sm">{storeSettings.storeName}</span>
            <button type="button" onClick={() => setChatOpen(false)} className="cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex h-56 flex-col gap-2 overflow-y-auto p-3 text-xs">
            {chatMessages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-sm p-2.5 ${
                  m.from === 'me'
                    ? 'self-end bg-primary text-on-primary'
                    : 'self-start bg-surface-container-low text-on-surface'
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!chatInput.trim()) return
              setChatMessages((prev) => [...prev, { from: 'me', text: chatInput.trim() }])
              setChatInput('')
            }}
            className="flex gap-1.5 border-t border-outline-variant p-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="พิมพ์ข้อความ..."
              className="flex-1 rounded-sm border border-outline-variant bg-surface-container-low px-2.5 py-1.5 text-xs outline-none focus:border-primary"
            />
            <button type="submit" className="cursor-pointer rounded-sm bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary">
              ส่ง
            </button>
          </form>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-sm border border-champagne/50 bg-primary px-5 py-2.5 text-xs font-medium text-on-primary shadow-xl">
          {toast}
        </div>
      )}
    </div>
  )
}
