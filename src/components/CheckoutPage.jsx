import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  MapPin,
  Package,
  Plus,
  QrCode,
  ShieldCheck,
  Store,
  Tag,
  Truck,
  Wallet,
  X,
} from 'lucide-react'
import { formatTHB } from '../lib/supabaseStore'

// สร้าง PromptPay EMVCo QR Payload (ล็อกยอดเงินอัตโนมัติ)
function crc16Ccitt(str) {
  let crc = 0xffff
  for (let i = 0; i < str.length; i += 1) {
    crc ^= str.charCodeAt(i) << 8
    for (let j = 0; j < 8; j += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

function tlv(id, value) {
  const s = String(value)
  return `${id}${String(s.length).padStart(2, '0')}${s}`
}

function buildPromptPayPayload(rawTarget, amount) {
  const digits = String(rawTarget || '').replace(/\D/g, '')
  if (!digits) return ''
  let targetField = ''
  if (digits.length === 10 && digits.startsWith('0')) {
    targetField = tlv('01', `0066${digits.slice(1)}`)
  } else if (digits.length === 13) {
    targetField = tlv('02', digits)
  } else {
    targetField = tlv('01', digits)
  }
  const merchantInfo = tlv('29', `${tlv('00', 'A000000677010111')}${targetField}`)
  const amtNum = Number(amount) || 0
  const amtField = amtNum > 0 ? tlv('54', amtNum.toFixed(2)) : ''
  const body =
    tlv('00', '01') +
    tlv('01', amtNum > 0 ? '12' : '11') +
    merchantInfo +
    tlv('53', '764') +
    amtField +
    tlv('58', 'TH') +
    '6304'
  return `${body}${crc16Ccitt(body)}`
}

function compressSlipToWebP(file, maxSize = 900, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1)
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('ไม่สามารถประมวลผลรูปสลิปได้'))
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/webp', quality))
      }
      img.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'))
      img.src = String(ev.target?.result || '')
    }
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ได้'))
    reader.readAsDataURL(file)
  })
}

