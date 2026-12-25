import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  ImagePlus,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Truck,
  Video,
  X,
  ZoomIn,
} from 'lucide-react'
import {
  CATEGORIES,
  DEFAULT_SHIPPING_OPTIONS,
  DEFAULT_SPEC_TEMPLATES,
  exportProductsToCsv,
  formatTHB,
} from '../../lib/supabaseStore'

const MODAL_TABS = [
  { id: 'basic', label: 'ข้อมูลทั่วไป' },
  { id: 'attributes', label: 'คุณลักษณะของสินค้า' },
  { id: 'description', label: 'รายละเอียด' },
  { id: 'sales', label: 'ข้อมูลการขาย' },
  { id: 'shipping', label: 'การจัดส่ง' },
]

function buildInitialSpecs(existingSpecs = []) {
  const map = new Map()
  DEFAULT_SPEC_TEMPLATES.forEach((label) => map.set(label, ''))
  ;(Array.isArray(existingSpecs) ? existingSpecs : []).forEach((s) => {
    const lbl = String(s?.label || '').trim()
    const val = String(s?.value || '').trim()
    if (lbl) map.set(lbl, val)
  })
  return Array.from(map.entries()).map(([label, value]) => ({ label, value }))
}

const SORT_COLUMNS = {
  product: [
    { key: 'name', dir: 'asc', label: 'ชื่อสินค้า (ก → ฮ / A → Z)' },
    { key: 'name', dir: 'desc', label: 'ชื่อสินค้า (ฮ → ก / Z → A)' },
    { key: 'sku', dir: 'asc', label: 'รหัส SKU (น้อย → มาก)' },
    { key: 'sku', dir: 'desc', label: 'รหัส SKU (มาก → น้อย)' },
  ],
  category: [
    { key: 'category', dir: 'asc', label: 'หมวดหมู่ (ก → ฮ)' },
    { key: 'category', dir: 'desc', label: 'หมวดหมู่ (ฮ → ก)' },
  ],
  costPrice: [
    { key: 'costPrice', dir: 'asc', label: 'ราคาทุน: น้อย → มาก' },
    { key: 'costPrice', dir: 'desc', label: 'ราคาทุน: มาก → น้อย' },
  ],
  price: [
    { key: 'price', dir: 'asc', label: 'ราคาขาย: น้อย → มาก' },
    { key: 'price', dir: 'desc', label: 'ราคาขาย: มาก → น้อย' },
  ],
  stock: [
    { key: 'stock', dir: 'asc', label: 'สต็อก: น้อย → มาก' },
    { key: 'stock', dir: 'desc', label: 'สต็อก: มาก → น้อย' },
  ],
  variants: [
    { key: 'modelsCount', dir: 'desc', label: 'ตัวเลือก: มาก → น้อย' },
    { key: 'modelsCount', dir: 'asc', label: 'ตัวเลือก: น้อย → มาก' },
    { key: 'imagesCount', dir: 'desc', label: 'จำนวนรูป: มาก → น้อย' },
    { key: 'imagesCount', dir: 'asc', label: 'จำนวนรูป: น้อย → มาก' },
  ],
}

