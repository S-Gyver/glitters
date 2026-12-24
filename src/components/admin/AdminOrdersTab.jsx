import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  MapPin,
  Package,
  Printer,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react'
import { formatTHB } from '../../lib/supabaseStore'
import CustomerProfileModal from './CustomerProfileModal'

const PAYMENT_LABELS = {
  promptpay: 'QR พร้อมเพย์',
  bank: 'โอนผ่านบัญชีธนาคาร',
  cod: 'เก็บเงินปลายทาง',
}

const STATUS_BADGE_STYLES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  paid: 'bg-sky-50 text-sky-800 border-sky-200',
  shipped: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
}

export default function AdminOrdersTab({
  orders = [],
  products = [],
  users = [],
  storeSettings = {},
  orderStatuses = [],
  orderFilter = 'all',
  onChangeFilter,
  onSaveOrders,
}) {
  const [detailOrder, setDetailOrder] = useState(null)
  const [slipLightbox, setSlipLightbox] = useState('')
  const [reprintConfirmOrder, setReprintConfirmOrder] = useState(null)
  const [inspectUser, setInspectUser] = useState(null)

  const resolveCustomerProfile = (order) => {
    const oEmail = String(order.customerEmail || '').trim().toLowerCase()
    const oPhone = String(order.customerPhone || '').replace(/[\s-]/g, '')
    const oName = String(order.customerName || '').trim().toLowerCase()
    const matched = users.find((u) => {
      if (oEmail && String(u.email || '').trim().toLowerCase() === oEmail) return true
      if (oPhone && String(u.phone || '').replace(/[\s-]/g, '') === oPhone) return true
      if (oName && String(u.name || '').trim().toLowerCase() === oName) return true
      return false
    })
    if (matched) return matched
    return {
      id: `guest-${order.id}`,
      name: order.customerName || 'ลูกค้าหน้าเว็บ',
      email: order.customerEmail || '',
      phone: order.customerPhone || '',
      address: order.shippingAddress || '',
      role: 'Guest',
    }
  }

  const productMap = useMemo(() => {
    const m = new Map()
    products.forEach((p) => m.set(String(p.id), p))
    return m
  }, [products])

  const userAvatarMap = useMemo(() => {
    const m = new Map()
    users.forEach((u) => {
      if (u.email && u.avatar) m.set(String(u.email).toLowerCase(), u.avatar)
      if (u.name && u.avatar) m.set(String(u.name).toLowerCase(), u.avatar)
    })
    return m
  }, [users])

  const filteredOrders = useMemo(
    () => orders.filter((o) => orderFilter === 'all' || o.status === orderFilter),
    [orders, orderFilter]
  )

  const getOrderItemsResolved = (order) => {
    const items = Array.isArray(order.items) ? order.items : []
    return items.map((it) => {
      const prod = productMap.get(String(it.id))
      return {
        ...it,
        name: it.name || prod?.name || `สินค้า #${it.id}`,
        image: it.image || prod?.image || prod?.coverImage || '',
        size: it.size || 'Freesize',
        qty: Number(it.qty) || 1,
        price: Number(it.price) || Number(prod?.price) || 0,
      }
    })
  }

  const executePrintLabel = (order) => {
    const items = getOrderItemsResolved(order)
    const isCod = order.paymentMethod === 'cod'
    const win = window.open('', '_blank', 'width=520,height=720')
    if (!win) return

    // บันทึกจำนวนครั้งที่พิมพ์และเวลาพิมพ์ล่าสุดลง Supabase
    const nowIso = new Date().toISOString()
    const nextPrintCount = (Number(order.printCount) || 0) + 1
    const nextOrders = orders.map((x) =>
      x.id === order.id ? { ...x, printCount: nextPrintCount, lastPrintedAt: nowIso } : x
    )
    onSaveOrders(nextOrders)
    if (detailOrder?.id === order.id) {
      setDetailOrder((prev) =>
        prev ? { ...prev, printCount: nextPrintCount, lastPrintedAt: nowIso } : prev
      )
    }

    const itemRowsHtml = items
      .map(
        (it) =>
          `<tr>
            <td style="padding:4px 0;border-bottom:1px dashed #ddd;">${it.name}<div style="font-size:11px;color:#666;">ตัวเลือก: ${it.size}</div></td>
            <td style="padding:4px 0;border-bottom:1px dashed #ddd;text-align:right;font-weight:700;">x${it.qty}</td>
          </tr>`
      )
      .join('')

    win.document.write(`<!doctype html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <title>ใบปะหน้าพัสดุ #${order.id}</title>
  <style>
    body { font-family: 'Prompt', sans-serif; margin: 0; padding: 16px; color: #111; background: #fff; }
    .box { max-width: 420px; margin: 0 auto; border: 2px solid #111; padding: 14px; }
    .row { display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid #111; padding-bottom: 8px; margin-bottom: 10px; }
    .sec { border-bottom: 1px solid #ccc; padding-bottom: 10px; margin-bottom: 10px; font-size: 13px; }
    .label { font-size: 11px; font-weight: 700; color: #555; text-transform: uppercase; margin-bottom: 3px; }
    .cod { background: #111; color: #fff; text-align: center; padding: 8px; font-size: 16px; font-weight: 800; margin-top: 8px; }
    @media print { body { padding: 0; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="box">
    <div class="row">
      <div>
        <div style="font-weight:800;font-size:16px;">${storeSettings.storeName || 'Whatever Glitters'}</div>
        <div style="font-size:11px;color:#555;">${order.shippingMethod || 'Standard Delivery'}</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:11px;color:#555;">หมายเลขคำสั่งซื้อ</div>
        <div style="font-family:monospace;font-weight:800;font-size:14px;">${order.id}</div>
      </div>
    </div>

    <div class="sec">
      <div class="label">ผู้ส่ง (FROM)</div>
      <div style="font-weight:700;">${storeSettings.storeName || 'Whatever Glitters'}</div>
      <div style="font-size:12px;color:#444;">${storeSettings.tagline || 'Official Fashion Store'}</div>
    </div>

    <div class="sec">
      <div class="label">ผู้รับ (TO)</div>
      <div style="font-weight:800;font-size:15px;">${order.customerName || 'ลูกค้าหน้าเว็บ'} ${
      order.customerPhone ? `(${order.customerPhone})` : ''
    }</div>
      <div style="margin-top:4px;line-height:1.5;">${order.shippingAddress || 'ไม่ได้ระบุที่อยู่จัดส่ง'}</div>
      ${order.note ? `<div style="margin-top:6px;font-size:12px;color:#b45309;">หมายเหตุ: ${order.note}</div>` : ''}
    </div>

    <div class="sec">
      <div class="label">รายการสินค้า (${items.reduce((s, x) => s + x.qty, 0)} ชิ้น)</div>
      <table style="width:100%;border-collapse:collapse;font-size:12px;">${itemRowsHtml}</table>
    </div>

    ${
      order.tracking
        ? `<div style="text-align:center;font-family:monospace;font-size:14px;font-weight:800;margin-bottom:6px;">Tracking: ${order.tracking}</div>`
        : ''
    }

    <div class="cod">${
      isCod ? `เก็บเงินปลายทาง (COD): ${formatTHB(order.total)}` : 'ชำระเงินแล้ว (ไม่ต้องเก็บเงิน)'
    }</div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:14px;">
    <button onclick="window.print()" style="padding:8px 20px;font-weight:700;cursor:pointer;">พิมพ์ใบปะหน้า</button>
  </div>
</body>
</html>`)
    win.document.close()
    setTimeout(() => win.print(), 250)
  }

  const handlePrintLabel = (order) => {
    if ((Number(order.printCount) || 0) > 0) {
      setReprintConfirmOrder(order)
      return
    }
    executePrintLabel(order)
  }

  const handleDeleteOrder = (orderId) => {
    if (!confirm(`ต้องการลบคำสั่งซื้อ #${orderId} ใช่หรือไม่?`)) return
    onSaveOrders(orders.filter((x) => x.id !== orderId))
    if (detailOrder?.id === orderId) setDetailOrder(null)
  }

  const handleUpdateOrderStatus = (orderId, nextStatus) => {
    const nowIso = new Date().toISOString()
    const next = orders.map((x) => {
      if (x.id !== orderId) return x
      const patch = { status: nextStatus }
      if (nextStatus === 'paid' && !x.acceptedAt) patch.acceptedAt = nowIso
      if (nextStatus === 'shipped') {
        if (!x.acceptedAt) patch.acceptedAt = nowIso
        if (!x.shippedAt) patch.shippedAt = nowIso
      }
      if (nextStatus === 'completed') {
        if (!x.acceptedAt) patch.acceptedAt = nowIso
        if (!x.shippedAt) patch.shippedAt = nowIso
        if (!x.completedAt) patch.completedAt = nowIso
      }
      return { ...x, ...patch }
    })
    onSaveOrders(next)
  }

  const formatDateShort = (iso) => {
    if (!iso) return '-'
    try {
      return new Date(iso).toLocaleDateString('th-TH', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    } catch {
      return '-'
    }
  }

  return (
    <div className="space-y-4">
      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'all', label: `ทั้งหมด (${orders.length})` },
          ...orderStatuses.map((st) => ({
            ...st,
            label: `${st.label} (${orders.filter((o) => o.status === st.id).length})`,
          })),
        ].map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => onChangeFilter(st.id)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              orderFilter === st.id
                ? 'bg-primary text-on-primary shadow-xs'
                : 'border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-champagne'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Column Header (Desktop — Shopee Seller Center style) */}
      <div className="hidden grid-cols-12 items-center rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-[11px] font-bold text-on-surface-variant lg:grid">
        <div className="col-span-4">สินค้า</div>
        <div className="col-span-2">ยอดคำสั่งซื้อทั้งหมด</div>
        <div className="col-span-2">สถานะ</div>
        <div className="col-span-2">ช่องทางการจัดส่ง</div>
        <div className="col-span-2 text-right">การดำเนินการ</div>
      </div>

      {/* Order Cards */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest py-14 text-center text-xs text-on-surface-variant">
          <Package className="mx-auto mb-2 h-8 w-8 opacity-40" />
          ยังไม่มีคำสั่งซื้อในสถานะนี้ (เมื่อลูกค้าสั่งซื้อจากหน้าร้าน ออเดอร์จะเด้งเข้ามาที่นี่อัตโนมัติ)
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((o) => {
            const items = getOrderItemsResolved(o)
            const customerAvatar =
              userAvatarMap.get(String(o.customerEmail || '').toLowerCase()) ||
              userAvatarMap.get(String(o.customerName || '').toLowerCase()) ||
              ''
            const statusObj = orderStatuses.find((s) => s.id === o.status) || {
              id: o.status,
              label: o.status || 'รอตรวจสลิป',
            }
            const paymentLabel = PAYMENT_LABELS[o.paymentMethod] || (o.slipImage ? 'โอนเงิน / QR' : 'QR พร้อมเพย์')

            return (
              <div
                key={o.id}
                className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-2xs transition hover:border-champagne/70"
              >
                {/* Card Top Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/70 bg-surface-container-low/70 px-4 py-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setInspectUser(resolveCustomerProfile(o))}
                    title="คลิกเพื่อดูข้อมูลโปรไฟล์ลูกค้า"
                    className="group flex cursor-pointer items-center gap-2 rounded-lg px-1 py-0.5 text-left transition hover:bg-black/5"
                  >
                    {customerAvatar ? (
                      <img
                        src={customerAvatar}
                        alt={o.customerName}
                        className="h-6 w-6 rounded-full border border-outline-variant bg-white object-cover group-hover:border-secondary"
                      />
                    ) : (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-outline-variant/60 text-on-surface-variant group-hover:bg-secondary/20 group-hover:text-secondary">
                        <User className="h-3.5 w-3.5" />
                      </span>
                    )}
                    <span className="font-bold text-on-surface group-hover:text-secondary group-hover:underline">
                      {o.customerName || 'ลูกค้าหน้าเว็บ'}
                    </span>
                    {o.customerPhone && (
                      <span className="font-mono text-[11px] text-on-surface-variant">({o.customerPhone})</span>
                    )}
                  </button>
                  <div className="font-mono text-xs font-semibold text-on-surface-variant">
                    หมายเลขคำสั่งซื้อ <span className="font-bold text-on-surface">{o.id}</span>
                  </div>
                </div>

                {/* Card Body: 5 Columns */}
                <div className="grid grid-cols-1 gap-4 px-4 py-4 text-xs lg:grid-cols-12 lg:items-start">
                  {/* Col 1: Products list */}
                  <div className="space-y-3 lg:col-span-4">
                    {items.length === 0 ? (
                      <div className="text-on-surface-variant">ไม่มีข้อมูลรายการสินค้า</div>
                    ) : (
                      items.map((it, idx) => (
                        <div key={`${it.id}-${it.size}-${idx}`} className="flex items-start gap-3">
                          {it.image ? (
                            <img
                              src={it.image}
                              alt={it.name}
                              className="h-14 w-14 shrink-0 rounded-md border border-outline-variant bg-white object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-outline-variant bg-surface-container-low text-on-surface-variant">
                              <Package className="h-5 w-5" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="line-clamp-2 font-semibold leading-snug text-on-surface">
                              {it.name}
                            </div>
                            <div className="mt-1 text-[11px] text-on-surface-variant">
                              ตัวเลือกสินค้า: {it.size}
                            </div>
                          </div>
                          <div className="shrink-0 font-mono text-xs font-bold text-on-surface-variant">
                            x{it.qty}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Col 2: Total & Payment method & Slip */}
                  <div className="space-y-1 lg:col-span-2">
                    <div className="font-mono text-sm font-extrabold text-on-surface">
                      {formatTHB(o.total)}
                    </div>
                    <div className="text-[11px] text-on-surface-variant">{paymentLabel}</div>
                    {o.voucherCode && (
                      <div className="inline-block rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800">
                        โค้ด {o.voucherCode}
                      </div>
                    )}
                    {o.slipImage && (
                      <button
                        type="button"
                        onClick={() => setSlipLightbox(o.slipImage)}
                        className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                      >
                        <ImageIcon className="h-3 w-3" />
                        ดูสลิปโอนเงิน
                      </button>
                    )}
                  </div>

                  {/* Col 3: Status & Date */}
                  <div className="space-y-1.5 lg:col-span-2">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        STATUS_BADGE_STYLES[o.status] || 'border-outline-variant bg-surface-container-low text-on-surface'
                      }`}
                    >
                      {statusObj.label}
                    </span>
                    <div>
                      <select
                        value={o.status}
                        onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                        className="w-full max-w-[140px] cursor-pointer rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-[11px] font-semibold outline-none focus:border-primary"
                      >
                        {orderStatuses.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="text-[11px] text-on-surface-variant">
                      สั่งซื้อวันที่ {formatDateShort(o.createdAt)}
                    </div>
                  </div>

                  {/* Col 4: Shipping & Tracking */}
                  <div className="space-y-1.5 lg:col-span-2">
                    <div className="font-semibold text-on-surface">
                      {o.shippingMethod || 'Standard Delivery - ส่งธรรมดาในประเทศ'}
                    </div>
                    <input
                      type="text"
                      defaultValue={o.tracking || ''}
                      placeholder="กรอกเลขพัสดุ..."
                      onBlur={(e) => {
                        const val = e.target.value.trim()
                        if (val !== (o.tracking || '')) {
                          const next = orders.map((x) => (x.id === o.id ? { ...x, tracking: val } : x))
                          onSaveOrders(next)
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.currentTarget.blur()
                      }}
                      className="w-full rounded border border-outline-variant bg-surface-container-low px-2.5 py-1 font-mono text-[11px] outline-none focus:border-primary focus:bg-white"
                    />
                  </div>

                  {/* Col 5: Actions */}
                  <div className="flex flex-row flex-wrap items-center gap-2 lg:col-span-2 lg:flex-col lg:items-end lg:gap-1.5">
                    {o.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateOrderStatus(o.id, 'paid')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-emerald-800"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        กดรับออเดอร์
                      </button>
                    )}
                    {o.status === 'paid' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateOrderStatus(o.id, 'shipped')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-[11px] font-bold text-on-primary shadow-xs transition hover:opacity-90"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        ยืนยันจัดส่งแล้ว
                      </button>
                    )}
                    {o.status === 'shipped' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateOrderStatus(o.id, 'completed')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        ปิดงานสำเร็จ
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDetailOrder(o)}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0B6BCB] hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5 lg:hidden" />
                      ดูรายละเอียดการจัดส่ง
                    </button>
                    {o.status !== 'pending' && o.status !== 'cancelled' && (
                      <div className="inline-flex items-center gap-2">
                        {(Number(o.printCount) || 0) > 0 && (
                          <span
                            title={
                              o.lastPrintedAt
                                ? `พิมพ์ล่าสุดเมื่อ ${new Date(o.lastPrintedAt).toLocaleString('th-TH', {
                                    dateStyle: 'short',
                                    timeStyle: 'short',
                                  })}`
                                : undefined
                            }
                            className="font-mono text-[11px] font-bold text-emerald-700"
                          >
                            พิมพ์ {o.printCount}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePrintLabel(o)}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0B6BCB] hover:underline"
                        >
                          <Printer className="h-3.5 w-3.5 lg:hidden" />
                          พิมพ์ใบปะหน้าพัสดุ
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteOrder(o.id)}
                      className="mt-1 inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-rose-600/80 hover:text-rose-700 hover:underline"
                    >
                      <Trash2 className="h-3 w-3" />
                      ลบออเดอร์
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Order Detail Modal */}
      {detailOrder && (
        <div
          onClick={() => setDetailOrder(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
              <div>
                <h3 className="text-sm font-extrabold text-on-surface">
                  รายละเอียดคำสั่งซื้อ #{detailOrder.id}
                </h3>
                <p className="text-[11px] text-on-surface-variant">
                  สั่งซื้อเมื่อ{' '}
                  {detailOrder.createdAt
                    ? new Date(detailOrder.createdAt).toLocaleString('th-TH', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                    : '-'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="cursor-pointer rounded-full p-1.5 text-on-surface-variant hover:bg-surface-container-low"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              {/* Shipping Address */}
              <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4">
                <div className="mb-1.5 flex items-center gap-1.5 font-bold text-secondary">
                  <MapPin className="h-3.5 w-3.5" />
                  ข้อมูลผู้รับ &amp; ที่อยู่จัดส่ง
                </div>
                <div className="font-bold text-on-surface">
                  {detailOrder.customerName || 'ลูกค้าหน้าเว็บ'}{' '}
                  {detailOrder.customerPhone ? `(${detailOrder.customerPhone})` : ''}
                </div>
                {detailOrder.customerEmail && (
                  <div className="font-mono text-[11px] text-on-surface-variant">
                    {detailOrder.customerEmail}
                  </div>
                )}
                <div className="mt-1.5 leading-relaxed text-on-surface">
                  {detailOrder.shippingAddress || 'ยังไม่ได้ระบุที่อยู่จัดส่ง'}
                </div>
                {detailOrder.note && (
                  <div className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-amber-900">
                    <b>หมายเหตุจากลูกค้า:</b> {detailOrder.note}
                  </div>
                )}
              </div>

              {/* Items */}
              <div className="space-y-2.5 rounded-xl border border-outline-variant p-4">
                <div className="font-bold text-on-surface">รายการสินค้า</div>
                {getOrderItemsResolved(detailOrder).map((it, idx) => (
                  <div key={idx} className="flex items-center gap-3 border-b border-outline-variant/50 pb-2.5 last:border-b-0 last:pb-0">
                    {it.image && (
                      <img
                        src={it.image}
                        alt={it.name}
                        className="h-12 w-12 shrink-0 rounded border border-outline-variant object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-on-surface">{it.name}</div>
                      <div className="text-[11px] text-on-surface-variant">ตัวเลือก: {it.size}</div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="font-bold text-on-surface">{formatTHB(it.price * it.qty)}</div>
                      <div className="text-[11px] text-on-surface-variant">
                        {formatTHB(it.price)} × {it.qty}
                      </div>
                    </div>
                  </div>
                ))}
                <div className="space-y-1 border-t border-outline-variant pt-2.5 text-right">
                  {detailOrder.shippingFee !== undefined && (
                    <div className="text-on-surface-variant">
                      ค่าจัดส่ง: {Number(detailOrder.shippingFee) === 0 ? 'ฟรี' : formatTHB(detailOrder.shippingFee)}
                    </div>
                  )}
                  {Number(detailOrder.discount) > 0 && (
                    <div className="text-emerald-700">
                      ส่วนลด ({detailOrder.voucherCode || 'โค้ด'}): -{formatTHB(detailOrder.discount)}
                    </div>
                  )}
                  <div className="font-mono text-base font-extrabold text-on-surface">
                    ยอดสุทธิ: {formatTHB(detailOrder.total)}
                  </div>
                </div>
              </div>

              {/* Slip Image */}
              {detailOrder.slipImage && (
                <div className="rounded-xl border border-outline-variant p-4">
                  <div className="mb-2 font-bold text-on-surface">หลักฐานการโอนเงิน (สลิป)</div>
                  <img
                    src={detailOrder.slipImage}
                    alt="สลิปโอนเงิน"
                    onClick={() => setSlipLightbox(detailOrder.slipImage)}
                    className="max-h-72 cursor-zoom-in rounded-lg border border-outline-variant object-contain"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-outline-variant px-5 py-3">
              {detailOrder.status !== 'pending' && detailOrder.status !== 'cancelled' && (
                <button
                  type="button"
                  onClick={() => handlePrintLabel(detailOrder)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-on-primary"
                >
                  <Printer className="h-3.5 w-3.5" />
                  พิมพ์ใบปะหน้าพัสดุ
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="cursor-pointer rounded-lg border border-outline-variant px-4 py-2 text-xs font-bold text-on-surface"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reprint Warning Confirmation Popup */}
      {reprintConfirmOrder && (
        <div
          onClick={() => setReprintConfirmOrder(null)}
          className="fixed inset-0 z-[65] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm overflow-hidden rounded-2xl border border-amber-300 bg-white p-6 text-center shadow-2xl"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-extrabold text-[#1E1B18]">เคยพิมพ์ใบปะหน้าไปแล้ว!</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5C5347]">
              ออเดอร์ <span className="font-mono font-bold text-[#1E1B18]">#{reprintConfirmOrder.id}</span>{' '}
              เคยพิมพ์ไปแล้ว{' '}
              <span className="font-bold text-emerald-700">{reprintConfirmOrder.printCount} ครั้ง</span>
              {reprintConfirmOrder.lastPrintedAt && (
                <>
                  <br />
                  พิมพ์ล่าสุดเมื่อ{' '}
                  {new Date(reprintConfirmOrder.lastPrintedAt).toLocaleString('th-TH', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </>
              )}
              <br />
              ต้องการพิมพ์ใบปะหน้าซ้ำอีกครั้งหรือไม่?
            </p>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setReprintConfirmOrder(null)}
                className="flex-1 cursor-pointer rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] py-2.5 text-xs font-bold text-[#4C4640] transition hover:bg-[#EFE9DC]"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = reprintConfirmOrder
                  setReprintConfirmOrder(null)
                  executePrintLabel(target)
                }}
                className="flex-1 cursor-pointer rounded-xl bg-[#1E1B18] py-2.5 text-xs font-bold text-[#F7E7B4] shadow-xs transition hover:bg-[#2F2821]"
              >
                ตกลง (พิมพ์ซ้ำ)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Profile Modal */}
      <CustomerProfileModal
        user={inspectUser}
        orders={orders}
        onClose={() => setInspectUser(null)}
      />

      {/* Slip Lightbox */}
      {slipLightbox && (
        <div
          onClick={() => setSlipLightbox('')}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <img
            src={slipLightbox}
            alt="สลิปโอนเงิน"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-full rounded-xl bg-white object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  )
}
