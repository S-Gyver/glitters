import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, MessageCircle, X } from 'lucide-react'
import {
  DEFAULT_HOMEPAGE_CONFIG,
  DEFAULT_STORE_SETTINGS,
  STORE_KEYS,
  fetchRawCloudProducts,
  fetchSettingUpdatedAt,
  fetchSettingValue,
  formatTHB,
  mergeHomepageConfig,
  normalizeProduct,
  saveRawCloudProducts,
  saveSettingValue,
  supabase,
} from './lib/supabaseStore'
import AuthModal from './components/AuthModal'
import CheckoutPage from './components/CheckoutPage'
import ProfilePage from './components/ProfilePage'
import ProductDetailPage from './components/ProductDetailPage'
import StorefrontView from './components/StorefrontView'
import AdminLayout from './components/admin/AdminLayout'

const AUTH_STORAGE_KEY = 'wg_current_user_v1'

const INITIAL_VOUCHERS = [
  { id: 'v1', code: 'GLITTER200', title: 'ส่วนลด ฿200', desc: 'เมื่อช้อปครบ ฿1,500 ขึ้นไป', discount: 200, minSpend: 1500, claimed: false },
  { id: 'v2', code: 'VIPFREE', title: 'ส่งฟรี EMS ทั่วไทย', desc: 'ไม่มีขั้นต่ำสำหรับสมาชิก VIP', discount: 60, minSpend: 0, claimed: true },
]

const PROFILE_TABS = new Set([
  'profile',
  'banks',
  'addresses',
  'security',
  'privacy',
  'notifications',
  'orders',
  'wishlist',
])

const ADMIN_TABS = new Set([
  'dashboard',
  'homepage',
  'products',
  'labels',
  'shopee',
  'orders',
  'users',
  'vouchers',
  'settings',
])

function parseAdminTabFromHash(hash) {
  const h = String(hash || '').toLowerCase()
  if (h === '#admin') return 'dashboard'
  if (h.startsWith('#admin/')) {
    const t = h.slice('#admin/'.length)
    return ADMIN_TABS.has(t) ? t : 'dashboard'
  }
  return null
}

function parseProfileTabFromHash(hash) {
  const h = String(hash || '').toLowerCase()
  if (h === '#profile') return 'profile'
  if (h.startsWith('#profile/')) {
    const t = h.slice('#profile/'.length)
    return PROFILE_TABS.has(t) ? t : 'profile'
  }
  return null
}

