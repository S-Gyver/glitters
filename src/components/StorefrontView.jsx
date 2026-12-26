import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Gift,
  Heart,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from 'lucide-react'
import { CATEGORIES, PROMO_THEMES, formatTHB, mergeHomepageConfig } from '../lib/supabaseStore'
import UserMenuButton from './UserMenuButton'

const TRUST_ICON_MAP = {
  truck: Truck,
  shield: ShieldCheck,
  gift: Gift,
  sparkles: Sparkles,
}

function SparkleStar({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 1.5L14.3 9.7L22.5 12L14.3 14.3L12 22.5L9.7 14.3L1.5 12L9.7 9.7L12 1.5Z" />
    </svg>
  )
}

function ProductCard({ product, wished, onToggleWish, onOpen }) {
  const variantCount = product.models?.length || product.sizes?.length || 1
  const outOfStock = (product.stock ?? 0) <= 0

  return (
    <article
      onClick={() => onOpen(product)}
      className="glitter-product-card group relative flex cursor-pointer flex-col overflow-hidden p-3"
    >
      {/* Image area */}
      <div className="relative aspect-square overflow-hidden rounded-[14px] bg-[#F7F6F4]">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-on-surface-variant">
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
          onClick={(e) => {
            e.stopPropagation()
            onToggleWish(product.id)
          }}
          className="absolute right-2 top-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/70 bg-white/90 text-on-surface shadow-xs backdrop-blur-xs transition hover:scale-105 hover:border-champagne"
          aria-label="ถูกใจ"
        >
          <Heart className={`h-3.5 w-3.5 ${wished ? 'fill-[#B88A3E] text-[#B88A3E]' : 'text-[#5A5550]'}`} />
        </button>
      </div>

      {/* Info area (centered like Gromuse) */}
      <div className="mt-3 flex flex-col items-center pb-1 text-center">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-[13px] font-semibold leading-snug text-[#1E1B18] transition-colors group-hover:text-[#8A652A]">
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
    </article>
  )
}

export default function StorefrontView({
  products,
  loading,
  storeSettings,
  homepageConfig,
  wishlist,
  cart,
  onToggleWish,
  onOpenProduct,
  onOpenCart,
  onOpenWish,
  onOpenChat,
  currentUser,
  onOpenAuth,
  onOpenProfile,
  onOpenOrders,
  onOpenAdmin,
  onLogout,
  onSyncAll,
  onClaimPromo,
}) {
  const cfg = useMemo(() => mergeHomepageConfig(homepageConfig), [homepageConfig])
  const pageStep = cfg.sections.catalog.pageSize || 25

  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('featured')
  const [searchQuery, setSearchQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(pageStep)

  const cartCount = useMemo(() => cart.reduce((s, c) => s + c.qty, 0), [cart])

  const inStockWithImage = useMemo(
    () => products.filter((p) => p.image && (p.stock ?? 0) > 0),
    [products],
  )
  const fallbackPool = useMemo(
    () => (inStockWithImage.length >= 3 ? inStockWithImage : products.filter((p) => p.image)),
    [inStockWithImage, products],
  )

  const jumpToCategory = (catId) => {
    setCategory(catId)
    setVisibleCount(pageStep)
    document.getElementById('catalogSection')?.scrollIntoView({ behavior: 'smooth' })
  }

  // Resolve Hero slots from config (freeform % canvas coordinates synced 1:1 with Admin Builder)
  const heroSlots = useMemo(() => {
    const autoDefaults = [
      fallbackPool.find((p) => p.category === 'dress') || fallbackPool[0],
      fallbackPool.find((p) => p.category === 'bag') || fallbackPool[1],
      fallbackPool.find((p) => p.category === 'top') || fallbackPool[2],
    ]
    const defaultRects = [
      { x: 52, y: 8, w: 22, h: 84 },
      { x: 76, y: 8, w: 21, h: 40 },
      { x: 76, y: 52, w: 21, h: 40 },
      { x: 28, y: 52, w: 22, h: 40 },
      { x: 28, y: 8, w: 22, h: 40 },
      { x: 4, y: 10, w: 24, h: 80 },
    ]
    return (cfg.sections.hero.featuredSlots || []).map((slot, idx) => {
      const picked = slot.productId ? products.find((p) => p.id === slot.productId) : null
      const prod = picked || autoDefaults[idx] || fallbackPool[idx % Math.max(1, fallbackPool.length)]
      const defR = defaultRects[idx % defaultRects.length]
      return {
        id: slot.id || `slot-${idx}`,
        product: prod || null,
        image: slot.customImageUrl || prod?.image || '',
        name: prod?.name || '',
        price: prod?.price || 0,
        badgeText: slot.badgeText || '',
        x: typeof slot.x === 'number' ? slot.x : defR.x,
        y: typeof slot.y === 'number' ? slot.y : defR.y,
        w: typeof slot.w === 'number' ? slot.w : defR.w,
        h: typeof slot.h === 'number' ? slot.h : defR.h,
        imageFit: slot.imageFit === 'cover' ? 'cover' : 'contain',
      }
    })
  }, [cfg.sections.hero.featuredSlots, fallbackPool, products])

  // Resolve category cards from config
  const categoryCards = useMemo(() => {
    return (cfg.sections.categories.items || []).map((item) => {
      const catItems =
        item.categoryId === 'all'
          ? products
          : products.filter((p) => p.category === item.categoryId)
      const thumb =
        item.customImageUrl ||
        catItems.find((p) => p.image && (p.stock ?? 0) > 0)?.image ||
        catItems.find((p) => p.image)?.image ||
        ''
      return { ...item, count: catItems.length, thumb }
    })
  }, [cfg.sections.categories.items, products])

  // Recommended products
  const recommendedProducts = useMemo(() => {
    const count = cfg.sections.recommended.count || 10
    const pinned = (cfg.sections.recommended.pinnedProductIds || [])
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean)
    const pinnedIds = new Set(pinned.map((p) => p.id))
    const pool = (inStockWithImage.length >= count ? inStockWithImage : products).filter(
      (p) => !pinnedIds.has(p.id),
    )
    return [...pinned, ...pool].slice(0, count)
  }, [cfg.sections.recommended, inStockWithImage, products])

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

  // Resolve Promo Cards from config
  const promoCards = useMemo(() => {
    return (cfg.sections.promos.items || []).map((item, idx) => {
      const theme = PROMO_THEMES[item.theme] || PROMO_THEMES.gold
      const picked = item.productId ? products.find((p) => p.id === item.productId) : null
      const catMatch =
        item.actionType === 'category' && item.actionValue
          ? products.find((p) => p.category === item.actionValue && p.image && (p.stock ?? 0) > 0)
          : null
      const thumb =
        item.customImageUrl ||
        picked?.image ||
        catMatch?.image ||
        fallbackPool[idx % Math.max(1, fallbackPool.length)]?.image ||
        ''

      const action = () => {
        if (item.actionType === 'voucher') {
          const code = item.actionValue || 'GLITTER200'
          onClaimPromo?.(code, `เก็บโค้ด ${code} เรียบร้อยแล้ว`)
        } else if (item.actionType === 'url' && item.actionValue) {
          window.open(item.actionValue, '_blank', 'noopener,noreferrer')
        } else {
          jumpToCategory(item.actionValue || 'all')
        }
      }
      return { ...item, ...theme, thumb, action }
    })
  }, [cfg.sections.promos.items, fallbackPool, products, onClaimPromo])

  const renderSection = (secId) => {
    const sec = cfg.sections[secId]
    if (!sec || !sec.visible) return null

    if (secId === 'hero') {
      return (
        <section
          key="hero"
          className="glitter-hero-bg relative isolate overflow-hidden rounded-[22px] border border-[#D4AF6A]/40 text-white shadow-[0_20px_50px_-20px_rgba(21,19,17,0.65)] sm:rounded-[28px] lg:min-h-[460px]"
        >
          <div className="glitter-stardust pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
          <SparkleStar className="star-twinkle-1 pointer-events-none absolute left-[8%] top-[14%] z-20 h-4 w-4 text-[#FFF3CA]" />
          <SparkleStar className="star-twinkle-2 pointer-events-none absolute left-[44%] top-[12%] z-20 h-5 w-5 text-[#E5E7EB]" />
          <SparkleStar className="star-twinkle-3 pointer-events-none absolute right-[10%] top-[18%] z-20 h-4 w-4 text-[#F7E7B4]" />
          <SparkleStar className="star-twinkle-4 pointer-events-none absolute bottom-[18%] left-[36%] z-20 h-3.5 w-3.5 text-[#D4AF6A]" />
          <SparkleStar className="star-twinkle-2 pointer-events-none absolute bottom-[22%] right-[6%] z-20 h-5 w-5 text-white/80" />

          {/* Desktop Full-Bleed Hero Freeform Cards Layer (can sit behind text!) */}
          <div className="pointer-events-none absolute inset-0 hidden lg:block">
            {heroSlots.map((slot, sIdx) =>
              slot.image ? (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => slot.product && onOpenProduct(slot.product)}
                  style={{
                    left: `${slot.x}%`,
                    top: `${slot.y}%`,
                    width: `${slot.w}%`,
                    height: `${slot.h}%`,
                    zIndex: 10 + sIdx,
                  }}
                  className={`group pointer-events-auto absolute cursor-pointer overflow-hidden bg-white/10 p-1.5 text-left transition hover:z-20 hover:-translate-y-1 ${
                    slot.w >= 90 && slot.h >= 90
                      ? 'rounded-none border-0 p-0'
                      : sIdx === 0
                      ? 'rounded-[22px] border-2 border-[#D4AF6A]/70 shadow-[0_18px_40px_-12px_rgba(212,175,106,0.45)]'
                      : sIdx === 1
                      ? 'rounded-[20px] border-2 border-[#E5E7EB]/70 shadow-lg'
                      : 'rounded-[20px] border-2 border-[#F7E7B4]/60 shadow-lg'
                  }`}
                >
                  <div className={`relative h-full w-full overflow-hidden bg-[#12100E] ${slot.w >= 90 && slot.h >= 90 ? '' : 'rounded-[14px]'}`}>
                    {slot.imageFit !== 'cover' && (
                      <img
                        src={slot.image}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 h-full w-full scale-115 object-cover blur-xl brightness-75 saturate-125"
                      />
                    )}
                    <img
                      src={slot.image}
                      alt={slot.name}
                      className={`relative z-10 h-full w-full object-center transition duration-500 group-hover:scale-105 ${
                        slot.imageFit === 'cover' ? 'object-cover' : 'object-contain'
                      }`}
                    />
                    {!(slot.w >= 90 && slot.h >= 90) && (
                      <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#151311]/90 via-[#151311]/40 to-transparent p-2.5 sm:p-3">
                        {slot.badgeText && (
                          <span className="metallic-gold-foil inline-block rounded-full px-2 py-0.5 text-[10px] font-bold">
                            {slot.badgeText}
                          </span>
                        )}
                        {slot.name && (
                          <p className="mt-0.5 line-clamp-1 text-[11px] font-semibold text-white sm:text-xs">
                            {slot.name}
                          </p>
                        )}
                        {slot.price > 0 && (
                          <p className="font-mono text-[11px] font-bold text-[#F7E7B4] sm:text-xs">
                            {formatTHB(slot.price)}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </button>
              ) : null,
            )}
          </div>

          {/* Foreground Hero Text & CTA (Always crisp & above cards) */}
          <div className="pointer-events-none relative z-30 flex flex-col gap-6 px-4 py-7 sm:px-10 sm:py-10 lg:min-h-[460px] lg:justify-center lg:px-14 lg:py-14">
            <div className="pointer-events-auto flex max-w-xl flex-col items-start gap-4">
              {sec.badge && (
                <span className="metallic-silver-foil inline-flex items-center gap-1.5 rounded-full border border-white/80 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#1E1B18] shadow-sm">
                  <Sparkles className="h-3.5 w-3.5 text-[#8A652A]" />
                  {String(sec.badge).replace('{count}', String(products.length))}
                </span>
              )}

              <h1 className="font-headline text-3xl font-bold leading-[1.18] tracking-tight drop-shadow sm:text-4xl lg:text-[44px]">
                <span className="text-white">{sec.titleLine1}</span>
                {sec.titleLine2 && (
                  <>
                    <br />
                    <span className="metallic-gold-text">{sec.titleLine2}</span>
                  </>
                )}
              </h1>

              {sec.subtitle && (
                <p className="max-w-lg text-sm leading-relaxed text-[#E5E7EB] drop-shadow-xs">{sec.subtitle}</p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {sec.primaryBtnText && (
                  <button
                    type="button"
                    onClick={() =>
                      (document.getElementById('recommendedSection') || document.getElementById('catalogSection'))?.scrollIntoView({
                        behavior: 'smooth',
                      })
                    }
                    className="metallic-gold-foil glitter-shimmer gold-glow-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-[#231600] transition hover:scale-[1.03]"
                  >
                    {sec.primaryBtnText}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                {sec.secondaryBtnText && (
                  <button
                    type="button"
                    onClick={() =>
                      (document.getElementById('promoSection') || document.getElementById('catalogSection'))?.scrollIntoView({
                        behavior: 'smooth',
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E5E7EB]/40 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:border-[#F7E7B4] hover:bg-white/15"
                  >
                    <Gift className="h-4 w-4 text-[#F7E7B4]" />
                    {sec.secondaryBtnText}
                  </button>
                )}
              </div>
            </div>

            {/* Mobile / Tablet Responsive Cards Row (< lg) */}
            <div className="pointer-events-auto grid grid-cols-2 gap-3 sm:grid-cols-3 lg:hidden">
              {heroSlots.map((slot) =>
                slot.image ? (
                  <button
                    key={`mob-${slot.id}`}
                    type="button"
                    onClick={() => slot.product && onOpenProduct(slot.product)}
                    className="group relative aspect-[4/5] cursor-pointer overflow-hidden rounded-[18px] border-2 border-[#D4AF6A]/65 bg-white/10 p-1 text-left"
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-[13px] bg-[#12100E]">
                      {slot.imageFit !== 'cover' && (
                        <img
                          src={slot.image}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 h-full w-full scale-115 object-cover blur-xl brightness-75 saturate-125"
                        />
                      )}
                      <img
                        src={slot.image}
                        alt={slot.name}
                        className={`relative z-10 h-full w-full object-center ${
                          slot.imageFit === 'cover' ? 'object-cover' : 'object-contain'
                        }`}
                      />
                      <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#151311]/90 to-transparent p-2">
                        {slot.name && <p className="line-clamp-1 text-[11px] font-semibold text-white">{slot.name}</p>}
                        {slot.price > 0 && (
                          <p className="font-mono text-[11px] font-bold text-[#F7E7B4]">{formatTHB(slot.price)}</p>
                        )}
                      </div>
                    </div>
                  </button>
                ) : null,
              )}
            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-0 -bottom-px z-30 h-5 overflow-hidden" aria-hidden="true">
            <svg viewBox="0 0 1440 40" preserveAspectRatio="none" className="h-full w-full fill-[#F4F4F6]">
              <path d="M0,40 C480,0 960,0 1440,40 L1440,40 L0,40 Z" />
            </svg>
          </div>
        </section>
      )
    }

    if (secId === 'categories') {
      return (
        <section key="categories" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categoryCards.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => jumpToCategory(cat.categoryId)}
              className={`group relative flex min-h-[118px] cursor-pointer flex-col justify-between overflow-hidden rounded-[20px] border bg-white p-4 text-left transition-all duration-200 hover:-translate-y-1 hover:border-[#D4AF6A] hover:shadow-[0_12px_26px_-10px_rgba(184,138,62,0.28)] ${
                category === cat.categoryId ? 'border-[#D4AF6A] ring-2 ring-[#D4AF6A]/35' : 'border-[#E5E3DF]'
              }`}
            >
              <div className="relative z-10 max-w-[75%]">
                <h2 className="text-sm font-bold text-[#1E1B18] group-hover:text-[#8A652A]">{cat.title}</h2>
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

          {sec.showSeeAllCard && (
            <button
              type="button"
              onClick={() => jumpToCategory('all')}
              className="metallic-gold-foil glitter-shimmer group flex min-h-[118px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] border border-[#FFF3CA]/80 p-4 text-center shadow-[0_12px_26px_-10px_rgba(184,138,62,0.45)] transition hover:-translate-y-1"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#231600] shadow-sm transition-transform group-hover:translate-x-1">
                <ArrowRight className="h-4 w-4" />
              </span>
              <span className="text-sm font-bold text-[#231600]">{sec.seeAllLabel || 'ดูทั้งหมด'}</span>
              <span className="text-[11px] font-medium text-[#4A3208]">{products.length} รายการ</span>
            </button>
          )}
        </section>
      )
    }

    if (secId === 'recommended') {
      if (searchQuery.trim()) return null
      return (
        <section key="recommended" id="recommendedSection" className="flex flex-col gap-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-[#8A652A]">
                <Sparkles className="h-3.5 w-3.5" />
                {sec.eyebrow || 'Sparkle Picks'}
              </span>
              <h2 className="font-headline text-xl font-bold text-[#1E1B18] sm:text-2xl">
                {sec.title || 'สินค้าแนะนำสำหรับคุณ'}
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
                  onToggleWish={onToggleWish}
                  onOpen={onOpenProduct}
                />
              ))}
            </div>
          )}
        </section>
      )
    }

    if (secId === 'promos') {
      if (promoCards.length === 0) return null
      return (
        <section key="promos" id="promoSection" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {promoCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={card.action}
              className={`group relative flex h-[245px] cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] border border-[#E5E3DF] text-left shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${card.topBg}`}
            >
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

              <div
                className={`relative mt-auto flex h-[112px] items-center justify-end overflow-hidden rounded-t-[44px] px-5 ${card.bottomBg}`}
              >
                <div className="glitter-stardust pointer-events-none absolute inset-0 opacity-45" />
                <span className="relative z-10 mr-auto inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                  {card.btnText || 'กดรับสิทธิ์'}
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
      )
    }

    if (secId === 'catalog') {
      return (
        <section key="catalog" id="catalogSection" className="flex flex-col gap-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-[#8A652A]">
                <Sparkles className="h-3.5 w-3.5" />
                {sec.eyebrow || 'Whatever Glitters Collection'}
              </span>
              <h2 className="font-headline text-xl font-bold text-[#1E1B18] sm:text-2xl">
                {searchQuery.trim()
                  ? `ผลการค้นหา "${searchQuery.trim()}" (${filteredProducts.length} รายการ)`
                  : `${sec.title || 'คอลเลกชันทั้งหมด'} (${filteredProducts.length} รายการ)`}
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

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((c) => {
              const active = category === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setCategory(c.id)
                    setVisibleCount(pageStep)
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
            <div className="py-16 text-center text-sm text-[#7D766F]">กำลังโหลดสินค้าจากคลัง Supabase...</div>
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
                    onToggleWish={onToggleWish}
                    onOpen={onOpenProduct}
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
                    onClick={() => setVisibleCount((v) => v + pageStep)}
                    className="metallic-silver-foil inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D4AF6A]/60 px-7 py-2.5 text-xs font-bold text-[#1E1B18] shadow-sm transition hover:scale-105 hover:border-[#D4AF6A]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#8A652A]" />
                    โหลดสินค้าเพิ่มเติม (+{pageStep} รายการ)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )
    }

    if (secId === 'banner') {
      return (
        <section
          key="banner"
          className="glitter-banner-bg relative overflow-hidden rounded-[24px] border border-[#D4AF6A]/45 px-5 py-8 text-white shadow-xl sm:rounded-[28px] sm:px-10 sm:py-10 lg:px-14"
        >
          <div className="glitter-stardust pointer-events-none absolute inset-0 opacity-65" aria-hidden="true" />
          <SparkleStar className="star-twinkle-1 pointer-events-none absolute right-[14%] top-[16%] h-5 w-5 text-[#FFF3CA]" />
          <SparkleStar className="star-twinkle-3 pointer-events-none absolute bottom-[18%] left-[48%] h-4 w-4 text-[#E5E7EB]" />

          <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              {sec.badge && (
                <span className="metallic-gold-foil inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold">
                  <Sparkles className="h-3.5 w-3.5" />
                  {sec.badge}
                </span>
              )}
              <h2 className="font-headline text-2xl font-bold leading-snug sm:text-3xl">
                {sec.titleLine1}
                {sec.titleLine2 && (
                  <>
                    <br />
                    <span className="metallic-silver-text">{sec.titleLine2}</span>
                  </>
                )}
              </h2>
              {sec.subtitle && (
                <p className="max-w-xl text-xs leading-relaxed text-[#DCDDE2] sm:text-sm">{sec.subtitle}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {sec.primaryBtnText && (
                  <button
                    type="button"
                    onClick={onOpenChat}
                    className="metallic-gold-foil glitter-shimmer inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-xs font-bold text-[#231600] shadow-md transition hover:scale-105 sm:text-sm"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {sec.primaryBtnText}
                  </button>
                )}
                {sec.secondaryBtnText && storeSettings.lineUrl && (
                  <a
                    href={storeSettings.lineUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-xs font-semibold text-white backdrop-blur-xs transition hover:border-[#F7E7B4] hover:bg-white/20 sm:text-sm"
                  >
                    {sec.secondaryBtnText}
                    <ArrowRight className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
              {(sec.trustItems || []).map((item) => {
                const Icon = TRUST_ICON_MAP[item.icon] || Sparkles
                return (
                  <div
                    key={item.id || item.title}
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
      )
    }

    return null
  }

  return (
    <div id="top" className="flex min-h-screen flex-col bg-[#F4F4F6] text-[#1E1B18]">
      {/* ===== 1. FLOATING ROUNDED OBSIDIAN-GOLD HEADER ===== */}
      <header className="sticky top-0 z-40 bg-[#F4F4F6]/90 px-2.5 pt-2.5 pb-2 backdrop-blur-md sm:px-3 sm:pt-3 lg:px-6">
        <div className="glitter-hero-bg relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 rounded-[20px] border border-[#D4AF6A]/40 px-3 py-2.5 text-white shadow-[0_10px_30px_-10px_rgba(21,19,17,0.55)] sm:flex-nowrap sm:gap-3 sm:rounded-[22px] sm:px-4 sm:py-3 lg:px-5">
          <div className="flex items-center gap-2 sm:gap-3">
            <a href="#top" className="flex items-center gap-2 sm:gap-2.5">
              <div className="glitter-shimmer h-9 w-9 shrink-0 rounded-full shadow-md ring-1 ring-[#D4AF6A]/70 sm:h-10 sm:w-10">
                <img
                  src={`${import.meta.env.BASE_URL}logo.png`}
                  alt={storeSettings.storeName}
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
              <span className="metallic-gold-text font-display text-base font-semibold leading-none tracking-tight sm:text-lg">
                {storeSettings.storeName}
              </span>
            </a>
          </div>

          <div className="relative order-last w-full sm:order-none sm:max-w-xl sm:flex-1">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setVisibleCount(pageStep)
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

          <div className="flex items-center gap-2">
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

            <UserMenuButton
              currentUser={currentUser}
              onOpenAuth={onOpenAuth}
              onOpenProfile={onOpenProfile}
              onOpenOrders={onOpenOrders}
              onOpenAdmin={onOpenAdmin}
              onLogout={onLogout}
            />
          </div>
        </div>
      </header>

      {/* ===== DYNAMIC HOMEPAGE SECTIONS ===== */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-10 px-3 pb-14 pt-2 lg:px-6">
        {cfg.sectionOrder.map((secId) => renderSection(secId))}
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
