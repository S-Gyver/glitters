import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  DownloadCloud,
  Eye,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Settings,
  ShoppingBag,
  Sparkles,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react'
import { CATEGORIES, formatTHB } from '../../lib/supabaseStore'
import AdminProductsTab from './AdminProductsTab'
import AdminHomepageTab from './AdminHomepageTab'
import AdminOcpbLabelTab from './AdminOcpbLabelTab'
import AdminShopeeSyncTab from './AdminShopeeSyncTab'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'แดชบอร์ด', icon: LayoutDashboard },
  { id: 'homepage', label: 'จัดการหน้าหลัก', icon: LayoutTemplate },
  { id: 'products', label: 'คลังสินค้า & เพิ่มสินค้า', icon: Package },
  { id: 'labels', label: 'พิมพ์ฉลาก สคบ.', icon: Printer },
  { id: 'shopee', label: 'นำเข้าจาก Shopee', icon: DownloadCloud },
  { id: 'orders', label: 'คำสั่งซื้อ & จัดส่ง', icon: ShoppingBag },
  { id: 'users', label: 'จัดการผู้ใช้ (Users)', icon: Users },
  { id: 'vouchers', label: 'โค้ดส่วนลด', icon: Ticket },
  { id: 'settings', label: 'ตั้งค่าร้านค้า', icon: Settings },
]

const ORDER_STATUSES = [
  { id: 'pending', label: 'รอตรวจสลิป', cls: 'bg-secondary-container text-on-secondary-container' },
  { id: 'preparing', label: 'รอจัดส่ง', cls: 'bg-surface-container text-on-surface' },
  { id: 'shipped', label: 'จัดส่งแล้ว', cls: 'bg-primary text-gold-foil' },
  { id: 'completed', label: 'สำเร็จ', cls: 'bg-emerald-100 text-emerald-900' },
  { id: 'cancelled', label: 'ยกเลิก', cls: 'bg-error-container text-on-error-container' },
]