export default function App() {
  // เปิดมาเข้าหน้าร้านขายสินค้าเป็นหน้าแรก (รองรับ #admin, #profile/<tab> หรือ ?admin=1)
  const [viewMode, setViewMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const h = window.location.hash.toLowerCase()
      const q = new URLSearchParams(window.location.search)
      if (parseAdminTabFromHash(h) || q.get('admin') === '1') return 'admin'
      if (parseProfileTabFromHash(h)) return 'profile'
    }
    return 'store'
  }) // 'store' | 'admin' | 'profile'

  const [adminInitialTab, setAdminInitialTab] = useState(() => {
    if (typeof window !== 'undefined') {
      return parseAdminTabFromHash(window.location.hash) || 'dashboard'
    }
    return 'dashboard'
  })

  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [users, setUsers] = useState([])
  const [vouchers, setVouchers] = useState(INITIAL_VOUCHERS)
  const [storeSettings, setStoreSettings] = useState(DEFAULT_STORE_SETTINGS)
  const [homepageConfig, setHomepageConfig] = useState(DEFAULT_HOMEPAGE_CONFIG)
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
  const [profileInitialTab, setProfileInitialTab] = useState(() => {
    if (typeof window !== 'undefined') {
      return parseProfileTabFromHash(window.location.hash) || 'profile'
    }
    return 'profile'
  })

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
  const [newOrderAlert, setNewOrderAlert] = useState(null) // { order, extraCount }
  const knownOrderIdsRef = useRef(new Set())
  const lastOrdersUpdatedAtRef = useRef(null)

  const playNewOrderChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      const now = ctx.currentTime
      ;[880, 1174.66].forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + i * 0.12)
        gain.gain.setValueAtTime(0.001, now + i * 0.12)
        gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.12 + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.35)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + i * 0.12)
        osc.stop(now + i * 0.12 + 0.38)
      })
    } catch {
      // ignore autoplay restriction
    }
  }, [])

  const showToast = useCallback((msg) => {
    setToast(msg)
    clearTimeout(window.__wgToastTimer)
    window.__wgToastTimer = setTimeout(() => setToast(''), 2500)
  }, [])

  const syncAllFromSupabase = useCallback(
    async (notify = false) => {
      setLoading(true)
      try {
        const [prodRes, ordRes, usrRes, vouRes, cfgRes, homeRes] = await Promise.allSettled([
          fetchRawCloudProducts(),
          fetchSettingValue(STORE_KEYS.ORDERS, []),
          fetchSettingValue(STORE_KEYS.USERS, []),
          fetchSettingValue(STORE_KEYS.VOUCHERS, null),
          fetchSettingValue(STORE_KEYS.SETTINGS, null),
          fetchSettingValue(STORE_KEYS.HOMEPAGE, null),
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
        if (homeRes.status === 'fulfilled' && homeRes.value && typeof homeRes.value === 'object') {
          setHomepageConfig(mergeHomepageConfig(homeRes.value))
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
      username: userObj.username || '',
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
    const isAdminLogin =
      (safeUser.role || '').toLowerCase() === 'admin' ||
      (safeUser.username || '').toLowerCase() === 'admin' ||
      (safeUser.name || '').toLowerCase() === 'admin'
    if (isAdminLogin) {
      setAdminInitialTab('dashboard')
      setActiveProduct(null)
      setViewMode('admin')
      if (typeof window !== 'undefined') {
        window.history.pushState({ view: 'admin', tab: 'dashboard' }, '', '#admin')
      }
      showToast('เข้าสู่ระบบหลังบ้าน Admin เรียบร้อยแล้ว')
    } else {
      showToast(`ยินดีต้อนรับคุณ ${safeUser.name}`)
    }
  }, [showToast])

  const handleLogout = useCallback(() => {
    setCurrentUser(null)
    setViewMode((prev) => (prev === 'profile' || prev === 'admin' ? 'store' : prev))
    if (
      typeof window !== 'undefined' &&
      (window.location.hash.toLowerCase().startsWith('#profile') ||
        window.location.hash.toLowerCase().startsWith('#admin'))
    ) {
      window.history.replaceState({}, '', window.location.pathname + window.location.search)
    }
    supabase.auth.signOut().catch(() => {})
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

  // รับ Callback & ซิงค์ Session หลังเข้าสู่ระบบด้วย Google (Gmail) ผ่าน Supabase SDK (รองรับทั้ง PKCE ?code= และ Implicit #access_token=)
  useEffect(() => {
    if (typeof window === 'undefined') return

    // แจ้งเตือนหาก OAuth ส่ง error กลับมาใน URL
    const searchParams = new URLSearchParams(window.location.search)
    const hashParams = new URLSearchParams((window.location.hash || '').replace(/^#/, ''))
    const oauthErr = searchParams.get('error_description') || hashParams.get('error_description')
    if (oauthErr) {
      showToast(`เข้าสู่ระบบ Google ไม่สำเร็จ: ${oauthErr}`)
      window.history.replaceState({}, '', window.location.pathname)
    }

    let active = true
    const syncGoogleUser = async (authUser, announce = false) => {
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
      } else if (!target.avatar && avatarUrl) {
        target = { ...target, avatar: avatarUrl }
        const next = list.map((u) => (u.id === target.id ? target : u))
        setUsers(next)
        await saveSettingValue(STORE_KEYS.USERS, next).catch(() => {})
      }

      if (!active) return
      const safeUser = {
        id: target.id,
        name: target.name,
        email: target.email || '',
        phone: target.phone || '',
        avatar: target.avatar || avatarUrl || '',
        role: target.role || 'Member',
        provider: target.provider || 'google',
      }
      setCurrentUser(safeUser)
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(safeUser))
      } catch {
        // ignore
      }
      if (announce) {
        showToast(`ยินดีต้อนรับคุณ ${safeUser.name}`)
      }
      if (
        window.location.hash.includes('access_token=') ||
        window.location.search.includes('code=')
      ) {
        window.history.replaceState({}, '', window.location.pathname)
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.user) {
        syncGoogleUser(data.session.user, false)
      }
    })

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
        syncGoogleUser(session.user, event === 'SIGNED_IN')
      }
    })

    return () => {
      active = false
      sub?.subscription?.unsubscribe?.()
    }
  }, [showToast])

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

  const handleSaveHomepage = async (next) => {
    const merged = mergeHomepageConfig(next)
    setHomepageConfig(merged)
    try {
      await saveSettingValue(STORE_KEYS.HOMEPAGE, merged)
      showToast('บันทึกหน้าหลักขึ้น Supabase แล้ว — หน้าร้านอัปเดตทันที!')
    } catch (err) {
      showToast(`บันทึกหน้าหลักไม่สำเร็จ: ${err.message}`)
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

  const handleOpenProfile = (tab = 'profile') => {
    if (!currentUser) {
      setAuthOpen(true)
      return
    }
    const safeTab = PROFILE_TABS.has(tab) ? tab : 'profile'
    setProfileInitialTab(safeTab)
    setViewMode('profile')
    if (typeof window !== 'undefined') {
      const targetHash = safeTab === 'profile' ? '#profile' : `#profile/${safeTab}`
      if (window.location.hash !== targetHash) {
        window.history.pushState({ profileTab: safeTab }, '', targetHash)
      }
    }
  }

  const handleProfileTabChange = (tab) => {
    const safeTab = PROFILE_TABS.has(tab) ? tab : 'profile'
    setProfileInitialTab(safeTab)
    if (typeof window !== 'undefined') {
      const targetHash = safeTab === 'profile' ? '#profile' : `#profile/${safeTab}`
      if (window.location.hash !== targetHash) {
        window.history.replaceState({ profileTab: safeTab }, '', targetHash)
      }
    }
  }

  const handleBackToStore = () => {
    setViewMode('store')
    setActiveProduct(null)
    if (typeof window !== 'undefined' && window.location.hash) {
      window.history.pushState({}, '', window.location.pathname + window.location.search)
    }
  }

  const handleSaveProfilePatch = async (patch) => {
    if (!currentUser?.id) return
    try {
      const nextUsers = users.map((u) => (u.id === currentUser.id ? { ...u, ...patch } : u))
      setUsers(nextUsers)
      await saveSettingValue(STORE_KEYS.USERS, nextUsers)

      const updatedUser = {
        ...currentUser,
        ...(patch.username !== undefined ? { username: patch.username } : {}),
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.email !== undefined ? { email: patch.email } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
        ...(patch.gender !== undefined ? { gender: patch.gender } : {}),
        ...(patch.birthDate !== undefined ? { birthDate: patch.birthDate } : {}),
        ...(patch.address !== undefined ? { address: patch.address } : {}),
        ...(patch.avatar !== undefined ? { avatar: patch.avatar } : {}),
      }
      setCurrentUser(updatedUser)
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedUser))
      } catch {
        // ignore
      }
      showToast('บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว')
    } catch (err) {
      showToast(`บันทึกไม่สำเร็จ: ${err.message}`)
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

  const handleOpenCheckout = () => {
    setCartOpen(false)
    setViewMode('checkout')
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleSubmitCheckoutOrder = async (payload) => {
    const newOrder = {
      id: `WG-${Date.now().toString().slice(-6)}`,
      customerName: payload.customerName || currentUser?.name || 'ลูกค้าหน้าเว็บ',
      customerEmail: payload.customerEmail || currentUser?.email || '',
      customerPhone: payload.customerPhone || currentUser?.phone || '',
      shippingAddress: payload.shippingAddress || '',
      shippingMethod: payload.shippingMethod || 'Standard Delivery',
      shippingFee: Number(payload.shippingFee) || 0,
      voucherCode: payload.voucherCode || '',
      discount: Number(payload.discount) || 0,
      note: payload.note || '',
      paymentMethod: payload.paymentMethod || 'promptpay',
      slipImage: payload.slipImage || '',
      subtotal: Number(payload.subtotal) || 0,
      total: Number(payload.total) || 0,
      items: payload.items || cart,
      status: 'pending',
      tracking: '',
      createdAt: new Date().toISOString(),
    }
    await handleSaveOrders([newOrder, ...orders])
    setCart([])
    setCartOpen(false)
    showToast(`สั่งซื้อสำเร็จ! หมายเลขคำสั่งซื้อ #${newOrder.id}`)
    if (currentUser) {
      handleOpenProfile('orders')
    } else {
      handleBackToStore()
    }
  }

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return
    handleOpenCheckout()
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

  const isAdminUser = Boolean(
    currentUser &&
      ((currentUser.role || '').toLowerCase() === 'admin' ||
        (currentUser.username || '').toLowerCase() === 'admin' ||
        (currentUser.name || '').toLowerCase() === 'admin'),
  )

  const handleOpenAdmin = useCallback(
    (tab = 'dashboard') => {
      if (!isAdminUser) {
        setAuthOpen(true)
        showToast('กรุณาเข้าสู่ระบบด้วยบัญชี admin ก่อนเข้าหลังบ้าน')
        return
      }
      const validTab = ADMIN_TABS.has(tab) ? tab : 'dashboard'
      setAdminInitialTab(validTab)
      setActiveProduct(null)
      setViewMode('admin')
      if (typeof window !== 'undefined') {
        const targetHash = validTab === 'dashboard' ? '#admin' : `#admin/${validTab}`
        if (window.location.hash !== targetHash) {
          window.history.pushState({ view: 'admin', tab: validTab }, '', targetHash)
        }
      }
    },
    [isAdminUser, showToast],
  )

  const handleAdminTabChange = useCallback((nextTab) => {
    const validTab = ADMIN_TABS.has(nextTab) ? nextTab : 'dashboard'
    setAdminInitialTab(validTab)
    if (typeof window !== 'undefined') {
      const targetHash = validTab === 'dashboard' ? '#admin' : `#admin/${validTab}`
      if (window.location.hash !== targetHash) {
        window.history.replaceState({ view: 'admin', tab: validTab }, '', targetHash)
      }
    }
  }, [])

  // Sync URL hash (#product/<id>, #profile/<tab>, or #admin/<tab>) on initial load & browser Back/Forward
  useEffect(() => {
    const syncFromHash = () => {
      const h = window.location.hash || ''
      const aTab = parseAdminTabFromHash(h)
      if (aTab) {
        if (isAdminUser) {
          setAdminInitialTab(aTab)
          setViewMode('admin')
        } else {
          setViewMode('store')
          setAuthOpen(true)
        }
        return
      }
      const pTab = parseProfileTabFromHash(h)
      if (pTab) {
        setProfileInitialTab(pTab)
        setViewMode('profile')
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
        if (!h) setViewMode('store')
      }
    }
    syncFromHash()
    window.addEventListener('hashchange', syncFromHash)
    window.addEventListener('popstate', syncFromHash)
    return () => {
      window.removeEventListener('hashchange', syncFromHash)
      window.removeEventListener('popstate', syncFromHash)
    }
  }, [products, isAdminUser])

  // ซิงค์รายการ ID ออเดอร์ที่รู้จักอยู่แล้ว (เพื่อตรวจจับเฉพาะออเดอร์ใหม่จริงๆ)
  useEffect(() => {
    if (!Array.isArray(orders)) return
    orders.forEach((o) => {
      if (o?.id) knownOrderIdsRef.current.add(String(o.id))
    })
  }, [orders])

  // ระบบแจ้งเตือนออเดอร์ใหม่หน้า Admin แบบประหยัด Egress สูงสุด:
  // 1) ใช้ Supabase Realtime WebSocket (0 polling)
  // 2) Fallback เช็กเฉพาะ updated_at (~55 ไบต์) ทุก 30 วิ เฉพาะตอนเปิดแท็บอยู่ และจะโหลดข้อมูลออเดอร์เต็มเมื่อ timestamp เปลี่ยนจริงเท่านั้น
  useEffect(() => {
    if (viewMode !== 'admin' || !isAdminUser) return
    let active = true

    const pullOrdersIfChanged = async (force = false) => {
      if (!active || document.hidden) return
      try {
        if (!force) {
          const ts = await fetchSettingUpdatedAt(STORE_KEYS.ORDERS)
          if (!active || !ts) return
          if (!lastOrdersUpdatedAtRef.current) {
            lastOrdersUpdatedAtRef.current = ts
            return
          }
          if (ts === lastOrdersUpdatedAtRef.current) return
          lastOrdersUpdatedAtRef.current = ts
        }

        const latest = await fetchSettingValue(STORE_KEYS.ORDERS, null)
        if (!active || !Array.isArray(latest)) return

        const newlyArrived = latest.filter(
          (o) => o?.id && !knownOrderIdsRef.current.has(String(o.id))
        )
        latest.forEach((o) => {
          if (o?.id) knownOrderIdsRef.current.add(String(o.id))
        })
        setOrders(latest)

        if (newlyArrived.length > 0) {
          playNewOrderChime()
          setNewOrderAlert({
            order: newlyArrived[0],
            extraCount: newlyArrived.length - 1,
          })
        }
      } catch {
        // silent fail
      }
    }

    fetchSettingUpdatedAt(STORE_KEYS.ORDERS)
      .then((ts) => {
        if (active && ts) lastOrdersUpdatedAtRef.current = ts
      })
      .catch(() => {})

    // 1) Supabase Realtime listener
    const channel = supabase
      .channel('wg-admin-orders-watch')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'system_settings',
          filter: `key=eq.${STORE_KEYS.ORDERS}`,
        },
        (payload) => {
          const nextTs = payload?.new?.updated_at
          if (nextTs && nextTs === lastOrdersUpdatedAtRef.current) return
          if (nextTs) lastOrdersUpdatedAtRef.current = nextTs
          pullOrdersIfChanged(true)
        }
      )
      .subscribe()

    // 2) Ultra-lightweight fallback (~55 bytes every 30s, only while tab is visible)
    const timer = setInterval(() => pullOrdersIfChanged(false), 30000)
    const onVisibility = () => {
      if (!document.hidden) pullOrdersIfChanged(false)
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      active = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      supabase.removeChannel(channel).catch?.(() => {})
    }
  }, [viewMode, isAdminUser, playNewOrderChime])

  // ===== RENDER ADMIN MODE =====
  if (viewMode === 'admin' && isAdminUser) {
    return (
      <>
        <AdminLayout
          products={products}
          orders={orders}
          users={users}
          vouchers={vouchers}
          storeSettings={storeSettings}
          homepageConfig={homepageConfig}
          loading={loading}
          currentUser={currentUser}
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
          onSaveHomepage={handleSaveHomepage}
          onOpenStorefront={handleBackToStore}
          onLogout={handleLogout}
          initialTab={adminInitialTab}
          onTabChange={handleAdminTabChange}
        />
        {newOrderAlert?.order && (
          <div className="fixed right-4 top-4 z-[60] w-full max-w-sm overflow-hidden rounded-2xl border border-[#D4AF6A] bg-[#1E1B18] p-4 text-[#F7F3EA] shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="metallic-gold-foil flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#231600]">
                <Bell className="h-5 w-5 animate-bounce" />
              </div>
              <div className="min-w-0 flex-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-[#F7E7B4]">
                    มีคำสั่งซื้อใหม่เข้า!
                    {newOrderAlert.extraCount > 0 ? ` (+${newOrderAlert.extraCount} ออเดอร์)` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setNewOrderAlert(null)}
                    className="cursor-pointer rounded-full p-0.5 text-[#B8AFA3] hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-1 font-mono text-[11px] text-[#D4AF6A]">
                  #{newOrderAlert.order.id} · {formatTHB(newOrderAlert.order.total)}
                </div>
                <div className="mt-0.5 truncate text-[#E5DEC9]">
                  ลูกค้า: {newOrderAlert.order.customerName || 'ลูกค้าหน้าเว็บ'} ({newOrderAlert.order.items?.length || 1} รายการ)
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewOrderAlert(null)
                      handleAdminTabChange('orders')
                    }}
                    className="metallic-gold-foil cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-extrabold text-[#231600]"
                  >
                    เปิดดูออเดอร์
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewOrderAlert(null)}
                    className="cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-[#D6CEC0] hover:bg-white/10"
                  >
                    ปิด
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {toast && (
          <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-sm border border-champagne/50 bg-primary px-5 py-2.5 text-xs font-medium text-on-primary shadow-xl">
            {toast}
          </div>
        )}
      </>
    )
  }

  // ===== RENDER PROFILE PAGE MODE =====
  if (viewMode === 'profile' && currentUser) {
    const fullRecord = users.find((u) => u.id === currentUser.id) || currentUser
    const wishedProducts = products.filter((p) => wishlist.includes(p.id))
    return (
      <>
        <ProfilePage
          currentUser={currentUser}
          fullUserRecord={fullRecord}
          initialTab={profileInitialTab}
          myOrders={myOrders}
          allProducts={products}
          wishedProducts={wishedProducts}
          onTabChange={handleProfileTabChange}
          onBackToStore={handleBackToStore}
          onOpenProduct={(prod) => {
            setViewMode('store')
            handleOpenProduct(prod)
          }}
          onSaveProfile={handleSaveProfilePatch}
          onConfirmOrderReceived={async (orderId) => {
            const nowIso = new Date().toISOString()
            const next = orders.map((o) =>
              o.id === orderId
                ? { ...o, status: 'completed', completedAt: o.completedAt || nowIso }
                : o
            )
            await handleSaveOrders(next)
            showToast(`ยืนยันรับสินค้า #${orderId} เรียบร้อยแล้ว ขอบคุณที่ใช้บริการค่ะ`)
          }}
          onOpenAdmin={handleOpenAdmin}
          onLogout={handleLogout}
        />
        {toast && (
          <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-sm border border-champagne/50 bg-primary px-5 py-2.5 text-xs font-medium text-on-primary shadow-xl">
            {toast}
          </div>
        )}
      </>
    )
  }

  // ===== RENDER CHECKOUT PAGE MODE =====
  if (viewMode === 'checkout') {
    const fullRecord = currentUser ? users.find((u) => u.id === currentUser.id) || currentUser : null
    return (
      <>
        <CheckoutPage
          cart={cart}
          products={products}
          vouchers={vouchers}
          storeSettings={storeSettings}
          currentUser={currentUser}
          fullUserRecord={fullRecord}
          onBack={() => setViewMode('store')}
          onSaveUserAddresses={(nextAddresses, defaultDetail) =>
            handleSaveProfilePatch({ addresses: nextAddresses, address: defaultDetail })
          }
          onSubmitOrder={handleSubmitCheckoutOrder}
          onNotify={showToast}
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
          onBuyNow={handleOpenCheckout}
          onToggleWish={toggleWish}
          onOpenCart={() => setCartOpen(true)}
          onOpenWish={() => setWishOpen(true)}
          currentUser={currentUser}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenProfile={() => handleOpenProfile('profile')}
          onOpenOrders={() => handleOpenProfile('orders')}
          onOpenAdmin={handleOpenAdmin}
          onLogout={handleLogout}
          onNotify={showToast}
        />
      ) : (
        <StorefrontView
          products={products}
          loading={loading}
          storeSettings={storeSettings}
          homepageConfig={homepageConfig}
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
          onOpenProfile={() => handleOpenProfile('profile')}
          onOpenOrders={() => handleOpenProfile('orders')}
          onOpenAdmin={handleOpenAdmin}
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
        className="fixed bottom-4 right-4 z-40 inline-flex cursor-pointer items-center gap-2 rounded-full border border-champagne/60 bg-primary px-3.5 py-2.5 text-xs font-semibold text-on-primary shadow-xl hover:bg-primary-container sm:bottom-5 sm:right-5 sm:px-4"
      >
        <MessageCircle className="h-4 w-4 text-gold-foil" />
        <span className="hidden xs:inline sm:inline">แชทกับสไตลิสต์</span>
      </button>

      {chatOpen && (
        <div className="fixed bottom-16 left-3 right-3 z-40 flex flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-2xl sm:left-auto sm:right-5 sm:w-80 sm:rounded-sm">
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
        <div className="fixed bottom-6 left-1/2 z-50 max-w-[92vw] -translate-x-1/2 rounded-full border border-champagne/60 bg-primary px-5 py-2.5 text-center text-xs font-medium text-gold-foil shadow-xl">
          {toast}
        </div>
      )}
    </>
  )
}
