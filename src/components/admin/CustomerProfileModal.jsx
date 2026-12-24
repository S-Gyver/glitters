import { Calendar, Mail, MapPin, Package, Phone, ShoppingBag, User, X } from 'lucide-react'
import { formatTHB } from '../../lib/supabaseStore'

const GENDER_LABELS = {
  male: 'ชาย',
  female: 'หญิง',
  other: 'อื่น ๆ',
}

const STATUS_LABELS = {
  pending: 'รอตรวจสลิป',
  paid: 'รอจัดส่ง',
  shipped: 'จัดส่งแล้ว',
  completed: 'สำเร็จ',
  cancelled: 'ยกเลิก',
}

export default function CustomerProfileModal({ user, orders = [], onClose }) {
  if (!user) return null

  const uEmail = String(user.email || '').trim().toLowerCase()
  const uPhone = String(user.phone || '').replace(/[\s-]/g, '')
  const uName = String(user.name || '').trim().toLowerCase()

  const userOrders = orders.filter((o) => {
    const oEmail = String(o.customerEmail || '').trim().toLowerCase()
    const oPhone = String(o.customerPhone || '').replace(/[\s-]/g, '')
    const oName = String(o.customerName || '').trim().toLowerCase()
    if (uEmail && oEmail && oEmail === uEmail) return true
    if (uPhone && oPhone && oPhone === uPhone) return true
    if (uName && oName && oName === uName) return true
    return false
  })

  const totalSpent = userOrders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0)

  const addresses = Array.isArray(user.addresses) && user.addresses.length > 0
    ? user.addresses
    : user.address
    ? [{ id: 'default', label: 'บ้าน', recipient: user.name, phone: user.phone, detail: user.address, isDefault: true }]
    : []

  const role = user.role || 'Member'

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-champagne/40 bg-surface-container-lowest text-on-surface shadow-2xl"
      >
        {/* Dark Luxury Header */}
        <div className="relative bg-primary px-6 py-5 text-on-primary">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 cursor-pointer rounded-full p-1.5 text-platinum/80 transition hover:bg-white/10 hover:text-white"
            aria-label="ปิด"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-4">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="h-16 w-16 shrink-0 rounded-full border-2 border-champagne bg-white object-cover"
              />
            ) : (
              <div className="metallic-gold-foil flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-xl font-bold text-[#231600]">
                {(user.name || 'U').slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-lg font-extrabold text-white">{user.name || 'ลูกค้าหน้าเว็บ'}</h3>
                <span className="rounded-full border border-champagne/60 bg-champagne/20 px-2.5 py-0.5 text-[10px] font-bold text-gold-foil">
                  {role}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-platinum/80">
                {user.username && <span className="font-mono">@{user.username}</span>}
                {user.provider && <span>สมัครผ่าน: {user.provider}</span>}
                {user.createdAt && (
                  <span>
                    สมาชิกตั้งแต่{' '}
                    {new Date(user.createdAt).toLocaleDateString('th-TH', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-on-surface-variant">
                <ShoppingBag className="h-3.5 w-3.5 text-secondary" />
                คำสั่งซื้อทั้งหมด
              </div>
              <div className="mt-1 font-mono text-xl font-extrabold text-on-surface">
                {userOrders.length} ออเดอร์
              </div>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-on-surface-variant">
                <Package className="h-3.5 w-3.5 text-secondary" />
                ยอดสั่งซื้อสะสม
              </div>
              <div className="mt-1 font-mono text-xl font-extrabold text-secondary">
                {formatTHB(totalSpent)}
              </div>
            </div>
          </div>

          {/* Contact & Personal Info */}
          <div className="space-y-2 rounded-xl border border-outline-variant bg-surface-container-low/60 p-4">
            <div className="font-bold text-on-surface">ข้อมูลส่วนตัว</div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 text-on-surface-variant">
                <Mail className="h-3.5 w-3.5 shrink-0 text-secondary" />
                <span className="truncate font-mono text-on-surface">{user.email || '-'}</span>
              </div>
              <div className="flex items-center gap-2 text-on-surface-variant">
                <Phone className="h-3.5 w-3.5 shrink-0 text-secondary" />
                <span className="font-mono text-on-surface">{user.phone || '-'}</span>
              </div>
              <div className="flex items-center gap-2 text-on-surface-variant">
                <User className="h-3.5 w-3.5 shrink-0 text-secondary" />
                <span>เพศ: {GENDER_LABELS[user.gender] || '-'}</span>
              </div>
              <div className="flex items-center gap-2 text-on-surface-variant">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-secondary" />
                <span>วันเกิด: {user.birthDate || '-'}</span>
              </div>
            </div>
          </div>

          {/* Saved Addresses */}
          <div className="space-y-2 rounded-xl border border-outline-variant p-4">
            <div className="flex items-center gap-1.5 font-bold text-on-surface">
              <MapPin className="h-3.5 w-3.5 text-secondary" />
              ที่อยู่จัดส่ง ({addresses.length})
            </div>
            {addresses.length === 0 ? (
              <div className="text-on-surface-variant">ยังไม่มีที่อยู่จัดส่งที่บันทึกไว้</div>
            ) : (
              <div className="space-y-2">
                {addresses.map((a, idx) => (
                  <div
                    key={a.id || idx}
                    className="rounded-lg border border-outline-variant/70 bg-surface-container-low p-3"
                  >
                    <div className="flex flex-wrap items-center gap-2 font-bold text-on-surface">
                      <span>{a.recipient || user.name}</span>
                      {a.phone && <span className="font-mono text-on-surface-variant">({a.phone})</span>}
                      {a.label && (
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] text-on-surface-variant">
                          {a.label}
                        </span>
                      )}
                      {a.isDefault && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                          ค่าเริ่มต้น
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-on-surface-variant">{a.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Order History */}
          <div className="space-y-2 rounded-xl border border-outline-variant p-4">
            <div className="font-bold text-on-surface">ประวัติคำสั่งซื้อ ({userOrders.length})</div>
            {userOrders.length === 0 ? (
              <div className="text-on-surface-variant">ยังไม่มีคำสั่งซื้อจากผู้ใช้นี้</div>
            ) : (
              <div className="space-y-2">
                {userOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-outline-variant/70 bg-surface-container-low px-3 py-2"
                  >
                    <div>
                      <div className="font-mono font-bold text-on-surface">#{ord.id}</div>
                      <div className="text-[11px] text-on-surface-variant">
                        {ord.items?.length || 0} รายการ ·{' '}
                        {ord.createdAt
                          ? new Date(ord.createdAt).toLocaleDateString('th-TH', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '-'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-extrabold text-on-surface">{formatTHB(ord.total)}</div>
                      <span className="text-[10px] font-bold text-secondary">
                        {STATUS_LABELS[ord.status] || ord.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-outline-variant px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-primary px-5 py-2 text-xs font-bold text-on-primary"
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  )
}
