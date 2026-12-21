import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Download,
  ExternalLink,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Video,
  X,
} from 'lucide-react'
import { CATEGORIES, exportProductsToCsv, formatTHB } from '../../lib/supabaseStore'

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
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  // Rich Product Form fields
  const [fName, setFName] = useState('')
  const [fSku, setFSku] = useState('')
  const [fCat, setFCat] = useState('dress')
  const [fCost, setFCost] = useState('0')
  const [fPrice, setFPrice] = useState('590')
  const [fOrig, setFOrig] = useState('')
  const [fStock, setFStock] = useState('20')
  const [fImages, setFImages] = useState([])
  const [fNewImageUrl, setFNewImageUrl] = useState('')
  const [fModels, setFModels] = useState([]) // [{ name, costPrice, price, stock, imageUrl }]
  const [fSpecs, setFSpecs] = useState([]) // [{ label, value }]
  const [fVideoUrl, setFVideoUrl] = useState('')
  const [fSourceUrl, setFSourceUrl] = useState('')
  const [fDesc, setFDesc] = useState('')
  const [saving, setSaving] = useState(false)

  const openAdd = () => {
    setEditing(null)
    setFName('')
    setFSku(`WG_${Date.now().toString(36).toUpperCase()}`)
    setFCat('dress')
    setFCost('0')
    setFPrice('590')
    setFOrig('790')
    setFStock('20')
    setFImages([])
    setFNewImageUrl('')
    setFModels([
      { name: 'S', costPrice: 0, price: 590, stock: 10, imageUrl: '' },
      { name: 'M', costPrice: 0, price: 590, stock: 10, imageUrl: '' },
    ])
    setFSpecs([
      { label: 'วัสดุ', value: '' },
      { label: 'ส่งจาก', value: 'ประเทศไทย' },
    ])
    setFVideoUrl('')
    setFSourceUrl('')
    setFDesc('')
    setModalOpen(true)
  }

  const openEdit = (p) => {
    setEditing(p)
    setFName(p.name || '')
    setFSku(p.sku || p.id || '')
    setFCat(p.category || 'dress')
    setFCost(String(p.costPrice ?? p.price ?? 0))
    setFPrice(String(p.price ?? 0))
    setFOrig(p.originalPrice ? String(p.originalPrice) : '')
    setFStock(String(p.stock ?? 0))
    setFImages(Array.isArray(p.images) && p.images.length ? [...p.images] : p.image ? [p.image] : [])
    setFNewImageUrl('')
    if (Array.isArray(p.models) && p.models.length > 0) {
      setFModels(
        p.models.map((m) => ({
          name: m.name || 'มาตรฐาน',
          costPrice: Number(m.costPrice ?? p.costPrice ?? m.price ?? 0),
          price: Number(m.price ?? p.price ?? 0),
          stock: Number(m.stock ?? 0),
          imageUrl: m.imageUrl || m.image_url || '',
        })),
      )
    } else if (Array.isArray(p.sizes) && p.sizes.length > 0) {
      setFModels(
        p.sizes.map((s) => ({
          name: s,
          costPrice: Number(p.costPrice ?? p.price ?? 0),
          price: Number(p.price ?? 0),
          stock: Math.max(0, Math.round((p.stock || 0) / p.sizes.length)),
          imageUrl: '',
        })),
      )
    } else {
      setFModels([])
    }
    setFVideoUrl(p.videoUrl || '')
    setFSpecs(Array.isArray(p.specifications) ? p.specifications.map((s) => ({ label: s.label || '', value: s.value || '' })) : [])
    setFSourceUrl(p.sourceUrl || '')
    setFDesc(p.description || '')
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
        costPrice: Number(fCost) || 0,
        price: Number(fPrice) || 0,
        stock: 10,
        imageUrl: fImages[0] || '',
      },
    ])
  }

  const handleUpdateModelRow = (idx, field, val) => {
    setFModels((prev) =>
      prev.map((m, i) =>
        i === idx
          ? {
              ...m,
              [field]: field === 'name' || field === 'imageUrl' ? val : Math.max(0, Number(val) || 0),
            }
          : m,
      ),
    )
  }

  const handleRemoveModelRow = (idx) => {
    setFModels((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!fName.trim() || saving) return
    setSaving(true)
    try {
      const cleanModels = fModels
        .map((m) => ({
          name: String(m.name || '').trim(),
          costPrice: Math.max(0, Number(m.costPrice) || 0),
          price: Math.max(0, Number(m.price) || 0),
          stock: Math.max(0, Number(m.stock) || 0),
          imageUrl: String(m.imageUrl || '').trim(),
        }))
        .filter((m) => m.name)

      const totalStock =
        cleanModels.length > 0
          ? cleanModels.reduce((s, m) => s + m.stock, 0)
          : Math.max(0, Number(fStock) || 0)

      const minModelPrice =
        cleanModels.length > 0
          ? Math.min(...cleanModels.map((m) => m.price).filter((n) => n > 0))
          : 0
      const basePrice = Math.max(0, Number(fPrice) || (Number.isFinite(minModelPrice) ? minModelPrice : 0))

      const payload = {
        id: editing?.id || fSku.trim() || `wg-${Date.now().toString(36)}`,
        sku: fSku.trim() || editing?.sku || `WG_${Date.now().toString(36).toUpperCase()}`,
        name: fName.trim(),
        category: fCat,
        costPrice: Math.max(0, Number(fCost) || 0),
        price: basePrice,
        originalPrice: Number(fOrig) > basePrice ? Number(fOrig) : null,
        stock: totalStock,
        models: cleanModels,
        sizes: cleanModels.length ? cleanModels.map((m) => m.name) : ['Freesize'],
        specifications: fSpecs
          .map((s) => ({ label: String(s.label || '').trim(), value: String(s.value || '').trim() }))
          .filter((s) => s.label && s.value),
        imageUrl: fImages[0] || '',
        images: fImages,
        videoUrl: fVideoUrl.trim(),
        sourceUrl: fSourceUrl.trim(),
        description: fDesc.trim(),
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
    return products.filter((p) => {
      if (catFilter !== 'all' && p.category !== catFilter) return false
      if (onlyLowStock && p.stock > lowStockLimit) return false
      if (query.trim()) {
        const q = query.trim().toLowerCase()
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [products, catFilter, onlyLowStock, lowStockLimit, query])

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อสินค้า / SKU..."
              className="w-60 rounded-md border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 text-xs text-on-surface outline-none focus:border-primary"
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

      {/* Product Inventory Table */}
      <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-outline-variant bg-surface-container-low text-[11px] font-semibold uppercase text-on-surface-variant">
              <tr>
                <th className="px-4 py-3">สินค้า</th>
                <th className="px-3 py-3">หมวดหมู่</th>
                <th className="px-3 py-3 text-right">ราคาทุน</th>
                <th className="px-3 py-3 text-right">ราคาขาย (฿)</th>
                <th className="px-3 py-3 text-right">สต็อก</th>
                <th className="px-3 py-3 text-center">ตัวเลือก / รูป</th>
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
                          <div className="h-12 w-10 shrink-0 overflow-hidden rounded-sm border border-outline-variant bg-surface-container">
                            {p.image && <img src={p.image} alt={p.name} className="h-full w-full object-cover" />}
                          </div>
                          <div className="min-w-0 max-w-[260px]">
                            <div className="truncate font-semibold text-on-surface">{p.name}</div>
                            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-on-surface-variant">
                              <span>{p.sku || p.id}</span>
                              {p.source === 'shopee_assistant' && (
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
                            title="แก้ไขรายละเอียด / รูป / ตัวเลือก"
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

      {/* Rich Shopee-Grade Add / Edit Modal */}
      {modalOpen && (
        <div onClick={() => setModalOpen(false)} className="fixed inset-0 z-50 flex items-center justify-center bg-primary/65 p-3 backdrop-blur-xs sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-outline-variant px-6 py-4">
              <div>
                <h3 className="font-headline text-base font-semibold text-on-surface">
                  {editing ? 'แก้ไขข้อมูลสินค้าแบบละเอียด' : 'เพิ่มสินค้าใหม่เข้าคลัง'}
                </h3>
                <p className="text-[11px] text-on-surface-variant">
                  จัดการรูปภาพหลายมุม, ตัวเลือกสี/ไซส์แยกสต็อก, วิดีโอ และรายละเอียดสินค้า
                </p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer rounded-full border border-outline-variant p-1.5 hover:border-primary">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs">
                {/* 1. Basic Info */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 sm:col-span-2">
                    <span className="font-semibold">ชื่อสินค้า</span>
                    <input required value={fName} onChange={(e) => setFName(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary" />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-semibold">รหัส SKU</span>
                    <input value={fSku} onChange={(e) => setFSku(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono outline-none focus:border-primary" />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-semibold">หมวดหมู่</span>
                    <select value={fCat} onChange={(e) => setFCat(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary">
                      {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-semibold">ราคาทุนหลัก (฿)</span>
                    <input type="number" min="0" value={fCost} onChange={(e) => setFCost(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono outline-none focus:border-primary" />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-semibold">ราคาขายหลัก (฿)</span>
                    <input type="number" min="0" required value={fPrice} onChange={(e) => setFPrice(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono outline-none focus:border-primary" />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-semibold">ราคาเต็มก่อนลด (฿)</span>
                    <input type="number" min="0" value={fOrig} onChange={(e) => setFOrig(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono outline-none focus:border-primary" />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-semibold">สต็อกรวม (คำนวณอัตโนมัติถ้ามีตัวเลือก)</span>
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

                {/* 2. Multi-Image Gallery */}
                <div className="space-y-2.5 rounded-lg border border-outline-variant bg-surface-container-low p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-on-surface">🖼️ แกลเลอรีรูปภาพสินค้า ({fImages.length} รูป)</span>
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
                    <div className="grid grid-cols-3 gap-2.5 pt-1 sm:grid-cols-5">
                      {fImages.map((img, idx) => (
                        <div key={`${img.slice(0, 40)}-${idx}`} className="group relative overflow-hidden rounded border border-outline-variant bg-surface-container-lowest">
                          <img src={img} alt="" className="aspect-square w-full object-cover" />
                          {idx === 0 && (
                            <span className="absolute left-1 top-1 rounded bg-primary/90 px-1.5 py-0.5 text-[9px] font-bold text-gold-foil">
                              ภาพปก
                            </span>
                          )}
                          <div className="absolute inset-x-0 bottom-0 flex justify-between bg-primary/80 p-1 opacity-0 transition group-hover:opacity-100">
                            {idx !== 0 ? (
                              <button type="button" onClick={() => handleSetCoverImage(idx)} title="ตั้งเป็นภาพปก" className="cursor-pointer rounded bg-champagne px-1.5 py-0.5 text-[9px] font-bold text-on-champagne">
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

                {/* 3. Shopee-Style Variants (Models) Table */}
                <div className="space-y-2.5 rounded-lg border border-outline-variant bg-surface-container-low p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-on-surface">🎨 ตัวเลือกสินค้า / สี / ไซส์ ({fModels.length} ตัวเลือก)</span>
                    <button
                      type="button"
                      onClick={handleAddModelRow}
                      className="inline-flex cursor-pointer items-center gap-1 rounded bg-primary px-2.5 py-1 text-[11px] font-semibold text-on-primary hover:bg-primary-container"
                    >
                      <Plus className="h-3 w-3" /> เพิ่มตัวเลือก
                    </button>
                  </div>

                  {fModels.length === 0 ? (
                    <p className="text-[11px] text-on-surface-variant">ยังไม่มีตัวเลือกแยก (จะใช้ราคาและสต็อกหลักด้านบน)</p>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-[34px_1fr_76px_76px_64px_28px] gap-2 px-1 text-[10px] font-semibold text-on-surface-variant">
                        <span>รูป</span>
                        <span>ชื่อตัวเลือก (สี/ไซส์)</span>
                        <span className="text-right">ทุน (฿)</span>
                        <span className="text-right">ขาย (฿)</span>
                        <span className="text-right">สต็อก</span>
                        <span />
                      </div>
                      {fModels.map((m, idx) => (
                        <div key={idx} className="grid grid-cols-[34px_1fr_76px_76px_64px_28px] items-center gap-2">
                          <div className="h-8 w-8 overflow-hidden rounded border border-outline-variant bg-surface-container-lowest">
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
                            placeholder="เช่น สีดำ, ไซส์ M"
                            className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-xs outline-none focus:border-primary"
                          />
                          <input
                            type="number"
                            min="0"
                            value={m.costPrice}
                            onChange={(e) => handleUpdateModelRow(idx, 'costPrice', e.target.value)}
                            className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-right font-mono text-xs outline-none focus:border-primary"
                          />
                          <input
                            type="number"
                            min="0"
                            value={m.price}
                            onChange={(e) => handleUpdateModelRow(idx, 'price', e.target.value)}
                            className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-right font-mono text-xs font-semibold outline-none focus:border-primary"
                          />
                          <input
                            type="number"
                            min="0"
                            value={m.stock}
                            onChange={(e) => handleUpdateModelRow(idx, 'stock', e.target.value)}
                            className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-right font-mono text-xs outline-none focus:border-primary"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveModelRow(idx)}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-outline-variant text-error hover:bg-error-container"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. Specifications (ข้อมูลจำเพาะของสินค้า) */}
                <div className="space-y-2.5 rounded-lg border border-outline-variant bg-surface-container-low p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-on-surface">📋 ข้อมูลจำเพาะของสินค้า ({fSpecs.length} รายการ)</span>
                    <button
                      type="button"
                      onClick={() => setFSpecs((prev) => [...prev, { label: '', value: '' }])}
                      className="inline-flex cursor-pointer items-center gap-1 rounded bg-primary px-2.5 py-1 text-[11px] font-semibold text-on-primary hover:bg-primary-container"
                    >
                      <Plus className="h-3 w-3" /> เพิ่มข้อมูลจำเพาะ
                    </button>
                  </div>
                  {fSpecs.length === 0 ? (
                    <p className="text-[11px] text-on-surface-variant">ยังไม่มีข้อมูลจำเพาะ (เช่น หมวดหมู่, คลัง, เพศ, วัสดุ, ส่งจาก)</p>
                  ) : (
                    <div className="space-y-1.5">
                      {fSpecs.map((sp, idx) => (
                        <div key={idx} className="grid grid-cols-[130px_1fr_28px] items-center gap-2">
                          <input
                            type="text"
                            value={sp.label}
                            onChange={(e) =>
                              setFSpecs((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                            }
                            placeholder="เช่น วัสดุ / เพศ"
                            className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-xs font-semibold outline-none focus:border-primary"
                          />
                          <input
                            type="text"
                            value={sp.value}
                            onChange={(e) =>
                              setFSpecs((prev) => prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))
                            }
                            placeholder="ค่าข้อมูล..."
                            className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-xs outline-none focus:border-primary"
                          />
                          <button
                            type="button"
                            onClick={() => setFSpecs((prev) => prev.filter((_, i) => i !== idx))}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-outline-variant text-error hover:bg-error-container"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 5. Video, Source URL & Full Description */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1">
                    <span className="inline-flex items-center gap-1 font-semibold"><Video className="h-3.5 w-3.5 text-secondary" /> ลิงก์วิดีโอสินค้า (ถ้ามี)</span>
                    <input value={fVideoUrl} onChange={(e) => setFVideoUrl(e.target.value)} placeholder="https://..." className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary" />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="inline-flex items-center gap-1 font-semibold"><ExternalLink className="h-3.5 w-3.5 text-secondary" /> ลิงก์ Shopee ต้นทาง</span>
                    <input value={fSourceUrl} onChange={(e) => setFSourceUrl(e.target.value)} placeholder="https://shopee.co.th/..." className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary" />
                  </label>
                  <label className="flex flex-col gap-1 sm:col-span-2">
                    <span className="font-semibold">รายละเอียดสินค้าทั้งหมด</span>
                    <textarea rows="4" value={fDesc} onChange={(e) => setFDesc(e.target.value)} className="resize-y rounded border border-outline-variant bg-surface-container-low px-3 py-2 leading-relaxed outline-none focus:border-primary" />
                  </label>
                </div>
              </div>

              <div className="flex shrink-0 justify-end gap-2 border-t border-outline-variant bg-surface-container-low px-6 py-3.5">
                <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 text-xs font-medium">
                  ยกเลิก
                </button>
                <button type="submit" disabled={saving} className="metallic-gold-foil cursor-pointer rounded px-5 py-2 text-xs font-semibold disabled:opacity-50">
                  {saving ? 'กำลังบันทึก...' : 'บันทึกลง Supabase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
