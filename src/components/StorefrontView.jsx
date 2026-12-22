import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Gift,
  Heart,
  Menu,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
  Zap,
} from 'lucide-react'
import { CATEGORIES, formatTHB } from '../lib/supabaseStore'

function SparkleStar({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 1.5L14.3 9.7L22.5 12L14.3 14.3L12 22.5L9.7 14.3L1.5 12L9.7 9.7L12 1.5Z" />
    </svg>
  )
}

function ProductCard({ product, wished, cartQty, onToggleWish, onOpen, onAdd, onAdjustQty }) {
  const variantCount = product.models?.length || product.sizes?.length || 1
  const outOfStock = (product.stock ?? 0) <= 0

  return (
    <article className="glitter-product-card group relative flex flex-col justify-between overflow-hidden p-3">
      <div>
        {/* Image area */}
        <div className="relative aspect-square overflow-hidden rounded-[14px] bg-[#F7F6F4]">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              onClick={() => onOpen(product)}
              className="h-full w-full cursor-pointer object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div
              onClick={() => onOpen(product)}
              className="flex h-full cursor-pointer items-center justify-center text-xs text-on-surface-variant"
            >
              ไม่มีรูปภาพ
            </div>
          )}

          {/* Top-left subtle badge */}
          <span
            className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-xs ${
              outOfStock
                ? 'bg-primary/75 text-platinum'
                : 'metallic-silver-foil border border-white/80 text-[#231600] shadow-xs'
            }`}
          >
            {outOfStock ? 'หมดชั่วคราว' : 'พร้อมส่ง'}
          </span>

          {/* Top-right wishlist button */}
          <button
            type="button"
            onClick={() => onToggleWish(product.id)}
            className="absolute right-2 top-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/70 bg-white/90 text-on-surface shadow-xs backdrop-blur-xs transition hover:scale-105 hover:border-champagne"
            aria-label="ถูกใจ"
          >
            <Heart className={`h-3.5 w-3.5 ${wished ? 'fill-[#B88A3E] text-[#B88A3E]' : 'text-[#5A5550]'}`} />
          </button>
        </div>

        {/* Info area (centered like Gromuse) */}
        <div className="mt-3 flex flex-col items-center text-center">
          <h3
            onClick={() => onOpen(product)}
            className="line-clamp-2 min-h-[2.5rem] cursor-pointer text-[13px] font-semibold leading-snug text-[#1E1B18] transition-colors group-hover:text-[#8A652A]"
          >
            {product.name}
          </h3>
          <p className="mt-1 text-[11px] text-[#7D766F]">
            {product.categoryLabel} · {variantCount} ตัวเลือก
          </p>
          <div className="mt-1.5 flex items-baseline justify-center gap-1.5">
            <span className="font-mono text-base font-bold tracking-tight text-[#1E1B18] tabular-nums">
              {formatTHB(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="font-mono text-[11px] text-[#9A948E] line-through tabular-nums">
                {formatTHB(product.originalPrice)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom full-width Gromuse action pill */}
      <div className="mt-3">
        {cartQty > 0 ? (
          <div className="metallic-gold-foil glitter-shimmer flex h-9 w-full items-center justify-between rounded-full px-2 shadow-sm">
            <button
              type="button"
              onClick={() => onAdjustQty(product, -1)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/40 text-[#231600] transition hover:bg-white/75"
              aria-label="ลดจำนวน"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-xs font-bold text-[#231600] tabular-nums">{cartQty}</span>
            <button
              type="button"
              onClick={() => onAdjustQty(product, 1)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/40 text-[#231600] transition hover:bg-white/75"
              aria-label="เพิ่มจำนวน"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onAdd(product)}
            className="flex h-9 w-full cursor-pointer items-center justify-center gap-1 rounded-full border border-[#E6E3DC] bg-[#F4F3F0] text-xs font-semibold text-[#1E1B18] transition-all duration-200 hover:border-[#D4AF6A] hover:bg-gradient-to-r hover:from-[#F7E7B4] hover:via-[#FFF6D6] hover:to-[#E5E7EB]"
            title="เพิ่มลงถุงช้อปปิ้ง"
          >
            <Plus className="h-4 w-4 text-[#8A652A]" />
            <span className="hidden sm:inline">เพิ่มลงถุง</span>
          </button>
        )}
      </div>
    </article>
  )
}

export default function StorefrontView({
  products,
  loading,
  storeSettings,
  wishlist,
  cart,
  onToggleWish,
  onAddToCart,
  onUpdateCartQty,
  onOpenProduct,
  onOpenCart,
  onOpenWish,
  onOpenChat,
  onOpenAdmin,
  onSyncAll,
  onClaimPromo,
}) {
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('featured')
  const [searchQuery, setSearchQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(25)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const cartCount = useMemo(() => cart.reduce((s, c) => s + c.qty, 0), [cart])

  const getProductCartQty = (productId) =>
    cart.filter((c) => c.id === productId).reduce((s, c) => s + c.qty, 0)

  const handleQuickAdd = (product) => {
    onAddToCart(product.id, product.sizes?.[0] || 'Freesize', product.price)
  }

  const handleQuickAdjust = (product, delta) => {
    const idx = cart.findIndex((c) => c.id === product.id)
    if (idx >= 0) {
      onUpdateCartQty(idx, delta)
    } else if (delta > 0) {
      handleQuickAdd(product)
    }
  }

  // Pick real showcase products for Hero & Category tiles & Promo cards
  const inStockWithImage = useMemo(
    () => products.filter((p) => p.image && (p.stock ?? 0) > 0),
    [products],
  )
  const heroProducts = useMemo(() => {
    const pool = inStockWithImage.length >= 3 ? inStockWithImage : products.filter((p) => p.image)
    const dress = pool.find((p) => p.category === 'dress') || pool[0]
    const acc = pool.find((p) => p.category === 'bag' && p.id !== dress?.id) || pool[1]
    const top = pool.find((p) => p.category === 'top' && p.id !== dress?.id && p.id !== acc?.id) || pool[2]
    return [dress, acc, top].filter(Boolean)
  }, [inStockWithImage, products])

  const categoryCards = useMemo(() => {
    const defs = [
      { id: 'dress', title: 'เดรสออกงาน', subtitle: 'ปักเลื่อม & ราตรี' },
      { id: 'top', title: 'เสื้อแฟชั่น', subtitle: 'กลิตเตอร์ & ครอป' },
      { id: 'bag', title: 'แอคเซสซอรี่', subtitle: 'ถุงมือ & พรอพวิ้งวับ' },
      { id: 'trousers', title: 'กางเกง/กระโปรง', subtitle: 'เมทัลลิก & ลำลอง' },
      { id: 'blazer', title: 'เบลเซอร์ & สูท', subtitle: 'คลุมหรูดูแพง' },
    ]
    return defs.map((d) => {
      const catItems = products.filter((p) => p.category === d.id)
      const thumb =
        catItems.find((p) => p.image && (p.stock ?? 0) > 0)?.image ||
        catItems.find((p) => p.image)?.image ||
        ''
      return { ...d, count: catItems.length, thumb }
    })
  }, [products])

  // "You might need" — 10 featured products (prioritize in-stock with images)
  const recommendedProducts = useMemo(() => {
    const pool = inStockWithImage.length >= 10 ? inStockWithImage : products
    return pool.slice(0, 10)
  }, [inStockWithImage, products])

  // Main catalog filtered & sorted
  const filteredProducts = useMemo(() => {
    let list = [...products]
    if (category !== 'all') list = list.filter((p) => p.category === category)
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          String(p.sku || '').toLowerCase().includes(q),
      )
    }
    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price)
    else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price)
    else if (sort === 'stock-desc') list.sort((a, b) => (b.stock || 0) - (a.stock || 0))
    return list
  }, [products, category, searchQuery, sort])

  const promoCards = useMemo(() => {
    const findThumb = (cat, fallbackIdx) =>
      products.find((p) => p.category === cat && p.image && (p.stock ?? 0) > 0)?.image ||
      products[fallbackIdx]?.image ||
      ''
    return [
      {
        id: 'promo-200',
        label: 'ลดเลย',
        bigText: '฿200',
        desc: 'ช้อปครบ ฿1,500 ใช้โค้ด GLITTER200',
        topBg: 'bg-gradient-to-b from-[#FBF4E2] to-[#F3E5BE]',
        bottomBg: 'bg-gradient-to-br from-[#8F6422] via-[#B88A3E] to-[#634312]',
        accentText: 'text-[#6E4911]',
        thumb: findThumb('dress', 0),
        action: () => onClaimPromo?.('GLITTER200', 'เก็บโค้ดส่วนลด ฿200 (GLITTER200) แล้ว'),
      },
      {
        id: 'promo-ship',
        label: 'ส่งฟรี',
        bigText: 'EMS',
        desc: `เมื่อช้อปครบ ${formatTHB(storeSettings.freeShipMin)} ทั่วไทย`,
        topBg: 'bg-gradient-to-b from-[#F4F5F8] to-[#E4E7EE]',
        bottomBg: 'bg-gradient-to-br from-[#525866] via-[#3A3F4B] to-[#23262E]',
        accentText: 'text-[#323741]',
        thumb: findThumb('bag', 1),
        action: () => onClaimPromo?.('VIPFREE', 'รับสิทธิ์ส่งฟรี EMS (VIPFREE) แล้ว'),
      },
      {
        id: 'promo-dress',
        label: 'ชุดปักเลื่อม',
        bigText: 'NEW',
        desc: 'คอลเลกชันเดรสออกงานวิ้งวับ',
        topBg: 'bg-gradient-to-b from-[#FAF0F3] to-[#F1DCE3]',
        bottomBg: 'bg-gradient-to-br from-[#7B284C] via-[#5C1A38] to-[#3B0E23]',
        accentText: 'text-[#6D2142]',
        thumb: findThumb('set', 2),
        action: () => jumpToCategory('dress'),
      },
      {
        id: 'promo-acc',
        label: 'แอคเซสซอรี่',
        bigText: 'GLOW',
        desc: 'ถุงมือหนัง เครื่องประดับ & พรอพ',
        topBg: 'bg-gradient-to-b from-[#F5F2EC] to-[#E7DFD2]',
        bottomBg: 'bg-gradient-to-br from-[#2B251E] via-[#1E1B18] to-[#0F0D0B]',
        accentText: 'text-[#3A2E1E]',
        thumb: findThumb('top', 3),
        action: () => jumpToCategory('bag'),
      },
    ]
  }, [products, storeSettings.freeShipMin, onClaimPromo])

  const jumpToCategory = (catId) => {
    setCategory(catId)
    setVisibleCount(25)
    document.getElementById('catalogSection')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div id="top" className="flex min-h-screen flex-col bg-[#F4F4F6] text-[#1E1B18]">
      {/* ===== 1. FLOATING ROUNDED OBSIDIAN-GOLD HEADER (Gromuse Style) ===== */}
      <header className="sticky top-0 z-30 bg-[#F4F4F6]/90 px-3 pt-3 pb-2 backdrop-blur-md lg:px-6">
        <div className="glitter-hero-bg relative mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-[22px] border border-[#D4AF6A]/40 px-4 py-3 text-white shadow-[0_10px_30px_-10px_rgba(21,19,17,0.55)] lg:px-5">
          {/* Left: Menu + Sparkling Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:border-[#D4AF6A] hover:bg-white/15"
              aria-label="เปิดเมนู"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <a href="#top" className="flex items-center gap-2.5">
              <div className="metallic-gold-foil glitter-shimmer flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#FFF3CA]/70 shadow-md">
                <span className="font-display text-lg font-bold text-[#231600]">W</span>
              </div>
              <div className="hidden flex-col sm:flex">
                <span className="metallic-gold-text font-display text-lg font-semibold leading-none tracking-tight">
                  {storeSettings.storeName}
                </span>
                <span className="mt-0.5 text-[9.5px] font-medium uppercase tracking-[0.2em] text-[#D2D6DC]">
                  Gold &amp; Silver Atelier
                </span>
              </div>
            </a>
          </div>

          {/* Center: Wide White Pill Search Bar */}
          <div className="relative flex-1 max-w-xl">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setVisibleCount(25)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  document.getElementById('catalogSection')?.scrollIntoView({ behavior: 'smooth' })
                }
              }}
              placeholder="ค้นหาชุดเดรสปักเลื่อม, เสื้อกลิตเตอร์, ถุงมือ, รหัส SKU..."
              className="h-10 w-full rounded-full border border-[#E5E7EB] bg-white pl-4 pr-10 text-xs text-[#1E1B18] placeholder-[#8A8580] shadow-inner outline-none transition focus:border-[#D4AF6A] focus:ring-2 focus:ring-[#D4AF6A]/35 sm:text-sm"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#7D766F] hover:text-[#1E1B18]"
                aria-label="ล้างคำค้นหา"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A652A]" />
            )}
          </div>

          {/* Right: Delivery Urgency + Circular Buttons */}
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-[#E5E7EB] xl:flex">
              <Zap className="h-3.5 w-3.5 fill-[#F7E7B4] text-[#F7E7B4]" />
              <span>
                สั่งวันนี้ จัดส่งด่วนใน{' '}
                <strong className="font-semibold text-[#F7E7B4]">24 ชม.!</strong>
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenWish}
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white text-[#1E1B18] shadow-sm transition hover:scale-105 hover:border-[#D4AF6A]"
              aria-label="รายการที่ถูกใจ"
              title="รายการที่ถูกใจ"
            >
              <Heart className="h-4 w-4 text-[#8A652A]" />
              {wishlist.length > 0 && (
                <span className="metallic-silver-foil absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-white px-1 font-mono text-[10px] font-bold text-[#1E1B18] shadow-xs">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#F7E7B4]/70 bg-white text-[#1E1B18] shadow-sm transition hover:scale-105"
              aria-label="ถุงช้อปปิ้ง"
              title="ถุงช้อปปิ้ง"
            >
              <ShoppingBag className="h-4 w-4 text-[#1E1B18]" />
              <span className="metallic-gold-foil absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-white px-1 font-mono text-[10px] font-bold text-[#231600] shadow-xs">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#D4AF6A]/60 bg-white/10 px-3 text-xs font-semibold text-[#F7E7B4] transition hover:bg-[#D4AF6A] hover:text-[#231600]"
              title="เข้าสู่หน้าหลังบ้าน Admin"
            >
              <Settings className="h-4 w-4" />
              <span className="hidden md:inline">Admin</span>
            </button>
          </div>
        </div>

        {/* Slide-down Quick Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="mx-auto mt-2 max-w-7xl rounded-2xl border border-[#D4AF6A]/40 bg-white p-4 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false)
                      jumpToCategory(c.id)
                    }}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      category === c.id
                        ? 'metallic-gold-foil text-[#231600]'
                        : 'border border-[#E5E3DF] bg-[#F7F6F4] text-[#1E1B18] hover:border-[#D4AF6A]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  onSyncAll()
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D4AF6A] px-3 py-1.5 text-xs font-semibold text-[#8A652A] hover:bg-[#FBF4E2]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                อัปเดตสต็อกล่าสุด
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-10 px-3 pb-14 pt-2 lg:px-6">
        {/* ===== 2. CURVED GLITTER HERO BANNER ===== */}
        <section className="glitter-hero-bg relative overflow-hidden rounded-[28px] border border-[#D4AF6A]/40 px-6 py-10 text-white shadow-[0_20px_50px_-20px_rgba(21,19,17,0.65)] sm:px-10 lg:px-14 lg:py-14">
          {/* Animated Stardust Layer */}
          <div className="glitter-stardust pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />

          {/* Twinkling Gold & Silver 4-Point Stars */}
          <SparkleStar className="star-twinkle-1 pointer-events-none absolute left-[8%] top-[14%] h-4 w-4 text-[#FFF3CA]" />
          <SparkleStar className="star-twinkle-2 pointer-events-none absolute left-[44%] top-[12%] h-5 w-5 text-[#E5E7EB]" />
          <SparkleStar className="star-twinkle-3 pointer-events-none absolute right-[10%] top-[18%] h-4 w-4 text-[#F7E7B4]" />
          <SparkleStar className="star-twinkle-4 pointer-events-none absolute bottom-[18%] left-[36%] h-3.5 w-3.5 text-[#D4AF6A]" />
          <SparkleStar className="star-twinkle-2 pointer-events-none absolute bottom-[22%] right-[6%] h-5 w-5 text-white/80" />

          <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Left copy */}
            <div className="flex flex-col items-start gap-4 lg:col-span-6">
              <span className="metallic-silver-foil inline-flex items-center gap-1.5 rounded-full border border-white/80 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#1E1B18] shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-[#8A652A]" />
                Gold &amp; Silver Glitter Edition · {products.length} แบบพร้อมส่ง
              </span>

              <h1 className="font-headline text-3xl font-bold leading-[1.18] tracking-tight sm:text-4xl lg:text-[44px]">
                <span className="text-white">เปล่งประกายทุกค่ำคืน</span>
                <br />
                <span className="metallic-gold-text">ส่งตรงความวิ้งวับถึงหน้าบ้าน</span>
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-[#DCDDE2]">
                รวมแฟชั่นชุดเดรสปักเลื่อม เสื้อกลิตเตอร์ และแอคเซสซอรี่สีทอง-เงินสุดหรู
                คัดสรรพร้อมส่งจากคลัง {storeSettings.storeName} ส่งฟรีเมื่อช้อปครบ{' '}
                <span className="font-semibold text-[#F7E7B4]">{formatTHB(storeSettings.freeShipMin)}</span>
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => document.getElementById('recommendedSection')?.scrollIntoView({ behavior: 'smooth' })}
                  className="metallic-gold-foil glitter-shimmer gold-glow-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-[#231600] transition hover:scale-[1.03]"
                >
                  ช้อปเลยตอนนี้
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => document.getElementById('promoSection')?.scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E5E7EB]/40 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:border-[#F7E7B4] hover:bg-white/15"
                >
                  <Gift className="h-4 w-4 text-[#F7E7B4]" />
                  ดูโปรโมชันวันนี้
                </button>
              </div>
            </div>

            {/* Right visual showcase collage (real store products in glowing gold/silver frames) */}
            <div className="relative flex items-center justify-center lg:col-span-6">
              <div className="relative grid w-full max-w-md grid-cols-2 gap-3.5 sm:max-w-lg">
                {/* Main tall featured photo */}
                {heroProducts[0] && (
                  <button
                    type="button"
                    onClick={() => onOpenProduct(heroProducts[0])}
                    className="group relative row-span-2 aspect-[3/4] cursor-pointer overflow-hidden rounded-[22px] border-2 border-[#D4AF6A]/70 bg-white/10 p-1.5 text-left shadow-[0_18px_40px_-12px_rgba(212,175,106,0.45)] transition hover:-translate-y-1"
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-[16px]">
                      <img
                        src={heroProducts[0].image}
                        alt={heroProducts[0].name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#151311]/90 via-[#151311]/40 to-transparent p-3">
                        <span className="metallic-gold-foil inline-block rounded-full px-2 py-0.5 text-[10px] font-bold">
                          BEST SELLER
                        </span>
                        <p className="mt-1 line-clamp-1 text-xs font-semibold text-white">
                          {heroProducts[0].name}
                        </p>
                        <p className="font-mono text-xs font-bold text-[#F7E7B4]">
                          {formatTHB(heroProducts[0].price)}
                        </p>
                      </div>
                    </div>
                  </button>
                )}

                {/* Top-right silver-framed photo */}
                {heroProducts[1] && (
                  <button
                    type="button"
                    onClick={() => onOpenProduct(heroProducts[1])}
                    className="group relative aspect-square cursor-pointer overflow-hidden rounded-[20px] border-2 border-[#E5E7EB]/70 bg-white/10 p-1.5 text-left shadow-lg transition hover:-translate-y-1"
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-[14px]">
                      <img
                        src={heroProducts[1].image}
                        alt={heroProducts[1].name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#151311]/85 to-transparent p-2.5">
                        <p className="line-clamp-1 text-[11px] font-semibold text-white">
                          {heroProducts[1].name}
                        </p>
                        <p className="font-mono text-[11px] font-bold text-[#E5E7EB]">
                          {formatTHB(heroProducts[1].price)}
                        </p>
                      </div>
                    </div>
                  </button>
                )}

                {/* Bottom-right gold-silver framed photo */}
                {heroProducts[2] && (
                  <button
                    type="button"
                    onClick={() => onOpenProduct(heroProducts[2])}
                    className="group relative aspect-square cursor-pointer overflow-hidden rounded-[20px] border-2 border-[#F7E7B4]/60 bg-white/10 p-1.5 text-left shadow-lg transition hover:-translate-y-1"
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-[14px]">
                      <img
                        src={heroProducts[2].image}
                        alt={heroProducts[2].name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#151311]/85 to-transparent p-2.5">
                        <p className="line-clamp-1 text-[11px] font-semibold text-white">
                          {heroProducts[2].name}
                        </p>
                        <p className="font-mono text-[11px] font-bold text-[#F7E7B4]">
                          {formatTHB(heroProducts[2].price)}
                        </p>
                      </div>
                    </div>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Subtle Gromuse-style curved bottom arc */}
          <div className="pointer-events-none absolute inset-x-0 -bottom-px h-5 overflow-hidden" aria-hidden="true">
            <svg viewBox="0 0 1440 40" preserveAspectRatio="none" className="h-full w-full fill-[#F4F4F6]">
              <path d="M0,40 C480,0 960,0 1440,40 L1440,40 L0,40 Z" />
            </svg>
          </div>
        </section>

        {/* ===== 3. 6-TILE HORIZONTAL CATEGORY STRIP (Gromuse Signature) ===== */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categoryCards.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => jumpToCategory(cat.id)}
              className={`group relative flex min-h-[118px] cursor-pointer flex-col justify-between overflow-hidden rounded-[20px] border bg-white p-4 text-left transition-all duration-200 hover:-translate-y-1 hover:border-[#D4AF6A] hover:shadow-[0_12px_26px_-10px_rgba(184,138,62,0.28)] ${
                category === cat.id ? 'border-[#D4AF6A] ring-2 ring-[#D4AF6A]/35' : 'border-[#E5E3DF]'
              }`}
            >
              <div className="relative z-10 max-w-[75%]">
                <h2 className="text-sm font-bold text-[#1E1B18] group-hover:text-[#8A652A]">
                  {cat.title}
                </h2>
                <p className="mt-0.5 text-[11px] text-[#7D766F]">{cat.subtitle}</p>
                <span className="mt-2 inline-block rounded-full bg-[#F4F3F0] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5A5550]">
                  {cat.count} แบบ
                </span>
              </div>
              {cat.thumb && (
                <div className="pointer-events-none absolute -bottom-2 -right-2 h-16 w-16 overflow-hidden rounded-tl-[18px] border-l-2 border-t-2 border-[#F3E5AB]/80 bg-[#F7F6F4] shadow-sm transition-transform duration-300 group-hover:scale-110">
                  <img src={cat.thumb} alt={cat.title} className="h-full w-full object-cover" />
                </div>
              )}
            </button>
          ))}

          {/* 6th Accent Card: Metallic Gold "See All" */}
          <button
            type="button"
            onClick={() => jumpToCategory('all')}
            className="metallic-gold-foil glitter-shimmer group flex min-h-[118px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] border border-[#FFF3CA]/80 p-4 text-center shadow-[0_12px_26px_-10px_rgba(184,138,62,0.45)] transition hover:-translate-y-1"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#231600] shadow-sm transition-transform group-hover:translate-x-1">
              <ArrowRight className="h-4 w-4" />
            </span>
            <span className="text-sm font-bold text-[#231600]">ดูทั้งหมด</span>
            <span className="text-[11px] font-medium text-[#4A3208]">{products.length} รายการ</span>
          </button>
        </section>

        {/* ===== 4. "สินค้าแนะนำสำหรับคุณ" (Gromuse "You might need" 2×5 Grid) ===== */}
        {!searchQuery.trim() && (
          <section id="recommendedSection" className="flex flex-col gap-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-[#8A652A]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Sparkle Picks
                </span>
                <h2 className="font-headline text-xl font-bold text-[#1E1B18] sm:text-2xl">
                  สินค้าแนะนำสำหรับคุณ
                </h2>
              </div>
              <button
                type="button"
                onClick={() => jumpToCategory('all')}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#8A652A] transition hover:text-[#1E1B18] sm:text-sm"
              >
                ดูเพิ่มเติม
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-72 animate-pulse rounded-[20px] bg-white/80" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
                {recommendedProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    wished={wishlist.includes(p.id)}
                    cartQty={getProductCartQty(p.id)}
                    onToggleWish={onToggleWish}
                    onOpen={onOpenProduct}
                    onAdd={handleQuickAdd}
                    onAdjustQty={handleQuickAdjust}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* ===== 5. 4-COLUMN SPLIT-TONE METALLIC PROMO CARDS (Gromuse Signature) ===== */}
        <section id="promoSection" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {promoCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={card.action}
              className={`group relative flex h-[245px] cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] border border-[#E5E3DF] text-left shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${card.topBg}`}
            >
              {/* Top Pastel Metallic Info */}
              <div className="relative z-10 p-5">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold uppercase tracking-wider ${card.accentText}`}>
                    {card.label}
                  </span>
                  <Sparkles className={`h-4 w-4 ${card.accentText} opacity-80`} />
                </div>
                <div className={`mt-1 font-display text-4xl font-bold leading-none ${card.accentText}`}>
                  {card.bigText}
                </div>
                <p className="mt-1.5 text-xs font-medium text-[#4C4640]">{card.desc}</p>
              </div>

              {/* Curved Saturated Metallic Bottom Half */}
              <div
                className={`relative mt-auto flex h-[112px] items-center justify-end overflow-hidden rounded-t-[44px] px-5 ${card.bottomBg}`}
              >
                <div className="glitter-stardust pointer-events-none absolute inset-0 opacity-45" />
                <span className="relative z-10 mr-auto inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                  กดรับสิทธิ์
                  <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                </span>
                {card.thumb && (
                  <img
                    src={card.thumb}
                    alt={card.label}
                    className="relative z-10 h-20 w-20 rounded-2xl border-2 border-white/60 object-cover shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:rotate-2"
                  />
                )}
              </div>
            </button>
          ))}
        </section>

        {/* ===== 6. FULL CATALOG & CATEGORY PILLS (Gromuse "Weekly best selling") ===== */}
        <section id="catalogSection" className="flex flex-col gap-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-[#8A652A]">
                <Sparkles className="h-3.5 w-3.5" />
                Whatever Glitters Collection
              </span>
              <h2 className="font-headline text-xl font-bold text-[#1E1B18] sm:text-2xl">
                {searchQuery.trim()
                  ? `ผลการค้นหา "${searchQuery.trim()}" (${filteredProducts.length} รายการ)`
                  : `คอลเลกชันทั้งหมด (${filteredProducts.length} รายการ)`}
              </h2>
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-10 rounded-full border border-[#DCD7D0] bg-white px-4 text-xs font-semibold text-[#1E1B18] shadow-xs outline-none focus:border-[#D4AF6A]"
            >
              <option value="featured">เรียงตาม: แนะนำ</option>
              <option value="stock-desc">เรียงตาม: มีสินค้าพร้อมส่งมากสุด</option>
              <option value="price-asc">ราคา: ต่ำ → สูง</option>
              <option value="price-desc">ราคา: สูง → ต่ำ</option>
            </select>
          </div>

          {/* Horizontal Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((c) => {
              const active = category === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setCategory(c.id)
                    setVisibleCount(25)
                  }}
                  className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition-all ${
                    active
                      ? 'glitter-shimmer border border-[#D4AF6A] bg-[#1E1B18] text-[#F7E7B4] shadow-md'
                      : 'border border-[#E5E3DF] bg-white text-[#4C4640] hover:border-[#D4AF6A] hover:text-[#1E1B18]'
                  }`}
                >
                  {c.label}
                </button>
              )
            })}
          </div>

          {loading ? (
            <div className="py-16 text-center text-sm text-[#7D766F]">
              กำลังโหลดสินค้าจากคลัง Supabase...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-[24px] border border-[#E5E3DF] bg-white px-6 py-14 text-center">
              <p className="text-base font-semibold text-[#1E1B18]">ไม่พบสินค้าที่ตรงกับเงื่อนไข</p>
              <div className="mt-4 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCategory('all')
                    setSearchQuery('')
                  }}
                  className="metallic-gold-foil cursor-pointer rounded-full px-5 py-2 text-xs font-bold text-[#231600]"
                >
                  ดูสินค้าทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={onSyncAll}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DCD7D0] bg-white px-5 py-2 text-xs font-semibold text-[#1E1B18]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  ซิงก์ข้อมูลล่าสุด
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
                {filteredProducts.slice(0, visibleCount).map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    wished={wishlist.includes(p.id)}
                    cartQty={getProductCartQty(p.id)}
                    onToggleWish={onToggleWish}
                    onOpen={onOpenProduct}
                    onAdd={handleQuickAdd}
                    onAdjustQty={handleQuickAdjust}
                  />
                ))}
              </div>

              {visibleCount < filteredProducts.length && (
                <div className="mt-4 flex flex-col items-center gap-2">
                  <p className="text-xs text-[#7D766F]">
                    แสดง {Math.min(visibleCount, filteredProducts.length)} จาก {filteredProducts.length} รายการ
                  </p>
                  <button
                    type="button"
                    onClick={() => setVisibleCount((v) => v + 25)}
                    className="metallic-silver-foil inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D4AF6A]/60 px-7 py-2.5 text-xs font-bold text-[#1E1B18] shadow-sm transition hover:scale-105 hover:border-[#D4AF6A]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#8A652A]" />
                    โหลดสินค้าเพิ่มเติม (+25 รายการ)
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* ===== 7. FULL-WIDTH BOTTOM LUXURY GLITTER BANNER (Gromuse App Banner Style) ===== */}
        <section className="glitter-banner-bg relative overflow-hidden rounded-[28px] border border-[#D4AF6A]/45 px-6 py-10 text-white shadow-xl sm:px-10 lg:px-14">
          <div className="glitter-stardust pointer-events-none absolute inset-0 opacity-65" aria-hidden="true" />
          <SparkleStar className="star-twinkle-1 pointer-events-none absolute right-[14%] top-[16%] h-5 w-5 text-[#FFF3CA]" />
          <SparkleStar className="star-twinkle-3 pointer-events-none absolute bottom-[18%] left-[48%] h-4 w-4 text-[#E5E7EB]" />

          <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <span className="metallic-gold-foil inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold">
                <Sparkles className="h-3.5 w-3.5" />
                VIP Concierge &amp; Express Delivery
              </span>
              <h2 className="font-headline text-2xl font-bold leading-snug sm:text-3xl">
                อยู่บ้านก็ช้อปชุดวิ้งวับได้!
                <br />
                <span className="metallic-silver-text">ให้สไตลิสต์ช่วยเลือกไซส์และแมตช์ลุคให้ฟรี</span>
              </h2>
              <p className="max-w-xl text-xs leading-relaxed text-[#DCDDE2] sm:text-sm">
                สั่งซื้อผ่านหน้าเว็บหรือทักแชทสอบถามได้เลย จัดส่งพร้อมกล่องริบบิ้นซาตินและรับประกันเปลี่ยนไซส์ฟรีภายใน 7 วัน
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="metallic-gold-foil glitter-shimmer inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-xs font-bold text-[#231600] shadow-md transition hover:scale-105 sm:text-sm"
                >
                  <MessageCircle className="h-4 w-4" />
                  แชทกับสไตลิสต์ทันที
                </button>
                {storeSettings.lineUrl && (
                  <a
                    href={storeSettings.lineUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-xs font-semibold text-white backdrop-blur-xs transition hover:border-[#F7E7B4] hover:bg-white/20 sm:text-sm"
                  >
                    แอด LINE Official
                    <ArrowRight className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
              {[
                { icon: Truck, title: 'ส่งด่วนทั่วไทย', desc: `ส่งฟรี EMS เมื่อครบ ${formatTHB(storeSettings.freeShipMin)}` },
                { icon: ShieldCheck, title: 'เปลี่ยนไซส์ฟรี 7 วัน', desc: 'มั่นใจทุกชุด ใส่ไม่พอดีเปลี่ยนได้' },
                { icon: Gift, title: 'แพ็กเกจซิกเนเจอร์', desc: 'กล่องริบบิ้นซาตินพร้อมส่งทุกออเดอร์' },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.title}
                    className="flex items-center gap-3.5 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs"
                  >
                    <div className="metallic-gold-foil flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#231600]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-white sm:text-sm">{item.title}</h3>
                      <p className="text-[11px] text-[#DCDDE2]">{item.desc}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      {/* ===== FOOTER ===== */}
      <footer className="mt-auto border-t border-[#D4AF6A]/30 bg-[#151311] py-7 text-center text-xs text-[#C9CDD4]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row lg:px-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#F7E7B4]" />
            <span className="metallic-gold-text font-display text-base font-semibold">
              {storeSettings.storeName}
            </span>
          </div>
          <p className="text-[11px] text-[#9A9CA3]">
            © 2026 {storeSettings.storeName} · Gold &amp; Silver Glitter Storefront
          </p>
        </div>
      </footer>
    </div>
  )
}
