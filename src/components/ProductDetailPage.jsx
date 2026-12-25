import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  LogIn,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Ruler,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react'
import { formatTHB } from '../lib/supabaseStore'
import UserMenuButton from './UserMenuButton'

function DescriptionRichContent({ text, onZoomImage }) {
  const lines = String(text || '').split(/\r?\n/)
  const urlRegex = /(https?:\/\/[^\s]+)/gi

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-[#4C4640]">
      {lines.map((line, idx) => {
        const trimmed = line.trim()
        if (!trimmed) return <div key={idx} className="h-1" />
        // If the entire line is a Shopee/image URL, render it as a crisp clickable image!
        if (/^https?:\/\/\S+(shopee\.co\.th\/file\/|susercontent\.com\/file\/|\.(jpg|jpeg|png|webp)(\?.*)?$)/i.test(trimmed)) {
          return (
            <div key={idx} className="my-3 overflow-hidden rounded-2xl border border-[#E5E3DF] bg-[#F7F6F4]">
              <img
                src={trimmed}
                alt="ภาพรายละเอียดสินค้า"
                loading="lazy"
                onClick={() => onZoomImage?.(trimmed)}
                className="max-h-[460px] w-full cursor-zoom-in object-contain transition hover:opacity-95"
              />
            </div>
          )
        }
        // Otherwise render normal text (turning inline links clickable)
        const parts = line.split(urlRegex)
        return (
          <p key={idx} className="whitespace-pre-wrap break-words">
            {parts.map((part, pIdx) =>
              /^https?:\/\//i.test(part) ? (
                <a
                  key={pIdx}
                  href={part}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#8A652A] underline hover:text-[#1E1B18]"
                >
                  {part}
                </a>
              ) : (
                part
              ),
            )}
          </p>
        )
      })}
    </div>
  )
}

