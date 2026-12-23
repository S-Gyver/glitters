import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Gift,
  GripVertical,
  Image as ImageIcon,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  X,
} from 'lucide-react'
import {
  CATEGORIES,
  DEFAULT_HOMEPAGE_CONFIG,
  PROMO_THEMES,
  formatTHB,
  mergeHomepageConfig,
} from '../../lib/supabaseStore'

const SECTION_META = {
  hero: { label: 'Hero Banner (แบนเนอร์หลัก + 3 สินค้าเด่น)', desc: 'แบนเนอร์ใหญ่ด้านบนสุดพร้อมปุ่ม CTA และรูปสินค้า 3 ช่อง' },
  categories: { label: 'แถบการ์ดหมวดหมู่', desc: 'การ์ดหมวดหมู่แนวนอน + ปุ่มดูทั้งหมด (ลากสลับ/เพิ่ม/ลบได้)' },
  recommended: { label: 'โซนสินค้าแนะนำ', desc: 'กริดสินค้าแนะนำ 5 คอลัมน์ (ตั้งชื่อหัวข้อ/จำนวน/ปักหมุดสินค้าได้)' },
  promos: { label: 'การ์ดโปรโมชันทูโทน', desc: 'การ์ดโปรโมชันลดราคา/ส่งฟรี/คอลเลกชัน (ลากสลับ/เพิ่ม/ลบ/เปลี่ยนสีได้)' },
  catalog: { label: 'โซนคอลเลกชันทั้งหมด', desc: 'แถบตัวกรองหมวดหมู่และรายการสินค้าทั้งหมดในร้าน' },
  banner: { label: 'แบนเนอร์ VIP ด้านล่าง', desc: 'แบนเนอร์เชิญแชท/แอดไลน์ + การ์ดจุดเด่นร้านด้านขวา' },
}

const TRUST_ICONS = {
  truck: Truck,
  shield: ShieldCheck,
  gift: Gift,
  sparkles: Sparkles,
}

function reorderList(list, fromIdx, toIdx) {
  if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length) {
    return list
  }
  const copy = [...list]
  const [moved] = copy.splice(fromIdx, 1)
  copy.splice(toIdx, 0, moved)
  return copy
}

function ProductPickerField({ products, selectedProductId, customImageUrl, onChangeProduct, onChangeCustomUrl }) {
  const [q, setQ] = useState('')
  const [openPicker, setOpenPicker] = useState(false)

  const selectedProd = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId],
  )

  const matches = useMemo(() => {
    if (!q.trim()) return products.slice(0, 24)
    const low = q.trim().toLowerCase()
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(low) ||
          String(p.sku || '').toLowerCase().includes(low) ||
          String(p.categoryLabel || '').toLowerCase().includes(low),
      )
      .slice(0, 30)
  }, [products, q])

  return (
    <div className="space-y-2.5 rounded-xl border border-outline-variant bg-surface-container-low p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-on-surface">เลือกรูปจากสินค้าในคลัง หรือวางลิงก์รูปเอง</span>
        <button
          type="button"
          onClick={() => setOpenPicker((v) => !v)}
          className="cursor-pointer rounded-md border border-champagne bg-secondary-container/70 px-2.5 py-1 text-[11px] font-bold text-on-secondary-container hover:bg-secondary-container"
        >
          {openPicker ? 'ปิดรายการสินค้า' : 'เลือกสินค้าจากคลัง'}
        </button>
      </div>

      {selectedProd && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-champagne/60 bg-white p-2">
          <div className="flex min-w-0 items-center gap-2">
            {selectedProd.image && (
              <img src={selectedProd.image} alt="" className="h-9 w-9 shrink-0 rounded object-cover" />
            )}
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-on-surface">{selectedProd.name}</div>
              <div className="font-mono text-[10px] text-secondary">
                {selectedProd.sku || selectedProd.id} · {formatTHB(selectedProd.price)}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onChangeProduct('')}
            className="shrink-0 cursor-pointer rounded p-1 text-on-surface-variant hover:bg-error-container hover:text-on-error-container"
            title="ล้างสินค้าที่เลือก (ใช้ระบบสุ่มอัตโนมัติ)"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {openPicker && (
        <div className="space-y-2 rounded-lg border border-outline-variant bg-white p-2.5">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-on-surface-variant" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ค้นหาชื่อสินค้า หรือรหัส SKU..."
              className="w-full rounded-md border border-outline-variant bg-surface-container-low py-1.5 pl-8 pr-3 text-xs outline-none focus:border-primary"
            />
          </div>
          <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
            {matches.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onChangeProduct(p.id)
                  setOpenPicker(false)
                }}
                className={`flex cursor-pointer items-center gap-2 rounded-md border p-1.5 text-left transition ${
                  p.id === selectedProductId
                    ? 'border-champagne bg-secondary-container/50'
                    : 'border-outline-variant/60 hover:border-primary'
                }`}
              >
                {p.image && <img src={p.image} alt="" className="h-8 w-8 shrink-0 rounded object-cover" />}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-semibold">{p.name}</div>
                  <div className="font-mono text-[10px] text-on-surface-variant">{p.sku} · {formatTHB(p.price)}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-on-surface-variant">
          <ImageIcon className="h-3 w-3" />
          หรือวางลิงก์รูปภาพเอง (URL) — จะใช้แทนรูปสินค้าอัตโนมัติ
        </label>
        <input
          type="url"
          value={customImageUrl || ''}
          onChange={(e) => onChangeCustomUrl(e.target.value)}
          placeholder="https://... (เว้นว่างไว้เพื่อใช้รูปจากสินค้าที่เลือก)"
          className="w-full rounded-md border border-outline-variant bg-white px-2.5 py-1.5 text-xs outline-none focus:border-primary"
        />
      </div>
    </div>
  )
}

