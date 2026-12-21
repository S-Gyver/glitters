import { useEffect, useState } from 'react'
import { ExternalLink, ShoppingBag, X } from 'lucide-react'
import { formatTHB } from '../lib/supabaseStore'

export default function ProductModal({ product, onAddToCart, onClose }) {
  const [activeImg, setActiveImg] = useState(product?.image || '')
  const [selectedIdx, setSelectedIdx] = useState(0)

  useEffect(() => {
    setActiveImg(product?.image || '')
    setSelectedIdx(0)
  }, [product])

  useEffect(() => {
    if (!product) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [product, onClose])

  if (!product) return null

  const sizes = product.sizes?.length ? product.sizes : ['Freesize']
  const selectedSize = sizes[selectedIdx] || sizes[0]
  const activeModel = product.models?.[selectedIdx]
  const displayPrice = activeModel?.price > 0 ? activeModel.price : product.price
  const displayStock = activeModel?.stock !== undefined ? activeModel.stock : product.stock

  const handleSelectVariant = (idx) => {
    setSelectedIdx(idx)
    const m = product.models?.[idx]
    if (m?.imageUrl) setActiveImg(m.imageUrl)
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
            <h2 className="font-headline text-lg font-semibold text-on-surface">รายละเอียดสินค้า</h2>
            <p className="text-xs text-on-surface-variant">Whatever Glitters Atelier — คลังสินค้าพร้อมส่ง</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-outline-variant text-on-surface hover:border-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 overflow-y-auto p-6 md:grid-cols-2">
          <div>
            <div className="aspect-[3/4] overflow-hidden rounded-sm border border-outline-variant bg-surface-container-low">
              {activeImg ? (
                <img src={activeImg} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-on-surface-variant">ไม่มีรูปภาพ</div>
              )}
            </div>
            {product.images?.length > 1 && (
              <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                {product.images.slice(0, 10).map((img, i) => (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => setActiveImg(img)}
                    className={`h-16 w-14 shrink-0 cursor-pointer overflow-hidden rounded-sm border transition ${
                      activeImg === img ? 'border-primary ring-1 ring-primary' : 'border-outline-variant opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                  {product.categoryLabel}
                </span>
                <span className="font-mono text-xs text-on-surface-variant">
                  คลังเหลือ {displayStock} ชิ้น
                </span>
              </div>

              <h3 className="font-headline text-xl font-semibold leading-snug text-on-surface">
                {product.name}
              </h3>

              <div className="flex items-baseline gap-3">
                <span className="font-mono text-2xl font-semibold text-on-surface tabular-nums">
                  {formatTHB(displayPrice)}
                </span>
                {product.originalPrice && (
                  <span className="font-mono text-sm text-on-surface-variant line-through tabular-nums">
                    {formatTHB(product.originalPrice)}
                  </span>
                )}
              </div>

              <p className="max-h-36 overflow-y-auto whitespace-pre-line text-sm leading-relaxed text-on-surface-variant">
                {product.description}
              </p>

              {Array.isArray(product.specifications) && product.specifications.length > 0 && (
                <div className="rounded-sm border border-outline-variant bg-surface-container-low p-3 text-xs">
                  <div className="mb-1.5 font-semibold text-on-surface">ข้อมูลจำเพาะของสินค้า</div>
                  <div className="space-y-1">
                    {product.specifications.map((sp, i) => (
                      <div key={i} className="flex justify-between gap-3">
                        <span className="shrink-0 text-on-surface-variant">{sp.label}</span>
                        <span className="text-right font-medium text-on-surface">{sp.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2">
                <span className="mb-2 block text-xs font-semibold text-on-surface">
                  ตัวเลือก / ไซส์ ({sizes.length})
                </span>
                <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
                  {sizes.map((s, idx) => (
                    <button
                      key={`${s}-${idx}`}
                      type="button"
                      onClick={() => handleSelectVariant(idx)}
                      className={`cursor-pointer rounded-sm border px-3 py-1.5 font-mono text-xs transition ${
                        selectedIdx === idx
                          ? 'border-primary bg-primary text-on-primary'
                          : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onAddToCart(product.id, selectedSize, displayPrice)
                  onClose()
                }}
                className="metallic-gold-foil glitter-shimmer inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-sm py-3 text-sm font-semibold"
              >
                <ShoppingBag className="h-4 w-4" />
                เพิ่มลงถุงช้อปปิ้ง — {formatTHB(displayPrice)}
              </button>

              {product.sourceUrl && (
                <a
                  href={product.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-sm border border-outline-variant py-2 text-xs font-medium text-on-surface-variant hover:border-primary hover:text-on-surface"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  ดูต้นฉบับบน Shopee
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