function AccordionItem({ title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-[#E5E3DF]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between py-4 text-left transition hover:text-[#8A652A]"
      >
        <span className="text-sm font-bold text-[#1E1B18] sm:text-base">{title}</span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E5E3DF] bg-white text-[#1E1B18]">
          {open ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
        </span>
      </button>
      {open && <div className="pb-5">{children}</div>}
    </div>
  )
}

export default function ProductDetailPage({
  product,
  allProducts = [],
  storeSettings,
  wishlist = [],
  cartCount = 0,
  onBack,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onToggleWish,
  onOpenCart,
  onOpenWish,
  currentUser,
  onOpenAuth,
  onOpenProfile,
  onOpenOrders,
  onOpenAdmin,
  onLogout,
  onNotify,
}) {
  const [qty, setQty] = useState(1)
  const [mobileImgIdx, setMobileImgIdx] = useState(0)
  const [lightboxImg, setLightboxImg] = useState('')
  const [sizeChartOpen, setSizeChartOpen] = useState(false)
  const [copiedShare, setCopiedShare] = useState(false)

  // Parse 1-tier or 2-tier (Color, Size) variants from product.models
  const variantStructure = useMemo(() => {
    const models = Array.isArray(product?.models) && product.models.length > 0
      ? product.models
      : [{ name: 'Freesize', price: product?.price || 0, stock: product?.stock ?? 0, imageUrl: product?.image || '', sku: product?.sku || '' }]

    const hasTwoTiers = models.some((m) => String(m.name || '').includes(','))

    if (!hasTwoTiers) {
      return {
        isTwoTier: false,
        tier1List: models.map((m, i) => ({
          label: m.name || `ตัวเลือก ${i + 1}`,
          imageUrl: m.imageUrl || product?.image || '',
          stock: m.stock ?? 0,
          modelIndex: i,
        })),
        tier2List: [],
        models,
      }
    }

    const t1Map = new Map()
    const t2Set = new Set()

    models.forEach((m, idx) => {
      const parts = String(m.name || '').split(',').map((s) => s.trim())
      const t1 = parts[0] || 'มาตรฐาน'
      const t2 = parts.slice(1).join(', ') || 'Freesize'
      if (!t1Map.has(t1)) {
        t1Map.set(t1, { label: t1, imageUrl: m.imageUrl || product?.image || '', totalStock: 0 })
      }
      const entry = t1Map.get(t1)
      entry.totalStock += Number(m.stock || 0)
      if (!entry.imageUrl && m.imageUrl) entry.imageUrl = m.imageUrl
      t2Set.add(t2)
    })

    return {
      isTwoTier: true,
      tier1List: Array.from(t1Map.values()),
      tier2List: Array.from(t2Set),
      models,
    }
  }, [product])

  const [selectedT1, setSelectedT1] = useState('')
  const [selectedT2, setSelectedT2] = useState('')
  const [expandedMainImage, setExpandedMainImage] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setQty(1)
    setMobileImgIdx(0)
    setLightboxImg('')
    setSizeChartOpen(false)
    setExpandedMainImage(false)

    // ถ้ามีหลายตัวเลือก ให้เริ่มแบบยังไม่เลือก (กด 1 ครั้งเพื่อเลือก & ขยายภาพใหญ่, กดซ้ำเพื่อยกเลิกการเลือก)
    if (variantStructure.models.length <= 1) {
      const only = variantStructure.models[0]
      setSelectedT1(only?.name || variantStructure.tier1List[0]?.label || '')
      setSelectedT2('')
    } else {
      setSelectedT1('')
      setSelectedT2('')
    }
  }, [product?.id, variantStructure])

  // Find active model matching selectedT1 (+ selectedT2 if two-tier)
  const activeModel = useMemo(() => {
    if (variantStructure.models.length <= 1) {
      return variantStructure.models[0] || null
    }
    if (!selectedT1) return null
    if (!variantStructure.isTwoTier) {
      return variantStructure.models.find((m) => m.name === selectedT1) || null
    }
    return (
      variantStructure.models.find((m) => {
        const parts = String(m.name || '').split(',').map((s) => s.trim())
        return parts[0] === selectedT1 && (parts.slice(1).join(', ') || 'Freesize') === selectedT2
      }) ||
      variantStructure.models.find((m) => String(m.name || '').split(',')[0].trim() === selectedT1) ||
      null
    )
  }, [variantStructure, selectedT1, selectedT2])

  const getComboModel = (t1, t2) =>
    variantStructure.models.find((m) => {
      const parts = String(m.name || '').split(',').map((s) => s.trim())
      return parts[0] === t1 && (parts.slice(1).join(', ') || 'Freesize') === t2
    })

  // Build deduplicated gallery list (putting active variant image first if unique)
  const galleryImages = useMemo(() => {
    const list = []
    const seen = new Set()
    const push = (url) => {
      if (url && !seen.has(url)) {
        seen.add(url)
        list.push(url)
      }
    }
    if (activeModel?.imageUrl) push(activeModel.imageUrl)
    if (product?.coverImage) push(product.coverImage)
      ; (product?.images || []).forEach(push)
    return list
  }, [product, activeModel])

  // Combined image list for Lightbox (gallery + current clicked image if from description)
  const lightboxImages = useMemo(() => {
    if (!lightboxImg) return galleryImages
    return galleryImages.includes(lightboxImg) ? galleryImages : [lightboxImg, ...galleryImages]
  }, [galleryImages, lightboxImg])

  const lightboxIndex = useMemo(() => {
    if (!lightboxImg) return -1
    const idx = lightboxImages.indexOf(lightboxImg)
    return idx >= 0 ? idx : 0
  }, [lightboxImages, lightboxImg])

  const stepLightbox = (delta) => {
    if (lightboxImages.length <= 1) return
    const nextIdx = (lightboxIndex + delta + lightboxImages.length) % lightboxImages.length
    setLightboxImg(lightboxImages[nextIdx])
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (lightboxImg) setLightboxImg('')
        else if (sizeChartOpen) setSizeChartOpen(false)
      } else if (lightboxImg && e.key === 'ArrowLeft') {
        e.preventDefault()
        stepLightbox(-1)
      } else if (lightboxImg && e.key === 'ArrowRight') {
        e.preventDefault()
        stepLightbox(1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxImg, sizeChartOpen, lightboxImages, lightboxIndex])

  // Related products (same category first, excluding current)
  const relatedProducts = useMemo(() => {
    const sameCat = allProducts.filter((p) => p.id !== product?.id && p.category === product?.category && p.image)
    const others = allProducts.filter((p) => p.id !== product?.id && p.category !== product?.category && p.image)
    return [...sameCat, ...others].slice(0, 5)
  }, [allProducts, product])

  // Estimated delivery date (tomorrow to +3 days)
  const estDeliveryRange = useMemo(() => {
    const fmt = (d) =>
      d.toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' })
    const d1 = new Date()
    d1.setDate(d1.getDate() + 1)
    const d2 = new Date()
    d2.setDate(d2.getDate() + 3)
    return `${fmt(d1)} – ${fmt(d2)}`
  }, [])

  if (!product) return null

  const wished = wishlist.includes(product.id)
  const displayPrice = activeModel?.price > 0 ? activeModel.price : product.price
  const displayOrig = activeModel?.originalPrice > displayPrice ? activeModel.originalPrice : product.originalPrice
  const displayStock = activeModel?.stock !== undefined ? activeModel.stock : product.stock
  const displaySku = activeModel?.sku || product.sku || product.id
  const selectedLabel = !selectedT1
    ? 'ยังไม่ได้เลือก'
    : variantStructure.isTwoTier
      ? `${selectedT1}${selectedT2 ? `, ${selectedT2}` : ''}`
      : selectedT1

  const enabledShipping = (product.shippingOptions || []).filter((s) => s.enabled)

  const handleAddClick = () => {
    if (variantStructure.models.length > 1) {
      if (!selectedT1 || (variantStructure.isTwoTier && !selectedT2)) {
        onNotify?.('กรุณาเลือกแบบสินค้าก่อนเพิ่มลงตะกร้า')
        return
      }
    }
    for (let i = 0; i < qty; i++) {
      onAddToCart(product.id, selectedLabel || 'Freesize', displayPrice)
    }
  }

  const handleBuyNowClick = () => {
    if (variantStructure.models.length > 1) {
      if (!selectedT1 || (variantStructure.isTwoTier && !selectedT2)) {
        onNotify?.('กรุณาเลือกแบบสินค้าก่อนสั่งซื้อ')
        return
      }
    }
    for (let i = 0; i < qty; i++) {
      onAddToCart(product.id, selectedLabel || 'Freesize', displayPrice)
    }
    if (onBuyNow) onBuyNow()
    else onOpenCart?.()
  }

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#product/${encodeURIComponent(product.id)}`
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url: shareUrl })
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl)
        setCopiedShare(true)
        onNotify?.('คัดลอกลิงก์สินค้าเรียบร้อยแล้ว')
        setTimeout(() => setCopiedShare(false), 2000)
      }
    } catch {
      // User cancelled share
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F4F6] text-[#1E1B18]">
      {/* ===== TOP ROUNDED OBSIDIAN-GOLD HEADER (Matching Storefront) ===== */}
      <header className="sticky top-0 z-30 bg-[#F4F4F6]/92 px-3 pt-3 pb-2 backdrop-blur-md lg:px-6">
        <div className="glitter-hero-bg mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-[22px] border border-[#D4AF6A]/40 px-4 py-3 text-white shadow-[0_10px_30px_-10px_rgba(21,19,17,0.55)] lg:px-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#D4AF6A]/50 bg-white/10 px-3.5 text-xs font-semibold text-[#F7E7B4] transition hover:bg-[#D4AF6A] hover:text-[#231600]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>กลับหน้าร้าน</span>
            </button>

            <button
              type="button"
              onClick={onBack}
              className="hidden cursor-pointer items-center gap-2 sm:flex"
            >
              <div className="glitter-shimmer h-9 w-9 shrink-0 rounded-full shadow-md ring-1 ring-[#D4AF6A]/70">
                <img
                  src={`${import.meta.env.BASE_URL}logo.png`}
                  alt={storeSettings.storeName}
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
              <span className="metallic-gold-text font-display text-lg font-semibold tracking-tight">
                {storeSettings.storeName}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenWish}
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white text-[#1E1B18] shadow-sm transition hover:scale-105"
              aria-label="รายการที่ถูกใจ"
            >
              <Heart className="h-4 w-4 text-[#8A652A]" />
              {wishlist.length > 0 && (
                <span className="metallic-silver-foil absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-white px-1 font-mono text-[10px] font-bold">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#F7E7B4]/70 bg-white text-[#1E1B18] shadow-sm transition hover:scale-105"
              aria-label="ถุงช้อปปิ้ง"
            >
              <ShoppingBag className="h-4 w-4 text-[#1E1B18]" />
              <span className="metallic-gold-foil absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-white px-1 font-mono text-[10px] font-bold text-[#231600]">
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

      {/* ===== BREADCRUMB ===== */}
      <div className="mx-auto flex w-full max-w-7xl items-center gap-1.5 px-4 py-3 text-xs text-[#7D766F] lg:px-6">
        <button type="button" onClick={onBack} className="cursor-pointer hover:text-[#8A652A]">
          หน้าแรก
        </button>
        <ChevronRight className="h-3.5 w-3.5" />
        <button type="button" onClick={onBack} className="cursor-pointer hover:text-[#8A652A]">
          {product.categoryLabel}
        </button>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="line-clamp-1 font-medium text-[#1E1B18]">{product.name}</span>
      </div>

      {/* ===== MAIN UNIQLO-STYLE ASYMMETRIC SPLIT LAYOUT (60% LEFT / 40% STICKY RIGHT) ===== */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 pb-16 lg:px-6">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT COLUMN (60% -> 7 cols): Mobile Carousel + Desktop 2-Column Photo Grid + Accordions */}
          <div className="flex flex-col gap-6 lg:col-span-7 lg:gap-10">
            {/* Mobile / Tablet Gallery (1 Main Image + Horizontal Thumbnails so Buy-Box appears immediately) */}
            <div className="space-y-2.5 lg:hidden">
              {galleryImages.length > 0 ? (
                <>
                  <div
                    onClick={() => setLightboxImg(galleryImages[mobileImgIdx] || galleryImages[0])}
                    className="relative aspect-square cursor-zoom-in overflow-hidden rounded-[20px] border border-[#E5E3DF] bg-white"
                  >
                    <img
                      src={galleryImages[mobileImgIdx] || galleryImages[0]}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 font-mono text-[11px] font-semibold text-white backdrop-blur-xs">
                      {Math.min(mobileImgIdx + 1, galleryImages.length)} / {galleryImages.length}
                    </span>
                  </div>
                  {galleryImages.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {galleryImages.map((img, idx) => (
                        <button
                          key={`mob-${img}-${idx}`}
                          type="button"
                          onClick={() => setMobileImgIdx(idx)}
                          className={`h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 bg-white transition ${mobileImgIdx === idx ? 'border-[#D4AF6A] ring-1 ring-[#D4AF6A]' : 'border-transparent opacity-70'
                            }`}
                        >
                          <img src={img} alt="" className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="flex aspect-square items-center justify-center rounded-[18px] border border-[#E5E3DF] bg-white text-sm text-[#7D766F]">
                  ไม่มีรูปภาพสินค้า
                </div>
              )}
            </div>

            {/* Desktop Uniqlo 2-Column Seamless Photo Grid */}
            <div className="hidden grid-cols-2 gap-2 lg:grid">
              {galleryImages.length > 0 ? (
                galleryImages.map((img, idx) => {
                  const isExpandedHero = idx === 0 && (expandedMainImage || galleryImages.length === 1)
                  return (
                    <div
                      key={`${img}-${idx}`}
                      onClick={() => setLightboxImg(img)}
                      className={`group relative cursor-zoom-in overflow-hidden rounded-[18px] border border-[#E5E3DF] bg-white transition-all duration-300 ${isExpandedHero ? 'col-span-2 aspect-square' : 'aspect-square'
                        }`}
                    >
                      <img
                        src={img}
                        alt={`${product.name} รูปที่ ${idx + 1}`}
                        loading={idx < 2 ? 'eager' : 'lazy'}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <span className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#1E1B18] opacity-0 shadow-sm backdrop-blur-xs transition group-hover:opacity-100">
                        <ZoomIn className="h-4 w-4" />
                      </span>
                      {idx === 0 && (
                        <span className="metallic-gold-foil absolute left-3 top-3 rounded-full px-3 py-0.5 text-[11px] font-bold shadow-xs">
                          {expandedMainImage ? `แบบที่เลือก: ${selectedLabel}` : 'ภาพหลัก'}
                        </span>
                      )}
                      {idx === 0 && expandedMainImage && galleryImages.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setExpandedMainImage(false)
                          }}
                          className="absolute right-3 top-3 cursor-pointer rounded-full border border-[#E5E3DF] bg-white/90 px-3 py-1 text-[11px] font-bold text-[#1E1B18] shadow-xs backdrop-blur-xs transition hover:bg-[#1E1B18] hover:text-[#F7E7B4]"
                        >
                          ดูแบบตาราง 4 ช่อง
                        </button>
                      )}
                    </div>
                  )
                })
              ) : (
                <div className="flex aspect-square items-center justify-center rounded-[18px] border border-[#E5E3DF] bg-white text-sm text-[#7D766F] sm:col-span-2">
                  ไม่มีรูปภาพสินค้า
                </div>
              )}
            </div>

            {/* Uniqlo-Style "เกี่ยวกับสินค้า" Accordion Stack */}
            <section className="rounded-[24px] border border-[#E5E3DF] bg-white p-6 shadow-xs sm:p-8">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5E3DF] pb-4">
                <h2 className="font-headline text-xl font-bold text-[#1E1B18]">เกี่ยวกับสินค้า</h2>
                <span className="font-mono text-xs text-[#7D766F]">รหัสสินค้า: {displaySku}</span>
              </div>

              <AccordionItem title="รายละเอียดสินค้า" defaultOpen={true}>
                <DescriptionRichContent text={product.description} onZoomImage={setLightboxImg} />
              </AccordionItem>

              {((product.specifications && product.specifications.length > 0) || product.categoryPath || product.weightKg > 0) && (
                <AccordionItem title="คุณลักษณะและข้อมูลจำเพาะ" defaultOpen={false}>
                  <dl className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
                    <div className="rounded-xl bg-[#F7F6F4] p-3">
                      <dt className="text-xs text-[#7D766F]">หมวดหมู่</dt>
                      <dd className="mt-0.5 font-semibold text-[#1E1B18]">
                        {product.categoryPath || product.categoryLabel}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-[#F7F6F4] p-3">
                      <dt className="text-xs text-[#7D766F]">น้ำหนักพัสดุ</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-[#1E1B18]">
                        {product.weightKg || 0.2} kg
                      </dd>
                    </div>
                    {product.parcelDimensions &&
                      (product.parcelDimensions.width > 0 || product.parcelDimensions.length > 0) && (
                        <div className="rounded-xl bg-[#F7F6F4] p-3">
                          <dt className="text-xs text-[#7D766F]">ขนาดพัสดุ (กว้าง × ยาว × สูง)</dt>
                          <dd className="mt-0.5 font-mono font-semibold text-[#1E1B18]">
                            {product.parcelDimensions.width} × {product.parcelDimensions.length} ×{' '}
                            {product.parcelDimensions.height} cm
                          </dd>
                        </div>
                      )}
                    {(product.specifications || []).map((sp, i) => (
                      <div key={i} className="rounded-xl bg-[#F7F6F4] p-3">
                        <dt className="text-xs text-[#7D766F]">{sp.label}</dt>
                        <dd className="mt-0.5 font-semibold text-[#1E1B18]">{sp.value}</dd>
                      </div>
                    ))}
                  </dl>
                </AccordionItem>
              )}

              <AccordionItem title="การจัดส่ง / การเปลี่ยนไซส์ / การคืนสินค้า" defaultOpen={false}>
                <div className="space-y-3 text-sm text-[#4C4640]">
                  <div className="flex items-start gap-2.5">
                    <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#8A652A]" />
                    <div>
                      <p className="font-semibold text-[#1E1B18]">ช่องทางการจัดส่งที่รองรับ</p>
                      <ul className="mt-1 space-y-1 text-xs">
                        {enabledShipping.length > 0 ? (
                          enabledShipping.map((s) => (
                            <li key={s.id}>
                              • {s.name} (ค่าส่งเริ่มต้น {formatTHB(s.fee)})
                            </li>
                          ))
                        ) : (
                          <li>• Standard Delivery ส่งด่วนทั่วไทย</li>
                        )}
                        <li className="font-semibold text-[#8A652A]">
                          • ส่งฟรี EMS เมื่อช้อปครบ {formatTHB(storeSettings.freeShipMin)}
                        </li>
                      </ul>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-[#8A652A]" />
                    <p className="text-xs leading-relaxed">
                      สามารถเปลี่ยนไซส์ได้ฟรีภายใน 7 วันหลังได้รับสินค้า (สินค้าต้องอยู่ในสภาพสมบูรณ์ ป้ายครบ ไม่ผ่านการซัก)
                    </p>
                  </div>
                </div>
              </AccordionItem>
            </section>
          </div>

          {/* RIGHT COLUMN (40% -> 5 cols): UNIQLO STICKY BUY-BOX */}
          <aside className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="rounded-[24px] border border-[#D4AF6A]/45 bg-white p-6 shadow-[0_18px_42px_-16px_rgba(184,138,62,0.22)] sm:p-7">
              {/* Category + Sparkle Tag */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF4E2] px-3 py-1 text-[11px] font-bold text-[#8A652A]">
                  <Sparkles className="h-3 w-3" />
                  {product.categoryLabel}
                </span>
                <span className="font-mono text-[11px] text-[#7D766F]">SKU: {displaySku}</span>
              </div>

              {/* Product Title */}
              <h1 className="mt-3 font-headline text-xl font-bold leading-snug text-[#1E1B18] sm:text-2xl">
                {product.name}
              </h1>

              {/* Price Row */}
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EFECE7] pb-4">
                <div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-3xl font-bold tracking-tight text-[#1E1B18] tabular-nums">
                      {formatTHB(displayPrice)}
                    </span>
                    {displayOrig && (
                      <span className="font-mono text-sm text-[#9A948E] line-through tabular-nums">
                        {formatTHB(displayOrig)}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#8A652A]">
                    {displayStock > 0
                      ? `มีสินค้าพร้อมส่ง (${displayStock.toLocaleString('th-TH')} ชิ้น)`
                      : 'ตัวเลือกนี้สินค้าหมดชั่วคราว'}
                  </p>
                </div>
                <span className="metallic-silver-foil rounded-full border border-[#DCD7D0] px-2.5 py-1 text-[11px] font-semibold text-[#1E1B18]">
                  ★ 4.9 พร้อมส่งในไทย
                </span>
              </div>

              {/* TIER 1: Uniqlo Circular Photo Swatches (Color / Option) */}
              <div className="mt-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5A5550]">
                    {product.variationName || 'สี / ตัวเลือก'}:{' '}
                    <strong className="font-bold text-[#1E1B18]">{selectedT1}</strong>
                  </span>
                  <span className="text-[#7D766F]">{variantStructure.tier1List.length} แบบ</span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2.5">
                  {variantStructure.tier1List.map((opt) => {
                    const active = selectedT1 === opt.label
                    const isOos = variantStructure.isTwoTier ? opt.totalStock <= 0 : opt.stock <= 0
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => {
                          if (selectedT1 === opt.label) {
                            setSelectedT1('')
                            setSelectedT2('')
                            setExpandedMainImage(false)
                          } else {
                            setSelectedT1(opt.label)
                            setExpandedMainImage(true)
                            setMobileImgIdx(0)
                          }
                        }}
                        title={opt.label}
                        className={`group relative flex cursor-pointer items-center gap-2 rounded-full p-1 transition ${active
                          ? 'ring-2 ring-[#1E1B18] ring-offset-2 ring-offset-white'
                          : 'ring-1 ring-[#DCD7D0] hover:ring-[#D4AF6A]'
                          } ${isOos ? 'opacity-50' : ''}`}
                      >
                        {opt.imageUrl ? (
                          <img
                            src={opt.imageUrl}
                            alt={opt.label}
                            className="h-9 w-9 rounded-full object-cover"
                          />
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F3F0] text-[10px] font-bold text-[#1E1B18]">
                            {opt.label.slice(0, 2)}
                          </span>
                        )}
                        <span className="pr-2.5 text-xs font-semibold text-[#1E1B18]">{opt.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* TIER 2: Uniqlo Square Size Tiles (if 2-tier product) */}
              {variantStructure.isTwoTier && variantStructure.tier2List.length > 0 && (
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#5A5550]">
                      ขนาด / ไซส์: <strong className="font-bold text-[#1E1B18]">{selectedT2}</strong>
                    </span>
                    {product.sizeChartUrl && (
                      <button
                        type="button"
                        onClick={() => setSizeChartOpen(true)}
                        className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#8A652A] underline hover:text-[#1E1B18]"
                      >
                        <Ruler className="h-3.5 w-3.5" />
                        ตารางขนาด
                      </button>
                    )}
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                    {variantStructure.tier2List.map((sz) => {
                      const combo = getComboModel(selectedT1, sz)
                      const isOos = !combo || (combo.stock ?? 0) <= 0
                      const active = selectedT2 === sz
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => {
                            if (selectedT2 === sz) {
                              setSelectedT2('')
                              if (!selectedT1) setExpandedMainImage(false)
                            } else {
                              setSelectedT2(sz)
                              setExpandedMainImage(true)
                              setMobileImgIdx(0)
                            }
                          }}
                          className={`relative flex min-h-[42px] cursor-pointer items-center justify-center overflow-hidden rounded-xl border px-2 py-1.5 text-xs font-bold transition ${active
                            ? 'border-[#1E1B18] bg-[#1E1B18] text-[#F7E7B4] ring-2 ring-[#D4AF6A]/60 ring-offset-1'
                            : isOos
                              ? 'border-[#E5E3DF] bg-[#F7F6F4] text-[#9A948E]'
                              : 'border-[#DCD7D0] bg-white text-[#1E1B18] hover:border-[#D4AF6A]'
                            }`}
                        >
                          <span className="relative z-10 text-center leading-tight">{sz}</span>
                          {isOos && (
                            <span
                              className="pointer-events-none absolute inset-0"
                              style={{
                                background:
                                  'linear-gradient(to top right, transparent calc(50% - 0.8px), #C7C2BC, transparent calc(50% + 0.8px))',
                              }}
                            />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Size Chart link for 1-tier items if available */}
              {!variantStructure.isTwoTier && product.sizeChartUrl && (
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSizeChartOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#8A652A] underline hover:text-[#1E1B18]"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    ดูตารางขนาดสินค้า
                  </button>
                </div>
              )}

              {/* Uniqlo Delivery Estimate Box */}
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#EFECE7] bg-[#FAF9F7] p-3.5 text-xs">
                <Package className="mt-0.5 h-4 w-4 shrink-0 text-[#8A652A]" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#1E1B18]">
                    จัดส่งโดยประมาณ: <span className="text-[#8A652A]">{estDeliveryRange}</span>
                  </p>
                  <p className="text-[#7D766F]">
                    ส่งด่วนจากคลัง {storeSettings.storeName} · ส่งฟรีเมื่อครบ {formatTHB(storeSettings.freeShipMin)}
                  </p>
                </div>
              </div>

              {/* Uniqlo Primary CTA Row: Pill Quantity Stepper + Metallic Gold Add-to-Bag Pill */}
              <div className="mt-5 flex items-center gap-3">
                <div className="flex h-12 items-center justify-between rounded-full border border-[#DCD7D0] bg-[#F7F6F4] px-2">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#1E1B18] hover:bg-white"
                    aria-label="ลดจำนวน"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center font-mono text-sm font-bold text-[#1E1B18] tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, displayStock || 99), q + 1))}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#1E1B18] hover:bg-white"
                    aria-label="เพิ่มจำนวน"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={displayStock <= 0}
                  onClick={handleAddClick}
                  className="metallic-gold-foil glitter-shimmer gold-glow-btn flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-bold text-[#231600] shadow-md transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {displayStock > 0 ? 'เพิ่มลงในตะกร้า' : 'สินค้าหมดชั่วคราว'}
                </button>
              </div>

              {/* Buy Now Button (สั่งซื้อ) */}
              <button
                type="button"
                disabled={displayStock <= 0}
                onClick={handleBuyNowClick}
                className="mt-2.5 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#D4AF6A]/60 bg-[#1E1B18] text-sm font-bold text-[#F7E7B4] shadow-md transition hover:scale-[1.01] hover:bg-[#2B2520] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Zap className="h-4 w-4 fill-[#F7E7B4] text-[#F7E7B4]" />
                {displayStock > 0 ? 'สั่งซื้อ' : 'สินค้าหมดชั่วคราว'}
              </button>

              {/* Uniqlo Secondary Row: Circular Share + Wide Outlined Wishlist Pill */}
              <div className="mt-3 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleShare}
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#DCD7D0] bg-white text-[#1E1B18] transition hover:border-[#D4AF6A] hover:text-[#8A652A]"
                  title="แชร์ลิงก์สินค้า"
                >
                  {copiedShare ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWish(product.id)}
                  className={`flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border text-xs font-bold transition ${wished
                    ? 'border-[#D4AF6A] bg-[#FBF4E2] text-[#8A652A]'
                    : 'border-[#DCD7D0] bg-white text-[#1E1B18] hover:border-[#D4AF6A]'
                    }`}
                >
                  <Heart className={`h-4 w-4 ${wished ? 'fill-[#B88A3E] text-[#B88A3E]' : ''}`} />
                  {wished ? 'อยู่ในรายการโปรดแล้ว' : 'เพิ่มในรายการโปรด'}
                </button>
              </div>

              {/* Trust Badges */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE7] pt-4 text-[11px] text-[#7D766F]">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#8A652A]" />
                  เปลี่ยนไซส์ฟรี 7 วัน
                </span>
                <span className="inline-flex items-center gap-1">
                  <Truck className="h-3.5 w-3.5 text-[#8A652A]" />
                  พร้อมส่งจากไทย
                </span>
              </div>
            </div>
          </aside>
        </div>

        {/* ===== UNIQLO-STYLE "สินค้าที่คุณอาจชอบ" CROSS-SELL ROW ===== */}
        {relatedProducts.length > 0 && (
          <section className="mt-14">
            <div className="mb-5 flex items-end justify-between">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-[#8A652A]">
                  <Sparkles className="h-3.5 w-3.5" />
                  You May Also Like
                </span>
                <h2 className="font-headline text-xl font-bold text-[#1E1B18]">สินค้าที่ใกล้เคียงกัน</h2>
              </div>
              <button
                type="button"
                onClick={onBack}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#8A652A] hover:text-[#1E1B18]"
              >
                ดูทั้งหมด <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
              {relatedProducts.map((item) => (
                <article
                  key={item.id}
                  onClick={() => onSelectProduct(item)}
                  className="glitter-product-card group cursor-pointer overflow-hidden p-3"
                >
                  <div className="aspect-square overflow-hidden rounded-[14px] bg-[#F7F6F4]">
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-3 text-center">
                    <h3 className="line-clamp-2 min-h-[2.4rem] text-xs font-semibold text-[#1E1B18] group-hover:text-[#8A652A]">
                      {item.name}
                    </h3>
                    <p className="mt-1 font-mono text-sm font-bold text-[#1E1B18]">
                      {formatTHB(item.price)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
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

      {/* ===== FULLSCREEN IMAGE LIGHTBOX (With Prev/Next Arrows & Bottom Thumbnail Strip) ===== */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg('')}
          className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#151311]/92 p-3 backdrop-blur-sm sm:p-5"
        >
          {/* Top Bar: Counter + Close */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-5xl items-center justify-between gap-3"
          >
            <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-xs font-bold text-[#F7E7B4]">
              {lightboxIndex + 1} / {lightboxImages.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxImg('')}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/15 text-white transition hover:bg-white/25"
              aria-label="ปิดภาพขยาย"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Center Image + Left/Right Navigation Arrows */}
          <div className="relative flex w-full max-w-5xl flex-1 items-center justify-center overflow-hidden py-3">
            {lightboxImages.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  stepLightbox(-1)
                }}
                className="absolute left-1 z-20 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#D4AF6A]/60 bg-[#151311]/80 text-[#F7E7B4] shadow-lg backdrop-blur-xs transition hover:scale-105 hover:bg-[#D4AF6A] hover:text-[#231600] sm:left-3 sm:h-12 sm:w-12"
                aria-label="รูปก่อนหน้า"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <img
              src={lightboxImg}
              alt={product.name}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[72vh] max-w-[88vw] rounded-2xl object-contain shadow-2xl sm:max-w-[78vw]"
            />

            {lightboxImages.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  stepLightbox(1)
                }}
                className="absolute right-1 z-20 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#D4AF6A]/60 bg-[#151311]/80 text-[#F7E7B4] shadow-lg backdrop-blur-xs transition hover:scale-105 hover:bg-[#D4AF6A] hover:text-[#231600] sm:right-3 sm:h-12 sm:w-12"
                aria-label="รูปถัดไป"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {/* Bottom Thumbnail Strip */}
          {lightboxImages.length > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-w-full items-center gap-2 overflow-x-auto rounded-2xl border border-white/15 bg-black/50 p-2 backdrop-blur-xs"
            >
              {lightboxImages.map((img, idx) => {
                const active = img === lightboxImg
                return (
                  <button
                    key={`lb-${img}-${idx}`}
                    type="button"
                    onClick={() => setLightboxImg(img)}
                    className={`h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 bg-white/10 transition sm:h-16 sm:w-16 ${
                      active
                        ? 'scale-105 border-[#F7E7B4] ring-2 ring-[#D4AF6A]/70'
                        : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt={`รูปที่ ${idx + 1}`} className="h-full w-full object-cover" />
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ===== SIZE CHART MODAL ===== */}
      {sizeChartOpen && product.sizeChartUrl && (
        <div
          onClick={() => setSizeChartOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#151311]/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-2xl overflow-hidden rounded-3xl border border-[#D4AF6A]/40 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFECE7] px-5 py-3.5">
              <span className="font-headline text-sm font-bold text-[#1E1B18]">ตารางขนาดสินค้า</span>
              <button
                type="button"
                onClick={() => setSizeChartOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E5E3DF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[78vh] overflow-auto p-4">
              <img src={product.sizeChartUrl} alt="ตารางขนาด" className="w-full rounded-xl object-contain" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