function ColumnSortHeader({ label, options, align = 'left', sortBy, onChangeSort, isOpen, onToggle, onClose }) {
  const wrapRef = useRef(null)
  const activeOption = options.find((o) => o.key === sortBy.key && o.dir === sortBy.dir)

  useEffect(() => {
    if (!isOpen) return
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) onClose()
    }
    const onEsc = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onEsc)
    }
  }, [isOpen, onClose])

  const justifyCls =
    align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : 'justify-start'
  const menuAlignCls = align === 'right' ? 'right-0' : align === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-0'

  return (
    <div ref={wrapRef} className={`relative inline-flex w-full items-center ${justifyCls}`}>
      <button
        type="button"
        onClick={onToggle}
        className={`inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
          activeOption
            ? 'bg-secondary-container text-on-secondary-container'
            : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
        }`}
        title={`เรียงลำดับตาม${label}`}
      >
        <span>{label}</span>
        {activeOption &&
          (activeOption.dir === 'asc' ? (
            <ArrowUp className="h-3 w-3 shrink-0" />
          ) : (
            <ArrowDown className="h-3 w-3 shrink-0" />
          ))}
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div
          className={`absolute top-full z-40 mt-1.5 w-52 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest py-1 text-left font-normal normal-case shadow-xl ${menuAlignCls}`}
        >
          {options.map((opt) => {
            const isSelected = sortBy.key === opt.key && sortBy.dir === opt.dir
            return (
              <button
                key={`${opt.key}-${opt.dir}`}
                type="button"
                onClick={() => {
                  onChangeSort({ key: opt.key, dir: opt.dir })
                  onClose()
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs transition ${
                  isSelected
                    ? 'bg-secondary-container/70 font-semibold text-on-secondary-container'
                    : 'text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <span>{opt.label}</span>
                {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            )
          })}
          {sortBy.key && (
            <>
              <div className="my-1 border-t border-outline-variant/60" />
              <button
                type="button"
                onClick={() => {
                  onChangeSort({ key: '', dir: 'asc' })
                  onClose()
                }}
                className="flex w-full cursor-pointer items-center px-3 py-1.5 text-xs text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              >
                รีเซ็ตเป็นค่าเริ่มต้น
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default function AdminProductsTab({
  products,
  loading,
  lowStockLimit = 5,
  onSync,
  onAddProduct,
  onEditProduct,
  onUpdateField,
  onDeleteProduct,
}) {
  const [query, setQuery] = useState('')
  const [catFilter, setCatFilter] = useState('all')
  const [onlyLowStock, setOnlyLowStock] = useState(false)
  const [sortBy, setSortBy] = useState({ key: '', dir: 'asc' })
  const [openSortMenu, setOpenSortMenu] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [modalTab, setModalTab] = useState('basic')
  const [editing, setEditing] = useState(null)
  const scrollContainerRef = useRef(null)
  const sectionRefs = useRef({})

  const scrollToSection = (id) => {
    setModalTab(id)
    const target = sectionRefs.current[id]
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleModalScroll = () => {
    const container = scrollContainerRef.current
    if (!container) return
    const topOffset = container.scrollTop + 40
    let activeId = MODAL_TABS[0].id
    for (const tab of MODAL_TABS) {
      const el = sectionRefs.current[tab.id]
      if (el && el.offsetTop - container.offsetTop <= topOffset) {
        activeId = tab.id
      }
    }
    setModalTab(activeId)
  }

  // 1. Basic Info
  const [fName, setFName] = useState('')
  const [fSku, setFSku] = useState('')
  const [fCat, setFCat] = useState('dress')
  const [fCatPath, setFCatPath] = useState('')
  const [fImageRatio, setFImageRatio] = useState('1:1')
  const [fImages, setFImages] = useState([])
  const [fNewImageUrl, setFNewImageUrl] = useState('')
  const [fVideoUrl, setFVideoUrl] = useState('')
  const [fSourceUrl, setFSourceUrl] = useState('')
  const [fRackLocation, setFRackLocation] = useState('')
  const [fRackNote, setFRackNote] = useState('')

  // 2. Attributes / Specifications
  const [fSpecs, setFSpecs] = useState([])

  // 3. Description & Care Instructions (for OCPB Label)
  const [fDesc, setFDesc] = useState('')
  const [fCareInstructions, setFCareInstructions] = useState('')

  // 4. Sales Info
  const [fVariationName, setFVariationName] = useState('สี')
  const [fCost, setFCost] = useState('0')
  const [fPrice, setFPrice] = useState('590')
  const [fOrig, setFOrig] = useState('')
  const [fStock, setFStock] = useState('20')
  const [fModels, setFModels] = useState([])
  const [bulkPrice, setBulkPrice] = useState('')
  const [bulkOrig, setBulkOrig] = useState('')
  const [bulkStock, setBulkStock] = useState('')
  const [bulkSkuPrefix, setBulkSkuPrefix] = useState('')
  const [fSizeChartUrl, setFSizeChartUrl] = useState('')
  const [fMinOrderQty, setFMinOrderQty] = useState('1')
  const [fMaxOrderQty, setFMaxOrderQty] = useState('')
  const [fWholesale, setFWholesale] = useState([])

  // 5. Shipping
  const [fWeightKg, setFWeightKg] = useState('0.2')
  const [fDimW, setFDimW] = useState('15')
  const [fDimL, setFDimL] = useState('15')
  const [fDimH, setFDimH] = useState('5')
  const [fShipping, setFShipping] = useState(DEFAULT_SHIPPING_OPTIONS.map((o) => ({ ...o })))

  const [saving, setSaving] = useState(false)
  const [lightbox, setLightbox] = useState(null) // { images: string[], index: number, caption?: string }

  const openLightbox = (imagesList, index = 0, caption = '') => {
    const clean = (Array.isArray(imagesList) ? imagesList : [imagesList]).filter(Boolean)
    if (!clean.length) return
    setLightbox({ images: clean, index: Math.max(0, Math.min(index, clean.length - 1)), caption })
  }

  const openAdd = () => {
    setEditing(null)
    setModalTab('basic')
    setFName('')
    setFSku(`WG_${Date.now().toString(36).toUpperCase()}`)
    setFCat('dress')
    setFCatPath('')
    setFImageRatio('1:1')
    setFImages([])
    setFNewImageUrl('')
    setFVideoUrl('')
    setFSourceUrl('')
    setFRackLocation('A-01')
    setFRackNote('')
    setFSpecs(buildInitialSpecs([]))
    setFDesc('')
    setFCareInstructions('')
    setFVariationName('สี')
    setFCost('0')
    setFPrice('590')
    setFOrig('790')
    setFStock('20')
    setFModels([
      { name: 'S', imageUrl: '', originalPrice: 790, price: 590, costPrice: 0, stock: 10, sku: '', gtin: '' },
      { name: 'M', imageUrl: '', originalPrice: 790, price: 590, costPrice: 0, stock: 10, sku: '', gtin: '' },
    ])
    setBulkPrice('')
    setBulkOrig('')
    setBulkStock('')
    setBulkSkuPrefix('')
    setFSizeChartUrl('')
    setFMinOrderQty('1')
    setFMaxOrderQty('')
    setFWholesale([])
    setFWeightKg('0.2')
    setFDimW('15')
    setFDimL('15')
    setFDimH('5')
    setFShipping(DEFAULT_SHIPPING_OPTIONS.map((o) => ({ ...o })))
    setModalOpen(true)
  }

  const openEdit = (p) => {
    setEditing(p)
    setModalTab('basic')
    setFName(p.name || '')
    setFSku(p.sku || p.id || '')
    setFCat(p.category || 'dress')
    setFCatPath(p.categoryPath || '')
    setFImageRatio(p.imageRatio === '3:4' ? '3:4' : '1:1')
    setFImages(Array.isArray(p.images) && p.images.length ? [...p.images] : p.image ? [p.image] : [])
    setFNewImageUrl('')
    setFVideoUrl(p.videoUrl || '')
    setFSourceUrl(p.sourceUrl || '')
    setFRackLocation(p.rackLocation || '')
    setFRackNote(p.rackNote || '')
    setFSpecs(buildInitialSpecs(p.specifications))
    setFDesc(p.description || '')
    setFCareInstructions(p.careInstructions || '')
    setFVariationName(p.variationName || 'สี')
    setFCost(String(p.costPrice ?? p.price ?? 0))
    setFPrice(String(p.price ?? 0))
    setFOrig(p.originalPrice ? String(p.originalPrice) : '')
    setFStock(String(p.stock ?? 0))
    if (Array.isArray(p.models) && p.models.length > 0) {
      setFModels(
        p.models.map((m) => ({
          name: m.name || 'มาตรฐาน',
          imageUrl: m.imageUrl || m.image_url || '',
          originalPrice: Number(m.originalPrice ?? p.originalPrice ?? 0),
          price: Number(m.price ?? p.price ?? 0),
          costPrice: Number(m.costPrice ?? p.costPrice ?? 0),
          stock: Number(m.stock ?? 0),
          sku: m.sku || '',
          gtin: m.gtin || '',
        })),
      )
    } else if (Array.isArray(p.sizes) && p.sizes.length > 0) {
      setFModels(
        p.sizes.map((s) => ({
          name: s,
          imageUrl: '',
          originalPrice: Number(p.originalPrice || 0),
          price: Number(p.price || 0),
          costPrice: Number(p.costPrice || 0),
          stock: Math.max(0, Math.round((p.stock || 0) / p.sizes.length)),
          sku: '',
          gtin: '',
        })),
      )
    } else {
      setFModels([])
    }
    setBulkPrice('')
    setBulkOrig('')
    setBulkStock('')
    setBulkSkuPrefix('')
    setFSizeChartUrl(p.sizeChartUrl || '')
    setFMinOrderQty(String(p.minOrderQty || 1))
    setFMaxOrderQty(p.maxOrderQty ? String(p.maxOrderQty) : '')
    setFWholesale(Array.isArray(p.wholesaleTiers) ? p.wholesaleTiers.map((t) => ({ ...t })) : [])
    setFWeightKg(String(p.weightKg ?? 0.2))
    setFDimW(String(p.parcelDimensions?.width ?? 15))
    setFDimL(String(p.parcelDimensions?.length ?? 15))
    setFDimH(String(p.parcelDimensions?.height ?? 5))
    setFShipping(
      Array.isArray(p.shippingOptions) && p.shippingOptions.length
        ? p.shippingOptions.map((o) => ({ ...o }))
        : DEFAULT_SHIPPING_OPTIONS.map((o) => ({ ...o })),
    )
    setModalOpen(true)
  }

  const handleAddImageUrl = () => {
    const u = fNewImageUrl.trim()
    if (!u) return
    setFImages((prev) => (prev.includes(u) ? prev : [...prev, u]))
    setFNewImageUrl('')
  }

  const handleUploadImageFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const maxSide = 900
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        const webp = canvas.toDataURL('image/webp', 0.8)
        setFImages((prev) => [...prev, webp])
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handleSetCoverImage = (idx) => {
    setFImages((prev) => {
      if (idx <= 0 || idx >= prev.length) return prev
      const copy = [...prev]
      const [picked] = copy.splice(idx, 1)
      return [picked, ...copy]
    })
  }

  const handleRemoveImage = (idx) => {
    setFImages((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleAddModelRow = () => {
    setFModels((prev) => [
      ...prev,
      {
        name: `ตัวเลือก ${prev.length + 1}`,
        imageUrl: fImages[0] || '',
        originalPrice: Number(fOrig) || 0,
        price: Number(fPrice) || 0,
        costPrice: Number(fCost) || 0,
        stock: 10,
        sku: '',
        gtin: '',
      },
    ])
  }

  const handleUpdateModelRow = (idx, field, val) => {
    const textFields = ['name', 'imageUrl', 'sku', 'gtin']
    setFModels((prev) =>
      prev.map((m, i) =>
        i === idx
          ? {
              ...m,
              [field]: textFields.includes(field) ? val : Math.max(0, Number(val) || 0),
            }
          : m,
      ),
    )
  }

  const handleRemoveModelRow = (idx) => {
    setFModels((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleApplyBulkModels = () => {
    setFModels((prev) =>
      prev.map((m, idx) => ({
        ...m,
        ...(bulkOrig !== '' ? { originalPrice: Math.max(0, Number(bulkOrig) || 0) } : {}),
        ...(bulkPrice !== '' ? { price: Math.max(0, Number(bulkPrice) || 0) } : {}),
        ...(bulkStock !== '' ? { stock: Math.max(0, Number(bulkStock) || 0) } : {}),
        ...(bulkSkuPrefix.trim() ? { sku: `${bulkSkuPrefix.trim()}-${String(idx + 1).padStart(2, '0')}` } : {}),
      })),
    )
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!fName.trim() || saving) return
    setSaving(true)
    try {
      const cleanModels = fModels
        .map((m) => ({
          name: String(m.name || '').trim(),
          imageUrl: String(m.imageUrl || '').trim(),
          originalPrice: Math.max(0, Number(m.originalPrice) || 0),
          price: Math.max(0, Number(m.price) || 0),
          costPrice: Math.max(0, Number(m.costPrice) || 0),
          stock: Math.max(0, Number(m.stock) || 0),
          sku: String(m.sku || '').trim(),
          gtin: String(m.gtin || '').trim(),
        }))
        .filter((m) => m.name)

      const totalStock =
        cleanModels.length > 0
          ? cleanModels.reduce((s, m) => s + m.stock, 0)
          : Math.max(0, Number(fStock) || 0)

      const positivePrices = cleanModels.map((m) => m.price).filter((n) => n > 0)
      const minModelPrice = positivePrices.length ? Math.min(...positivePrices) : 0
      const basePrice = Math.max(0, Number(fPrice) || minModelPrice)

      const positiveOrigs = cleanModels.map((m) => m.originalPrice).filter((n) => n > 0)
      const maxModelOrig = positiveOrigs.length ? Math.max(...positiveOrigs) : 0
      const resolvedOrig = Math.max(Number(fOrig) || 0, maxModelOrig)

      const payload = {
        id: editing?.id || fSku.trim() || `wg-${Date.now().toString(36)}`,
        sku: fSku.trim() || editing?.sku || `WG_${Date.now().toString(36).toUpperCase()}`,
        name: fName.trim(),
        category: fCat,
        categoryPath: fCatPath.trim(),
        imageRatio: fImageRatio,
        coverImage: fImages[0] || '',
        imageUrl: fImages[0] || '',
        images: fImages,
        videoUrl: fVideoUrl.trim(),
        sourceUrl: fSourceUrl.trim(),
        rackLocation: fRackLocation.trim(),
        rackNote: fRackNote.trim(),
        specifications: fSpecs
          .map((s) => ({ label: String(s.label || '').trim(), value: String(s.value || '').trim() }))
          .filter((s) => s.label && s.value),
        description: fDesc.trim(),
        careInstructions: fCareInstructions.trim(),
        variationName: fVariationName.trim() || 'สี',
        costPrice: Math.max(0, Number(fCost) || 0),
        price: basePrice,
        originalPrice: resolvedOrig > basePrice ? resolvedOrig : null,
        stock: totalStock,
        models: cleanModels,
        sizes: cleanModels.length ? cleanModels.map((m) => m.name) : ['Freesize'],
        sizeChartUrl: fSizeChartUrl.trim(),
        minOrderQty: Math.max(1, parseInt(fMinOrderQty, 10) || 1),
        maxOrderQty: fMaxOrderQty ? Math.max(1, parseInt(fMaxOrderQty, 10) || 0) : null,
        wholesaleTiers: fWholesale
          .map((t) => ({
            minQty: Math.max(2, parseInt(t.minQty, 10) || 2),
            maxQty: t.maxQty ? Math.max(2, parseInt(t.maxQty, 10) || 0) : null,
            unitPrice: Math.max(0, Number(t.unitPrice) || 0),
          }))
          .filter((t) => t.unitPrice > 0),
        weightKg: Math.max(0, Number(fWeightKg) || 0),
        parcelDimensions: {
          width: Math.max(0, Number(fDimW) || 0),
          length: Math.max(0, Number(fDimL) || 0),
          height: Math.max(0, Number(fDimH) || 0),
        },
        shippingOptions: fShipping.map((o) => ({
          id: o.id,
          group: o.group,
          name: o.name,
          fee: Math.max(0, Number(o.fee) || 0),
          enabled: Boolean(o.enabled),
        })),
        updatedAt: new Date().toISOString(),
      }
      if (editing) await onEditProduct(editing.id, payload)
      else await onAddProduct(payload)
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  const filtered = useMemo(() => {
    const list = products.filter((p) => {
      if (catFilter !== 'all' && p.category !== catFilter) return false
      if (onlyLowStock && p.stock > lowStockLimit) return false
      if (query.trim()) {
        const q = query.trim().toLowerCase()
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          (p.models || []).some((m) => String(m.sku || '').toLowerCase().includes(q))
        )
      }
      return true
    })

    if (!sortBy.key) return list

    const mult = sortBy.dir === 'desc' ? -1 : 1
    return [...list].sort((a, b) => {
      switch (sortBy.key) {
        case 'name':
          return String(a.name || '').localeCompare(String(b.name || ''), 'th') * mult
        case 'sku':
          return String(a.sku || a.id || '').localeCompare(String(b.sku || b.id || ''), 'en', { numeric: true }) * mult
        case 'category':
          return String(a.categoryLabel || '').localeCompare(String(b.categoryLabel || ''), 'th') * mult
        case 'costPrice':
          return ((Number(a.costPrice ?? a.price) || 0) - (Number(b.costPrice ?? b.price) || 0)) * mult
        case 'price':
          return ((Number(a.price) || 0) - (Number(b.price) || 0)) * mult
        case 'stock':
          return ((Number(a.stock) || 0) - (Number(b.stock) || 0)) * mult
        case 'modelsCount':
          return ((a.models?.length || a.sizes?.length || 0) - (b.models?.length || b.sizes?.length || 0)) * mult
        case 'imagesCount':
          return ((a.images?.length || 0) - (b.images?.length || 0)) * mult
        default:
          return 0
      }
    })
  }, [products, catFilter, onlyLowStock, lowStockLimit, query, sortBy])

  const filledSpecCount = fSpecs.filter((s) => s.label.trim() && s.value.trim()).length

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-outline-variant bg-surface-container-lowest p-3 sm:p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อสินค้า / เลข SKU..."
              className="w-full rounded-md border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 text-xs text-on-surface outline-none focus:border-primary sm:w-60"
            />
          </div>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 text-xs font-medium text-on-surface outline-none focus:border-primary"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyLowStock((v) => !v)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition ${
              onlyLowStock
                ? 'border-error bg-error-container text-on-error-container'
                : 'border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-primary'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            สต็อกใกล้หมด (≤{lowStockLimit})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportProductsToCsv(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 text-xs font-medium text-on-surface hover:border-primary disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onSync}
            disabled={loading}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 text-xs font-medium text-on-surface hover:border-primary disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            ซิงก์ Supabase
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="metallic-gold-foil glitter-shimmer inline-flex cursor-pointer items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            <Plus className="h-4 w-4" />
            เพิ่มสินค้าใหม่
          </button>
        </div>
      </div>

      {/* Mobile Product Card List (< md) */}
      <div className="space-y-2.5 md:hidden">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-outline-variant bg-surface-container-lowest py-10 text-center text-xs text-on-surface-variant">
            {products.length === 0
              ? 'ยังไม่มีสินค้าในคลัง — กด "+ เพิ่มสินค้าใหม่" เพื่อเริ่มเพิ่มสินค้า'
              : 'ไม่พบสินค้าที่ตรงกับตัวกรอง'}
          </div>
        ) : (
          filtered.map((p) => {
            const isLow = p.stock <= lowStockLimit
            return (
              <div
                key={`mob-${p.id}`}
                className="rounded-xl border border-outline-variant bg-surface-container-lowest p-3 shadow-xs"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => p.image && openLightbox(p.images?.length ? p.images : [p.image], 0, p.name)}
                    className="h-14 w-12 shrink-0 cursor-zoom-in overflow-hidden rounded border border-outline-variant bg-surface-container"
                  >
                    {p.image && <img src={p.image} alt={p.name} className="h-full w-full object-cover" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 text-xs font-semibold text-on-surface">{p.name}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-on-surface-variant">
                      <span className="font-bold text-secondary">{p.sku || p.id}</span>
                      <span>·</span>
                      <span>{p.models?.length || p.sizes?.length || 1} ตัวเลือก</span>
                      <span>·</span>
                      <span>{p.images?.length || 0} รูป</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="mb-0.5 block text-[10px] text-on-surface-variant">หมวดหมู่</label>
                    <select
                      value={p.category}
                      onChange={(e) => onUpdateField(p.id, 'category', e.target.value)}
                      className="w-full rounded border border-outline-variant bg-surface-container-low px-1.5 py-1 text-[11px] font-medium outline-none"
                    >
                      {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] text-on-surface-variant">ราคาขาย (฿)</label>
                    <input
                      type="number"
                      min="0"
                      defaultValue={p.price}
                      onBlur={(e) => {
                        const v = Number(e.target.value)
                        if (v !== p.price) onUpdateField(p.id, 'price', v)
                      }}
                      className="w-full rounded border border-outline-variant bg-surface-container-low px-2 py-1 text-right font-mono text-xs font-semibold outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] text-on-surface-variant">สต็อก</label>
                    <input
                      type="number"
                      min="0"
                      defaultValue={p.stock}
                      onBlur={(e) => {
                        const v = Number(e.target.value)
                        if (v !== p.stock) onUpdateField(p.id, 'stock', v)
                      }}
                      className={`w-full rounded border px-2 py-1 text-right font-mono text-xs font-semibold outline-none focus:border-primary ${
                        isLow
                          ? 'border-error bg-error-container/50 text-on-error-container'
                          : 'border-outline-variant bg-surface-container-low text-on-surface'
                      }`}
                    />
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-outline-variant/50 pt-2">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-outline-variant bg-surface-container-low px-3 py-1.5 text-[11px] font-semibold text-on-surface"
                  >
                    <Pencil className="h-3 w-3" />
                    แก้ไขทั้งหมด
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProduct(p.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-error/40 bg-error-container/40 px-2.5 py-1.5 text-[11px] font-semibold text-on-error-container"
                  >
                    <Trash2 className="h-3 w-3" />
                    ลบ
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Desktop / Tablet Product Inventory Table (md+) */}
      <div className="hidden rounded-lg border border-outline-variant bg-surface-container-lowest md:block">
        <div className="min-h-[260px] overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-outline-variant bg-surface-container-low text-[11px] font-semibold uppercase text-on-surface-variant">
              <tr>
                <th className="px-4 py-3">
                  <ColumnSortHeader
                    label="สินค้า"
                    options={SORT_COLUMNS.product}
                    align="left"
                    sortBy={sortBy}
                    onChangeSort={setSortBy}
                    isOpen={openSortMenu === 'product'}
                    onToggle={() => setOpenSortMenu((v) => (v === 'product' ? null : 'product'))}
                    onClose={() => setOpenSortMenu(null)}
                  />
                </th>
                <th className="px-3 py-3">
                  <ColumnSortHeader
                    label="หมวดหมู่"
                    options={SORT_COLUMNS.category}
                    align="left"
                    sortBy={sortBy}
                    onChangeSort={setSortBy}
                    isOpen={openSortMenu === 'category'}
                    onToggle={() => setOpenSortMenu((v) => (v === 'category' ? null : 'category'))}
                    onClose={() => setOpenSortMenu(null)}
                  />
                </th>
                <th className="px-3 py-3 text-right">
                  <ColumnSortHeader
                    label="ราคาทุน"
                    options={SORT_COLUMNS.costPrice}
                    align="right"
                    sortBy={sortBy}
                    onChangeSort={setSortBy}
                    isOpen={openSortMenu === 'costPrice'}
                    onToggle={() => setOpenSortMenu((v) => (v === 'costPrice' ? null : 'costPrice'))}
                    onClose={() => setOpenSortMenu(null)}
                  />
                </th>
                <th className="px-3 py-3 text-right">
                  <ColumnSortHeader
                    label="ราคาขาย (฿)"
                    options={SORT_COLUMNS.price}
                    align="right"
                    sortBy={sortBy}
                    onChangeSort={setSortBy}
                    isOpen={openSortMenu === 'price'}
                    onToggle={() => setOpenSortMenu((v) => (v === 'price' ? null : 'price'))}
                    onClose={() => setOpenSortMenu(null)}
                  />
                </th>
                <th className="px-3 py-3 text-right">
                  <ColumnSortHeader
                    label="สต็อก"
                    options={SORT_COLUMNS.stock}
                    align="right"
                    sortBy={sortBy}
                    onChangeSort={setSortBy}
                    isOpen={openSortMenu === 'stock'}
                    onToggle={() => setOpenSortMenu((v) => (v === 'stock' ? null : 'stock'))}
                    onClose={() => setOpenSortMenu(null)}
                  />
                </th>
                <th className="px-3 py-3 text-center">
                  <ColumnSortHeader
                    label="ตัวเลือก / รูป"
                    options={SORT_COLUMNS.variants}
                    align="center"
                    sortBy={sortBy}
                    onChangeSort={setSortBy}
                    isOpen={openSortMenu === 'variants'}
                    onToggle={() => setOpenSortMenu((v) => (v === 'variants' ? null : 'variants'))}
                    onClose={() => setOpenSortMenu(null)}
                  />
                </th>
                <th className="px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-on-surface-variant">
                    {products.length === 0
                      ? 'ยังไม่มีสินค้าในคลัง — กดดูดสินค้าจาก Shopee ด้วย S-Gyver Assistant หรือกด "+ เพิ่มสินค้าใหม่"'
                      : 'ไม่พบสินค้าที่ตรงกับตัวกรอง'}
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const isLow = p.stock <= lowStockLimit
                  return (
                    <tr key={p.id} className="transition-colors hover:bg-surface-container-low/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => p.image && openLightbox(p.images?.length ? p.images : [p.image], 0, p.name)}
                            title="คลิกเพื่อดูรูปใหญ่"
                            className="h-12 w-10 shrink-0 cursor-zoom-in overflow-hidden rounded-sm border border-outline-variant bg-surface-container transition hover:border-secondary"
                          >
                            {p.image && <img src={p.image} alt={p.name} className="h-full w-full object-cover" />}
                          </button>
                          <div className="min-w-0 max-w-[260px]">
                            <div className="truncate font-semibold text-on-surface">{p.name}</div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-on-surface-variant">
                              <span>{p.sku || p.id}</span>
                              {p.rackLocation && (
                                <span className="rounded bg-surface-container-high px-1.5 py-0.5 font-sans font-semibold text-on-surface">
                                  📍 {p.rackLocation}
                                </span>
                              )}
                              {(p.source === 'shopee_assistant' || p.source === 'shopee_seller') && (
                                <span className="rounded bg-secondary-container px-1.5 py-0.5 font-sans font-semibold text-on-secondary-container">
                                  Shopee
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <select
                          value={p.category}
                          onChange={(e) => onUpdateField(p.id, 'category', e.target.value)}
                          className="rounded border border-outline-variant bg-surface-container-low px-2 py-1 text-[11px] font-medium text-on-surface outline-none focus:border-primary"
                        >
                          {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                            <option key={c.id} value={c.id}>{c.label}</option>
                          ))}
                        </select>
                      </td>

                      <td className="px-3 py-3 text-right font-mono text-on-surface-variant">
                        {formatTHB(p.costPrice)}
                      </td>

                      <td className="px-3 py-3 text-right">
                        <input
                          type="number"
                          min="0"
                          defaultValue={p.price}
                          onBlur={(e) => {
                            const v = Number(e.target.value)
                            if (v !== p.price) onUpdateField(p.id, 'price', v)
                          }}
                          className="w-20 rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-right font-mono font-semibold text-on-surface outline-none focus:border-primary"
                        />
                      </td>

                      <td className="px-3 py-3 text-right">
                        <input
                          type="number"
                          min="0"
                          defaultValue={p.stock}
                          onBlur={(e) => {
                            const v = Number(e.target.value)
                            if (v !== p.stock) onUpdateField(p.id, 'stock', v)
                          }}
                          className={`w-16 rounded border px-2 py-1 text-right font-mono font-semibold outline-none focus:border-primary ${
                            isLow
                              ? 'border-error bg-error-container/50 text-on-error-container'
                              : 'border-outline-variant bg-surface-container-lowest text-on-surface'
                          }`}
                        />
                      </td>

                      <td className="px-3 py-3 text-center font-mono text-[11px] text-on-surface-variant">
                        {p.sizes.length} ตัวเลือก · {p.images.length} รูป
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {p.sourceUrl && (
                            <a
                              href={p.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="เปิดหน้า Shopee ต้นฉบับ"
                              className="rounded border border-outline-variant p-1.5 text-on-surface-variant hover:border-primary hover:text-on-surface"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            title="แก้ไขรายละเอียด / รูป / ตัวเลือก / การจัดส่ง"
                            className="cursor-pointer rounded border border-outline-variant p-1.5 text-on-surface-variant hover:border-primary hover:text-on-surface"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(p.id)}
                            title="ลบสินค้า"
                            className="cursor-pointer rounded border border-outline-variant p-1.5 text-error hover:bg-error-container"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Shopee Seller Centre 5-Tab Product Editor Modal */}
      {modalOpen && (
        <div onClick={() => setModalOpen(false)} className="fixed inset-0 z-50 flex items-center justify-center bg-primary/65 p-2 backdrop-blur-xs sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-2xl">
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-outline-variant px-6 py-4">
              <div>
                <h3 className="font-headline text-base font-semibold text-on-surface">
                  {editing ? 'แก้ไขข้อมูลสินค้า (มาตรฐาน Shopee Seller)' : 'เพิ่มสินค้าใหม่เข้าคลัง'}
                </h3>
                <p className="text-[11px] text-on-surface-variant">
                  ครบทุกหมวด: ข้อมูลทั่วไป · คุณลักษณะ · รายละเอียด · ข้อมูลการขาย/SKU · การจัดส่ง
                </p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer rounded-full border border-outline-variant p-1.5 hover:border-primary">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Shopee-style Sticky One-Page Anchor Nav */}
            <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-outline-variant bg-surface-container-low px-4 pt-2">
              {MODAL_TABS.map((t) => {
                const active = modalTab === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => scrollToSection(t.id)}
                    className={`cursor-pointer whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-secondary text-on-surface'
                        : 'border-transparent text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {t.label}
                    {t.id === 'attributes' && filledSpecCount > 0 && (
                      <span className="ml-1.5 rounded-full bg-secondary-container px-1.5 py-0.5 text-[10px] text-on-secondary-container">
                        {filledSpecCount}
                      </span>
                    )}
                    {t.id === 'sales' && fModels.length > 0 && (
                      <span className="ml-1.5 rounded-full bg-surface-container-high px-1.5 py-0.5 text-[10px]">
                        {fModels.length}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col">
              <div
                ref={scrollContainerRef}
                onScroll={handleModalScroll}
                className="flex-1 space-y-6 overflow-y-auto scroll-smooth bg-surface-container-low/50 p-5 text-xs sm:p-6"
              >
                {/* ==================== SECTION 1: ข้อมูลทั่วไป ==================== */}
                <section
                  ref={(el) => { sectionRefs.current.basic = el }}
                  className="space-y-5 rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-xs"
                >
                  <div className="border-b border-outline-variant/60 pb-2.5">
                    <h4 className="font-headline text-sm font-bold text-on-surface">1. ข้อมูลทั่วไป</h4>
                  </div>
                  <div className="space-y-5">
                    {/* ภาพสินค้า */}
                    <div className="space-y-3 rounded-lg border border-outline-variant bg-surface-container-low p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-4">
                          <span className="font-semibold text-on-surface">* ภาพสินค้า ({fImages.length} รูป)</span>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px]">
                            <input type="radio" name="imgRatio" checked={fImageRatio === '1:1'} onChange={() => setFImageRatio('1:1')} />
                            รูปภาพขนาด 1:1
                          </label>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px]">
                            <input type="radio" name="imgRatio" checked={fImageRatio === '3:4'} onChange={() => setFImageRatio('3:4')} />
                            รูปภาพขนาด 3:4
                          </label>
                        </div>
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-[11px] font-semibold hover:border-primary">
                          <ImagePlus className="h-3.5 w-3.5 text-secondary" />
                          อัปโหลดรูปจากเครื่อง (WebP)
                          <input type="file" accept="image/*" onChange={handleUploadImageFile} className="hidden" />
                        </label>
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={fNewImageUrl}
                          onChange={(e) => setFNewImageUrl(e.target.value)}
                          placeholder="หรือวางลิงก์รูปภาพ (URL) แล้วกดเพิ่ม..."
                          className="min-w-0 flex-1 rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-xs outline-none focus:border-primary"
                        />
                        <button
                          type="button"
                          onClick={handleAddImageUrl}
                          className="cursor-pointer rounded bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary hover:bg-primary-container"
                        >
                          + เพิ่มรูป
                        </button>
                      </div>

                      {fImages.length > 0 && (
                        <div className="grid grid-cols-3 gap-2.5 pt-1 sm:grid-cols-6">
                          {fImages.map((img, idx) => (
                            <div key={`${img.slice(0, 40)}-${idx}`} className="group relative overflow-hidden rounded border border-outline-variant bg-surface-container-lowest">
                              <img
                                src={img}
                                alt=""
                                onClick={() => openLightbox(fImages, idx, fName || 'ภาพสินค้า')}
                                title="คลิกเพื่อดูรูปใหญ่"
                                className={`w-full cursor-zoom-in object-cover transition duration-200 group-hover:scale-105 ${fImageRatio === '3:4' ? 'aspect-[3/4]' : 'aspect-square'}`}
                              />
                              {idx === 0 && (
                                <span className="absolute left-1 top-1 rounded bg-primary/90 px-1.5 py-0.5 text-[9px] font-bold text-gold-foil">
                                  Cover
                                </span>
                              )}
                              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-primary/80 p-1 opacity-0 transition group-hover:opacity-100">
                                {idx !== 0 ? (
                                  <button type="button" onClick={() => handleSetCoverImage(idx)} title="ตั้งเป็น Product Cover" className="cursor-pointer rounded bg-champagne px-1.5 py-0.5 text-[9px] font-bold text-on-champagne">
                                    <Star className="h-2.5 w-2.5" />
                                  </button>
                                ) : <span />}
                                <button type="button" onClick={() => handleRemoveImage(idx)} title="ลบรูป" className="cursor-pointer rounded bg-error px-1.5 py-0.5 text-[9px] font-bold text-white">
                                  ×
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Product Cover + Video */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="flex items-center gap-3 rounded-lg border border-outline-variant bg-surface-container-low p-3">
                        <div
                          onClick={() => fImages[0] && openLightbox(fImages, 0, `${fName || 'สินค้า'} (Product Cover)`)}
                          title={fImages[0] ? 'คลิกเพื่อดูรูปใหญ่' : ''}
                          className={`h-16 w-16 shrink-0 overflow-hidden rounded border border-outline-variant bg-surface-container-lowest ${fImages[0] ? 'cursor-zoom-in hover:border-secondary' : ''}`}
                        >
                          {fImages[0] ? (
                            <img src={fImages[0]} alt="Product Cover" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-on-surface-variant">ไม่มีภาพ</div>
                          )}
                        </div>
                        <div className="text-[11px] text-on-surface-variant">
                          <div className="font-semibold text-on-surface">* Product Cover</div>
                          <p className="mt-0.5">ใช้รูปแรกของแกลเลอรีเป็นภาพปกสินค้า (กดรูปดาว ⭐ บนรูปอื่นเพื่อเปลี่ยนภาพปก)</p>
                        </div>
                      </div>

                      <label className="flex flex-col justify-center gap-1 rounded-lg border border-outline-variant bg-surface-container-low p-3">
                        <span className="inline-flex items-center gap-1 font-semibold text-on-surface">
                          <Video className="h-3.5 w-3.5 text-secondary" /> วิดีโอสินค้า (MP4 / URL)
                        </span>
                        <input
                          value={fVideoUrl}
                          onChange={(e) => setFVideoUrl(e.target.value)}
                          placeholder="https://... (ความยาวแนะนำ 10-60 วินาที)"
                          className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 outline-none focus:border-primary"
                        />
                      </label>
                    </div>

                    {/* ชื่อสินค้า & หมวดหมู่ */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="flex flex-col gap-1 sm:col-span-2">
                        <div className="flex justify-between">
                          <span className="font-semibold">* ชื่อสินค้า</span>
                          <span className="font-mono text-[10px] text-on-surface-variant">{fName.length}/120</span>
                        </div>
                        <input
                          required
                          maxLength={160}
                          value={fName}
                          onChange={(e) => setFName(e.target.value)}
                          className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                        />
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-semibold">* หมวดหมู่ (ในเว็บ Whatever Glitters)</span>
                        <select value={fCat} onChange={(e) => setFCat(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary">
                          {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                            <option key={c.id} value={c.id}>{c.label}</option>
                          ))}
                        </select>
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-semibold">เส้นทางหมวดหมู่ Shopee</span>
                        <input
                          value={fCatPath}
                          onChange={(e) => setFCatPath(e.target.value)}
                          placeholder="เช่น เครื่องประดับ > ถุงมือ > อื่นๆ"
                          className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                        />
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-semibold">รหัสสินค้าหลัก (Parent SKU)</span>
                        <input value={fSku} onChange={(e) => setFSku(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono outline-none focus:border-primary" />
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <ExternalLink className="h-3.5 w-3.5 text-secondary" /> ลิงก์ Shopee ต้นทาง
                        </span>
                        <input value={fSourceUrl} onChange={(e) => setFSourceUrl(e.target.value)} placeholder="https://shopee.co.th/..." className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary" />
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-semibold">📍 พิกัดชั้นวาง (Rack / Location)</span>
                        <input value={fRackLocation} onChange={(e) => setFRackLocation(e.target.value)} placeholder="เช่น A-01" className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono outline-none focus:border-primary" />
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-semibold">หมายเหตุจุดเก็บ / คอมเมนต์</span>
                        <input value={fRackNote} onChange={(e) => setFRackNote(e.target.value)} placeholder="เช่น ชั้น 2 กล่องสีเขียว" className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary" />
                      </label>
                    </div>
                  </div>
                </section>

                {/* ==================== SECTION 2: คุณลักษณะของสินค้า ==================== */}
                <section
                  ref={(el) => { sectionRefs.current.attributes = el }}
                  className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/60 pb-2.5">
                    <div>
                      <h4 className="font-headline text-sm font-bold text-on-surface">2. คุณลักษณะของสินค้า</h4>
                      <p className="text-[11px] text-on-surface-variant">
                        กรอกแล้ว {filledSpecCount} / {fSpecs.length} รายการ (แบรนด์, วัสดุ, เพศ, ประเทศต้นกำเนิด, ลวดลาย, ประเภทของหนัง, Model)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFSpecs((prev) => [...prev, { label: '', value: '' }])}
                      className="inline-flex cursor-pointer items-center gap-1 rounded bg-primary px-3 py-1.5 text-[11px] font-semibold text-on-primary hover:bg-primary-container"
                    >
                      <Plus className="h-3.5 w-3.5" /> เพิ่มคุณลักษณะ
                    </button>
                  </div>
                  <div className="space-y-4">

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {fSpecs.map((sp, idx) => (
                        <div key={idx} className="flex items-end gap-2 rounded-lg border border-outline-variant bg-surface-container-low p-3">
                          <div className="flex-1 space-y-1.5">
                            <input
                              type="text"
                              value={sp.label}
                              onChange={(e) =>
                                setFSpecs((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                              }
                              placeholder="ชื่อคุณลักษณะ..."
                              className="w-full rounded border border-outline-variant/60 bg-surface-container-lowest px-2 py-1 text-[11px] font-semibold text-on-surface outline-none focus:border-primary"
                            />
                            <input
                              type="text"
                              value={sp.value}
                              onChange={(e) =>
                                setFSpecs((prev) => prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))
                              }
                              placeholder={`ระบุ ${sp.label || 'ค่าข้อมูล'}...`}
                              className="w-full rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1.5 text-xs text-on-surface outline-none focus:border-primary"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setFSpecs((prev) => prev.filter((_, i) => i !== idx))}
                            title="ลบคุณลักษณะ"
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded border border-outline-variant text-error hover:bg-error-container"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* ==================== SECTION 3: รายละเอียด ==================== */}
                <section
                  ref={(el) => { sectionRefs.current.description = el }}
                  className="space-y-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-outline-variant/60 pb-2.5">
                    <h4 className="font-headline text-sm font-bold text-on-surface">3. รายละเอียดสินค้า</h4>
                    <span className="font-mono text-[11px] text-on-surface-variant">{fDesc.length}/5000</span>
                  </div>
                  <textarea
                    rows="8"
                    maxLength={5000}
                    value={fDesc}
                    onChange={(e) => setFDesc(e.target.value)}
                    placeholder="รายละเอียดสินค้า, สี, ขนาด, วัสดุ, วิธีดูแลรักษา..."
                    className="w-full resize-y rounded-lg border border-outline-variant bg-surface-container-low p-4 leading-relaxed text-on-surface outline-none focus:border-primary"
                  />

                  <div className="space-y-2 border-t border-outline-variant/50 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-bold text-on-surface">
                        ข้อแนะนำ / การดูแลรักษา <span className="font-normal text-on-surface-variant">(ดึงไปแสดงบนฉลาก สคบ. อัตโนมัติ)</span>
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: 'ผ้าปักเลื่อม/กลิตเตอร์', text: 'ซักมือเบาๆ ห้ามขยี้แรง ห้ามแช่น้ำนาน ห้ามรีดทับลายเลื่อม และงดปั่นแห้ง' },
                          { label: 'เสื้อผ้าทั่วไป', text: 'ซักมือหรือซักเครื่องโหมดถนอมผ้า ตากในที่ร่ม ห้ามใช้น้ำยาฟอกขาว' },
                          { label: 'แอคเซสซอรี่/หนัง', text: 'เช็ดทำความสะอาดด้วยผ้าชุบน้ำหมาดๆ หลีกเลี่ยงความร้อนและสารเคมี' },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setFCareInstructions(preset.text)}
                            className="cursor-pointer rounded-full border border-champagne/60 bg-secondary-container/40 px-2.5 py-0.5 text-[10.5px] font-semibold text-on-secondary-container transition hover:bg-secondary-container"
                          >
                            + {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows="2"
                      maxLength={300}
                      value={fCareInstructions}
                      onChange={(e) => setFCareInstructions(e.target.value)}
                      placeholder="เช่น ซักมือเบาๆ ห้ามขยี้แรง ห้ามแช่น้ำนาน ห้ามรีดทับลายเลื่อม และงดปั่นแห้ง (ถ้าเว้นว่างจะใช้ค่าเริ่มต้นของร้าน)"
                      className="w-full resize-y rounded-lg border border-outline-variant bg-surface-container-low p-3 text-xs leading-relaxed text-on-surface outline-none focus:border-primary"
                    />
                  </div>
                </section>

                {/* ==================== SECTION 4: ข้อมูลการขาย ==================== */}
                <section
                  ref={(el) => { sectionRefs.current.sales = el }}
                  className="space-y-5 rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-xs"
                >
                  <div className="border-b border-outline-variant/60 pb-2.5">
                    <h4 className="font-headline text-sm font-bold text-on-surface">4. ข้อมูลการขาย</h4>
                  </div>
                  <div className="space-y-5">
                    {/* ราคาหลัก & สต็อกหลัก */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <label className="flex flex-col gap-1">
                        <span className="font-semibold">ราคาขาย/โปรฯ หลัก (฿)</span>
                        <input type="number" min="0" required value={fPrice} onChange={(e) => setFPrice(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono font-semibold outline-none focus:border-primary" />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-semibold">ราคาเต็มก่อนลด (฿)</span>
                        <input type="number" min="0" value={fOrig} onChange={(e) => setFOrig(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono outline-none focus:border-primary" />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-semibold">ราคาทุนหลัก (฿)</span>
                        <input type="number" min="0" value={fCost} onChange={(e) => setFCost(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono outline-none focus:border-primary" />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-semibold">คลังรวม</span>
                        <input
                          type="number"
                          min="0"
                          value={fModels.length > 0 ? fModels.reduce((s, m) => s + (Number(m.stock) || 0), 0) : fStock}
                          disabled={fModels.length > 0}
                          onChange={(e) => setFStock(e.target.value)}
                          className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono outline-none focus:border-primary disabled:opacity-65"
                        />
                      </label>
                    </div>

                    {/* ตัวเลือกสินค้า (Shopee Seller Table) */}
                    <div className="space-y-3 rounded-lg border border-outline-variant bg-surface-container-low p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-on-surface">ตัวเลือกสินค้า 1:</span>
                          <input
                            type="text"
                            value={fVariationName}
                            onChange={(e) => setFVariationName(e.target.value)}
                            placeholder="เช่น สี / ไซส์"
                            className="w-32 rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-xs font-semibold outline-none focus:border-primary"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleAddModelRow}
                          className="inline-flex cursor-pointer items-center gap-1 rounded bg-primary px-3 py-1.5 text-[11px] font-semibold text-on-primary hover:bg-primary-container"
                        >
                          <Plus className="h-3.5 w-3.5" /> เพิ่มตัวเลือก
                        </button>
                      </div>

                      {/* Bulk Apply Bar (อัพเดตกับสินค้าทั้งหมด) */}
                      {fModels.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 rounded-md border border-outline-variant/70 bg-surface-container-lowest p-2.5">
                          <input type="number" min="0" value={bulkOrig} onChange={(e) => setBulkOrig(e.target.value)} placeholder="ราคาเต็ม (฿)" className="w-24 rounded border border-outline-variant px-2 py-1 font-mono text-[11px] outline-none focus:border-primary" />
                          <input type="number" min="0" value={bulkPrice} onChange={(e) => setBulkPrice(e.target.value)} placeholder="ราคาโปรฯ (฿)" className="w-24 rounded border border-outline-variant px-2 py-1 font-mono text-[11px] outline-none focus:border-primary" />
                          <input type="number" min="0" value={bulkStock} onChange={(e) => setBulkStock(e.target.value)} placeholder="คลัง" className="w-20 rounded border border-outline-variant px-2 py-1 font-mono text-[11px] outline-none focus:border-primary" />
                          <input type="text" value={bulkSkuPrefix} onChange={(e) => setBulkSkuPrefix(e.target.value)} placeholder="รหัส SKU นำหน้า (เช่น glv004)" className="min-w-[140px] flex-1 rounded border border-outline-variant px-2 py-1 font-mono text-[11px] outline-none focus:border-primary" />
                          <button
                            type="button"
                            onClick={handleApplyBulkModels}
                            className="cursor-pointer rounded bg-secondary px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                          >
                            อัพเดตกับสินค้าทั้งหมด
                          </button>
                        </div>
                      )}

                      {fModels.length === 0 ? (
                        <p className="text-[11px] text-on-surface-variant">ยังไม่มีตัวเลือกแยก (จะใช้ราคาและคลังหลักด้านบน)</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[680px] text-left text-xs">
                            <thead>
                              <tr className="border-b border-outline-variant text-[10px] font-semibold text-on-surface-variant">
                                <th className="py-2 pr-2">{fVariationName || 'ตัวเลือก'}</th>
                                <th className="px-1.5 py-2 text-right">ราคาเต็ม (฿)</th>
                                <th className="px-1.5 py-2 text-right">ราคาโปรฯ (฿)</th>
                                <th className="px-1.5 py-2 text-right">ทุน (฿)</th>
                                <th className="px-1.5 py-2 text-right">* คลัง</th>
                                <th className="px-1.5 py-2">เลข SKU</th>
                                <th className="px-1.5 py-2">GTIN</th>
                                <th className="py-2 pl-1 text-right" />
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant/40">
                              {fModels.map((m, idx) => (
                                <tr key={idx}>
                                  <td className="py-2 pr-2">
                                    <div className="flex items-center gap-2">
                                      <div
                                        onClick={() => {
                                          if (!m.imageUrl) return
                                          const varImgs = fModels.map((x) => x.imageUrl).filter(Boolean)
                                          const foundIdx = varImgs.indexOf(m.imageUrl)
                                          openLightbox(varImgs.length ? varImgs : [m.imageUrl], foundIdx >= 0 ? foundIdx : 0, `${fVariationName || 'ตัวเลือก'}: ${m.name}`)
                                        }}
                                        title={m.imageUrl ? 'คลิกเพื่อดูรูปใหญ่' : ''}
                                        className={`h-9 w-9 shrink-0 overflow-hidden rounded border border-outline-variant bg-surface-container-lowest ${m.imageUrl ? 'cursor-zoom-in transition hover:border-secondary' : ''}`}
                                      >
                                        {m.imageUrl ? (
                                          <img src={m.imageUrl} alt={m.name} className="h-full w-full object-cover" />
                                        ) : (
                                          <div className="flex h-full w-full items-center justify-center text-[9px] text-on-surface-variant">-</div>
                                        )}
                                      </div>
                                      <input
                                        type="text"
                                        value={m.name}
                                        onChange={(e) => handleUpdateModelRow(idx, 'name', e.target.value)}
                                        placeholder="เช่น ดำ, เงิน"
                                        className="w-28 rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-xs outline-none focus:border-primary"
                                      />
                                    </div>
                                  </td>
                                  <td className="px-1.5 py-2">
                                    <input type="number" min="0" value={m.originalPrice} onChange={(e) => handleUpdateModelRow(idx, 'originalPrice', e.target.value)} className="w-18 rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-right font-mono text-xs outline-none focus:border-primary" />
                                  </td>
                                  <td className="px-1.5 py-2">
                                    <input type="number" min="0" value={m.price} onChange={(e) => handleUpdateModelRow(idx, 'price', e.target.value)} className="w-18 rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-right font-mono text-xs font-semibold outline-none focus:border-primary" />
                                  </td>
                                  <td className="px-1.5 py-2">
                                    <input type="number" min="0" value={m.costPrice} onChange={(e) => handleUpdateModelRow(idx, 'costPrice', e.target.value)} className="w-18 rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-right font-mono text-xs outline-none focus:border-primary" />
                                  </td>
                                  <td className="px-1.5 py-2">
                                    <input type="number" min="0" value={m.stock} onChange={(e) => handleUpdateModelRow(idx, 'stock', e.target.value)} className="w-16 rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-right font-mono text-xs outline-none focus:border-primary" />
                                  </td>
                                  <td className="px-1.5 py-2">
                                    <input type="text" value={m.sku} onChange={(e) => handleUpdateModelRow(idx, 'sku', e.target.value)} placeholder="glv004-01" className="w-28 rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 font-mono text-xs outline-none focus:border-primary" />
                                  </td>
                                  <td className="px-1.5 py-2">
                                    <input type="text" value={m.gtin} onChange={(e) => handleUpdateModelRow(idx, 'gtin', e.target.value)} placeholder="Input" className="w-24 rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 font-mono text-xs outline-none focus:border-primary" />
                                  </td>
                                  <td className="py-2 pl-1 text-right">
                                    <button type="button" onClick={() => handleRemoveModelRow(idx)} className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-outline-variant text-error hover:bg-error-container">
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* ตารางขนาดสินค้า + จำนวนขั้นต่ำ/สูงสุด + ขายส่ง */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <label className="flex flex-col gap-1">
                        <span className="font-semibold">ตารางขนาดสินค้า (URL รูป/ลิงก์)</span>
                        <input value={fSizeChartUrl} onChange={(e) => setFSizeChartUrl(e.target.value)} placeholder="https://..." className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary" />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-semibold">* จำนวนการซื้อขั้นต่ำ</span>
                        <input type="number" min="1" value={fMinOrderQty} onChange={(e) => setFMinOrderQty(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono outline-none focus:border-primary" />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-semibold">จำนวนสินค้าสูงสุดที่ซื้อได้</span>
                        <input type="number" min="1" value={fMaxOrderQty} onChange={(e) => setFMaxOrderQty(e.target.value)} placeholder="ไม่มี (เว้นว่าง)" className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono outline-none focus:border-primary" />
                      </label>
                    </div>

                    {/* ขายส่ง */}
                    <div className="space-y-2 rounded-lg border border-outline-variant bg-surface-container-low p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-on-surface">ขายส่ง (Wholesale Tiers)</span>
                        <button
                          type="button"
                          onClick={() => setFWholesale((prev) => [...prev, { minQty: 5, maxQty: 10, unitPrice: Math.max(0, (Number(fPrice) || 0) - 10) }])}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-dashed border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-[11px] font-semibold hover:border-primary"
                        >
                          <Plus className="h-3 w-3" /> เพิ่มช่วงราคา
                        </button>
                      </div>
                      {fWholesale.length === 0 ? (
                        <p className="text-[11px] text-on-surface-variant">ยังไม่ได้ตั้งราคาขายส่ง</p>
                      ) : (
                        <div className="space-y-1.5">
                          {fWholesale.map((tier, idx) => (
                            <div key={idx} className="grid grid-cols-[1fr_1fr_1fr_28px] items-center gap-2">
                              <input type="number" min="2" value={tier.minQty} onChange={(e) => setFWholesale((p) => p.map((x, i) => (i === idx ? { ...x, minQty: e.target.value } : x)))} placeholder="ขั้นต่ำ (ชิ้น)" className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 font-mono text-xs" />
                              <input type="number" min="2" value={tier.maxQty || ''} onChange={(e) => setFWholesale((p) => p.map((x, i) => (i === idx ? { ...x, maxQty: e.target.value } : x)))} placeholder="สูงสุด (ชิ้น)" className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 font-mono text-xs" />
                              <input type="number" min="0" value={tier.unitPrice} onChange={(e) => setFWholesale((p) => p.map((x, i) => (i === idx ? { ...x, unitPrice: e.target.value } : x)))} placeholder="ราคาต่อชิ้น (฿)" className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 font-mono text-xs" />
                              <button type="button" onClick={() => setFWholesale((p) => p.filter((_, i) => i !== idx))} className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-outline-variant text-error hover:bg-error-container">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                {/* ==================== SECTION 5: การจัดส่ง ==================== */}
                <section
                  ref={(el) => { sectionRefs.current.shipping = el }}
                  className="space-y-5 rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-xs"
                >
                  <div className="border-b border-outline-variant/60 pb-2.5">
                    <h4 className="font-headline text-sm font-bold text-on-surface">5. การจัดส่ง</h4>
                  </div>
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 rounded-lg border border-outline-variant bg-surface-container-low p-4 sm:grid-cols-2">
                      <label className="flex flex-col gap-1">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Package className="h-3.5 w-3.5 text-secondary" /> * น้ำหนักพัสดุ (kg)
                        </span>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={fWeightKg}
                            onChange={(e) => setFWeightKg(e.target.value)}
                            className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-mono outline-none focus:border-primary"
                          />
                          <span className="font-mono text-xs text-on-surface-variant">kg</span>
                        </div>
                      </label>

                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="font-semibold">ขนาดพัสดุ (กว้าง × ยาว × สูง cm)</span>
                        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5">
                          <input type="number" min="0" value={fDimW} onChange={(e) => setFDimW(e.target.value)} placeholder="กว้าง" className="w-full min-w-0 rounded border border-outline-variant bg-surface-container-lowest px-2 py-2 text-center font-mono outline-none focus:border-primary" />
                          <span className="text-on-surface-variant">×</span>
                          <input type="number" min="0" value={fDimL} onChange={(e) => setFDimL(e.target.value)} placeholder="ยาว" className="w-full min-w-0 rounded border border-outline-variant bg-surface-container-lowest px-2 py-2 text-center font-mono outline-none focus:border-primary" />
                          <span className="text-on-surface-variant">×</span>
                          <input type="number" min="0" value={fDimH} onChange={(e) => setFDimH(e.target.value)} placeholder="สูง" className="w-full min-w-0 rounded border border-outline-variant bg-surface-container-lowest px-2 py-2 text-center font-mono outline-none focus:border-primary" />
                        </div>
                      </div>
                    </div>

                    {/* ค่าจัดส่ง */}
                    <div className="space-y-2.5 rounded-lg border border-outline-variant bg-surface-container-low p-4">
                      <div className="flex items-center gap-1.5 font-semibold text-on-surface">
                        <Truck className="h-4 w-4 text-secondary" /> ค่าจัดส่งและช่องทางการส่ง
                      </div>
                      <div className="divide-y divide-outline-variant/60 rounded-md border border-outline-variant bg-surface-container-lowest">
                        {fShipping.map((opt, idx) => (
                          <div key={opt.id || idx} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">{opt.group}</div>
                              <div className="font-medium text-on-surface">{opt.name}</div>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-1">
                                <span className="text-on-surface-variant">฿</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={opt.fee}
                                  onChange={(e) =>
                                    setFShipping((prev) =>
                                      prev.map((x, i) => (i === idx ? { ...x, fee: Number(e.target.value) || 0 } : x)),
                                    )
                                  }
                                  className="w-16 rounded border border-outline-variant bg-surface-container-low px-2 py-1 text-right font-mono text-xs outline-none focus:border-primary"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setFShipping((prev) =>
                                    prev.map((x, i) => (i === idx ? { ...x, enabled: !x.enabled } : x)),
                                  )
                                }
                                className={`relative inline-flex h-6 w-11 cursor-pointer items-center rounded-full transition ${
                                  opt.enabled ? 'bg-emerald-500' : 'bg-outline-variant'
                                }`}
                              >
                                <span
                                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                                    opt.enabled ? 'translate-x-6' : 'translate-x-1'
                                  }`}
                                />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              <div className="flex shrink-0 items-center justify-between border-t border-outline-variant bg-surface-container-low px-6 py-3.5">
                <div className="flex gap-1.5">
                  {MODAL_TABS.map((t, i) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => scrollToSection(t.id)}
                      className={`h-2 w-2 cursor-pointer rounded-full transition ${
                        modalTab === t.id ? 'w-5 bg-secondary' : 'bg-outline-variant'
                      }`}
                      title={`${i + 1}. ${t.label}`}
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 text-xs font-medium">
                    ยกเลิก
                  </button>
                  <button type="submit" disabled={saving} className="metallic-gold-foil cursor-pointer rounded px-5 py-2 text-xs font-semibold disabled:opacity-50">
                    {saving ? 'กำลังบันทึก...' : 'บันทึกลง Supabase'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Image Lightbox Modal */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            title="ปิด"
            className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>

          {lightbox.images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setLightbox((prev) => ({
                  ...prev,
                  index: (prev.index - 1 + prev.images.length) % prev.images.length,
                }))
              }}
              className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30 sm:left-6"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}

          <div onClick={(e) => e.stopPropagation()} className="flex max-h-[90vh] max-w-[90vw] flex-col items-center gap-3">
            <img
              src={lightbox.images[lightbox.index]}
              alt={lightbox.caption || 'ภาพสินค้า'}
              className="max-h-[80vh] max-w-[88vw] rounded-lg bg-white object-contain shadow-2xl"
            />
            <div className="flex items-center gap-3 rounded-full bg-black/60 px-4 py-1.5 text-xs text-white">
              <ZoomIn className="h-3.5 w-3.5 text-gold-foil" />
              {lightbox.caption && <span className="max-w-[55vw] truncate font-medium">{lightbox.caption}</span>}
              {lightbox.images.length > 1 && (
                <span className="font-mono text-white/80">
                  {lightbox.index + 1} / {lightbox.images.length}
                </span>
              )}
            </div>
          </div>

          {lightbox.images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setLightbox((prev) => ({
                  ...prev,
                  index: (prev.index + 1) % prev.images.length,
                }))
              }}
              className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30 sm:right-6"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