export default function AdminHomepageTab({
  homepageConfig,
  products = [],
  storeSettings,
  onSaveHomepage,
  onOpenStorefront,
}) {
  const [draft, setDraft] = useState(() => mergeHomepageConfig(homepageConfig))
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  // Drag states
  const [dragSectionIdx, setDragSectionIdx] = useState(null)
  const [dragCard, setDragCard] = useState(null) // { group: 'categories'|'promos'|'trust', idx: number }
  const [activeHeroSlotIdx, setActiveHeroSlotIdx] = useState(null)
  const [interactingHeroIdx, setInteractingHeroIdx] = useState(null)
  const heroCanvasRef = useRef(null)

  const getSlotRect = (slot, idx) => {
    if (
      typeof slot.x === 'number' &&
      typeof slot.y === 'number' &&
      typeof slot.w === 'number' &&
      typeof slot.h === 'number'
    ) {
      return { x: slot.x, y: slot.y, w: slot.w, h: slot.h }
    }
    const defaults = [
      { x: 52, y: 8, w: 22, h: 84 },
      { x: 76, y: 8, w: 21, h: 40 },
      { x: 76, y: 52, w: 21, h: 40 },
      { x: 28, y: 52, w: 22, h: 40 },
      { x: 28, y: 8, w: 22, h: 40 },
      { x: 4, y: 10, w: 24, h: 80 },
    ]
    return defaults[idx % defaults.length]
  }

  // Freeform Drag-Move OR 8-Way Resize (n, s, e, w, nw, ne, sw, se) on Hero Canvas
  const handleHeroPointerDown = (e, sIdx, slot, mode = 'move') => {
    e.preventDefault()
    e.stopPropagation()
    const canvasEl = heroCanvasRef.current
    if (!canvasEl) return
    const cRect = canvasEl.getBoundingClientRect()
    if (!cRect.width || !cRect.height) return

    const startX = e.clientX
    const startY = e.clientY
    const orig = getSlotRect(slot, sIdx)
    const minW = 10
    const minH = 16
    let moved = false

    setActiveHeroSlotIdx(sIdx)
    setInteractingHeroIdx(sIdx)

    const onMove = (ev) => {
      const dxPx = ev.clientX - startX
      const dyPx = ev.clientY - startY
      if (!moved && Math.hypot(dxPx, dyPx) >= 4) moved = true
      if (!moved) return

      const dxPct = (dxPx / cRect.width) * 100
      const dyPct = (dyPx / cRect.height) * 100

      let { x, y, w, h } = orig

      if (mode === 'move') {
        x = Math.max(0, Math.min(100 - w, orig.x + dxPct))
        y = Math.max(0, Math.min(100 - h, orig.y + dyPct))
      } else {
        if (mode.includes('e')) {
          w = Math.max(minW, Math.min(100 - orig.x, orig.w + dxPct))
        }
        if (mode.includes('s')) {
          h = Math.max(minH, Math.min(100 - orig.y, orig.h + dyPct))
        }
        if (mode.includes('w')) {
          const maxShift = orig.w - minW
          const shift = Math.max(-orig.x, Math.min(maxShift, dxPct))
          x = orig.x + shift
          w = orig.w - shift
        }
        if (mode.includes('n')) {
          const maxShift = orig.h - minH
          const shift = Math.max(-orig.y, Math.min(maxShift, dyPct))
          y = orig.y + shift
          h = orig.h - shift
        }
      }

      const nextRect = {
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        w: Math.round(w * 10) / 10,
        h: Math.round(h * 10) / 10,
      }

      updateSection('hero', (hSec) => ({
        featuredSlots: hSec.featuredSlots.map((s, i) => (i === sIdx ? { ...s, ...nextRect } : s)),
      }))
    }

    const onUp = () => {
      setInteractingHeroIdx(null)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      if (!moved && mode === 'move') {
        setEditor({ type: 'heroSlot', idx: sIdx })
      }
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const handleAddHeroSlot = () => {
    if ((draft.sections.hero.featuredSlots || []).length >= 6) return
    const nextIdx = draft.sections.hero.featuredSlots.length
    const newSlot = {
      id: `slot-${Date.now().toString(36)}`,
      productId: '',
      customImageUrl: '',
      badgeText: '',
      x: Math.min(72, 48 + ((nextIdx * 8) % 26)),
      y: Math.min(54, 8 + ((nextIdx * 10) % 44)),
      w: 22,
      h: 42,
    }
    updateSection('hero', (h) => ({ featuredSlots: [...h.featuredSlots, newSlot] }))
    setActiveHeroSlotIdx(nextIdx)
    setEditor({ type: 'heroSlot', idx: nextIdx })
  }

  const handleAutoArrangeHeroSlots = () => {
    updateSection('hero', (h) => {
      const list = h.featuredSlots || []
      const n = list.length
      const arranged = list.map((s, i) => {
        if (n === 1) return { ...s, x: 52, y: 8, w: 45, h: 84 }
        if (n === 2) return { ...s, x: i === 0 ? 52 : 76, y: 8, w: 22, h: 84 }
        if (n === 3) {
          if (i === 0) return { ...s, x: 52, y: 8, w: 22, h: 84 }
          if (i === 1) return { ...s, x: 76, y: 8, w: 21, h: 40 }
          return { ...s, x: 76, y: 52, w: 21, h: 40 }
        }
        const cols = 2
        const rows = Math.ceil(n / cols)
        const gapX = 2.5
        const gapY = 4
        const areaStartX = 50
        const areaW = 47
        const cellW = Math.round(((areaW - gapX) / cols) * 10) / 10
        const cellH = Math.round(((84 - gapY * (rows - 1)) / rows) * 10) / 10
        const col = i % cols
        const row = Math.floor(i / cols)
        return {
          ...s,
          x: Math.round((areaStartX + col * (cellW + gapX)) * 10) / 10,
          y: Math.round((8 + row * (cellH + gapY)) * 10) / 10,
          w: cellW,
          h: cellH,
        }
      })
      return { featuredSlots: arranged }
    })
  }

  // Active editor modal: null | { type: 'hero'|'heroSlot'|'categoryCard'|'recommended'|'promoCard'|'catalog'|'banner'|'trustItem', idx?: number }
  const [editor, setEditor] = useState(null)

  useEffect(() => {
    setDraft(mergeHomepageConfig(homepageConfig))
    setDirty(false)
  }, [homepageConfig])

  const updateDraft = (updater) => {
    setDraft((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      return next
    })
    setDirty(true)
  }

  const updateSection = (secKey, patch) => {
    updateDraft((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [secKey]: {
          ...prev.sections[secKey],
          ...(typeof patch === 'function' ? patch(prev.sections[secKey]) : patch),
        },
      },
    }))
  }

  const handleSave = async () => {
    if (saving) return
    setSaving(true)
    try {
      await onSaveHomepage(draft)
      setDirty(false)
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    if (!confirm('ต้องการรีเซ็ตเลย์เอาต์และข้อความหน้าหลักทั้งหมดกลับเป็นค่าเริ่มต้นใช่หรือไม่?')) return
    setDraft(JSON.parse(JSON.stringify(DEFAULT_HOMEPAGE_CONFIG)))
    setDirty(true)
  }

  // Helper to resolve preview image for hero slots / categories / promos
  const inStockWithImage = useMemo(
    () => products.filter((p) => p.image && (p.stock ?? 0) > 0),
    [products],
  )
  const fallbackPool = inStockWithImage.length >= 4 ? inStockWithImage : products.filter((p) => p.image)

  const resolveHeroSlot = (slot, idx) => {
    const picked = slot.productId ? products.find((p) => p.id === slot.productId) : null
    const autoProd =
      idx === 0
        ? fallbackPool.find((p) => p.category === 'dress') || fallbackPool[0]
        : idx === 1
        ? fallbackPool.find((p) => p.category === 'bag') || fallbackPool[1]
        : fallbackPool.find((p) => p.category === 'top') || fallbackPool[2]
    const prod = picked || autoProd
    return {
      image: slot.customImageUrl || prod?.image || '',
      name: prod?.name || `สินค้าเด่น #${idx + 1}`,
      price: prod?.price || 0,
      badgeText: slot.badgeText || '',
    }
  }

  const resolveCategoryThumb = (item) => {
    if (item.customImageUrl) return item.customImageUrl
    const match =
      products.find((p) => p.category === item.categoryId && p.image && (p.stock ?? 0) > 0) ||
      products.find((p) => p.category === item.categoryId && p.image)
    return match?.image || ''
  }

  const resolvePromoThumb = (item, idx) => {
    if (item.customImageUrl) return item.customImageUrl
    if (item.productId) {
      const p = products.find((x) => x.id === item.productId)
      if (p?.image) return p.image
    }
    if (item.actionType === 'category' && item.actionValue) {
      const p = products.find((x) => x.category === item.actionValue && x.image)
      if (p?.image) return p.image
    }
    return fallbackPool[idx % Math.max(1, fallbackPool.length)]?.image || ''
  }

  // Add new cards
  const handleAddCategoryCard = () => {
    const newItem = {
      id: `cat-${Date.now().toString(36)}`,
      categoryId: 'set',
      title: 'หมวดหมู่ใหม่',
      subtitle: 'คำอธิบายสั้นๆ',
      customImageUrl: '',
    }
    const nextIdx = draft.sections.categories.items.length
    updateSection('categories', (sec) => ({ items: [...sec.items, newItem] }))
    setEditor({ type: 'categoryCard', idx: nextIdx })
  }

  const handleAddPromoCard = () => {
    const newItem = {
      id: `promo-${Date.now().toString(36)}`,
      label: 'โปรพิเศษ',
      bigText: 'SALE',
      desc: 'ช้อปครบเงื่อนไขรับสิทธิ์ทันที',
      btnText: 'กดรับสิทธิ์',
      theme: 'gold',
      actionType: 'category',
      actionValue: 'all',
      productId: '',
      customImageUrl: '',
    }
    const nextIdx = draft.sections.promos.items.length
    updateSection('promos', (sec) => ({ items: [...sec.items, newItem] }))
    setEditor({ type: 'promoCard', idx: nextIdx })
  }

  const handleAddTrustItem = () => {
    const newItem = {
      id: `t-${Date.now().toString(36)}`,
      icon: 'sparkles',
      title: 'จุดเด่นใหม่ของร้าน',
      desc: 'คำอธิบายสั้นๆ สำหรับลูกค้า',
    }
    const nextIdx = draft.sections.banner.trustItems.length
    updateSection('banner', (sec) => ({ trustItems: [...sec.trustItems, newItem] }))
    setEditor({ type: 'trustItem', idx: nextIdx })
  }

  return (
    <div className="space-y-4">
      {/* ===== STICKY BUILDER ACTION BAR ===== */}
      <div className="sticky top-[62px] z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-champagne/60 bg-primary px-4 py-3 text-on-primary shadow-lg">
        <div className="flex flex-wrap items-center gap-2.5">
          <Sparkles className="h-4 w-4 text-gold-foil" />
          <div>
            <div className="flex items-center gap-2 text-xs font-bold sm:text-sm">
              <span>Visual Homepage Builder (ลากวาง &amp; แก้ไขหน้าหลักแบบไม่ต้องแก้โค้ด)</span>
              {dirty && (
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  ยังไม่บันทึก
                </span>
              )}
            </div>
            <p className="text-[11px] text-platinum/80">
              ลากแถบ ⋮⋮ เพื่อสลับลำดับโซน หรือลากการ์ดภายในแต่ละโซนเพื่อเรียงใหม่ · คลิกการ์ดเพื่อแก้ไขข้อความและรูปภาพ
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-platinum hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            ค่าเริ่มต้น
          </button>
          <button
            type="button"
            onClick={onOpenStorefront}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-champagne/50 bg-primary-container px-3 py-2 text-xs font-semibold text-gold-foil hover:bg-champagne hover:text-on-champagne"
          >
            <Eye className="h-3.5 w-3.5" />
            ดูหน้าร้าน
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="metallic-gold-foil glitter-shimmer inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-[#231600] shadow-md disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'กำลังบันทึก...' : 'บันทึกขึ้นหน้าร้าน'}
          </button>
        </div>
      </div>

      {/* ===== VISUAL HOMEPAGE CANVAS (DRAG & DROP SECTIONS) ===== */}
      <div className="space-y-5 rounded-2xl border border-outline-variant bg-[#F4F4F6] p-3 sm:p-5">
        {draft.sectionOrder.map((secId, secIdx) => {
          const sec = draft.sections[secId]
          const meta = SECTION_META[secId]
          if (!sec || !meta) return null

          return (
            <div
              key={secId}
              draggable
              onDragStart={(e) => {
                if (dragCard) return
                setDragSectionIdx(secIdx)
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(e) => {
                if (dragSectionIdx !== null && dragSectionIdx !== secIdx) e.preventDefault()
              }}
              onDrop={(e) => {
                if (dragSectionIdx !== null && dragSectionIdx !== secIdx) {
                  e.preventDefault()
                  updateDraft((prev) => ({
                    ...prev,
                    sectionOrder: reorderList(prev.sectionOrder, dragSectionIdx, secIdx),
                  }))
                }
                setDragSectionIdx(null)
              }}
              onDragEnd={() => setDragSectionIdx(null)}
              className={`rounded-2xl border-2 transition ${
                dragSectionIdx === secIdx
                  ? 'border-champagne opacity-60'
                  : sec.visible
                  ? 'border-transparent bg-white/60 hover:border-champagne/60'
                  : 'border-dashed border-outline-variant bg-surface-container/60 opacity-60'
              } p-2.5 sm:p-3.5`}
            >
              {/* Section Builder Header Bar */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-outline-variant/80 bg-white px-3 py-2 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span
                    className="flex cursor-grab items-center gap-1 rounded bg-surface-container-low px-1.5 py-1 text-on-surface-variant active:cursor-grabbing"
                    title="ลากเพื่อสลับลำดับโซน"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-on-surface">
                      <span>{meta.label}</span>
                      {!sec.visible && (
                        <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-[10px] font-semibold text-on-surface-variant">
                          ซ่อนอยู่
                        </span>
                      )}
                    </div>
                    <p className="hidden text-[10.5px] text-on-surface-variant sm:block">{meta.desc}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={secIdx === 0}
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        sectionOrder: reorderList(prev.sectionOrder, secIdx, secIdx - 1),
                      }))
                    }
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-outline-variant bg-surface-container-low text-on-surface disabled:opacity-30"
                    title="เลื่อนขึ้น"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={secIdx === draft.sectionOrder.length - 1}
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        sectionOrder: reorderList(prev.sectionOrder, secIdx, secIdx + 1),
                      }))
                    }
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-outline-variant bg-surface-container-low text-on-surface disabled:opacity-30"
                    title="เลื่อนลง"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSection(secId, { visible: !sec.visible })}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                      sec.visible
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-outline-variant bg-surface-container-low text-on-surface-variant'
                    }`}
                  >
                    {sec.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    <span>{sec.visible ? 'แสดง' : 'ซ่อน'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditor({ type: secId })}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-[11px] font-semibold text-gold-foil hover:bg-primary-container"
                  >
                    <Pencil className="h-3 w-3" />
                    แก้ไขข้อความ
                  </button>
                </div>
              </div>

              {/* ===== 1. FULL-BLEED HERO FREEFORM CANVAS PREVIEW ===== */}
              {secId === 'hero' && (
                <div className="space-y-2.5">
                  <div
                    ref={heroCanvasRef}
                    onPointerDown={() => setActiveHeroSlotIdx(null)}
                    className="glitter-hero-bg relative min-h-[420px] w-full overflow-hidden rounded-[22px] border-2 border-dashed border-[#D4AF6A]/65 text-white sm:min-h-[460px]"
                  >
                    {/* LAYER 1 (BEHIND TEXT): Full-Hero Freeform Draggable & 8-Way Resizable Cards */}
                    {(sec.featuredSlots || []).map((slot, sIdx) => {
                      const resolved = resolveHeroSlot(slot, sIdx)
                      const rect = getSlotRect(slot, sIdx)
                      const isActive = activeHeroSlotIdx === sIdx || interactingHeroIdx === sIdx
                      return (
                        <div
                          key={slot.id || sIdx}
                          onPointerDown={(e) => handleHeroPointerDown(e, sIdx, slot, 'move')}
                          style={{
                            left: `${rect.x}%`,
                            top: `${rect.y}%`,
                            width: `${rect.w}%`,
                            height: `${rect.h}%`,
                            zIndex: isActive ? 25 : 10 + sIdx,
                          }}
                          className={`group absolute cursor-move touch-none select-none rounded-[18px] border-2 bg-white/10 p-1 transition-shadow ${
                            isActive
                              ? 'border-[#FFF3CA] shadow-[0_0_0_2px_rgba(247,231,180,0.55),0_18px_36px_-10px_rgba(0,0,0,0.65)]'
                              : 'border-[#D4AF6A]/70 hover:border-[#FFF3CA]'
                          }`}
                        >
                          <div className="relative h-full w-full overflow-hidden rounded-[13px] bg-[#12100E]">
                            {resolved.image && slot.imageFit !== 'cover' && (
                              <img
                                src={resolved.image}
                                alt=""
                                aria-hidden="true"
                                draggable={false}
                                className="pointer-events-none absolute inset-0 h-full w-full scale-115 object-cover blur-xl brightness-75 saturate-125"
                              />
                            )}
                            {resolved.image && (
                              <img
                                src={resolved.image}
                                alt=""
                                draggable={false}
                                className={`pointer-events-none relative z-10 h-full w-full object-center ${
                                  slot.imageFit === 'cover' ? 'object-cover' : 'object-contain'
                                }`}
                              />
                            )}

                            {/* Top controls: size info + edit + delete */}
                            <div className="absolute left-2 right-2 top-2 z-20 flex items-center justify-between gap-1">
                              <span className="rounded-full bg-black/70 px-2 py-0.5 font-mono text-[9.5px] font-bold text-[#E5E7EB]">
                                {Math.round(rect.w)}%×{Math.round(rect.h)}%
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onPointerDown={(e) => e.stopPropagation()}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setEditor({ type: 'heroSlot', idx: sIdx })
                                  }}
                                  className="cursor-pointer rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-bold text-[#F7E7B4] hover:bg-black"
                                  title="เปลี่ยนรูป/สินค้า"
                                >
                                  ✏️ #{sIdx + 1}
                                </button>
                                {(sec.featuredSlots || []).length > 1 && (
                                  <button
                                    type="button"
                                    onPointerDown={(e) => e.stopPropagation()}
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      updateSection('hero', (h) => ({
                                        featuredSlots: h.featuredSlots.filter((_, i) => i !== sIdx),
                                      }))
                                    }}
                                    className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-rose-600/90 text-white hover:bg-rose-500"
                                    title="ลบการ์ดนี้"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 to-transparent p-2.5">
                              {resolved.badgeText && (
                                <span className="metallic-gold-foil rounded-full px-2 py-0.5 text-[9px] font-bold">
                                  {resolved.badgeText}
                                </span>
                              )}
                              <div className="mt-0.5 truncate text-[11px] font-semibold text-white">
                                {resolved.name}
                              </div>
                              <div className="font-mono text-[10px] font-bold text-[#F7E7B4]">
                                {formatTHB(resolved.price)}
                              </div>
                            </div>
                          </div>

                          {/* 4 EDGE RESIZE HANDLES (Top, Bottom, Left, Right) */}
                          <div
                            onPointerDown={(e) => handleHeroPointerDown(e, sIdx, slot, 'n')}
                            title="ลากขอบบนเพื่อย่อ-ขยาย"
                            className="absolute -top-1.5 left-4 right-4 z-30 h-3 cursor-ns-resize"
                          >
                            <span className="mx-auto mt-1 block h-1 w-8 rounded-full bg-[#F7E7B4]/90 opacity-0 shadow transition group-hover:opacity-100" />
                          </div>
                          <div
                            onPointerDown={(e) => handleHeroPointerDown(e, sIdx, slot, 's')}
                            title="ลากขอบล่างเพื่อย่อ-ขยาย"
                            className="absolute -bottom-1.5 left-4 right-4 z-30 h-3 cursor-ns-resize"
                          >
                            <span className="mx-auto mt-1 block h-1 w-8 rounded-full bg-[#F7E7B4]/90 opacity-0 shadow transition group-hover:opacity-100" />
                          </div>
                          <div
                            onPointerDown={(e) => handleHeroPointerDown(e, sIdx, slot, 'w')}
                            title="ลากขอบซ้ายเพื่อย่อ-ขยาย"
                            className="absolute bottom-4 -left-1.5 top-4 z-30 w-3 cursor-ew-resize"
                          >
                            <span className="ml-1 mt-[calc(50%-16px)] block h-8 w-1 rounded-full bg-[#F7E7B4]/90 opacity-0 shadow transition group-hover:opacity-100" />
                          </div>
                          <div
                            onPointerDown={(e) => handleHeroPointerDown(e, sIdx, slot, 'e')}
                            title="ลากขอบขวาเพื่อย่อ-ขยาย"
                            className="absolute bottom-4 -right-1.5 top-4 z-30 w-3 cursor-ew-resize"
                          >
                            <span className="ml-1 mt-[calc(50%-16px)] block h-8 w-1 rounded-full bg-[#F7E7B4]/90 opacity-0 shadow transition group-hover:opacity-100" />
                          </div>

                          {/* 4 CORNER RESIZE HANDLES */}
                          <div
                            onPointerDown={(e) => handleHeroPointerDown(e, sIdx, slot, 'nw')}
                            className="absolute -left-1.5 -top-1.5 z-30 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-[#231600] bg-[#F7E7B4] opacity-0 shadow transition group-hover:opacity-100"
                          />
                          <div
                            onPointerDown={(e) => handleHeroPointerDown(e, sIdx, slot, 'ne')}
                            className="absolute -right-1.5 -top-1.5 z-30 h-3.5 w-3.5 cursor-nesw-resize rounded-full border-2 border-[#231600] bg-[#F7E7B4] opacity-0 shadow transition group-hover:opacity-100"
                          />
                          <div
                            onPointerDown={(e) => handleHeroPointerDown(e, sIdx, slot, 'sw')}
                            className="absolute -bottom-1.5 -left-1.5 z-30 h-3.5 w-3.5 cursor-nesw-resize rounded-full border-2 border-[#231600] bg-[#F7E7B4] opacity-0 shadow transition group-hover:opacity-100"
                          />
                          <div
                            onPointerDown={(e) => handleHeroPointerDown(e, sIdx, slot, 'se')}
                            className="absolute -bottom-1.5 -right-1.5 z-30 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-[#231600] bg-[#F7E7B4] shadow transition hover:scale-125"
                          />
                        </div>
                      )
                    })}

                    {/* LAYER 2 (FLOATING ABOVE CARDS): Hero Text & CTA */}
                    <div className="pointer-events-none relative z-30 flex min-h-[420px] items-center p-6 sm:min-h-[460px] sm:p-10">
                      <div
                        onClick={() => setEditor({ type: 'hero' })}
                        className="pointer-events-auto max-w-md cursor-pointer space-y-3 rounded-2xl border border-transparent bg-black/25 p-4 backdrop-blur-[2px] transition hover:border-[#F7E7B4]/60 hover:bg-black/40"
                        title="คลิกเพื่อแก้ไขข้อความ Hero (รูปภาพสามารถลากไปไว้ด้านหลังข้อความนี้ได้)"
                      >
                        <span className="metallic-silver-foil inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-bold text-[#1E1B18]">
                          <Sparkles className="h-3 w-3 text-[#8A652A]" />
                          {String(sec.badge || '').replace('{count}', String(products.length))}
                        </span>
                        <h2 className="font-headline text-2xl font-bold leading-tight drop-shadow sm:text-3xl">
                          <span className="text-white">{sec.titleLine1}</span>
                          <br />
                          <span className="metallic-gold-text">{sec.titleLine2}</span>
                        </h2>
                        <p className="text-xs leading-relaxed text-[#E5E7EB] drop-shadow-xs">{sec.subtitle}</p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <span className="metallic-gold-foil inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-[#231600]">
                            {sec.primaryBtnText} <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold text-white">
                            {sec.secondaryBtnText}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Hero Canvas Quick Toolbar */}
                  <div className="flex flex-wrap items-center gap-2">
                    {(sec.featuredSlots || []).length < 6 && (
                      <button
                        type="button"
                        onClick={handleAddHeroSlot}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-champagne bg-secondary-container/40 px-3.5 py-2 text-xs font-bold text-on-secondary-container transition hover:bg-secondary-container"
                      >
                        <Plus className="h-4 w-4" />
                        เพิ่มการ์ดรูปใน Hero ({(sec.featuredSlots || []).length}/6)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleAutoArrangeHeroSlots}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-outline-variant bg-white px-3 py-2 text-[11px] font-semibold text-on-surface hover:border-primary"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      จัดเรียงฝั่งขวาอัตโนมัติ
                    </button>
                    <span className="ml-auto text-[11px] text-on-surface-variant">
                      💡 ลากรูปไปวางด้านหลังข้อความ หรือยืดให้เต็ม 100% เป็นภาพพื้นหลังได้เลย
                    </span>
                  </div>
                </div>
              )}

              {/* ===== 2. CATEGORIES STRIP PREVIEW (DRAG & DROP CARDS + ADD/DELETE) ===== */}
              {secId === 'categories' && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {sec.items.map((item, cIdx) => {
                    const thumb = resolveCategoryThumb(item)
                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) => {
                          e.stopPropagation()
                          setDragCard({ group: 'categories', idx: cIdx })
                        }}
                        onDragOver={(e) => {
                          if (dragCard?.group === 'categories' && dragCard.idx !== cIdx) e.preventDefault()
                        }}
                        onDrop={(e) => {
                          e.stopPropagation()
                          if (dragCard?.group === 'categories' && dragCard.idx !== cIdx) {
                            updateSection('categories', (c) => ({
                              items: reorderList(c.items, dragCard.idx, cIdx),
                            }))
                          }
                          setDragCard(null)
                        }}
                        onDragEnd={() => setDragCard(null)}
                        onClick={() => setEditor({ type: 'categoryCard', idx: cIdx })}
                        className="group relative flex min-h-[118px] cursor-pointer flex-col justify-between overflow-hidden rounded-[18px] border border-[#E5E3DF] bg-white p-3.5 text-left transition hover:border-champagne hover:shadow-md"
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            updateSection('categories', (c) => ({
                              items: c.items.filter((_, i) => i !== cIdx),
                            }))
                          }}
                          className="absolute right-1.5 top-1.5 z-20 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white/90 text-rose-600 opacity-0 shadow-xs transition group-hover:opacity-100 hover:bg-rose-50"
                          title="ลบการ์ดนี้"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                        <div className="relative z-10 max-w-[76%]">
                          <div className="text-xs font-bold text-[#1E1B18]">{item.title}</div>
                          <div className="mt-0.5 text-[10.5px] text-[#7D766F]">{item.subtitle}</div>
                          <span className="mt-1.5 inline-block rounded bg-[#F4F3F0] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#8A652A]">
                            ⋮⋮ ลาก / คลิกแก้
                          </span>
                        </div>
                        {thumb && (
                          <div className="pointer-events-none absolute -bottom-2 -right-2 h-14 w-14 overflow-hidden rounded-tl-[16px] border-l-2 border-t-2 border-[#F3E5AB]">
                            <img src={thumb} alt="" className="h-full w-full object-cover" />
                          </div>
                        )}
                      </div>
                    )
                  })}

                  {/* Add Category Card Button */}
                  <button
                    type="button"
                    onClick={handleAddCategoryCard}
                    className="flex min-h-[118px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[18px] border-2 border-dashed border-champagne/70 bg-secondary-container/25 p-3 text-xs font-bold text-secondary transition hover:bg-secondary-container/50"
                  >
                    <Plus className="h-5 w-5" />
                    <span>เพิ่มการ์ดหมวดหมู่</span>
                  </button>
                </div>
              )}

              {/* ===== 3. RECOMMENDED PREVIEW ===== */}
              {secId === 'recommended' && (
                <div
                  onClick={() => setEditor({ type: 'recommended' })}
                  className="cursor-pointer rounded-xl border border-[#E5E3DF] bg-white p-4 transition hover:border-champagne"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-[#8A652A]">{sec.eyebrow}</div>
                      <div className="text-base font-bold text-[#1E1B18]">{sec.title}</div>
                    </div>
                    <span className="rounded-full bg-surface-container-low px-3 py-1 text-xs font-semibold text-on-surface-variant">
                      แสดง {sec.count || 10} ชิ้น {sec.pinnedProductIds?.length ? `· ปักหมุด ${sec.pinnedProductIds.length} ชิ้น` : '(อัตโนมัติ)'}
                    </span>
                  </div>
                </div>
              )}

              {/* ===== 4. PROMO CARDS PREVIEW (DRAG & DROP + ADD/DELETE) ===== */}
              {secId === 'promos' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {sec.items.map((card, pIdx) => {
                    const theme = PROMO_THEMES[card.theme] || PROMO_THEMES.gold
                    const thumb = resolvePromoThumb(card, pIdx)
                    return (
                      <div
                        key={card.id}
                        draggable
                        onDragStart={(e) => {
                          e.stopPropagation()
                          setDragCard({ group: 'promos', idx: pIdx })
                        }}
                        onDragOver={(e) => {
                          if (dragCard?.group === 'promos' && dragCard.idx !== pIdx) e.preventDefault()
                        }}
                        onDrop={(e) => {
                          e.stopPropagation()
                          if (dragCard?.group === 'promos' && dragCard.idx !== pIdx) {
                            updateSection('promos', (p) => ({
                              items: reorderList(p.items, dragCard.idx, pIdx),
                            }))
                          }
                          setDragCard(null)
                        }}
                        onDragEnd={() => setDragCard(null)}
                        onClick={() => setEditor({ type: 'promoCard', idx: pIdx })}
                        className={`group relative flex h-[210px] cursor-pointer flex-col justify-between overflow-hidden rounded-[20px] border border-[#E5E3DF] text-left transition hover:scale-[1.01] hover:shadow-lg ${theme.topBg}`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            updateSection('promos', (p) => ({
                              items: p.items.filter((_, i) => i !== pIdx),
                            }))
                          }}
                          className="absolute right-2 top-2 z-20 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white/90 text-rose-600 opacity-0 shadow-xs transition group-hover:opacity-100 hover:bg-rose-50"
                          title="ลบการ์ดโปรโมชันนี้"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                        <div className="p-4">
                          <div className={`text-[11px] font-bold uppercase ${theme.accentText}`}>{card.label}</div>
                          <div className={`font-display text-3xl font-bold leading-none ${theme.accentText}`}>
                            {card.bigText}
                          </div>
                          <p className="mt-1 line-clamp-1 text-[11px] text-[#4C4640]">{card.desc}</p>
                        </div>
                        <div className={`relative flex h-[92px] items-center justify-between rounded-t-[36px] px-4 ${theme.bottomBg}`}>
                          <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold text-white">
                            {card.btnText || 'กดรับสิทธิ์'} →
                          </span>
                          {thumb && (
                            <img src={thumb} alt="" className="h-16 w-16 rounded-xl border-2 border-white/60 object-cover" />
                          )}
                        </div>
                      </div>
                    )
                  })}

                  <button
                    type="button"
                    onClick={handleAddPromoCard}
                    className="flex h-[210px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed border-champagne/70 bg-secondary-container/25 p-4 text-xs font-bold text-secondary transition hover:bg-secondary-container/50"
                  >
                    <Plus className="h-6 w-6" />
                    <span>เพิ่มการ์ดโปรโมชัน</span>
                  </button>
                </div>
              )}

              {/* ===== 5. CATALOG PREVIEW ===== */}
              {secId === 'catalog' && (
                <div
                  onClick={() => setEditor({ type: 'catalog' })}
                  className="cursor-pointer rounded-xl border border-[#E5E3DF] bg-white p-4 transition hover:border-champagne"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-[#8A652A]">{sec.eyebrow}</div>
                      <div className="text-base font-bold text-[#1E1B18]">
                        {sec.title} ({products.length} รายการ)
                      </div>
                    </div>
                    <span className="rounded-full bg-surface-container-low px-3 py-1 text-xs font-semibold text-on-surface-variant">
                      โหลดครั้งละ {sec.pageSize || 25} ชิ้น
                    </span>
                  </div>
                </div>
              )}

              {/* ===== 6. BOTTOM VIP BANNER PREVIEW ===== */}
              {secId === 'banner' && (
                <div className="glitter-banner-bg rounded-[22px] border border-[#D4AF6A]/45 p-5 text-white sm:p-7">
                  <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
                    <div
                      onClick={() => setEditor({ type: 'banner' })}
                      className="cursor-pointer space-y-2.5 rounded-xl border border-transparent p-2 transition hover:border-[#F7E7B4]/50 hover:bg-white/5 lg:col-span-7"
                    >
                      <span className="metallic-gold-foil inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[10px] font-bold">
                        <Sparkles className="h-3 w-3" /> {sec.badge}
                      </span>
                      <h3 className="font-headline text-xl font-bold leading-snug">
                        {sec.titleLine1}
                        <br />
                        <span className="metallic-silver-text">{sec.titleLine2}</span>
                      </h3>
                      <p className="text-xs text-[#DCDDE2]">{sec.subtitle}</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <span className="metallic-gold-foil rounded-full px-4 py-1.5 text-[11px] font-bold text-[#231600]">
                          {sec.primaryBtnText}
                        </span>
                        <span className="rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-[11px] font-semibold">
                          {sec.secondaryBtnText} →
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 lg:col-span-5">
                      {(sec.trustItems || []).map((t, tIdx) => {
                        const Icon = TRUST_ICONS[t.icon] || Sparkles
                        return (
                          <div
                            key={t.id}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation()
                              setDragCard({ group: 'trust', idx: tIdx })
                            }}
                            onDragOver={(e) => {
                              if (dragCard?.group === 'trust' && dragCard.idx !== tIdx) e.preventDefault()
                            }}
                            onDrop={(e) => {
                              e.stopPropagation()
                              if (dragCard?.group === 'trust' && dragCard.idx !== tIdx) {
                                updateSection('banner', (b) => ({
                                  trustItems: reorderList(b.trustItems, dragCard.idx, tIdx),
                                }))
                              }
                              setDragCard(null)
                            }}
                            onDragEnd={() => setDragCard(null)}
                            onClick={() => setEditor({ type: 'trustItem', idx: tIdx })}
                            className="group relative flex cursor-pointer items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-3 transition hover:border-[#F7E7B4]"
                          >
                            <div className="metallic-gold-foil flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#231600]">
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-white">{t.title}</div>
                              <div className="truncate text-[10.5px] text-[#DCDDE2]">{t.desc}</div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                updateSection('banner', (b) => ({
                                  trustItems: b.trustItems.filter((_, i) => i !== tIdx),
                                }))
                              }}
                              className="cursor-pointer rounded p-1 text-rose-300 opacity-0 transition group-hover:opacity-100 hover:bg-rose-500/20"
                              title="ลบรายการนี้"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )
                      })}
                      <button
                        type="button"
                        onClick={handleAddTrustItem}
                        className="flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl border border-dashed border-[#F7E7B4]/50 py-2 text-[11px] font-bold text-[#F7E7B4] hover:bg-white/10"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        เพิ่มการ์ดจุดเด่นร้าน
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* ===== CLEAN POPUP EDITOR FOR SELECTED SECTION / CARD ===== */}
      {editor && (
        <div
          onClick={() => setEditor(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-champagne/50 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-outline-variant bg-surface-container-low px-5 py-3.5">
              <span className="font-headline text-sm font-bold text-on-surface">
                {editor.type === 'hero' && 'แก้ไขข้อความ Hero Banner'}
                {editor.type === 'heroSlot' && `แก้ไขรูปสินค้าเด่น Hero #${editor.idx + 1}`}
                {editor.type === 'categories' && 'ตั้งค่าแถบหมวดหมู่'}
                {editor.type === 'categoryCard' && 'แก้ไขการ์ดหมวดหมู่'}
                {editor.type === 'recommended' && 'แก้ไขโซนสินค้าแนะนำ'}
                {editor.type === 'promos' && 'ตั้งค่าโซนการ์ดโปรโมชัน'}
                {editor.type === 'promoCard' && 'แก้ไขการ์ดโปรโมชัน'}
                {editor.type === 'catalog' && 'แก้ไขโซนคอลเลกชันทั้งหมด'}
                {editor.type === 'banner' && 'แก้ไขแบนเนอร์ VIP ด้านล่าง'}
                {editor.type === 'trustItem' && 'แก้ไขการ์ดจุดเด่นร้าน'}
              </span>
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-outline-variant bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
              {/* HERO TEXT EDITOR */}
              {editor.type === 'hero' && (
                <>
                  <div>
                    <label className="mb-1 block font-bold">ป้ายแคปซูลด้านบน (ใส่ {'{count}'} เพื่อแสดงจำนวนสินค้าอัตโนมัติ)</label>
                    <input
                      type="text"
                      value={draft.sections.hero.badge}
                      onChange={(e) => updateSection('hero', { badge: e.target.value })}
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold">หัวข้อบรรทัดที่ 1 (สีขาว)</label>
                      <input
                        type="text"
                        value={draft.sections.hero.titleLine1}
                        onChange={(e) => updateSection('hero', { titleLine1: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">หัวข้อบรรทัดที่ 2 (สีทอง)</label>
                      <input
                        type="text"
                        value={draft.sections.hero.titleLine2}
                        onChange={(e) => updateSection('hero', { titleLine2: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold">คำโปรยรายละเอียด</label>
                    <textarea
                      rows={3}
                      value={draft.sections.hero.subtitle}
                      onChange={(e) => updateSection('hero', { subtitle: e.target.value })}
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-bold">ข้อความปุ่มหลัก (สีทอง)</label>
                      <input
                        type="text"
                        value={draft.sections.hero.primaryBtnText}
                        onChange={(e) => updateSection('hero', { primaryBtnText: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">ข้อความปุ่มรอง</label>
                      <input
                        type="text"
                        value={draft.sections.hero.secondaryBtnText}
                        onChange={(e) => updateSection('hero', { secondaryBtnText: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* HERO FEATURED SLOT EDITOR */}
              {editor.type === 'heroSlot' && draft.sections.hero.featuredSlots[editor.idx] && (() => {
                const slot = draft.sections.hero.featuredSlots[editor.idx]
                const rect = getSlotRect(slot, editor.idx)
                const setSlot = (patch) =>
                  updateSection('hero', (h) => ({
                    featuredSlots: h.featuredSlots.map((s, i) => (i === editor.idx ? { ...s, ...patch } : s)),
                  }))
                return (
                  <>
                    <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                        <span>ตำแหน่งและขนาด (%)</span>
                        <button
                          type="button"
                          onClick={() => setSlot({ x: 0, y: 0, w: 100, h: 100 })}
                          className="cursor-pointer rounded-md border border-champagne bg-secondary-container/70 px-2.5 py-0.5 text-[10.5px] font-bold text-on-secondary-container hover:bg-secondary-container"
                        >
                          ขยายเต็มกรอบ (ทำภาพพื้นหลัง)
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-xs">
                        <div>
                          <label className="text-[10px] text-on-surface-variant">ซ้าย (X%)</label>
                          <input
                            type="number"
                            min={0}
                            max={82}
                            value={Math.round(rect.x)}
                            onChange={(e) => setSlot({ x: Math.max(0, Math.min(100 - rect.w, Number(e.target.value) || 0)) })}
                            className="w-full rounded border border-outline-variant bg-white px-2 py-1 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-on-surface-variant">บน (Y%)</label>
                          <input
                            type="number"
                            min={0}
                            max={80}
                            value={Math.round(rect.y)}
                            onChange={(e) => setSlot({ y: Math.max(0, Math.min(100 - rect.h, Number(e.target.value) || 0)) })}
                            className="w-full rounded border border-outline-variant bg-white px-2 py-1 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-on-surface-variant">กว้าง (W%)</label>
                          <input
                            type="number"
                            min={18}
                            max={100}
                            value={Math.round(rect.w)}
                            onChange={(e) => setSlot({ w: Math.max(18, Math.min(100 - rect.x, Number(e.target.value) || 40)) })}
                            className="w-full rounded border border-outline-variant bg-white px-2 py-1 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-on-surface-variant">สูง (H%)</label>
                          <input
                            type="number"
                            min={20}
                            max={100}
                            value={Math.round(rect.h)}
                            onChange={(e) => setSlot({ h: Math.max(20, Math.min(100 - rect.y, Number(e.target.value) || 40)) })}
                            className="w-full rounded border border-outline-variant bg-white px-2 py-1 font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block font-bold">การแสดงผลรูปในกรอบ</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: 'contain', label: 'พอดีภาพ (เห็นครบไม่ตัดขอบ)' },
                          { id: 'cover', label: 'เต็มกรอบ (ขยายครอบเต็ม)' },
                        ].map((opt) => {
                          const active = (slot.imageFit || 'contain') === opt.id
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setSlot({ imageFit: opt.id })}
                              className={`cursor-pointer rounded-lg border py-2 text-xs font-bold transition ${
                                active
                                  ? 'border-primary bg-primary text-gold-foil'
                                  : 'border-outline-variant bg-surface-container-low text-on-surface hover:border-primary'
                              }`}
                            >
                              {opt.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block font-bold">ป้ายกำกับบนรูป (เช่น BEST SELLER / NEW / HOT — เว้นว่างได้)</label>
                      <input
                        type="text"
                        value={slot.badgeText || ''}
                        onChange={(e) => setSlot({ badgeText: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                    <ProductPickerField
                      products={products}
                      selectedProductId={slot.productId}
                      customImageUrl={slot.customImageUrl}
                      onChangeProduct={(pid) => setSlot({ productId: pid })}
                      onChangeCustomUrl={(url) => setSlot({ customImageUrl: url })}
                    />
                  </>
                )
              })()}

              {/* CATEGORIES SECTION SETTINGS */}
              {editor.type === 'categories' && (
                <>
                  <label className="flex cursor-pointer items-center gap-2 font-bold">
                    <input
                      type="checkbox"
                      checked={draft.sections.categories.showSeeAllCard}
                      onChange={(e) => updateSection('categories', { showSeeAllCard: e.target.checked })}
                    />
                    แสดงการ์ดสีทอง "ดูทั้งหมด" ด้านขวาสุด
                  </label>
                  <div>
                    <label className="mb-1 block font-bold">ข้อความบนการ์ดสีทอง</label>
                    <input
                      type="text"
                      value={draft.sections.categories.seeAllLabel}
                      onChange={(e) => updateSection('categories', { seeAllLabel: e.target.value })}
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {/* SINGLE CATEGORY CARD EDITOR */}
              {editor.type === 'categoryCard' && draft.sections.categories.items[editor.idx] && (() => {
                const card = draft.sections.categories.items[editor.idx]
                const setCard = (patch) =>
                  updateSection('categories', (c) => ({
                    items: c.items.map((x, i) => (i === editor.idx ? { ...x, ...patch } : x)),
                  }))
                return (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-bold">ชื่อการ์ด</label>
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) => setCard({ title: e.target.value })}
                          className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold">คำอธิบายสั้น</label>
                        <input
                          type="text"
                          value={card.subtitle}
                          onChange={(e) => setCard({ subtitle: e.target.value })}
                          className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">กดแล้วกรองไปหมวดหมู่ไหน</label>
                      <select
                        value={card.categoryId}
                        onChange={(e) => setCard({ categoryId: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">ลิงก์รูปภาพมุมขวาล่าง (เว้นว่างเพื่อดึงรูปสินค้าในหมวดนี้อัตโนมัติ)</label>
                      <input
                        type="url"
                        value={card.customImageUrl || ''}
                        onChange={(e) => setCard({ customImageUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                  </>
                )
              })()}

              {/* RECOMMENDED SECTION EDITOR */}
              {editor.type === 'recommended' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-bold">คำโปรยเล็กด้านบน</label>
                      <input
                        type="text"
                        value={draft.sections.recommended.eyebrow}
                        onChange={(e) => updateSection('recommended', { eyebrow: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">จำนวนสินค้าที่แสดง</label>
                      <select
                        value={draft.sections.recommended.count}
                        onChange={(e) => updateSection('recommended', { count: Number(e.target.value) })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      >
                        {[5, 10, 15, 20].map((n) => (
                          <option key={n} value={n}>{n} รายการ</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold">หัวข้อหลัก</label>
                    <input
                      type="text"
                      value={draft.sections.recommended.title}
                      onChange={(e) => updateSection('recommended', { title: e.target.value })}
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {/* PROMO CARD EDITOR */}
              {editor.type === 'promoCard' && draft.sections.promos.items[editor.idx] && (() => {
                const card = draft.sections.promos.items[editor.idx]
                const setCard = (patch) =>
                  updateSection('promos', (p) => ({
                    items: p.items.map((x, i) => (i === editor.idx ? { ...x, ...patch } : x)),
                  }))
                return (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block font-bold">คำนำหน้าด้านบน (เช่น ลดเลย / ส่งฟรี)</label>
                        <input
                          type="text"
                          value={card.label}
                          onChange={(e) => setCard({ label: e.target.value })}
                          className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold">ตัวอักษรใหญ่เด่น (เช่น ฿200 / EMS / NEW)</label>
                        <input
                          type="text"
                          value={card.bigText}
                          onChange={(e) => setCard({ bigText: e.target.value })}
                          className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-bold outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-bold">คำอธิบาย</label>
                        <input
                          type="text"
                          value={card.desc}
                          onChange={(e) => setCard({ desc: e.target.value })}
                          className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold">ข้อความบนปุ่ม</label>
                        <input
                          type="text"
                          value={card.btnText || 'กดรับสิทธิ์'}
                          onChange={(e) => setCard({ btnText: e.target.value })}
                          className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    {/* Theme Swatches */}
                    <div>
                      <label className="mb-1.5 block font-bold">โทนสีของการ์ด</label>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {Object.entries(PROMO_THEMES).map(([k, t]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setCard({ theme: k })}
                            className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${
                              card.theme === k ? 'border-primary ring-1 ring-primary' : 'border-outline-variant'
                            }`}
                          >
                            <span className="h-4 w-4 rounded-full" style={{ background: t.swatch }} />
                            <span>{t.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Click Action */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block font-bold">เมื่อลูกค้าคลิกการ์ดนี้</label>
                        <select
                          value={card.actionType || 'category'}
                          onChange={(e) => setCard({ actionType: e.target.value })}
                          className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                        >
                          <option value="voucher">เก็บโค้ดส่วนลด</option>
                          <option value="category">กระโดดไปหมวดหมู่สินค้า</option>
                          <option value="url">เปิดลิงก์ภายนอก (URL)</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block font-bold">
                          {card.actionType === 'voucher'
                            ? 'รหัสโค้ด (เช่น GLITTER200)'
                            : card.actionType === 'url'
                            ? 'ลิงก์ปลายทาง (https://...)'
                            : 'หมวดหมู่ปลายทาง'}
                        </label>
                        {card.actionType === 'category' ? (
                          <select
                            value={card.actionValue || 'all'}
                            onChange={(e) => setCard({ actionValue: e.target.value })}
                            className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                          >
                            {CATEGORIES.map((c) => (
                              <option key={c.id} value={c.id}>{c.label}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={card.actionValue || ''}
                            onChange={(e) => setCard({ actionValue: e.target.value })}
                            className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                          />
                        )}
                      </div>
                    </div>

                    <ProductPickerField
                      products={products}
                      selectedProductId={card.productId}
                      customImageUrl={card.customImageUrl}
                      onChangeProduct={(pid) => setCard({ productId: pid })}
                      onChangeCustomUrl={(url) => setCard({ customImageUrl: url })}
                    />
                  </>
                )
              })()}

              {/* CATALOG SECTION EDITOR */}
              {editor.type === 'catalog' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-bold">คำโปรยเล็กด้านบน</label>
                      <input
                        type="text"
                        value={draft.sections.catalog.eyebrow}
                        onChange={(e) => updateSection('catalog', { eyebrow: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">แสดงครั้งละกี่รายการ</label>
                      <select
                        value={draft.sections.catalog.pageSize || 25}
                        onChange={(e) => updateSection('catalog', { pageSize: Number(e.target.value) })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      >
                        {[15, 25, 40, 60].map((n) => (
                          <option key={n} value={n}>{n} รายการ</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold">หัวข้อหลัก</label>
                    <input
                      type="text"
                      value={draft.sections.catalog.title}
                      onChange={(e) => updateSection('catalog', { title: e.target.value })}
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {/* VIP BANNER TEXT EDITOR */}
              {editor.type === 'banner' && (
                <>
                  <div>
                    <label className="mb-1 block font-bold">ป้ายแคปซูลด้านบน</label>
                    <input
                      type="text"
                      value={draft.sections.banner.badge}
                      onChange={(e) => updateSection('banner', { badge: e.target.value })}
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold">หัวข้อบรรทัดที่ 1</label>
                      <input
                        type="text"
                        value={draft.sections.banner.titleLine1}
                        onChange={(e) => updateSection('banner', { titleLine1: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">หัวข้อบรรทัดที่ 2 (สีเงิน)</label>
                      <input
                        type="text"
                        value={draft.sections.banner.titleLine2}
                        onChange={(e) => updateSection('banner', { titleLine2: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold">รายละเอียด</label>
                    <textarea
                      rows={3}
                      value={draft.sections.banner.subtitle}
                      onChange={(e) => updateSection('banner', { subtitle: e.target.value })}
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-bold">ปุ่มหลัก (แชท)</label>
                      <input
                        type="text"
                        value={draft.sections.banner.primaryBtnText}
                        onChange={(e) => updateSection('banner', { primaryBtnText: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">ปุ่มรอง (LINE)</label>
                      <input
                        type="text"
                        value={draft.sections.banner.secondaryBtnText}
                        onChange={(e) => updateSection('banner', { secondaryBtnText: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* TRUST ITEM EDITOR */}
              {editor.type === 'trustItem' && draft.sections.banner.trustItems[editor.idx] && (() => {
                const item = draft.sections.banner.trustItems[editor.idx]
                const setItem = (patch) =>
                  updateSection('banner', (b) => ({
                    trustItems: b.trustItems.map((x, i) => (i === editor.idx ? { ...x, ...patch } : x)),
                  }))
                return (
                  <>
                    <div>
                      <label className="mb-1 block font-bold">ไอคอน</label>
                      <div className="flex gap-2">
                        {[
                          { id: 'truck', label: 'ขนส่ง' },
                          { id: 'shield', label: 'รับประกัน' },
                          { id: 'gift', label: 'แพ็กเกจ' },
                          { id: 'sparkles', label: 'พิเศษ' },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setItem({ icon: opt.id })}
                            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                              item.icon === opt.id ? 'border-primary bg-primary text-gold-foil' : 'border-outline-variant'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">หัวข้อ</label>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => setItem({ title: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">คำอธิบาย</label>
                      <input
                        type="text"
                        value={item.desc}
                        onChange={(e) => setItem({ desc: e.target.value })}
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                      />
                    </div>
                  </>
                )
              })()}
            </div>

            <div className="flex justify-end border-t border-outline-variant bg-surface-container-low px-5 py-3">
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-xs font-bold text-gold-foil"
              >
                <Check className="h-3.5 w-3.5" />
                ตกลง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
