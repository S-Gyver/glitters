import { useState } from 'react'
import { Download, RefreshCw, Sparkles, Tag, Wand2 } from 'lucide-react'
import {
  WG_STORE_KEY,
  cleanShopeeTitle,
  detectCategoryByName,
  exportProductsToCsv,
} from '../../lib/supabaseStore'

export default function AdminShopeeSyncTab({ products, loading, onSync, onBulkTransform }) {
  const [markupPct, setMarkupPct] = useState(20)
  const [round90, setRound90] = useState(false)
  const [busy, setBusy] = useState(false)

  const shopeeItems = products.filter((p) => p.source === 'shopee_assistant' || String(p.sku).startsWith('SP_'))

  const runBulk = async (fn, successMsg) => {
    if (products.length === 0 || busy) return
    setBusy(true)
    try {
      await onBulkTransform(fn, successMsg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Live Sync Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-champagne/60 bg-primary p-5 text-on-primary">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-container px-2.5 py-0.5 font-mono text-[11px] text-gold-foil">
            <Sparkles className="h-3 w-3" />
            S-Gyver Assistant v2.0 → Supabase ({WG_STORE_KEY})
          </div>
          <h3 className="mt-2 font-headline text-lg font-semibold">
            ศูนย์นำเข้าและจัดการสินค้าที่ดูดจาก Shopee
          </h3>
          <p className="mt-1 text-xs text-platinum">
            พบสินค้าจาก Shopee ในคลังแล้ว <strong>{shopeeItems.length} รายการ</strong> (จากทั้งหมด {products.length} รายการ)
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onSync}
            className="metallic-gold-foil glitter-shimmer inline-flex cursor-pointer items-center gap-1.5 rounded-md px-4 py-2.5 text-xs font-semibold disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            ดึงสินค้าล่าสุดจาก Supabase
          </button>
          <button
            type="button"
            disabled={products.length === 0}
            onClick={() => exportProductsToCsv(products)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-platinum/40 px-4 py-2.5 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            ส่งออก CSV
          </button>
        </div>
      </div>

      {/* Bulk Tools Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Bulk Clean & Categorize */}
        <div className="space-y-3 rounded-lg border border-outline-variant bg-surface-container-lowest p-5">
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-secondary" />
            <h4 className="text-sm font-semibold text-on-surface">ทำความสะอาดชื่อ &amp; จัดหมวดอัตโนมัติ</h4>
          </div>
          <p className="text-xs text-on-surface-variant">
            ตัดคำรกจาก Shopee เช่น <code>(สินค้าในไทยTH)</code>, <code>พร้อมส่ง</code>, อิโมจิ และจัดหมวดหมู่ (เดรส / เสื้อ / เบลเซอร์ / กางเกง / แอคเซสซอรี่) ให้ทั้งคลังในคลิกเดียว
          </p>
          <button
            type="button"
            disabled={busy || products.length === 0}
            onClick={() =>
              runBulk(
                (raw) =>
                  raw.map((item) => {
                    const cleaned = cleanShopeeTitle(item.name || '') || item.name
                    return {
                      ...item,
                      name: cleaned,
                      category: detectCategoryByName(cleaned),
                      updatedAt: new Date().toISOString(),
                    }
                  }),
                'ทำความสะอาดชื่อและจัดหมวดสินค้าทั้งหมดเรียบร้อยแล้ว',
              )
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-40"
          >
            <Wand2 className="h-3.5 w-3.5 text-gold-foil" />
            ปรับแต่งชื่อและหมวดหมู่ทั้งคลัง
          </button>
        </div>

        {/* Bulk Price Formula */}
        <div className="space-y-3 rounded-lg border border-outline-variant bg-surface-container-lowest p-5">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-secondary" />
            <h4 className="text-sm font-semibold text-on-surface">ตั้งสูตรราคาขายทั้งคลัง (จากราคาทุน Shopee)</h4>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5">
              <span>บวกกำไรเพิ่ม:</span>
              <input
                type="number"
                min="0"
                max="300"
                value={markupPct}
                onChange={(e) => setMarkupPct(Number(e.target.value))}
                className="w-20 rounded border border-outline-variant bg-surface-container-low px-2 py-1 text-right font-mono font-semibold"
              />
              <span>%</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input type="checkbox" checked={round90} onChange={(e) => setRound90(e.target.checked)} />
              <span>ปัดลงท้าย 90 บาท</span>
            </label>
          </div>
          <button
            type="button"
            disabled={busy || products.length === 0}
            onClick={() =>
              runBulk(
                (raw) =>
                  raw.map((item) => {
                    const base = Number(item.costPrice ?? item.price) || 0
                    let nextPrice = Math.round(base * (1 + (Number(markupPct) || 0) / 100))
                    if (round90 && nextPrice >= 100) nextPrice = Math.floor(nextPrice / 100) * 100 + 90
                    return {
                      ...item,
                      costPrice: base,
                      price: nextPrice,
                      updatedAt: new Date().toISOString(),
                    }
                  }),
                `อัปเดตราคาขายทั้งคลัง (+${markupPct}%) เรียบร้อยแล้ว`,
              )
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-40"
          >
            <Tag className="h-3.5 w-3.5 text-gold-foil" />
            ปรับราคาขายทั้งคลังเดี๋ยวนี้
          </button>
        </div>
      </div>

      {/* How to use S-Gyver Assistant */}
      <div className="rounded-lg border border-outline-variant bg-surface-container-low p-4 text-xs text-on-surface-variant">
        <p className="font-semibold text-on-surface">วิธีดูดสินค้าจาก Shopee เข้าหน้านี้:</p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5">
          <li>เปิดหน้าร้าน Shopee ที่ต้องการ (เช่น ร้านของตัวเอง) โดยเปิดส่วนขยาย <strong>⚡ S-Gyver Assistant v2.0</strong> ไว้</li>
          <li>กดปุ่มส้ม <strong>ดูดเข้า S-Gyver</strong> ทีละชิ้น หรือกด <strong>⚡ ดูดทั้งหน้าอัตโนมัติ</strong></li>
          <li>กลับมาหน้านี้แล้วกดปุ่ม <strong>ดึงสินค้าล่าสุดจาก Supabase</strong> — รูปทุกมุม ตัวเลือกสี/ไซส์ สต็อก และราคาจะเข้าคลังทันที</li>
        </ol>
      </div>
    </div>
  )
}
