import { useState } from 'react'
import { Plus, RefreshCw, Trash2, X } from 'lucide-react'
import { CATEGORIES, WG_STORE_KEY, formatTHB } from '../lib/supabaseStore'

export default function SellerCenterModal({
  open,
  products,
  loading,
  onSync,
  onUpdateField,
  onDelete,
  onAddProduct,
  onClose,
}) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('dress')
  const [price, setPrice] = useState('890')
  const [stock, setStock] = useState('20')
  const [imageUrl, setImageUrl] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)

  if (!open) return null

  const totalStock = products.reduce((sum, p) => sum + (p.stock || 0), 0)
  const totalValue = products.reduce((sum, p) => sum + (p.price || 0) * (p.stock || 0), 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim() || saving) return
    setSaving(true)
    try {
      await onAddProduct({
        id: `wg-${Date.now().toString(36)}`,
        sku: `WG_${Date.now().toString(36).toUpperCase()}`,
        name: name.trim(),
        category,
        price: Math.max(1, Number(price) || 0),
        originalPrice: Math.round((Number(price) || 0) * 1.25),
        stock: Math.max(0, Number(stock) || 0),
        sold: 0,
        imageUrl: imageUrl.trim(),
        images: imageUrl.trim() ? [imageUrl.trim()] : [],
        sizes: ['S', 'M', 'L'],
        description: description.trim(),
        updatedAt: new Date().toISOString(),
      })
      setName('')
      setImageUrl('')
      setDescription('')
      setShowAddForm(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-primary/65 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-sm border border-outline-variant bg-surface-container-lowest shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-outline-variant px-6 py-4">
          <div>
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Seller Center — คลังสินค้า Whatever Glitters
            </h2>
            <p className="font-mono text-xs text-on-surface-variant">
              Supabase Sync: {WG_STORE_KEY}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-outline-variant text-on-surface hover:border-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto p-6">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-sm border border-outline-variant bg-surface-container-low p-3.5">
              <span className="text-xs text-on-surface-variant">สินค้าในคลัง</span>
              <p className="mt-0.5 font-mono text-xl font-semibold text-on-surface tabular-nums">
                {products.length} SKU
              </p>
            </div>
            <div className="rounded-sm border border-outline-variant bg-surface-container-low p-3.5">
              <span className="text-xs text-on-surface-variant">สต็อกรวม</span>
              <p className="mt-0.5 font-mono text-xl font-semibold text-on-surface tabular-nums">
                {totalStock.toLocaleString('th-TH')} ชิ้น
              </p>
            </div>
            <div className="rounded-sm border border-outline-variant bg-surface-container-low p-3.5">
              <span className="text-xs text-on-surface-variant">มูลค่าคลัง</span>
              <p className="mt-0.5 font-mono text-xl font-semibold text-on-surface tabular-nums">
                {formatTHB(totalValue)}
              </p>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-on-surface">
              สินค้าที่ดูดจาก Shopee &amp; เพิ่มเองในคลัง
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs font-semibold text-on-surface hover:border-primary"
              >
                <Plus className="h-3.5 w-3.5" />
                เพิ่มสินค้าเอง
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={onSync}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-primary px-3.5 py-1.5 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                ดึงล่าสุดจาก Supabase
              </button>
            </div>
          </div>

          {/* Add Product Form */}
          {showAddForm && (
            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 gap-3 rounded-sm border border-outline-variant bg-surface-container-low p-4 sm:grid-cols-2"
            >
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ชื่อสินค้า..."
                className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              >
                {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="ราคาขาย (บาท)"
                className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 font-mono text-xs text-on-surface outline-none focus:border-primary"
              />
              <input
                type="number"
                min="0"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="สต็อก (ชิ้น)"
                className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 font-mono text-xs text-on-surface outline-none focus:border-primary"
              />
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="ลิงก์รูปภาพสินค้า (URL)"
                className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs text-on-surface outline-none focus:border-primary sm:col-span-2"
              />
              <textarea
                rows="2"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="รายละเอียดสินค้า..."
                className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs text-on-surface outline-none focus:border-primary sm:col-span-2"
              />
              <div className="flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="cursor-pointer rounded-sm border border-outline-variant px-3 py-1.5 text-xs text-on-surface-variant"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="metallic-gold-foil cursor-pointer rounded-sm px-4 py-1.5 text-xs font-semibold disabled:opacity-50"
                >
                  {saving ? 'กำลังบันทึก...' : 'บันทึกขึ้น Supabase'}
                </button>
              </div>
            </form>
          )}

          {/* Product Rows */}
          <div className="flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
            {products.length === 0 ? (
              <p className="py-8 text-center text-xs text-on-surface-variant">
                ยังไม่มีสินค้าในคลัง Supabase — ใช้ส่วนขยาย S-Gyver Assistant ดูดจาก Shopee ได้เลย
              </p>
            ) : (
              products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 rounded-sm border border-outline-variant bg-surface-container-low p-2.5"
                >
                  <div className="h-14 w-12 shrink-0 overflow-hidden rounded-sm border border-outline-variant bg-surface-container">
                    {p.image && <img src={p.image} alt={p.name} className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-on-surface">{p.name}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-on-surface-variant">
                      {p.categoryLabel} · {p.images.length} รูป · {p.sizes.length} ตัวเลือก
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <input
                      type="number"
                      defaultValue={p.price}
                      min="0"
                      title="ราคาขาย (บาท)"
                      onBlur={(e) => {
                        const v = Number(e.target.value)
                        if (v !== p.price) onUpdateField(p.id, 'price', v)
                      }}
                      className="w-20 rounded-sm border border-outline-variant bg-surface-container-lowest px-2 py-1 text-right font-mono text-xs text-on-surface outline-none focus:border-primary"
                    />
                    <input
                      type="number"
                      defaultValue={p.stock}
                      min="0"
                      title="สต็อก (ชิ้น)"
                      onBlur={(e) => {
                        const v = Number(e.target.value)
                        if (v !== p.stock) onUpdateField(p.id, 'stock', v)
                      }}
                      className="w-16 rounded-sm border border-outline-variant bg-surface-container-lowest px-2 py-1 text-right font-mono text-xs text-on-surface outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => onDelete(p.id)}
                      title="ลบสินค้า"
                      className="cursor-pointer rounded-sm border border-outline-variant p-1.5 text-error hover:bg-error-container"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