export default function CheckoutPage({
  cart = [],
  products = [],
  vouchers = [],
  storeSettings = {},
  currentUser = null,
  fullUserRecord = null,
  onBack,
  onSaveUserAddresses,
  onSubmitOrder,
  onNotify,
}) {
  // ===== 1) ที่อยู่จัดส่ง =====
  const savedAddresses = useMemo(() => {
    if (Array.isArray(fullUserRecord?.addresses) && fullUserRecord.addresses.length > 0) {
      return fullUserRecord.addresses
    }
    if (fullUserRecord?.address) {
      return [
        {
          id: 'addr-default',
          label: 'บ้าน',
          recipient: fullUserRecord.name || currentUser?.name || '',
          phone: fullUserRecord.phone || currentUser?.phone || '',
          detail: fullUserRecord.address,
          isDefault: true,
        },
      ]
    }
    return []
  }, [fullUserRecord, currentUser])

  const [selectedAddr, setSelectedAddr] = useState(
    () => savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null
  )
  const [addrModalOpen, setAddrModalOpen] = useState(false)
  const [addingNewAddr, setAddingNewAddr] = useState(savedAddresses.length === 0)
  const [newRecipient, setNewRecipient] = useState(currentUser?.name || '')
  const [newPhone, setNewPhone] = useState(currentUser?.phone || '')
  const [newLabel, setNewLabel] = useState('บ้าน')
  const [newDetail, setNewDetail] = useState('')

  // ===== 2) โค้ดส่วนลด =====
  const [voucherOpen, setVoucherOpen] = useState(false)
  const [voucherCodeInput, setVoucherCodeInput] = useState('')
  const [selectedVoucher, setSelectedVoucher] = useState(
    () => vouchers.find((v) => v.claimed) || null
  )

  // ===== 3) ตัวเลือกการจัดส่ง & หมายเหตุ =====
  const shippingOptions = useMemo(() => {
    const stdFee = Number(storeSettings.standardShip ?? 45)
    const expFee = Number(storeSettings.expressShip ?? 75)
    return [
      {
        id: 'standard',
        name: 'Standard Delivery - ส่งธรรมดาในประเทศ',
        eta: 'ได้รับภายใน 2–3 วัน',
        fee: stdFee,
      },
      {
        id: 'express',
        name: 'Express Delivery - ส่งด่วนพิเศษ (EMS)',
        eta: 'ได้รับภายใน 1–2 วัน',
        fee: expFee,
      },
    ]
  }, [storeSettings.standardShip, storeSettings.expressShip])

  const [shippingId, setShippingId] = useState('standard')
  const [shippingModalOpen, setShippingModalOpen] = useState(false)
  const [buyerNote, setBuyerNote] = useState('')

  // ===== 4) วิธีชำระเงิน & แนบสลิป =====
  const [paymentMethod, setPaymentMethod] = useState('promptpay') // 'promptpay' | 'bank' | 'cod'
  const [slipImage, setSlipImage] = useState('')
  const [slipBusy, setSlipBusy] = useState(false)
  const [copiedBank, setCopiedBank] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // รายการสินค้าในตะกร้าแบบละเอียด
  const detailedItems = useMemo(() => {
    return cart
      .map((item) => {
        const prod = products.find((p) => p.id === item.id)
        if (!prod) return null
        return {
          ...item,
          name: prod.name,
          image: prod.image || prod.coverImage || '',
          subtotal: (Number(item.price) || 0) * (Number(item.qty) || 1),
        }
      })
      .filter(Boolean)
  }, [cart, products])

  const totalQty = detailedItems.reduce((s, it) => s + it.qty, 0)
  const itemsSubtotal = detailedItems.reduce((s, it) => s + it.subtotal, 0)

  const activeShipping = shippingOptions.find((s) => s.id === shippingId) || shippingOptions[0]
  const freeShipMin = Number(storeSettings.freeShipMin ?? 990)
  const isFreeShipping = freeShipMin > 0 && itemsSubtotal >= freeShipMin && shippingId === 'standard'
  const shippingFee = isFreeShipping ? 0 : activeShipping.fee

  const appliedDiscount =
    selectedVoucher && itemsSubtotal >= (Number(selectedVoucher.minSpend) || 0)
      ? Number(selectedVoucher.discount) || 0
      : 0

  const grandTotal = Math.max(0, itemsSubtotal + shippingFee - appliedDiscount)

  // PromptPay QR
  const promptPayPayload = useMemo(
    () => buildPromptPayPayload(storeSettings.promptPayId || '', grandTotal),
    [storeSettings.promptPayId, grandTotal]
  )
  const promptPayQrUrl = promptPayPayload
    ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(promptPayPayload)}`
    : ''

  const handleSaveNewAddress = async (e) => {
    e.preventDefault()
    if (!newRecipient.trim() || !newPhone.trim() || !newDetail.trim()) return
    const created = {
      id: `addr-${Date.now().toString(36)}`,
      label: newLabel,
      recipient: newRecipient.trim(),
      phone: newPhone.trim(),
      detail: newDetail.trim(),
      isDefault: savedAddresses.length === 0,
    }
    setSelectedAddr(created)
    setNewDetail('')
    setAddingNewAddr(false)
    setAddrModalOpen(false)
    if (currentUser && onSaveUserAddresses) {
      await onSaveUserAddresses([...savedAddresses, created], created.detail)
    }
    onNotify?.('บันทึกที่อยู่จัดส่งเรียบร้อยแล้ว')
  }

  const handleApplyVoucherCode = (e) => {
    e.preventDefault()
    const clean = voucherCodeInput.trim().toUpperCase()
    if (!clean) return
    const found = vouchers.find((v) => String(v.code || '').toUpperCase() === clean)
    if (!found) {
      onNotify?.(`ไม่พบโค้ดส่วนลด "${clean}"`)
      return
    }
    if (itemsSubtotal < (Number(found.minSpend) || 0)) {
      onNotify?.(`โค้ดนี้ใช้ได้เมื่อช้อปครบ ${formatTHB(found.minSpend)} ขึ้นไป`)
      return
    }
    setSelectedVoucher(found)
    setVoucherCodeInput('')
    setVoucherOpen(false)
    onNotify?.(`ใช้โค้ด ${found.code} ลด ${formatTHB(found.discount)} แล้ว`)
  }

  const handleUploadSlip = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setSlipBusy(true)
    try {
      const dataUrl = await compressSlipToWebP(file)
      setSlipImage(dataUrl)
      onNotify?.('แนบสลิปโอนเงินเรียบร้อยแล้ว')
    } catch (err) {
      onNotify?.(err?.message || 'ไม่สามารถอ่านรูปสลิปได้')
    } finally {
      setSlipBusy(false)
    }
  }

  const handleCopyAccount = () => {
    const text = storeSettings.bankAccount || storeSettings.promptPayId || ''
    if (!text) return
    navigator.clipboard?.writeText(text)
    setCopiedBank(true)
    onNotify?.('คัดลอกเลขที่บัญชีแล้ว')
    setTimeout(() => setCopiedBank(false), 2000)
  }

  const handleConfirmOrder = async () => {
    if (detailedItems.length === 0 || submitting) return
    if (!selectedAddr || !selectedAddr.detail) {
      setAddingNewAddr(true)
      setAddrModalOpen(true)
      onNotify?.('กรุณากรอกที่อยู่ในการจัดส่งก่อนสั่งซื้อ')
      return
    }
    if ((paymentMethod === 'promptpay' || paymentMethod === 'bank') && !slipImage) {
      onNotify?.('กรุณาแนบรูปสลิปการโอนเงินก่อนยืนยันคำสั่งซื้อ (หรือเลือกเก็บเงินปลายทาง)')
      return
    }

    setSubmitting(true)
    try {
      await onSubmitOrder?.({
        customerName: selectedAddr.recipient || currentUser?.name || 'ลูกค้าหน้าเว็บ',
        customerPhone: selectedAddr.phone || currentUser?.phone || '',
        customerEmail: currentUser?.email || '',
        shippingAddress: `${selectedAddr.recipient} (${selectedAddr.phone}) ${selectedAddr.detail}`,
        shippingMethod: activeShipping.name,
        shippingFee,
        voucherCode: appliedDiscount > 0 ? selectedVoucher?.code || '' : '',
        discount: appliedDiscount,
        note: buyerNote.trim(),
        paymentMethod,
        slipImage: paymentMethod === 'cod' ? '' : slipImage,
        subtotal: itemsSubtotal,
        total: grandTotal,
        items: detailedItems.map((it) => ({
          id: it.id,
          name: it.name,
          image: it.image,
          size: it.size,
          price: it.price,
          qty: it.qty,
        })),
      })
    } finally {
      setSubmitting(false)
    }
  }

  const estDateText = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() + (shippingId === 'express' ? 1 : 2))
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })
  }, [shippingId])

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#1E1B18]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E5DEC9] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-1.5 text-xs font-bold text-[#4C4640] transition hover:border-[#B68D40] hover:text-[#1E1B18]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              กลับ
            </button>
            <div className="h-5 w-px bg-[#E5DEC9]" />
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-bold text-[#8A652A]">
                {storeSettings.storeName || 'Whatever Glitters'}
              </span>
              <span className="text-sm font-bold text-[#1E1B18]">| ทำการสั่งซื้อ</span>
            </div>
          </div>
          <span className="hidden items-center gap-1 text-xs font-semibold text-[#7D766F] sm:inline-flex">
            <ShieldCheck className="h-4 w-4 text-[#8A652A]" />
            ชำระเงินปลอดภัย 100%
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-3 py-6 pb-20 sm:px-4">
        {detailedItems.length === 0 ? (
          <div className="rounded-2xl border border-[#E5DEC9] bg-white p-12 text-center shadow-xs">
            <Package className="mx-auto h-12 w-12 text-[#D4AF6A]" />
            <h2 className="mt-3 text-base font-extrabold text-[#1E1B18]">ยังไม่มีสินค้าในรายการสั่งซื้อ</h2>
            <button
              type="button"
              onClick={onBack}
              className="mt-4 cursor-pointer rounded-full bg-[#1E1B18] px-6 py-2.5 text-xs font-bold text-[#F7E7B4]"
            >
              กลับไปเลือกซื้อสินค้า
            </button>
          </div>
        ) : (
          <>
            {/* ===== 1. ที่อยู่ในการจัดส่ง (มีแถบลายเส้นซองจดหมายด้านบน) ===== */}
            <section className="overflow-hidden rounded-2xl border border-[#E5DEC9] bg-white shadow-xs">
              <div
                className="h-1.5 w-full"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(45deg, #D4AF6A 0 18px, transparent 18px 26px, #1E1B18 26px 44px, transparent 44px 52px)',
                }}
              />
              <div className="p-5 sm:p-6">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#8A652A]">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span>ที่อยู่ในการจัดส่ง</span>
                </div>

                {selectedAddr ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
                      <span className="font-extrabold text-[#1E1B18]">
                        {selectedAddr.recipient} ({selectedAddr.phone})
                      </span>
                      <span className="text-[#4C4640]">{selectedAddr.detail}</span>
                      {selectedAddr.isDefault && (
                        <span className="rounded border border-[#D4AF6A] bg-[#FDF6E3] px-2 py-0.5 text-[10px] font-bold text-[#8A652A]">
                          ค่าเริ่มต้น
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingNewAddr(false)
                        setAddrModalOpen(true)
                      }}
                      className="cursor-pointer text-xs font-bold text-[#0B6BCB] hover:underline"
                    >
                      เปลี่ยน
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#D4AF6A] bg-[#FAF7F0] p-4">
                    <span className="text-xs font-semibold text-[#5C5347]">
                      ยังไม่ได้ระบุที่อยู่ในการจัดส่ง กรุณาเพิ่มที่อยู่เพื่อให้ร้านค้าจัดส่งพัสดุ
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingNewAddr(true)
                        setAddrModalOpen(true)
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1E1B18] px-3.5 py-2 text-xs font-bold text-[#F7E7B4]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      เพิ่มที่อยู่จัดส่ง
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* ===== 2. สั่งซื้อสินค้าแล้ว (ตารางสินค้า + โค้ดส่วนลด + หมายเหตุ + การจัดส่ง) ===== */}
            <section className="overflow-hidden rounded-2xl border border-[#E5DEC9] bg-white shadow-xs">
              {/* Table Header */}
              <div className="hidden grid-cols-12 items-center border-b border-[#EFE9DC] px-6 py-4 text-xs font-semibold text-[#7D766F] md:grid">
                <div className="col-span-6 text-base font-extrabold text-[#1E1B18]">สั่งซื้อสินค้าแล้ว</div>
                <div className="col-span-2 text-center">ราคาต่อหน่วย</div>
                <div className="col-span-2 text-center">จำนวน</div>
                <div className="col-span-2 text-right">รายการย่อย</div>
              </div>

              {/* Store Sub-header */}
              <div className="flex items-center gap-2 border-b border-[#F3EEE3] px-6 py-3 text-xs font-bold text-[#1E1B18]">
                <Store className="h-4 w-4 text-[#8A652A]" />
                <span>{storeSettings.storeName || 'Whatever Glitters'}</span>
                <span className="rounded bg-[#FDF6E3] px-2 py-0.5 text-[10px] font-bold text-[#8A652A]">
                  Official Store
                </span>
              </div>

              {/* Product Rows */}
              <div className="divide-y divide-[#F3EEE3]">
                {detailedItems.map((item, idx) => (
                  <div
                    key={`${item.id}-${item.size}-${idx}`}
                    className="grid grid-cols-1 items-center gap-3 px-6 py-4 md:grid-cols-12"
                  >
                    <div className="flex items-center gap-3.5 md:col-span-6">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-16 w-16 shrink-0 rounded-xl border border-[#EAE2D0] bg-white object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="line-clamp-2 text-sm font-bold text-[#1E1B18]">{item.name}</div>
                        <div className="mt-1 text-xs text-[#7D766F]">
                          ตัวเลือกสินค้า: <span className="font-semibold text-[#4C4640]">{item.size}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs md:col-span-2 md:justify-center">
                      <span className="text-[#7D766F] md:hidden">ราคาต่อหน่วย</span>
                      <span className="font-mono font-semibold text-[#1E1B18]">{formatTHB(item.price)}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs md:col-span-2 md:justify-center">
                      <span className="text-[#7D766F] md:hidden">จำนวน</span>
                      <span className="font-mono font-semibold text-[#1E1B18]">{item.qty}</span>
                    </div>

                    <div className="flex items-center justify-between text-sm md:col-span-2 md:justify-end">
                      <span className="text-xs text-[#7D766F] md:hidden">รายการย่อย</span>
                      <span className="font-mono font-bold text-[#1E1B18]">{formatTHB(item.subtotal)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* โค้ดส่วนลดร้านค้า */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#E5DEC9] bg-[#FCFBF7] px-6 py-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1E1B18]">
                  <Tag className="h-4 w-4 text-[#8A652A]" />
                  <span>โค้ดส่วนลดร้านค้า</span>
                  {selectedVoucher && appliedDiscount > 0 && (
                    <span className="rounded-full border border-[#D4AF6A] bg-[#FDF6E3] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#8A652A]">
                      {selectedVoucher.code} (-{formatTHB(appliedDiscount)})
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setVoucherOpen((v) => !v)}
                  className="cursor-pointer text-xs font-bold text-[#0B6BCB] hover:underline"
                >
                  {selectedVoucher ? 'เปลี่ยนโค้ด' : 'กดใช้โค้ด'}
                </button>
              </div>

              {voucherOpen && (
                <div className="space-y-3 border-t border-[#EFE9DC] bg-[#FAF7F0] px-6 py-4">
                  <form onSubmit={handleApplyVoucherCode} className="flex gap-2">
                    <input
                      type="text"
                      value={voucherCodeInput}
                      onChange={(e) => setVoucherCodeInput(e.target.value)}
                      placeholder="กรอกโค้ดส่วนลด เช่น GLITTER200"
                      className="flex-1 rounded-xl border border-[#DDD4BF] bg-white px-3.5 py-2 font-mono text-xs uppercase outline-none focus:border-[#B68D40]"
                    />
                    <button
                      type="submit"
                      className="cursor-pointer rounded-xl bg-[#1E1B18] px-4 py-2 text-xs font-bold text-[#F7E7B4]"
                    >
                      ใช้โค้ด
                    </button>
                  </form>

                  {vouchers.length > 0 && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {vouchers.map((v) => {
                        const eligible = itemsSubtotal >= (Number(v.minSpend) || 0)
                        const active = selectedVoucher?.code === v.code
                        return (
                          <button
                            key={v.id || v.code}
                            type="button"
                            disabled={!eligible}
                            onClick={() => {
                              setSelectedVoucher(active ? null : v)
                              setVoucherOpen(false)
                            }}
                            className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-left text-xs transition ${
                              active
                                ? 'border-[#B68D40] bg-[#FDF6E3]'
                                : eligible
                                ? 'border-[#E5DEC9] bg-white hover:border-[#D4AF6A]'
                                : 'cursor-not-allowed border-[#E5DEC9] bg-white/50 opacity-50'
                            }`}
                          >
                            <div>
                              <div className="font-mono font-extrabold text-[#8A652A]">{v.code}</div>
                              <div className="font-bold text-[#1E1B18]">{v.title}</div>
                              <div className="text-[11px] text-[#7D766F]">{v.desc}</div>
                            </div>
                            <span className="rounded-lg bg-[#1E1B18] px-2.5 py-1 text-[10px] font-bold text-[#F7E7B4]">
                              {active ? 'ยกเลิก' : 'เลือก'}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* หมายเหตุ + ตัวเลือกการจัดส่ง */}
              <div className="grid grid-cols-1 border-t border-dashed border-[#E5DEC9] bg-[#FAF8F3] md:grid-cols-12">
                <div className="flex items-center gap-3 border-b border-dashed border-[#E5DEC9] px-6 py-4 md:col-span-5 md:border-b-0 md:border-r">
                  <label className="shrink-0 text-xs font-semibold text-[#5C5347]">หมายเหตุ:</label>
                  <input
                    type="text"
                    value={buyerNote}
                    onChange={(e) => setBuyerNote(e.target.value)}
                    placeholder="(ไม่บังคับ) ฝากข้อความถึงร้านค้าหรือบริษัทขนส่ง"
                    className="w-full rounded-lg border border-[#DDD4BF] bg-white px-3 py-2 text-xs outline-none focus:border-[#B68D40]"
                  />
                </div>

                <div className="flex flex-wrap items-start justify-between gap-3 px-6 py-4 md:col-span-7">
                  <div className="flex items-start gap-3">
                    <span className="shrink-0 text-xs font-semibold text-[#1B4332]">ตัวเลือกการจัดส่ง:</span>
                    <div className="text-xs">
                      <div className="font-bold text-[#1E1B18]">
                        คาดว่าจะได้รับภายใน {estDateText} ({activeShipping.eta})
                      </div>
                      <div className="mt-0.5 text-[#5C5347]">{activeShipping.name}</div>
                      {isFreeShipping && (
                        <div className="mt-0.5 text-[11px] font-bold text-emerald-700">
                          ✓ ได้รับสิทธิ์ส่งฟรีเมื่อช้อปครบ {formatTHB(freeShipMin)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setShippingModalOpen((v) => !v)}
                      className="cursor-pointer text-xs font-bold text-[#0B6BCB] hover:underline"
                    >
                      เปลี่ยน
                    </button>
                    <span className="font-mono text-sm font-bold text-[#1E1B18]">
                      {shippingFee === 0 ? 'ฟรี' : formatTHB(shippingFee)}
                    </span>
                  </div>
                </div>
              </div>

              {shippingModalOpen && (
                <div className="grid gap-2 border-t border-[#EFE9DC] bg-white px-6 py-4 sm:grid-cols-2">
                  {shippingOptions.map((opt) => {
                    const free = freeShipMin > 0 && itemsSubtotal >= freeShipMin && opt.id === 'standard'
                    const active = shippingId === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setShippingId(opt.id)
                          setShippingModalOpen(false)
                        }}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-left text-xs transition ${
                          active
                            ? 'border-[#1E1B18] bg-[#FAF7F0] ring-1 ring-[#1E1B18]'
                            : 'border-[#E5DEC9] bg-white hover:border-[#D4AF6A]'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-[#1E1B18]">{opt.name}</div>
                          <div className="text-[11px] text-[#7D766F]">{opt.eta}</div>
                        </div>
                        <span className="font-mono font-bold text-[#8A652A]">
                          {free ? 'ฟรี' : formatTHB(opt.fee)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Row Summary */}
              <div className="flex items-center justify-end gap-4 border-t border-[#EFE9DC] px-6 py-4">
                <span className="text-xs font-semibold text-[#7D766F]">
                  คำสั่งซื้อทั้งหมด ({totalQty} ชิ้น):
                </span>
                <span className="font-mono text-xl font-extrabold text-[#8A652A]">
                  {formatTHB(grandTotal)}
                </span>
              </div>
            </section>

            {/* ===== 3. วิธีการชำระเงิน + สรุปยอด + ปุ่มสั่งสินค้า ===== */}
            <section className="overflow-hidden rounded-2xl border border-[#E5DEC9] bg-white shadow-xs">
              <div className="border-b border-[#EFE9DC] p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-extrabold text-[#1E1B18]">วิธีการชำระเงิน</span>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'promptpay', label: 'QR พร้อมเพย์', icon: QrCode },
                      { id: 'bank', label: 'โอนผ่านบัญชีธนาคาร', icon: Building2 },
                      { id: 'cod', label: 'เก็บเงินปลายทาง (COD)', icon: Wallet },
                    ].map((pm) => {
                      const Icon = pm.icon
                      const active = paymentMethod === pm.id
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setPaymentMethod(pm.id)}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                            active
                              ? 'border-[#1E1B18] bg-[#1E1B18] text-[#F7E7B4] shadow-xs'
                              : 'border-[#DDD4BF] bg-[#FAF7F0] text-[#4C4640] hover:border-[#B68D40]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {pm.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* รายละเอียดตามวิธีชำระเงิน */}
                <div className="mt-5 rounded-2xl border border-[#EAE2D0] bg-[#FAF7F0] p-5">
                  {paymentMethod === 'promptpay' && (
                    <div className="grid items-center gap-6 md:grid-cols-12">
                      <div className="flex flex-col items-center md:col-span-5">
                        {promptPayQrUrl ? (
                          <div className="rounded-2xl border border-[#E5DEC9] bg-white p-3 shadow-xs">
                            <img src={promptPayQrUrl} alt="PromptPay QR" className="h-44 w-44" />
                          </div>
                        ) : (
                          <div className="flex h-44 w-44 items-center justify-center rounded-2xl border border-dashed border-[#D4AF6A] bg-white text-xs text-[#7D766F]">
                            ยังไม่ได้ตั้งค่าพร้อมเพย์
                          </div>
                        )}
                        <div className="mt-2 text-center text-xs">
                          <div className="font-bold text-[#1E1B18]">
                            {storeSettings.bankHolder || storeSettings.storeName}
                          </div>
                          <div className="font-mono text-[11px] text-[#7D766F]">
                            พร้อมเพย์: {storeSettings.promptPayId || '-'} · ยอด {formatTHB(grandTotal)}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 md:col-span-7">
                        <div className="text-sm font-extrabold text-[#1E1B18]">
                          สแกน QR Code เพื่อชำระเงิน แล้วแนบสลิปด้านล่าง
                        </div>
                        <p className="text-xs text-[#5C5347]">
                          QR Code นี้ล็อกยอดชำระเงิน <b>{formatTHB(grandTotal)}</b> ให้อัตโนมัติ สามารถใช้แอปธนาคารทุกธนาคารสแกนจ่ายได้ทันที
                        </p>

                        <div className="flex flex-wrap items-center gap-3">
                          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#B68D40] bg-white px-4 py-2.5 text-xs font-bold text-[#1E1B18] shadow-xs transition hover:bg-[#FDF6E3]">
                            <Camera className="h-4 w-4 text-[#8A652A]" />
                            {slipBusy ? 'กำลังอัปโหลด...' : slipImage ? 'เปลี่ยนรูปสลิป' : 'แนบสลิปโอนเงิน'}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleUploadSlip}
                              className="hidden"
                            />
                          </label>
                          {slipImage && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                              <CheckCircle2 className="h-4 w-4" />
                              แนบสลิปเรียบร้อยแล้ว
                            </span>
                          )}
                        </div>

                        {slipImage && (
                          <div className="relative inline-block">
                            <img
                              src={slipImage}
                              alt="สลิปโอนเงิน"
                              className="max-h-40 rounded-xl border border-[#DDD4BF] bg-white object-contain shadow-xs"
                            />
                            <button
                              type="button"
                              onClick={() => setSlipImage('')}
                              className="absolute -right-2 -top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white shadow"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'bank' && (
                    <div className="space-y-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DEC9] bg-white p-4">
                        <div>
                          <div className="font-bold text-[#8A652A]">{storeSettings.bankName || 'ธนาคาร'}</div>
                          <div className="mt-0.5 font-mono text-lg font-extrabold text-[#1E1B18]">
                            {storeSettings.bankAccount || '-'}
                          </div>
                          <div className="text-[#5C5347]">
                            ชื่อบัญชี: {storeSettings.bankHolder || storeSettings.storeName}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyAccount}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3.5 py-2 text-xs font-bold text-[#1E1B18] hover:border-[#B68D40]"
                        >
                          {copiedBank ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedBank ? 'คัดลอกแล้ว' : 'คัดลอกเลขบัญชี'}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#B68D40] bg-white px-4 py-2.5 text-xs font-bold text-[#1E1B18] shadow-xs transition hover:bg-[#FDF6E3]">
                          <Camera className="h-4 w-4 text-[#8A652A]" />
                          {slipBusy ? 'กำลังอัปโหลด...' : slipImage ? 'เปลี่ยนรูปสลิป' : 'แนบสลิปโอนเงิน'}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleUploadSlip}
                            className="hidden"
                          />
                        </label>
                        {slipImage && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="h-4 w-4" />
                            แนบสลิปเรียบร้อยแล้ว
                          </span>
                        )}
                      </div>

                      {slipImage && (
                        <div className="relative inline-block">
                          <img
                            src={slipImage}
                            alt="สลิปโอนเงิน"
                            className="max-h-40 rounded-xl border border-[#DDD4BF] bg-white object-contain shadow-xs"
                          />
                          <button
                            type="button"
                            onClick={() => setSlipImage('')}
                            className="absolute -right-2 -top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white shadow"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {paymentMethod === 'cod' && (
                    <div className="flex items-center gap-3 text-xs text-[#4C4640]">
                      <Truck className="h-5 w-5 shrink-0 text-[#8A652A]" />
                      <div>
                        <div className="font-bold text-[#1E1B18]">เก็บเงินปลายทาง (Cash on Delivery)</div>
                        <div className="mt-0.5">
                          ชำระเงินสดหรือสแกนจ่ายกับพนักงานขนส่งเมื่อได้รับพัสดุ จำนวน{' '}
                          <b>{formatTHB(grandTotal)}</b>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Price Breakdown & Final Submit Button */}
              <div className="flex flex-col items-end gap-4 bg-[#FCFBF7] p-6">
                <div className="w-full max-w-xs space-y-2 text-xs">
                  <div className="flex justify-between text-[#5C5347]">
                    <span>รวมการสั่งซื้อ</span>
                    <span className="font-mono font-semibold text-[#1E1B18]">{formatTHB(itemsSubtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#5C5347]">
                    <span>การจัดส่ง</span>
                    <span className="font-mono font-semibold text-[#1E1B18]">
                      {shippingFee === 0 ? 'ฟรี' : formatTHB(shippingFee)}
                    </span>
                  </div>
                  {appliedDiscount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>ส่วนลดโค้ด ({selectedVoucher?.code})</span>
                      <span className="font-mono font-bold">-{formatTHB(appliedDiscount)}</span>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between border-t border-[#E5DEC9] pt-2.5">
                    <span className="text-sm font-bold text-[#1E1B18]">ยอดชำระเงินทั้งหมด</span>
                    <span className="font-mono text-2xl font-extrabold text-[#8A652A]">
                      {formatTHB(grandTotal)}
                    </span>
                  </div>
                </div>

                <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-[#EFE9DC] pt-4">
                  <p className="text-[11px] text-[#7D766F]">
                    การกด &ldquo;สั่งสินค้า&rdquo; ถือว่าคุณยอมรับเงื่อนไขการสั่งซื้อและการจัดส่งของร้านค้า
                  </p>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmOrder}
                    className="metallic-gold-foil glitter-shimmer gold-glow-btn cursor-pointer rounded-full px-10 py-3 text-sm font-extrabold text-[#231600] shadow-md transition hover:scale-[1.02] disabled:opacity-50"
                  >
                    {submitting ? 'กำลังยืนยันคำสั่งซื้อ...' : 'สั่งสินค้า'}
                  </button>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Modal เปลี่ยน / เพิ่มที่อยู่จัดส่ง */}
      {addrModalOpen && (
        <div
          onClick={() => setAddrModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C160E]/65 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#D4AF6A]/45 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFE9DC] px-5 py-4">
              <h3 className="text-sm font-extrabold text-[#1E1B18]">
                {addingNewAddr ? 'เพิ่มที่อยู่จัดส่งใหม่' : 'เลือกที่อยู่ในการจัดส่ง'}
              </h3>
              <button
                type="button"
                onClick={() => setAddrModalOpen(false)}
                className="cursor-pointer rounded-full p-1 text-[#7D766F] hover:bg-[#FAF7F0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-3 overflow-y-auto p-5 text-xs">
              {!addingNewAddr ? (
                <>
                  {savedAddresses.map((addr) => {
                    const active = selectedAddr?.id === addr.id
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setSelectedAddr(addr)
                          setAddrModalOpen(false)
                        }}
                        className={`block w-full cursor-pointer rounded-xl border p-3.5 text-left transition ${
                          active
                            ? 'border-[#1E1B18] bg-[#FAF7F0] ring-1 ring-[#1E1B18]'
                            : 'border-[#E5DEC9] bg-white hover:border-[#D4AF6A]'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold text-[#1E1B18]">
                          <span>{addr.recipient}</span>
                          <span className="font-mono text-[#7D766F]">{addr.phone}</span>
                          {addr.isDefault && (
                            <span className="rounded bg-[#FDF6E3] px-2 py-0.5 text-[10px] text-[#8A652A]">
                              ค่าเริ่มต้น
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[#5C5347]">{addr.detail}</p>
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    onClick={() => setAddingNewAddr(true)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#B68D40] py-2.5 text-xs font-bold text-[#8A652A] hover:bg-[#FDF6E3]"
                  >
                    <Plus className="h-4 w-4" />
                    เพิ่มที่อยู่ใหม่
                  </button>
                </>
              ) : (
                <form onSubmit={handleSaveNewAddress} className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={newRecipient}
                      onChange={(e) => setNewRecipient(e.target.value)}
                      placeholder="ชื่อ-นามสกุลผู้รับ"
                      className="rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-2 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                    />
                    <input
                      type="tel"
                      required
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="เบอร์โทรศัพท์"
                      className="rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-2 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                    />
                  </div>
                  <select
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-2 text-xs font-bold outline-none"
                  >
                    <option value="บ้าน">บ้าน</option>
                    <option value="ที่ทำงาน">ที่ทำงาน</option>
                    <option value="อื่นๆ">อื่นๆ</option>
                  </select>
                  <textarea
                    required
                    rows={3}
                    value={newDetail}
                    onChange={(e) => setNewDetail(e.target.value)}
                    placeholder="บ้านเลขที่ หมู่ ซอย ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด รหัสไปรษณีย์"
                    className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-2 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                  />
                  <div className="flex justify-end gap-2">
                    {savedAddresses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAddingNewAddr(false)}
                        className="cursor-pointer rounded-xl border border-[#DDD4BF] px-4 py-2 text-xs font-bold text-[#6E6354]"
                      >
                        ย้อนกลับ
                      </button>
                    )}
                    <button
                      type="submit"
                      className="cursor-pointer rounded-xl bg-[#1E1B18] px-5 py-2 text-xs font-bold text-[#F7E7B4]"
                    >
                      ใช้ที่อยู่นี้
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