export default function AdminLayout({
  products,
  orders,
  users,
  vouchers,
  storeSettings,
  homepageConfig,
  loading,
  currentUser,
  onSyncAll,
  onAddProduct,
  onEditProduct,
  onUpdateProductField,
  onDeleteProduct,
  onBulkTransformProducts,
  onSaveOrders,
  onSaveUsers,
  onSaveVouchers,
  onSaveSettings,
  onSaveHomepage,
  onOpenStorefront,
  onLogout,
  initialTab = 'dashboard',
  onTabChange,
}) {
  const [tab, setTab] = useState(initialTab)
  const [orderFilter, setOrderFilter] = useState('all')

  useEffect(() => {
    if (initialTab && initialTab !== tab) setTab(initialTab)
  }, [initialTab])

  const handleSelectTab = (nextTab) => {
    setTab(nextTab)
    onTabChange?.(nextTab)
  }

  // Quick Add User state
  const [uName, setUName] = useState('')
  const [uPhone, setUPhone] = useState('')
  const [uEmail, setUEmail] = useState('')
  const [uRole, setURole] = useState('VIP')

  // Quick Add Voucher state
  const [vCode, setVCode] = useState('')
  const [vTitle, setVTitle] = useState('')
  const [vDiscount, setVDiscount] = useState('100')
  const [vMin, setVMin] = useState('500')

  // Settings form state
  const [cfg, setCfg] = useState(storeSettings)

  const lowStockLimit = Number(storeSettings?.lowStockAlert) || 5
  const totalStock = useMemo(() => products.reduce((s, p) => s + (p.stock || 0), 0), [products])
  const inventoryValue = useMemo(
    () => products.reduce((s, p) => s + (p.price || 0) * (p.stock || 0), 0),
    [products],
  )
  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= lowStockLimit),
    [products, lowStockLimit],
  )
  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'pending' || o.status === 'preparing').length,
    [orders],
  )
  const totalSales = useMemo(
    () => orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + (Number(o.total) || 0), 0),
    [orders],
  )

  const categoryBreakdown = useMemo(() => {
    const map = {}
    for (const p of products) {
      map[p.category] = (map[p.category] || 0) + 1
    }
    return CATEGORIES.filter((c) => c.id !== 'all')
      .map((c) => ({ ...c, count: map[c.id] || 0 }))
      .filter((c) => c.count > 0)
  }, [products])

  const activeNav = NAV_ITEMS.find((n) => n.id === tab) || NAV_ITEMS[0]

  const handleAddUser = async (e) => {
    e.preventDefault()
    if (!uName.trim()) return
    const next = [
      {
        id: `usr-${Date.now().toString(36)}`,
        name: uName.trim(),
        phone: uPhone.trim(),
        email: uEmail.trim(),
        role: uRole,
        status: 'active',
        createdAt: new Date().toISOString(),
      },
      ...users,
    ]
    await onSaveUsers(next)
    setUName('')
    setUPhone('')
    setUEmail('')
  }

  const handleAddVoucher = async (e) => {
    e.preventDefault()
    if (!vCode.trim() || !vTitle.trim()) return
    const next = [
      {
        id: `v-${Date.now().toString(36)}`,
        code: vCode.trim().toUpperCase(),
        title: vTitle.trim(),
        desc: `ขั้นต่ำ ${formatTHB(vMin)}`,
        discount: Math.max(0, Number(vDiscount) || 0),
        minSpend: Math.max(0, Number(vMin) || 0),
        active: true,
        claimed: false,
      },
      ...vouchers,
    ]
    await onSaveVouchers(next)
    setVCode('')
    setVTitle('')
  }

  return (
    <div className="flex min-h-screen bg-background text-on-surface">
      {/* Left Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-champagne/25 bg-primary text-on-primary lg:flex">
        <div className="flex items-center gap-3 border-b border-primary-container px-5 py-5">
          <div className="glitter-shimmer flex h-9 w-9 items-center justify-center rounded-sm border border-champagne bg-primary-container font-display text-base text-gold-foil">
            W
          </div>
          <div>
            <div className="font-display text-base leading-none text-on-primary">Whatever Glitters</div>
            <div className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-gold-foil">
              Admin &amp; Warehouse
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            const badge =
              item.id === 'products'
                ? products.length
                : item.id === 'orders' && pendingOrdersCount > 0
                ? pendingOrdersCount
                : item.id === 'users'
                ? users.length
                : null
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-3.5 py-2.5 text-left text-xs font-medium transition ${
                  active
                    ? 'metallic-gold-foil font-semibold shadow-sm'
                    : 'text-platinum hover:bg-primary-container hover:text-on-primary'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      active ? 'bg-primary text-gold-foil' : 'bg-primary-container text-platinum'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="space-y-2 border-t border-primary-container p-4">
          {currentUser && (
            <div className="mb-2 flex items-center gap-2.5 rounded-lg border border-champagne/25 bg-primary-container/70 px-3 py-2">
              <span className="metallic-gold-foil flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-[#231600]">
                {(currentUser.name || 'A').slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold text-white">{currentUser.name}</div>
                <div className="truncate text-[10px] text-gold-foil">ผู้ดูแลระบบ (Admin)</div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={onOpenStorefront}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-champagne/50 bg-primary-container py-2.5 text-xs font-semibold text-gold-foil transition hover:bg-champagne hover:text-on-champagne"
          >
            <Eye className="h-4 w-4" />
            ดูหน้าร้านลูกค้า
          </button>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              ออกจากระบบ
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2.5 border-b border-outline-variant bg-surface-container-lowest/95 px-3 py-3 backdrop-blur-xs sm:gap-3 sm:px-5 sm:py-3.5">
          <div>
            <h1 className="font-headline text-lg font-semibold text-on-surface">{activeNav.label}</h1>
            <p className="text-xs text-on-surface-variant">
              ระบบหลังบ้านคลังสินค้า Whatever Glitters · ซิงก์ Supabase เรียลไทม์
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={onSyncAll}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 text-xs font-semibold text-on-surface hover:border-primary disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              ซิงก์ข้อมูลล่าสุด
            </button>
            <button
              type="button"
              onClick={onOpenStorefront}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary hover:bg-primary-container"
            >
              <Eye className="h-3.5 w-3.5 text-gold-foil" />
              ดูหน้าร้าน
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 lg:hidden"
              >
                <LogOut className="h-3.5 w-3.5" />
                ออก
              </button>
            )}
          </div>
        </header>

        {/* Mobile Tab Switcher */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-outline-variant bg-surface-container-low px-4 py-2 lg:hidden">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold ${
                tab === item.id
                  ? 'bg-primary text-gold-foil'
                  : 'border border-outline-variant bg-surface-container-lowest text-on-surface'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <main className="flex-1 p-3 sm:p-5">
          {/* 1. DASHBOARD */}
          {tab === 'dashboard' && (
            <div className="space-y-5">
              {/* KPI Grid */}
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                  <span className="text-xs text-on-surface-variant">สินค้าในคลังทั้งหมด</span>
                  <div className="mt-1 font-mono text-2xl font-bold text-on-surface tabular-nums">
                    {products.length} <span className="text-xs font-normal text-on-surface-variant">SKU</span>
                  </div>
                  <p className="mt-1 text-[11px] text-secondary">สต็อกรวม {totalStock.toLocaleString('th-TH')} ชิ้น</p>
                </div>

                <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                  <span className="text-xs text-on-surface-variant">มูลค่าสินค้าในคลัง</span>
                  <div className="mt-1 font-mono text-2xl font-bold text-on-surface tabular-nums">
                    {formatTHB(inventoryValue)}
                  </div>
                  <p className="mt-1 text-[11px] text-on-surface-variant">คำนวณจากราคาขาย × สต็อก</p>
                </div>

                <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                  <span className="text-xs text-on-surface-variant">ยอดขายรวม / ออเดอร์</span>
                  <div className="mt-1 font-mono text-2xl font-bold text-on-surface tabular-nums">
                    {formatTHB(totalSales)}
                  </div>
                  <p className="mt-1 text-[11px] text-secondary">
                    รอดำเนินการ {pendingOrdersCount} ออเดอร์ (ทั้งหมด {orders.length})
                  </p>
                </div>

                <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                  <span className="text-xs text-on-surface-variant">สินค้าใกล้หมด (≤{lowStockLimit})</span>
                  <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${lowStockProducts.length > 0 ? 'text-error' : 'text-on-surface'}`}>
                    {lowStockProducts.length} <span className="text-xs font-normal text-on-surface-variant">รายการ</span>
                  </div>
                  <p className="mt-1 text-[11px] text-on-surface-variant">สมาชิกในระบบ {users.length} คน</p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-champagne/50 bg-primary p-4 text-on-primary">
                <div className="flex items-center gap-3">
                  <Sparkles className="h-5 w-5 text-gold-foil" />
                  <div>
                    <div className="text-sm font-semibold">พร้อมรับสินค้าจาก S-Gyver Assistant v2.0</div>
                    <div className="text-xs text-platinum">
                      ดูดสินค้าจาก Shopee เข้า Supabase แล้วกดรีเฟรชเพื่อตรวจสต็อกและตั้งราคาขายได้เลย
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('shopee')}
                    className="metallic-gold-foil cursor-pointer rounded-md px-3.5 py-2 text-xs font-semibold"
                  >
                    📥 ไปหน้า Shopee Sync
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('products')}
                    className="cursor-pointer rounded-md border border-platinum/40 px-3.5 py-2 text-xs font-semibold text-on-primary hover:bg-primary-container"
                  >
                    📦 จัดการคลังสินค้า
                  </button>
                </div>
              </div>

              {/* 2-Col Overview: Recent Products + Category & Low Stock */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4 lg:col-span-2">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-on-surface">สินค้าล่าสุดในคลัง</h3>
                    <button type="button" onClick={() => setTab('products')} className="cursor-pointer text-xs font-semibold text-secondary hover:underline">
                      ดูทั้งหมด →
                    </button>
                  </div>
                  {products.length === 0 ? (
                    <p className="py-8 text-center text-xs text-on-surface-variant">
                      ยังไม่มีสินค้าในคลัง — ลองดูดจาก Shopee หรือกดเพิ่มสินค้าได้เลย
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {products.slice(0, 6).map((p) => (
                        <div key={p.id} className="flex items-center justify-between gap-3 rounded-md border border-outline-variant/60 bg-surface-container-low px-3 py-2">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="h-10 w-9 shrink-0 overflow-hidden rounded-sm border border-outline-variant bg-surface-container">
                              {p.image && <img src={p.image} alt={p.name} className="h-full w-full object-cover" />}
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-on-surface">{p.name}</div>
                              <div className="font-mono text-[10px] text-on-surface-variant">
                                {p.categoryLabel} · {p.sizes.length} ตัวเลือก · {p.images.length} รูป
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 text-right font-mono text-xs">
                            <div className="font-bold text-on-surface">{formatTHB(p.price)}</div>
                            <div className="text-[10px] text-on-surface-variant">สต็อก {p.stock}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  {/* Category Breakdown */}
                  <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                    <h3 className="mb-3 text-sm font-semibold text-on-surface">สัดส่วนตามหมวดหมู่</h3>
                    {categoryBreakdown.length === 0 ? (
                      <p className="text-xs text-on-surface-variant">ยังไม่มีข้อมูล</p>
                    ) : (
                      <div className="space-y-2.5">
                        {categoryBreakdown.map((c) => {
                          const pct = products.length ? Math.round((c.count / products.length) * 100) : 0
                          return (
                            <div key={c.id} className="text-xs">
                              <div className="mb-1 flex justify-between">
                                <span className="font-medium text-on-surface">{c.label}</span>
                                <span className="font-mono text-on-surface-variant">{c.count} ({pct}%)</span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-surface-container">
                                <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-champagne" />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* Low Stock Alert */}
                  <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                    <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-on-surface">
                      <AlertTriangle className="h-4 w-4 text-error" />
                      แจ้งเตือนสต็อกใกล้หมด
                    </div>
                    {lowStockProducts.length === 0 ? (
                      <p className="text-xs text-on-surface-variant">สต็อกสินค้าทุกรายการอยู่ในเกณฑ์ปกติ</p>
                    ) : (
                      <div className="space-y-1.5">
                        {lowStockProducts.slice(0, 5).map((p) => (
                          <div key={p.id} className="flex items-center justify-between text-xs">
                            <span className="truncate pr-2 text-on-surface">{p.name}</span>
                            <span className="shrink-0 rounded bg-error-container px-1.5 py-0.5 font-mono text-[10px] font-bold text-on-error-container">
                              เหลือ {p.stock}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 1.5. VISUAL HOMEPAGE BUILDER */}
          {tab === 'homepage' && (
            <AdminHomepageTab
              homepageConfig={homepageConfig}
              products={products}
              storeSettings={storeSettings}
              onSaveHomepage={onSaveHomepage}
              onOpenStorefront={onOpenStorefront}
            />
          )}

          {/* 2. PRODUCTS */}
          {tab === 'products' && (
            <AdminProductsTab
              products={products}
              loading={loading}
              lowStockLimit={lowStockLimit}
              onSync={onSyncAll}
              onAddProduct={onAddProduct}
              onEditProduct={onEditProduct}
              onUpdateField={onUpdateProductField}
              onDeleteProduct={onDeleteProduct}
            />
          )}

          {/* 2.5. OCPB LABEL PRINTER */}
          {tab === 'labels' && (
            <AdminOcpbLabelTab products={products} storeSettings={storeSettings} />
          )}

          {/* 3. SHOPEE SYNC HUB */}
          {tab === 'shopee' && (
            <AdminShopeeSyncTab
              products={products}
              loading={loading}
              onSync={onSyncAll}
              onBulkTransform={onBulkTransformProducts}
            />
          )}

          {/* 4. ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {[{ id: 'all', label: `ทั้งหมด (${orders.length})` }, ...ORDER_STATUSES].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setOrderFilter(st.id)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      orderFilter === st.id
                        ? 'bg-primary text-on-primary'
                        : 'border border-outline-variant bg-surface-container-lowest text-on-surface'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                {orders.filter((o) => orderFilter === 'all' || o.status === orderFilter).length === 0 ? (
                  <p className="py-10 text-center text-xs text-on-surface-variant">
                    ยังไม่มีคำสั่งซื้อในสถานะนี้ (เมื่อลูกค้าสั่งซื้อจากหน้าร้าน ออเดอร์จะเด้งเข้ามาที่นี่อัตโนมัติ)
                  </p>
                ) : (
                  <div className="space-y-3">
                    {orders
                      .filter((o) => orderFilter === 'all' || o.status === orderFilter)
                      .map((o) => (
                        <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-outline-variant bg-surface-container-low p-3.5 text-xs">
                          <div>
                            <div className="font-mono font-bold text-on-surface">#{o.id}</div>
                            <div className="text-on-surface-variant">
                              {o.customerName || 'ลูกค้าหน้าเว็บ'} · {o.items?.length || 0} รายการ ·{' '}
                              <strong className="font-mono text-on-surface">{formatTHB(o.total)}</strong>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              defaultValue={o.tracking || ''}
                              placeholder="กรอกเลขพัสดุ..."
                              onBlur={(e) => {
                                const next = orders.map((x) => (x.id === o.id ? { ...x, tracking: e.target.value.trim() } : x))
                                onSaveOrders(next)
                              }}
                              className="w-36 rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1 font-mono text-xs"
                            />
                            <select
                              value={o.status}
                              onChange={(e) => {
                                const next = orders.map((x) => (x.id === o.id ? { ...x, status: e.target.value } : x))
                                onSaveOrders(next)
                              }}
                              className="rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1 font-semibold"
                            >
                              {ORDER_STATUSES.map((st) => (
                                <option key={st.id} value={st.id}>{st.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. USERS */}
          {tab === 'users' && (
            <div className="space-y-4">
              <form onSubmit={handleAddUser} className="grid grid-cols-1 gap-3 rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:grid-cols-5">
                <input required value={uName} onChange={(e) => setUName(e.target.value)} placeholder="ชื่อ-นามสกุล / ชื่อเล่น" className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-xs" />
                <input value={uPhone} onChange={(e) => setUPhone(e.target.value)} placeholder="เบอร์โทร" className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-xs" />
                <input value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="อีเมล" className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-xs" />
                <select value={uRole} onChange={(e) => setURole(e.target.value)} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-xs font-semibold">
                  <option value="Member">Member</option>
                  <option value="VIP">VIP</option>
                  <option value="Admin">Admin</option>
                </select>
                <button type="submit" className="metallic-gold-foil inline-flex cursor-pointer items-center justify-center gap-1 rounded px-3 py-2 text-xs font-semibold">
                  <Plus className="h-3.5 w-3.5" /> เพิ่มผู้ใช้
                </button>
              </form>

              <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                {users.length === 0 ? (
                  <p className="py-8 text-center text-xs text-on-surface-variant">ยังไม่มีรายชื่อลูกค้า/ผู้ใช้ในระบบ</p>
                ) : (
                  <div className="space-y-2">
                    {users.map((u) => (
                      <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-xs">
                        <div>
                          <div className="font-semibold text-on-surface">{u.name}</div>
                          <div className="font-mono text-[11px] text-on-surface-variant">
                            {u.phone || '-'} · {u.email || '-'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={u.role || 'Member'}
                            onChange={(e) => {
                              const next = users.map((x) => (x.id === u.id ? { ...x, role: e.target.value } : x))
                              onSaveUsers(next)
                            }}
                            className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-xs font-semibold"
                          >
                            <option value="Member">Member</option>
                            <option value="VIP">VIP</option>
                            <option value="Admin">Admin</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => onSaveUsers(users.filter((x) => x.id !== u.id))}
                            className="cursor-pointer rounded border border-outline-variant p-1.5 text-error hover:bg-error-container"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6. VOUCHERS */}
          {tab === 'vouchers' && (
            <div className="space-y-4">
              <form onSubmit={handleAddVoucher} className="grid grid-cols-1 gap-3 rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:grid-cols-5">
                <input required value={vCode} onChange={(e) => setVCode(e.target.value)} placeholder="โค้ด เช่น GLITTER100" className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-xs uppercase" />
                <input required value={vTitle} onChange={(e) => setVTitle(e.target.value)} placeholder="ชื่อโปรโมชัน" className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-xs" />
                <input type="number" min="0" value={vDiscount} onChange={(e) => setVDiscount(e.target.value)} placeholder="ส่วนลด (฿)" className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-xs" />
                <input type="number" min="0" value={vMin} onChange={(e) => setVMin(e.target.value)} placeholder="ขั้นต่ำ (฿)" className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-xs" />
                <button type="submit" className="metallic-gold-foil inline-flex cursor-pointer items-center justify-center gap-1 rounded px-3 py-2 text-xs font-semibold">
                  <Plus className="h-3.5 w-3.5" /> สร้างโค้ด
                </button>
              </form>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {vouchers.map((v) => (
                  <div key={v.id} className="flex items-center justify-between gap-3 rounded-lg border border-outline-variant bg-surface-container-lowest p-4 text-xs">
                    <div>
                      <span className="rounded bg-primary px-2 py-0.5 font-mono font-bold text-gold-foil">{v.code}</span>
                      <div className="mt-1.5 font-semibold text-on-surface">{v.title}</div>
                      <div className="text-on-surface-variant">{v.desc}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSaveVouchers(vouchers.filter((x) => x.id !== v.id))}
                      className="cursor-pointer rounded border border-outline-variant p-1.5 text-error hover:bg-error-container"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. SETTINGS */}
          {tab === 'settings' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                onSaveSettings(cfg)
              }}
              className="max-w-2xl space-y-4 rounded-lg border border-outline-variant bg-surface-container-lowest p-5 text-xs"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="font-semibold">ชื่อร้านค้า</span>
                  <input value={cfg.storeName || ''} onChange={(e) => setCfg({ ...cfg, storeName: e.target.value })} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-semibold">สโลแกน</span>
                  <input value={cfg.tagline || ''} onChange={(e) => setCfg({ ...cfg, tagline: e.target.value })} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-semibold">พร้อมเพย์ (PromptPay)</span>
                  <input value={cfg.promptPayId || ''} onChange={(e) => setCfg({ ...cfg, promptPayId: e.target.value })} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-semibold">แจ้งเตือนสต็อกใกล้หมด (≤ ชิ้น)</span>
                  <input type="number" min="1" value={cfg.lowStockAlert ?? 5} onChange={(e) => setCfg({ ...cfg, lowStockAlert: Number(e.target.value) })} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-semibold">ส่งฟรีเมื่อซื้อครบ (฿)</span>
                  <input type="number" min="0" value={cfg.freeShipMin ?? 990} onChange={(e) => setCfg({ ...cfg, freeShipMin: Number(e.target.value) })} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-mono" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-semibold">ลิงก์ LINE ร้าน</span>
                  <input value={cfg.lineUrl || ''} onChange={(e) => setCfg({ ...cfg, lineUrl: e.target.value })} className="rounded border border-outline-variant bg-surface-container-low px-3 py-2" />
                </label>
              </div>
              <button type="submit" className="metallic-gold-foil cursor-pointer rounded-md px-5 py-2.5 text-xs font-semibold">
                💾 บันทึกการตั้งค่าร้านลง Supabase
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  )
}
