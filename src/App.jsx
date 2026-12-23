import { useCallback, useEffect, useState } from 'react'
import { LogOut, Mail, MessageCircle, Package, Phone, Save, ShieldCheck, User, X } from 'lucide-react'
import {
  DEFAULT_STORE_SETTINGS,
  STORE_KEYS,
  WG_SUPABASE_KEY,
  WG_SUPABASE_URL,
  fetchRawCloudProducts,
  fetchSettingValue,
  formatTHB,
  normalizeProduct,
  saveRawCloudProducts,
  saveSettingValue,
} from './lib/supabaseStore'
import AuthModal from './components/AuthModal'
import ProductDetailPage from './components/ProductDetailPage'
import StorefrontView from './components/StorefrontView'
import AdminLayout from './components/admin/AdminLayout'

const AUTH_STORAGE_KEY = 'wg_current_user_v1'

const INITIAL_VOUCHERS = [
  { id: 'v1', code: 'GLITTER200', title: 'ส่วนลด ฿200', desc: 'เมื่อช้อปครบ ฿1,500 ขึ้นไป', discount: 200, minSpend: 1500, claimed: false },
  { id: 'v2', code: 'VIPFREE', title: 'ส่งฟรี EMS ทั่วไทย', desc: 'ไม่มีขั้นต่ำสำหรับสมาชิก VIP', discount: 60, minSpend: 0, claimed: true },
]

