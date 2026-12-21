import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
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

  // Form fields
  const [fName, setFName] = useState('')
  const [fSku, setFSku] = useState('')
  const [fCat, setFCat] = useState('dress')
  const [fCost, setFCost] = useState('0')
  const [fPrice, setFPrice] = useState('590')
  const [fOrig, setFOrig] = useState('790')
  const [fStock, setFStock] = useState('20')
  const [fSizes, setFSizes] = useState('S, M, L')
  const [fImage, setFImage] = useState('')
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
    setFSizes('S, M, L')
    setFImage('')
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
    setFOrig(String(p.originalPrice ?? ''))
    setFStock(String(p.stock ?? 0))
    setFSizes((p.sizes || []).join(', '))
    setFImage(p.image || '')
    setFDesc(p.description || '')
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!fName.trim() || saving) return
    setSaving(true)
    try {
      const sizesArr = fSizes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      const img = fImage.trim()
      const payload = {
        id: editing?.id || fSku.trim() || `wg-${Date.now().toString(36)}`,
        sku: fSku.trim() || editing?.sku || `WG_${Date.now().toString(36).toUpperCase()}`,
        name: fName.trim(),
        category: fCat,
        costPrice: Math.max(0, Number(fCost) || 0),
        price: Math.max(0, Number(fPrice) || 0),
        originalPrice: Number(fOrig) > Number(fPrice) ? Number(fOrig) : null,
        stock: Math.max(0, Number(fStock) || 0),
        sizes: sizesArr.length ? sizesArr : ['Freesize'],
        imageUrl: img,
        images: img
          ? [img, ...(editing?.images || []).filter((x) => x && x !== img)]
          : editing?.images || [],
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
                            title="แก้ไขรายละเอียด"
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div onClick={() => setModalOpen(false)} className="fixed inset-0 z-50 flex items-center justify-center bg-primary/60 p-4 backdrop-blur-xs">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-lg border border-outline-variant bg-surface-container-lowest p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-outline-variant pb-3">
              <h3 className="font-headline text-base font-semibold text-on-surface">
                {editing ? 'แก้ไขข้อมูลสินค้า' : 'เพิ่มสินค้าใหม่เข้าคลัง'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer rounded-full border border-outline-variant p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs font-semibold">ชื่อสินค้า</span>
                <input required value={fName} onChange={(e) => setFName(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-xs outline-none focus:border-primary" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold">รหัส SKU</span>
                <input value={fSku} onChange={(e) => setFSku(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-xs outline-none focus:border-primary" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold">หมวดหมู่</span>
                <select value={fCat} onChange={(e) => setFCat(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-xs outline-none focus:border-primary">
                  {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold">ราคาทุน (฿)</span>
                <input type="number" min="0" value={fCost} onChange={(e) => setFCost(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-xs outline-none focus:border-primary" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold">ราคาขาย (฿)</span>
                <input type="number" min="0" required value={fPrice} onChange={(e) => setFPrice(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-xs outline-none focus:border-primary" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold">ราคาเต็มก่อนลด (฿)</span>
                <input type="number" min="0" value={fOrig} onChange={(e) => setFOrig(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-xs outline-none focus:border-primary" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold">จำนวนสต็อก (ชิ้น)</span>
                <input type="number" min="0" required value={fStock} onChange={(e) => setFStock(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-xs outline-none focus:border-primary" />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs font-semibold">ตัวเลือก / ไซส์ (คั่นด้วยเครื่องหมาย ,)</span>
                <input value={fSizes} onChange={(e) => setFSizes(e.target.value)} placeholder="S, M, L, XL" className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-xs outline-none focus:border-primary" />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs font-semibold">ลิงก์รูปภาพหลัก (URL)</span>
                <input value={fImage} onChange={(e) => setFImage(e.target.value)} placeholder="https://..." className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-xs outline-none focus:border-primary" />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs font-semibold">รายละเอียดสินค้า</span>
                <textarea rows="3" value={fDesc} onChange={(e) => setFDesc(e.target.value)} className="resize-none rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-xs outline-none focus:border-primary" />
              </label>
              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer rounded border border-outline-variant px-4 py-2 text-xs font-medium">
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