export default function App() {
  // เปิดมาเข้าหน้าร้านขายสินค้าเป็นหน้าแรก (รองรับ #admin หรือ ?admin=1 เพื่อเข้าหลังบ้านตรง)
  const [viewMode, setViewMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const h = window.location.hash.toLowerCase()
      const q = new URLSearchParams(window.location.search)
      if (h === '#admin' || q.get('admin') === '1') return 'admin'
    }
    return 'store'
  }) // 'store' | 'admin'

  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [users, setUsers] = useState([])
  const [vouchers, setVouchers] = useState(INITIAL_VOUCHERS)
  const [storeSettings, setStoreSettings] = useState(DEFAULT_STORE_SETTINGS)
  const [loading, setLoading] = useState(true)

  // Member auth state
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })
  const [authOpen, setAuthOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [ordersModalOpen, setOrdersModalOpen] = useState(false)
  const [profileName, setProfileName] = useState('')
  const [profilePhone, setProfilePhone] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  // Storefront UI state
  const [wishlist, setWishlist] = useState([])
  const [cart, setCart] = useState([])
  const [activeProduct, setActiveProduct] = useState(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [wishOpen, setWishOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [chatMessages, setChatMessages] = useState([
    {
      from: 'bot',
      text: 'สวัสดีค่ะ ยินดีต้อนรับสู่ Whatever Glitters สอบถามไซส์ เนื้อผ้า หรือให้สไตลิสต์ช่วยแนะนำชุดได้เลยนะคะ',
    },
  ])
  const [toast, setToast] = useState('')

  const showToast = useCallback((msg) => {
    setToast(msg)
    clearTimeout(window.__wgToastTimer)
    window.__wgToastTimer = setTimeout(() => setToast(''), 2500)
  }, [])

  const syncAllFromSupabase = useCallback(
    async (notify = false) => {
      setLoading(true)
      try {
        const [prodRes, ordRes, usrRes, vouRes, cfgRes] = await Promise.allSettled([
          fetchRawCloudProducts(),
          fetchSettingValue(STORE_KEYS.ORDERS, []),
          fetchSettingValue(STORE_KEYS.USERS, []),
          fetchSettingValue(STORE_KEYS.VOUCHERS, null),
          fetchSettingValue(STORE_KEYS.SETTINGS, null),
        ])

        if (prodRes.status === 'fulfilled') {
          setProducts(prodRes.value.map((item, idx) => normalizeProduct(item, idx)))
        }
        if (ordRes.status === 'fulfilled' && Array.isArray(ordRes.value)) {
          setOrders(ordRes.value)
        }
        if (usrRes.status === 'fulfilled' && Array.isArray(usrRes.value)) {
          setUsers(usrRes.value)
        }
        if (vouRes.status === 'fulfilled' && Array.isArray(vouRes.value) && vouRes.value.length > 0) {
          setVouchers(vouRes.value)
        }
        if (cfgRes.status === 'fulfilled' && cfgRes.value && typeof cfgRes.value === 'object') {
          setStoreSettings({ ...DEFAULT_STORE_SETTINGS, ...cfgRes.value })
        }

        if (notify) {
          const count = prodRes.status === 'fulfilled' ? prodRes.value.length : products.length
          showToast(`ซิงก์ข้อมูลจาก Supabase เรียบร้อย (สินค้า ${count} รายการ)`)
        }
      } catch (err) {
        if (notify) showToast(`ซิงก์ไม่สำเร็จ: ${err.message}`)
      } finally {
        setLoading(false)
      }
    },
    [showToast, products.length],
  )

  useEffect(() => {
    syncAllFromSupabase(false)
  }, [])

  // ===== Product CRUD (Synced to Supabase) =====
  const handleAddProduct = async (newItem) => {
    try {
      const raw = await fetchRawCloudProducts()
      const next = [newItem, ...raw]
      await saveRawCloudProducts(next)
      setProducts(next.map((item, idx) => normalizeProduct(item, idx)))
      showToast('เพิ่มสินค้าใหม่ขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`เพิ่มสินค้าไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleEditProduct = async (id, patch) => {
    try {
      const raw = await fetchRawCloudProducts()
      const next = raw.map((item) =>
        String(item.id || item.sku) === String(id) ? { ...item, ...patch } : item,
      )
      await saveRawCloudProducts(next)
      setProducts(next.map((item, idx) => normalizeProduct(item, idx)))
      showToast('อัปเดตข้อมูลสินค้าขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`อัปเดตไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleUpdateProductField = async (id, field, val) => {
    try {
      const raw = await fetchRawCloudProducts()
      const target = raw.find((item) => String(item.id || item.sku) === String(id))
      if (!target) return
      target[field] = field === 'category' ? String(val) : Math.max(0, Number(val) || 0)
      target.updatedAt = new Date().toISOString()
      await saveRawCloudProducts(raw)
      setProducts(raw.map((item, idx) => normalizeProduct(item, idx)))
      showToast('บันทึกการเปลี่ยนแปลงขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`บันทึกไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleDeleteProduct = async (id) => {
    if (!confirm('ต้องการลบสินค้านี้ออกจากคลัง Supabase ใช่หรือไม่?')) return
    try {
      const raw = await fetchRawCloudProducts()
      const next = raw.filter((item) => String(item.id || item.sku) !== String(id))
      await saveRawCloudProducts(next)
      setProducts(next.map((item, idx) => normalizeProduct(item, idx)))
      showToast('ลบสินค้าออกจากคลัง Supabase แล้ว')
    } catch (err) {
      showToast(`ลบไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleBulkTransformProducts = async (transformFn, successMsg) => {
    try {
      const raw = await fetchRawCloudProducts()
      const next = transformFn(raw)
      await saveRawCloudProducts(next)
      setProducts(next.map((item, idx) => normalizeProduct(item, idx)))
      showToast(successMsg)
    } catch (err) {
      showToast(`ปรับแต่งไม่สำเร็จ: ${err.message}`)
    }
  }

  // ===== Orders / Users / Vouchers / Settings CRUD =====
  const handleSaveOrders = async (next) => {
    setOrders(next)
    try {
      await saveSettingValue(STORE_KEYS.ORDERS, next)
      showToast('อัปเดตคำสั่งซื้อขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`บันทึกออเดอร์ไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleSaveUsers = async (next) => {
    setUsers(next)
    try {
      await saveSettingValue(STORE_KEYS.USERS, next)
      showToast('บันทึกข้อมูลผู้ใช้ขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`บันทึกผู้ใช้ไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleLoginSuccess = useCallback((userObj) => {
    if (!userObj) return
    const safeUser = {
      id: userObj.id,
      name: userObj.name,
      email: userObj.email || '',
      phone: userObj.phone || '',
      avatar: userObj.avatar || '',
      role: userObj.role || 'Member',
      provider: userObj.provider || 'email',
    }
    setCurrentUser(safeUser)
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(safeUser))
    } catch {
      // ignore
    }
    showToast(`ยินดีต้อนรับคุณ ${safeUser.name}`)
  }, [showToast])

  const handleLogout = useCallback(() => {
    setCurrentUser(null)
    setAccountOpen(false)
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY)
    } catch {
      // ignore
    }
    showToast('ออกจากระบบเรียบร้อยแล้ว')
  }, [showToast])

  const handleRegisterUser = async (newUser) => {
    const latest = (await fetchSettingValue(STORE_KEYS.USERS, users)) || users
    const list = Array.isArray(latest) ? latest : []
    const next = [newUser, ...list]
    setUsers(next)
    await saveSettingValue(STORE_KEYS.USERS, next)
  }

  // ซิงค์ role ล่าสุดของ currentUser จากรายชื่อสมาชิกใน Supabase
  useEffect(() => {
    if (!currentUser?.id || !users.length) return
    const fresh = users.find((u) => u.id === currentUser.id)
    if (fresh && (fresh.role !== currentUser.role || fresh.name !== currentUser.name)) {
      const updated = { ...currentUser, role: fresh.role || 'Member', name: fresh.name || currentUser.name }
      setCurrentUser(updated)
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated))
      } catch {
        // ignore
      }
    }
  }, [users, currentUser])

  // รับ Callback หลังเข้าสู่ระบบด้วย Google (Gmail) ผ่าน Supabase OAuth
  useEffect(() => {
    if (typeof window === 'undefined') return
    const hash = window.location.hash || ''
    if (!hash.includes('access_token=')) return
    const params = new URLSearchParams(hash.replace(/^#/, ''))
    const accessToken = params.get('access_token')
    if (!accessToken) return

    let active = true
    fetch(`${WG_SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: WG_SUPABASE_KEY,
        Authorization: `Bearer ${accessToken}`,
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (authUser) => {
        if (!active || !authUser?.email) return
        const emailLower = authUser.email.toLowerCase()
        const meta = authUser.user_metadata || {}
        const displayName = meta.full_name || meta.name || emailLower.split('@')[0]
        const avatarUrl = meta.avatar_url || meta.picture || ''

        const latest = (await fetchSettingValue(STORE_KEYS.USERS, [])) || []
        const list = Array.isArray(latest) ? latest : []
        let target = list.find((u) => String(u.email || '').toLowerCase() === emailLower)
        if (!target) {
          target = {
            id: `usr-${Date.now().toString(36)}`,
            name: displayName,
            email: emailLower,
            phone: '',
            avatar: avatarUrl,
            provider: 'google',
            role: 'Member',
            status: 'active',
            createdAt: new Date().toISOString(),
          }
          const next = [target, ...list]
          setUsers(next)
          await saveSettingValue(STORE_KEYS.USERS, next).catch(() => {})
        }
        handleLoginSuccess(target)
        window.history.replaceState({}, '', window.location.pathname + window.location.search)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [handleLoginSuccess])

  const handleSaveVouchers = async (next) => {
    setVouchers(next)
    try {
      await saveSettingValue(STORE_KEYS.VOUCHERS, next)
      showToast('บันทึกโค้ดส่วนลดขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`บันทึกโค้ดไม่สำเร็จ: ${err.message}`)
    }
  }

  const handleSaveSettings = async (next) => {
    setStoreSettings(next)
    try {
      await saveSettingValue(STORE_KEYS.SETTINGS, next)
      showToast('บันทึกการตั้งค่าร้านค้าขึ้น Supabase แล้ว')
    } catch (err) {
      showToast(`บันทึกตั้งค่าไม่สำเร็จ: ${err.message}`)
    }
  }

  // ===== Storefront Helpers =====
  const handleClaimPromo = (code, msg) => {
    setVouchers((prev) =>
      prev.map((v) => (v.code === code ? { ...v, claimed: true } : v)),
    )
    showToast(msg || `เก็บโค้ด ${code} เรียบร้อยแล้ว`)
  }

  const toggleWish = (id) => {
    setWishlist((prev) => {
      const exists = prev.includes(id)
      showToast(exists ? 'นำออกจากรายการที่ถูกใจแล้ว' : 'บันทึกไว้ในรายการที่ถูกใจแล้ว')
      return exists ? prev.filter((x) => x !== id) : [...prev, id]
    })
  }

  const addToCart = (id, size = 'Freesize', unitPrice = null) => {
    const prod = products.find((p) => p.id === id)
    if (!prod) return
    const price = unitPrice || prod.price
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.id === id && c.size === size)
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 }
        return next
      }
      return [...prev, { id, size, price, qty: 1 }]
    })
    showToast('เพิ่มสินค้าลงในถุงช้อปปิ้งแล้ว')
  }

  const updateCartQty = (idx, delta) => {
    setCart((prev) => {
      const next = [...prev]
      const nextQty = next[idx].qty + delta
      if (nextQty <= 0) next.splice(idx, 1)
      else next[idx] = { ...next[idx], qty: nextQty }
      return next
    })
  }

  const cartCount = cart.reduce((s, c) => s + c.qty, 0)
  const cartSubtotal = cart.reduce((s, c) => s + c.price * c.qty, 0)
  const claimedDiscount = vouchers.find((v) => v.claimed && cartSubtotal >= (v.minSpend || 0))?.discount || 0
  const cartTotal = Math.max(0, cartSubtotal - claimedDiscount)

  const handleOpenProfile = () => {
    if (!currentUser) {
      setAuthOpen(true)
      return
    }
    setProfileName(currentUser.name || '')
    setProfilePhone(currentUser.phone || '')
    setAccountOpen(true)
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!currentUser?.id || !profileName.trim()) return
    setSavingProfile(true)
    try {
      const updatedUser = {
        ...currentUser,
        name: profileName.trim(),
        phone: profilePhone.trim(),
      }
      const nextUsers = users.map((u) =>
        u.id === currentUser.id ? { ...u, name: updatedUser.name, phone: updatedUser.phone } : u
      )
      setUsers(nextUsers)
      await saveSettingValue(STORE_KEYS.USERS, nextUsers)
      setCurrentUser(updatedUser)
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedUser))
      } catch {
        // ignore
      }
      setAccountOpen(false)
      showToast('บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว')
    } catch (err) {
      showToast(`บันทึกไม่สำเร็จ: ${err.message}`)
    } finally {
      setSavingProfile(false)
    }
  }

  const myOrders = currentUser
    ? orders.filter((o) => {
        const uEmail = String(currentUser.email || '').toLowerCase()
        const uPhone = String(currentUser.phone || '').replace(/[\s-]/g, '')
        if (uEmail && String(o.customerEmail || '').toLowerCase() === uEmail) return true
        if (uPhone && String(o.customerPhone || '').replace(/[\s-]/g, '') === uPhone) return true
        return o.customerName === currentUser.name
      })
    : []

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return
    const newOrder = {
      id: `WG-${Date.now().toString().slice(-6)}`,
      customerName: currentUser?.name || 'ลูกค้าหน้าเว็บ',
      customerEmail: currentUser?.email || '',
      customerPhone: currentUser?.phone || '',
      items: cart,
      total: cartTotal,
      status: 'pending',
      tracking: '',
      createdAt: new Date().toISOString(),
    }
    await handleSaveOrders([newOrder, ...orders])
    setCart([])
    setCartOpen(false)
    showToast(`สร้างคำสั่งซื้อ #${newOrder.id} เรียบร้อยแล้ว`)
  }

  const handleOpenProduct = useCallback((prod) => {
    setActiveProduct(prod)
    if (prod?.id && typeof window !== 'undefined') {
      const targetHash = `#product/${encodeURIComponent(prod.id)}`
      if (window.location.hash !== targetHash) {
        window.history.pushState({ productId: prod.id }, '', targetHash)
      }
    }
  }, [])

  const handleCloseProduct = useCallback(() => {
    setActiveProduct(null)
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#product/')) {
      window.history.pushState({}, '', window.location.pathname + window.location.search)
    }
  }, [])

  // Sync URL hash (#product/<id> or #admin) on initial load & browser Back/Forward
  useEffect(() => {
    const syncFromHash = () => {
      const h = window.location.hash || ''
      if (h.toLowerCase() === '#admin') {
        setViewMode('admin')
        return
      }
      if (h.startsWith('#product/')) {
        const pid = decodeURIComponent(h.slice('#product/'.length))
        const found = products.find((p) => String(p.id) === pid || String(p.sku) === pid)
        if (found) {
          setViewMode('store')
          setActiveProduct(found)
        }
      } else {
        setActiveProduct(null)
      }
    }
    syncFromHash()
    window.addEventListener('hashchange', syncFromHash)
    window.addEventListener('popstate', syncFromHash)
    return () => {
      window.removeEventListener('hashchange', syncFromHash)
      window.removeEventListener('popstate', syncFromHash)
    }
  }, [products])

  // ===== RENDER ADMIN MODE =====
  if (viewMode === 'admin') {
    return (
      <>
        <AdminLayout
          products={products}
          orders={orders}
          users={users}
          vouchers={vouchers}
          storeSettings={storeSettings}
          loading={loading}
          onSyncAll={() => syncAllFromSupabase(true)}
          onAddProduct={handleAddProduct}
          onEditProduct={handleEditProduct}
          onUpdateProductField={handleUpdateProductField}
          onDeleteProduct={handleDeleteProduct}
          onBulkTransformProducts={handleBulkTransformProducts}
          onSaveOrders={handleSaveOrders}
          onSaveUsers={handleSaveUsers}
          onSaveVouchers={handleSaveVouchers}
          onSaveSettings={handleSaveSettings}
          onOpenStorefront={() => setViewMode('store')}
        />
        {toast && (
          <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-sm border border-champagne/50 bg-primary px-5 py-2.5 text-xs font-medium text-on-primary shadow-xl">
            {toast}
          </div>
        )}
      </>
    )
  }

  // ===== RENDER STOREFRONT / PRODUCT DETAIL PAGE MODE =====
  return (
    <>
      {activeProduct ? (
        <ProductDetailPage
          product={activeProduct}
          allProducts={products}
          storeSettings={storeSettings}
          wishlist={wishlist}
          cartCount={cartCount}
          onBack={handleCloseProduct}
          onSelectProduct={handleOpenProduct}
          onAddToCart={addToCart}
          onToggleWish={toggleWish}
          onOpenCart={() => setCartOpen(true)}
          onOpenWish={() => setWishOpen(true)}
          currentUser={currentUser}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenProfile={handleOpenProfile}
          onOpenOrders={() => setOrdersModalOpen(true)}
          onOpenAdmin={() => setViewMode('admin')}
          onLogout={handleLogout}
          onNotify={showToast}
        />
      ) : (
        <StorefrontView
          products={products}
          loading={loading}
          storeSettings={storeSettings}
          wishlist={wishlist}
          cart={cart}
          onToggleWish={toggleWish}
          onAddToCart={addToCart}
          onUpdateCartQty={updateCartQty}
          onOpenProduct={handleOpenProduct}
          onOpenCart={() => setCartOpen(true)}
          onOpenWish={() => setWishOpen(true)}
          onOpenChat={() => setChatOpen(true)}
          currentUser={currentUser}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenProfile={handleOpenProfile}
          onOpenOrders={() => setOrdersModalOpen(true)}
          onOpenAdmin={() => setViewMode('admin')}
          onLogout={handleLogout}
          onSyncAll={() => syncAllFromSupabase(true)}
          onClaimPromo={handleClaimPromo}
        />
      )}

      {/* Auth Modal (เข้าสู่ระบบ / สมัครสมาชิกด้วย Email, เบอร์โทร, Google) */}
      <AuthModal
        open={authOpen}
        users={users}
        onClose={() => setAuthOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        onRegisterUser={handleRegisterUser}
        onOpenAdminDirect={() => setViewMode('admin')}
      />

      {/* Member Account Modal */}
      {accountOpen && currentUser && (
        <div
          onClick={() => setAccountOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C160E]/65 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-[#D4AF6A]/45 bg-[#FFFDF9] text-[#1E1B18] shadow-2xl"
          >
            <div className="relative bg-gradient-to-r from-[#1E1B18] via-[#2B2318] to-[#1E1B18] px-6 py-5 text-[#F7E7B4]">
              <button
                type="button"
                onClick={() => setAccountOpen(false)}
                className="absolute right-4 top-4 cursor-pointer rounded-full p-1 text-[#F7E7B4]/75 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-3">
                {currentUser.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    className="h-12 w-12 rounded-full border-2 border-[#D4AF6A] object-cover"
                  />
                ) : (
                  <div className="metallic-gold-foil flex h-12 w-12 items-center justify-center rounded-full text-base font-bold text-[#231600]">
                    {(currentUser.name || 'M').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate text-base font-bold text-white">{currentUser.name}</div>
                  <span className="mt-0.5 inline-block rounded-full border border-[#D4AF6A]/60 bg-[#D4AF6A]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#F7E7B4]">
                    {currentUser.role || 'Member'}
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3 p-5 text-xs">
              <div>
                <label className="mb-1 flex items-center gap-1.5 font-semibold text-[#5C5347]">
                  <User className="h-3.5 w-3.5 text-[#B68D40]" />
                  ชื่อ-นามสกุล / ชื่อเล่น
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-2 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 font-semibold text-[#5C5347]">
                  <Phone className="h-3.5 w-3.5 text-[#B68D40]" />
                  เบอร์โทรศัพท์
                </label>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="0812345678"
                  className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-2 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                />
              </div>

              {currentUser.email && (
                <div className="flex items-center gap-2 rounded-xl border border-[#EAE2D0] bg-[#FAF7F0] px-3 py-2 text-[#5C5347]">
                  <Mail className="h-3.5 w-3.5 text-[#B68D40]" />
                  <span>อีเมล:</span>
                  <span className="ml-auto truncate font-mono text-[11px] font-semibold text-[#1E1B18]">
                    {currentUser.email}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="metallic-gold-foil flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-[#231600] shadow-xs disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {savingProfile ? 'กำลังบันทึก...' : 'บันทึกโปรไฟล์'}
              </button>

              {(currentUser.role || '').toLowerCase() === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false)
                    setViewMode('admin')
                  }}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#D4AF6A] bg-[#FAF4E4] py-2.5 text-xs font-bold text-[#7A591C]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  เข้าสู่หน้าหลังบ้าน (Admin)
                </button>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-bold text-red-700 transition hover:bg-red-100"
              >
                <LogOut className="h-4 w-4" />
                ออกจากระบบ
              </button>
            </form>
          </div>
        </div>
      )}

      {/* My Orders Modal */}
      {ordersModalOpen && currentUser && (
        <div
          onClick={() => setOrdersModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C160E]/65 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#D4AF6A]/45 bg-[#FFFDF9] text-[#1E1B18] shadow-2xl"
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-[#1E1B18] via-[#2B2318] to-[#1E1B18] px-5 py-4 text-[#F7E7B4]">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-[#D4AF6A]" />
                <h3 className="text-sm font-bold text-white">คำสั่งซื้อของฉัน ({myOrders.length})</h3>
              </div>
              <button
                type="button"
                onClick={() => setOrdersModalOpen(false)}
                className="cursor-pointer rounded-full p-1 text-[#F7E7B4]/75 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
              {myOrders.length === 0 ? (
                <div className="py-10 text-center text-[#7D766F]">
                  ยังไม่มีประวัติคำสั่งซื้อในบัญชีนี้
                </div>
              ) : (
                myOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-2xl border border-[#EAE2D0] bg-[#FAF7F0] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[#1E1B18]">#{ord.id}</span>
                      <span className="rounded-full bg-[#FDF6E3] px-2.5 py-0.5 text-[10px] font-bold text-[#8A652A]">
                        {ord.status || 'pending'}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[#5C5347]">
                      <span>{ord.items?.length || 0} รายการ</span>
                      <span className="font-mono text-sm font-bold text-[#1E1B18]">
                        {formatTHB(ord.total)}
                      </span>
                    </div>
                    {ord.tracking && (
                      <div className="mt-1.5 font-mono text-[11px] text-[#7A591C]">
                        เลขพัสดุ: {ord.tracking}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      {cartOpen && (
        <div onClick={() => setCartOpen(false)} className="fixed inset-0 z-50 flex justify-end bg-primary/60 backdrop-blur-xs">
          <div onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-md flex-col bg-surface-container-lowest shadow-2xl">
            <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
              <h2 className="font-headline text-base font-semibold">ถุงช้อปปิ้ง ({cartCount})</h2>
              <button type="button" onClick={() => setCartOpen(false)} className="cursor-pointer rounded-full border border-outline-variant p-1.5">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <p className="py-10 text-center text-sm text-on-surface-variant">ยังไม่มีสินค้าในถุงช้อปปิ้ง</p>
              ) : (
                cart.map((item, idx) => {
                  const p = products.find((x) => x.id === item.id)
                  if (!p) return null
                  return (
                    <div key={`${item.id}-${item.size}`} className="flex gap-3 border-b border-outline-variant pb-4">
                      <img src={p.image} alt={p.name} className="h-24 w-20 shrink-0 rounded-sm border border-outline-variant object-cover" />
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <h4 className="line-clamp-2 text-sm font-medium text-on-surface">{p.name}</h4>
                          <span className="text-xs text-on-surface-variant">ตัวเลือก: {item.size}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-sm font-semibold">{formatTHB(item.price * item.qty)}</span>
                          <div className="flex items-center rounded-sm border border-outline-variant">
                            <button type="button" onClick={() => updateCartQty(idx, -1)} className="cursor-pointer px-2 py-0.5">-</button>
                            <span className="px-2.5 font-mono text-xs">{item.qty}</span>
                            <button type="button" onClick={() => updateCartQty(idx, 1)} className="cursor-pointer px-2 py-0.5">+</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
            {cart.length > 0 && (
              <div className="space-y-3 border-t border-outline-variant p-5">
                <div className="flex justify-between text-base font-semibold text-on-surface">
                  <span>ยอดสุทธิ</span>
                  <span className="font-mono">{formatTHB(cartTotal)}</span>
                </div>
                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  className="metallic-gold-foil glitter-shimmer w-full cursor-pointer rounded-sm py-3 text-sm font-semibold"
                >
                  ดำเนินการสั่งซื้อ
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Wishlist Drawer */}
      {wishOpen && (
        <div onClick={() => setWishOpen(false)} className="fixed inset-0 z-50 flex justify-end bg-primary/60 backdrop-blur-xs">
          <div onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-md flex-col bg-surface-container-lowest shadow-2xl">
            <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
              <h2 className="font-headline text-base font-semibold">รายการที่ถูกใจ ({wishlist.length})</h2>
              <button type="button" onClick={() => setWishOpen(false)} className="cursor-pointer rounded-full border border-outline-variant p-1.5">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {wishlist.length === 0 ? (
                <p className="py-10 text-center text-sm text-on-surface-variant">ยังไม่มีรายการที่ถูกใจ</p>
              ) : (
                wishlist.map((id) => {
                  const p = products.find((x) => x.id === id)
                  if (!p) return null
                  return (
                    <div key={id} className="flex gap-3 border-b border-outline-variant pb-4">
                      <img src={p.image} alt={p.name} className="h-24 w-20 shrink-0 rounded-sm border border-outline-variant object-cover" />
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <h4 className="line-clamp-2 text-sm font-medium">{p.name}</h4>
                          <span className="font-mono text-sm font-semibold">{formatTHB(p.price)}</span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => addToCart(p.id, p.sizes?.[0] || 'Freesize', p.price)}
                            className="cursor-pointer rounded-sm bg-primary px-3 py-1.5 text-xs font-medium text-on-primary"
                          >
                            เพิ่มลงถุง
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWish(p.id)}
                            className="cursor-pointer rounded-sm border border-outline-variant px-3 py-1.5 text-xs text-on-surface-variant"
                          >
                            ลบ
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Chat */}
      <button
        type="button"
        onClick={() => setChatOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-40 inline-flex cursor-pointer items-center gap-2 rounded-full border border-champagne/60 bg-primary px-4 py-2.5 text-xs font-semibold text-on-primary shadow-xl hover:bg-primary-container"
      >
        <MessageCircle className="h-4 w-4 text-gold-foil" />
        แชทกับสไตลิสต์
      </button>

      {chatOpen && (
        <div className="fixed bottom-16 right-5 z-40 flex w-80 flex-col overflow-hidden rounded-sm border border-outline-variant bg-surface-container-lowest shadow-2xl">
          <div className="flex items-center justify-between bg-primary px-4 py-3 text-on-primary">
            <span className="font-display text-sm">{storeSettings.storeName}</span>
            <button type="button" onClick={() => setChatOpen(false)} className="cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex h-56 flex-col gap-2 overflow-y-auto p-3 text-xs">
            {chatMessages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-sm p-2.5 ${
                  m.from === 'me'
                    ? 'self-end bg-primary text-on-primary'
                    : 'self-start bg-surface-container-low text-on-surface'
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!chatInput.trim()) return
              setChatMessages((prev) => [...prev, { from: 'me', text: chatInput.trim() }])
              setChatInput('')
            }}
            className="flex gap-1.5 border-t border-outline-variant p-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="พิมพ์ข้อความ..."
              className="flex-1 rounded-sm border border-outline-variant bg-surface-container-low px-2.5 py-1.5 text-xs outline-none focus:border-primary"
            />
            <button type="submit" className="cursor-pointer rounded-sm bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary">
              ส่ง
            </button>
          </form>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-champagne/60 bg-primary px-5 py-2.5 text-xs font-medium text-gold-foil shadow-xl">
          {toast}
        </div>
      )}
    </>
  )
}
