import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Bell,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  CreditCard,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  Plus,
  Save,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  User,
} from 'lucide-react'
import { formatTHB } from '../lib/supabaseStore'
import { hashPassword } from './AuthModal'

const THAI_BANKS = [
  'ธนาคารกสิกรไทย (KBank)',
  'ธนาคารไทยพาณิชย์ (SCB)',
  'ธนาคารกรุงเทพ (BBL)',
  'ธนาคารกรุงไทย (KTB)',
  'ธนาคารกรุงศรีอยุธยา (BAY)',
  'ธนาคารทหารไทยธนชาต (ttb)',
  'ธนาคารออมสิน (GSB)',
  'พร้อมเพย์ (PromptPay)',
]

const DEFAULT_PRIVACY = {
  showNameInReviews: true,
  personalizedRecommendations: true,
  allowMarketingData: false,
}

const DEFAULT_NOTIFICATIONS = {
  orderUpdates: true,
  promotions: true,
  wishlistPriceDrop: true,
  emailDigest: false,
}

function maskEmail(email) {
  const s = String(email || '').trim()
  if (!s || !s.includes('@')) return ''
  const [local, domain] = s.split('@')
  if (local.length <= 2) return `${local[0] || ''}***@${domain}`
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(10, Math.max(4, local.length - 2)))}@${domain}`
}

function maskPhone(phone) {
  const digits = String(phone || '').replace(/\s+/g, '')
  if (!digits) return ''
  if (digits.length <= 2) return digits
  return `${'*'.repeat(Math.max(4, digits.length - 2))}${digits.slice(-2)}`
}

function maskBirthDate(isoDate) {
  const s = String(isoDate || '').trim()
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return ''
  return `**/**/${m[1]}`
}

function compressAvatarToWebP(file, maxSize = 220, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        const side = Math.min(img.width, img.height)
        const sx = Math.floor((img.width - side) / 2)
        const sy = Math.floor((img.height - side) / 2)
        const target = Math.min(side, maxSize)
        const canvas = document.createElement('canvas')
        canvas.width = target
        canvas.height = target
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('เบราว์เซอร์ไม่รองรับการประมวลผลรูปภาพ'))
        ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target)
        resolve(canvas.toDataURL('image/webp', quality))
      }
      img.onerror = () => reject(new Error('ไม่สามารถอ่านรูปภาพนี้ได้'))
      img.src = String(ev.target?.result || '')
    }
    reader.onerror = () => reject(new Error('เกิดข้อผิดพลาดในการอ่านไฟล์'))
    reader.readAsDataURL(file)
  })
}

function ToggleRow({ title, desc, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#EAE2D0] bg-[#FAF7F0] px-4 py-3.5 transition hover:border-[#D4AF6A]/70">
      <div>
        <div className="text-xs font-extrabold text-[#1E1B18]">{title}</div>
        {desc && <div className="mt-0.5 text-[11px] text-[#7D766F]">{desc}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition ${
          checked ? 'bg-[#1E1B18]' : 'bg-[#D6CEC0]'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 transform rounded-full transition ${
            checked ? 'translate-x-5.5 bg-[#F7E7B4]' : 'translate-x-1 bg-white'
          }`}
        />
      </button>
    </label>
  )
}

export default function ProfilePage({
  currentUser,
  fullUserRecord,
  initialTab = 'profile',
  myOrders = [],
  allProducts = [],
  wishedProducts = [],
  onTabChange,
  onBackToStore,
  onOpenProduct,
  onSaveProfile,
  onConfirmOrderReceived,
  onOpenAdmin,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState(initialTab)
  const [orderStatusTab, setOrderStatusTab] = useState('all')
  const [copiedTrackingId, setCopiedTrackingId] = useState('')
  const productById = useMemo(() => {
    const m = new Map()
    allProducts.forEach((p) => m.set(String(p.id), p))
    return m
  }, [allProducts])
  useEffect(() => {
    setActiveTab(initialTab)
  }, [initialTab])

  const selectTab = (tabId) => {
    setActiveTab(tabId)
    onTabChange?.(tabId)
  }
  // 'profile' | 'banks' | 'addresses' | 'security' | 'privacy' | 'notifications' | 'orders' | 'wishlist'
  const fileInputRef = useRef(null)

  // 1) ข้อมูลของฉัน (Profile)
  const defaultUsername =
    fullUserRecord?.username ||
    currentUser?.username ||
    (currentUser?.email ? currentUser.email.split('@')[0] : '') ||
    (currentUser?.phone ? `user${currentUser.phone.slice(-4)}` : 'member')
  const [displayName, setDisplayName] = useState(currentUser?.name || '')
  const [emailVal, setEmailVal] = useState(fullUserRecord?.email || currentUser?.email || '')
  const [editingEmail, setEditingEmail] = useState(false)
  const [phone, setPhone] = useState(fullUserRecord?.phone || currentUser?.phone || '')
  const [editingPhone, setEditingPhone] = useState(false)
  const [gender, setGender] = useState(fullUserRecord?.gender || currentUser?.gender || '')
  const [birthDate, setBirthDate] = useState(fullUserRecord?.birthDate || currentUser?.birthDate || '')
  const [editingBirth, setEditingBirth] = useState(false)
  const [avatar, setAvatar] = useState(currentUser?.avatar || '')
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)

  // 2) บัญชีธนาคาร & บัตร
  const [bankAccounts, setBankAccounts] = useState(() =>
    Array.isArray(fullUserRecord?.bankAccounts) ? fullUserRecord.bankAccounts : []
  )
  const [bankName, setBankName] = useState(THAI_BANKS[0])
  const [bankAccountNo, setBankAccountNo] = useState('')
  const [bankHolder, setBankHolder] = useState(currentUser?.name || '')
  const [showBankForm, setShowBankForm] = useState(false)

  const [cards, setCards] = useState(() =>
    Array.isArray(fullUserRecord?.cards) ? fullUserRecord.cards : []
  )
  const [cardBrand, setCardBrand] = useState('VISA')
  const [cardLast4, setCardLast4] = useState('')
  const [cardHolder, setCardHolder] = useState(currentUser?.name || '')
  const [cardExp, setCardExp] = useState('')
  const [showCardForm, setShowCardForm] = useState(false)

  // 3) ที่อยู่ (Addresses)
  const [addresses, setAddresses] = useState(() => {
    if (Array.isArray(fullUserRecord?.addresses) && fullUserRecord.addresses.length > 0) {
      return fullUserRecord.addresses
    }
    if (fullUserRecord?.address) {
      return [
        {
          id: 'addr-default',
          label: 'บ้าน',
          recipient: currentUser?.name || '',
          phone: currentUser?.phone || '',
          detail: fullUserRecord.address,
          isDefault: true,
        },
      ]
    }
    return []
  })
  const [showAddrForm, setShowAddrForm] = useState(false)
  const [addrLabel, setAddrLabel] = useState('บ้าน')
  const [addrRecipient, setAddrRecipient] = useState(currentUser?.name || '')
  const [addrPhone, setAddrPhone] = useState(currentUser?.phone || '')
  const [addrDetail, setAddrDetail] = useState('')

  // 4) เปลี่ยนรหัสผ่าน (Security)
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwMsg, setPwMsg] = useState(null)
  const [savingPw, setSavingPw] = useState(false)

  // 5) ความเป็นส่วนตัว (Privacy)
  const [privacy, setPrivacy] = useState(() => ({
    ...DEFAULT_PRIVACY,
    ...(fullUserRecord?.privacySettings || {}),
  }))

  // 6) การแจ้งเตือน (Notifications)
  const [notifications, setNotifications] = useState(() => ({
    ...DEFAULT_NOTIFICATIONS,
    ...(fullUserRecord?.notificationSettings || {}),
  }))

  const role = currentUser?.role || 'Member'
  const isAdmin = role.toLowerCase() === 'admin'
  const isVip = role.toLowerCase() === 'vip'
  const hasExistingPassword = Boolean(fullUserRecord?.passwordHash)

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setAvatarBusy(true)
    try {
      const webp = await compressAvatarToWebP(file)
      setAvatar(webp)
    } catch {
      // ignore
    } finally {
      setAvatarBusy(false)
    }
  }

  const handleSubmitProfile = async (e) => {
    e.preventDefault()
    if (!displayName.trim() || savingProfile) return
    setSavingProfile(true)
    try {
      await onSaveProfile?.({
        username: defaultUsername,
        name: displayName.trim(),
        email: emailVal.trim().toLowerCase(),
        phone: phone.trim(),
        gender,
        birthDate,
        avatar,
      })
      setEditingEmail(false)
      setEditingPhone(false)
      setEditingBirth(false)
    } finally {
      setSavingProfile(false)
    }
  }

  // Bank Accounts handlers
  const handleAddBank = async (e) => {
    e.preventDefault()
    if (!bankAccountNo.trim() || !bankHolder.trim()) return
    const newItem = {
      id: `bk-${Date.now().toString(36)}`,
      bankName,
      accountNo: bankAccountNo.trim(),
      holder: bankHolder.trim(),
      isDefault: bankAccounts.length === 0,
    }
    const next = [...bankAccounts, newItem]
    setBankAccounts(next)
    setBankAccountNo('')
    setShowBankForm(false)
    await onSaveProfile?.({ bankAccounts: next })
  }

  const handleSetDefaultBank = async (id) => {
    const next = bankAccounts.map((b) => ({ ...b, isDefault: b.id === id }))
    setBankAccounts(next)
    await onSaveProfile?.({ bankAccounts: next })
  }

  const handleRemoveBank = async (id) => {
    const next = bankAccounts.filter((b) => b.id !== id)
    if (next.length > 0 && !next.some((b) => b.isDefault)) next[0].isDefault = true
    setBankAccounts(next)
    await onSaveProfile?.({ bankAccounts: next })
  }

  // Cards handlers
  const handleAddCard = async (e) => {
    e.preventDefault()
    const cleanLast4 = cardLast4.replace(/\D/g, '').slice(-4)
    if (cleanLast4.length < 4 || !cardHolder.trim()) return
    const newCard = {
      id: `cd-${Date.now().toString(36)}`,
      brand: cardBrand,
      last4: cleanLast4,
      holder: cardHolder.trim(),
      exp: cardExp.trim() || '12/28',
      isDefault: cards.length === 0,
    }
    const next = [...cards, newCard]
    setCards(next)
    setCardLast4('')
    setCardExp('')
    setShowCardForm(false)
    await onSaveProfile?.({ cards: next })
  }

  const handleRemoveCard = async (id) => {
    const next = cards.filter((c) => c.id !== id)
    setCards(next)
    await onSaveProfile?.({ cards: next })
  }

  // Addresses handlers
  const handleAddAddress = async (e) => {
    e.preventDefault()
    if (!addrRecipient.trim() || !addrDetail.trim()) return
    const newAddr = {
      id: `addr-${Date.now().toString(36)}`,
      label: addrLabel,
      recipient: addrRecipient.trim(),
      phone: addrPhone.trim(),
      detail: addrDetail.trim(),
      isDefault: addresses.length === 0,
    }
    const next = [...addresses, newAddr]
    setAddresses(next)
    setAddrDetail('')
    setShowAddrForm(false)
    const defaultAddr = next.find((a) => a.isDefault)?.detail || next[0]?.detail || ''
    await onSaveProfile?.({ addresses: next, address: defaultAddr })
  }

  const handleSetDefaultAddress = async (id) => {
    const next = addresses.map((a) => ({ ...a, isDefault: a.id === id }))
    setAddresses(next)
    const defaultAddr = next.find((a) => a.isDefault)?.detail || ''
    await onSaveProfile?.({ addresses: next, address: defaultAddr })
  }

  const handleRemoveAddress = async (id) => {
    const next = addresses.filter((a) => a.id !== id)
    if (next.length > 0 && !next.some((a) => a.isDefault)) next[0].isDefault = true
    setAddresses(next)
    const defaultAddr = next.find((a) => a.isDefault)?.detail || ''
    await onSaveProfile?.({ addresses: next, address: defaultAddr })
  }

  // Password handler
  const handleSubmitPassword = async (e) => {
    e.preventDefault()
    setPwMsg(null)
    if (newPw.length < 6) {
      setPwMsg({ type: 'err', text: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร' })
      return
    }
    if (newPw !== confirmPw) {
      setPwMsg({ type: 'err', text: 'รหัสผ่านใหม่และการยืนยันไม่ตรงกัน' })
      return
    }
    setSavingPw(true)
    try {
      if (hasExistingPassword) {
        const oldHash = await hashPassword(currentPw)
        if (oldHash !== fullUserRecord.passwordHash) {
          setPwMsg({ type: 'err', text: 'รหัสผ่านเดิมไม่ถูกต้อง' })
          return
        }
      }
      const nextHash = await hashPassword(newPw)
      await onSaveProfile?.({ passwordHash: nextHash })
      setCurrentPw('')
      setNewPw('')
      setConfirmPw('')
      setPwMsg({ type: 'ok', text: 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว' })
    } finally {
      setSavingPw(false)
    }
  }

  // Privacy & Notification handlers
  const handleTogglePrivacy = async (key, val) => {
    const next = { ...privacy, [key]: val }
    setPrivacy(next)
    await onSaveProfile?.({ privacySettings: next })
  }

  const handleToggleNotification = async (key, val) => {
    const next = { ...notifications, [key]: val }
    setNotifications(next)
    await onSaveProfile?.({ notificationSettings: next })
  }

  const accountNavItems = [
    { id: 'profile', label: 'ประวัติ', icon: User },
    { id: 'banks', label: 'บัญชีธนาคาร & บัตร', icon: CreditCard },
    { id: 'addresses', label: 'ที่อยู่', icon: MapPin },
    { id: 'security', label: 'เปลี่ยนรหัสผ่าน', icon: KeyRound },
    { id: 'privacy', label: 'การตั้งค่าความเป็นส่วนตัว', icon: Shield },
    { id: 'notifications', label: 'ตั้งค่าการแจ้งเตือน', icon: Bell },
  ]

  const shopNavItems = [
    { id: 'orders', label: `คำสั่งซื้อของฉัน (${myOrders.length})`, icon: Package },
    { id: 'wishlist', label: `รายการที่ถูกใจ (${wishedProducts.length})`, icon: Heart },
  ]

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1E1B18]">
      <div className="flex min-h-screen flex-col md:flex-row">
        {/* LEFT SIDEBAR */}
        <aside className="flex w-full shrink-0 flex-col border-b border-[#E5DEC9] bg-[#F2EDE2] md:w-64 md:border-b-0 md:border-r">
          {/* Back button */}
          <div className="border-b border-[#E5DEC9] px-5 py-4">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#6E6354] transition hover:text-[#1E1B18]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              กลับหน้าร้าน
            </button>
          </div>

          {/* Member Identity Card */}
          <div className="border-b border-[#E5DEC9] px-5 py-4">
            <div className="flex items-center gap-3">
              {avatar ? (
                <img
                  src={avatar}
                  alt={displayName}
                  className="h-11 w-11 shrink-0 rounded-full border-2 border-[#B68D40] bg-white object-cover"
                />
              ) : (
                <div className="metallic-gold-foil flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-[#231600]">
                  {(displayName || 'M').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="truncate text-sm font-extrabold text-[#1E1B18]">
                  {displayName || currentUser?.name}
                </div>
                <div className="truncate text-[11px] text-[#7D766F]">
                  {currentUser?.email || currentUser?.phone || 'สมาชิก Whatever Glitters'}
                </div>
              </div>
            </div>

            <div className="mt-3">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isAdmin
                    ? 'bg-[#FCE7F3] text-[#9D174D]'
                    : isVip
                    ? 'bg-[#FEF3C7] text-[#92400E]'
                    : 'bg-[#E6EFEA] text-[#1B4332]'
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {role}
              </span>
            </div>
          </div>

          {/* Mobile Horizontal Tab Bar (< md) */}
          <div className="flex items-center gap-1.5 overflow-x-auto px-3 py-2.5 md:hidden">
            {[...accountNavItems, ...shopNavItems].map((item) => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button
                  key={`mob-${item.id}`}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-[#1E1B18] text-[#F7E7B4] shadow-xs'
                      : 'border border-[#E5DEC9] bg-white text-[#5C5347]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              )
            })}
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#B68D40] px-3 py-1.5 text-xs font-bold text-white"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>ออก</span>
            </button>
          </div>

          {/* Desktop Sidebar Nav (md+) */}
          <nav className="hidden flex-1 space-y-4 p-3 md:block">
            {/* กลุ่ม: บัญชีของฉัน */}
            <div className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#8A7D6B]">
                บัญชีของฉัน
              </div>
              {accountNavItems.map((item) => {
                const Icon = item.icon
                const active = activeTab === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-xs font-bold transition ${
                      active
                        ? 'border border-[#E5DEC9] bg-white text-[#1E1B18] shadow-xs'
                        : 'text-[#5C5347] hover:bg-white/60 hover:text-[#1E1B18]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#8A652A]' : 'text-[#7D766F]'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                )
              })}
            </div>

            {/* กลุ่ม: การสั่งซื้อ */}
            <div className="space-y-1 border-t border-[#E5DEC9] pt-3">
              <div className="px-3 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#8A7D6B]">
                การสั่งซื้อ
              </div>
              {shopNavItems.map((item) => {
                const Icon = item.icon
                const active = activeTab === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-xs font-bold transition ${
                      active
                        ? 'border border-[#E5DEC9] bg-white text-[#1E1B18] shadow-xs'
                        : 'text-[#5C5347] hover:bg-white/60 hover:text-[#1E1B18]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#8A652A]' : 'text-[#7D766F]'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                )
              })}
            </div>

            {isAdmin && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1E1B18] px-3.5 py-2.5 text-xs font-bold text-[#F7E7B4] shadow-xs transition hover:bg-[#2F2821]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#D4AF6A]" />
                  ระบบหลังบ้าน (Admin)
                </button>
              </div>
            )}
          </nav>

          {/* Logout footer (Desktop) */}
          <div className="hidden border-t border-[#E5DEC9] p-3 md:block">
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              ออกจากระบบ
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 px-4 py-5 sm:px-8 md:py-10">
          <div className="mx-auto max-w-3xl space-y-6">
            {/* TAB 1: ข้อมูลของฉัน (Profile — สไตล์ Shopee) */}
            {activeTab === 'profile' && (
              <>
                <div className="border-b border-[#E5DEC9] pb-4">
                  <h1 className="text-2xl font-extrabold text-[#1E1B18]">ข้อมูลของฉัน</h1>
                  <p className="mt-1 text-xs text-[#7D766F]">
                    จัดการข้อมูลส่วนตัวคุณเพื่อความปลอดภัยของบัญชีผู้ใช้นี้
                  </p>
                </div>

                <form
                  onSubmit={handleSubmitProfile}
                  className="space-y-6 rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-6 shadow-xs"
                >
                  <div className="grid gap-8 lg:grid-cols-12">
                    {/* ซ้าย: ฟอร์มข้อมูลส่วนตัวแบบ Label ชิดขวา */}
                    <div className="space-y-5 lg:col-span-8">
                      {/* ชื่อผู้ใช้ */}
                      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-4">
                        <label className="text-xs font-semibold text-[#7D766F] sm:col-span-4 sm:text-right">
                          ชื่อผู้ใช้
                        </label>
                        <div className="font-mono text-sm font-bold text-[#1E1B18] sm:col-span-8">
                          {defaultUsername}
                        </div>
                      </div>

                      {/* ชื่อ */}
                      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-4">
                        <label className="text-xs font-semibold text-[#7D766F] sm:col-span-4 sm:text-right">
                          ชื่อ
                        </label>
                        <div className="sm:col-span-8">
                          <input
                            type="text"
                            required
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="กรอกชื่อ-นามสกุล หรือชื่อแสดงผล"
                            className="w-full rounded-lg border border-[#DDD4BF] bg-white px-3.5 py-2 text-sm text-[#1E1B18] outline-none focus:border-[#B68D40]"
                          />
                        </div>
                      </div>

                      {/* อีเมล */}
                      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-4">
                        <label className="text-xs font-semibold text-[#7D766F] sm:col-span-4 sm:text-right">
                          อีเมล
                        </label>
                        <div className="sm:col-span-8">
                          {editingEmail ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="email"
                                value={emailVal}
                                onChange={(e) => setEmailVal(e.target.value)}
                                placeholder="name@gmail.com"
                                className="flex-1 rounded-lg border border-[#B68D40] bg-white px-3 py-1.5 text-sm outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => setEditingEmail(false)}
                                className="cursor-pointer text-xs font-bold text-[#6E6354] hover:text-[#1E1B18]"
                              >
                                เสร็จ
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-mono text-[#1E1B18]">
                                {emailVal ? maskEmail(emailVal) : 'ยังไม่ได้ระบุอีเมล'}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditingEmail(true)}
                                className="cursor-pointer text-xs font-semibold text-[#0B6BCB] underline underline-offset-2 hover:text-[#084C91]"
                              >
                                {emailVal ? 'เปลี่ยน' : 'เพิ่ม'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* หมายเลขโทรศัพท์ */}
                      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-4">
                        <label className="text-xs font-semibold text-[#7D766F] sm:col-span-4 sm:text-right">
                          หมายเลขโทรศัพท์
                        </label>
                        <div className="sm:col-span-8">
                          {editingPhone ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="tel"
                                inputMode="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="0812345678"
                                className="flex-1 rounded-lg border border-[#B68D40] bg-white px-3 py-1.5 font-mono text-sm outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => setEditingPhone(false)}
                                className="cursor-pointer text-xs font-bold text-[#6E6354] hover:text-[#1E1B18]"
                              >
                                เสร็จ
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-mono text-[#1E1B18]">
                                {phone ? maskPhone(phone) : 'ยังไม่ได้ผูกเบอร์โทร'}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditingPhone(true)}
                                className="cursor-pointer text-xs font-semibold text-[#0B6BCB] underline underline-offset-2 hover:text-[#084C91]"
                              >
                                {phone ? 'เปลี่ยน' : 'เพิ่ม'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* เพศ */}
                      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-4">
                        <label className="text-xs font-semibold text-[#7D766F] sm:col-span-4 sm:text-right">
                          เพศ
                        </label>
                        <div className="flex flex-wrap items-center gap-5 sm:col-span-8">
                          {[
                            { id: 'male', label: 'ชาย' },
                            { id: 'female', label: 'หญิง' },
                            { id: 'other', label: 'อื่น ๆ' },
                          ].map((g) => (
                            <label
                              key={g.id}
                              className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#1E1B18]"
                            >
                              <input
                                type="radio"
                                name="wg-gender"
                                value={g.id}
                                checked={gender === g.id}
                                onChange={() => setGender(g.id)}
                                className="h-4 w-4 cursor-pointer accent-[#B68D40]"
                              />
                              <span>{g.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* วัน/เดือน/ปี เกิด */}
                      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-4">
                        <label className="text-xs font-semibold text-[#7D766F] sm:col-span-4 sm:text-right">
                          วัน/เดือน/ปี เกิด
                        </label>
                        <div className="sm:col-span-8">
                          {editingBirth ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="date"
                                value={birthDate}
                                onChange={(e) => setBirthDate(e.target.value)}
                                className="rounded-lg border border-[#B68D40] bg-white px-3 py-1.5 font-mono text-sm outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => setEditingBirth(false)}
                                className="cursor-pointer text-xs font-bold text-[#6E6354] hover:text-[#1E1B18]"
                              >
                                เสร็จ
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-mono text-[#1E1B18]">
                                {birthDate ? maskBirthDate(birthDate) : 'ยังไม่ได้ระบุ'}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditingBirth(true)}
                                className="cursor-pointer text-xs font-semibold text-[#0B6BCB] underline underline-offset-2 hover:text-[#084C91]"
                              >
                                {birthDate ? 'เปลี่ยน' : 'เพิ่ม'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* ปุ่มบันทึก */}
                      <div className="grid grid-cols-1 pt-2 sm:grid-cols-12 sm:gap-4">
                        <div className="hidden sm:col-span-4 sm:block" />
                        <div className="sm:col-span-8">
                          <button
                            type="submit"
                            disabled={savingProfile}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1E1B18] px-7 py-2.5 text-sm font-bold text-[#F7E7B4] shadow-sm transition hover:bg-[#2F2821] disabled:opacity-50"
                          >
                            <Save className="h-4 w-4 text-[#D4AF6A]" />
                            {savingProfile ? 'กำลังบันทึก...' : 'บันทึก'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* ขวา: รูปโปรไฟล์ */}
                    <div className="flex flex-col items-center justify-center gap-3 border-t border-[#EFE9DC] pt-6 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                      {avatar ? (
                        <img
                          src={avatar}
                          alt={displayName}
                          className="h-24 w-24 rounded-full border-2 border-[#D4AF6A] bg-white object-cover shadow-xs"
                        />
                      ) : (
                        <div className="metallic-gold-foil flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#B68D40] text-3xl font-bold text-[#231600]">
                          {(displayName || 'M').slice(0, 1).toUpperCase()}
                        </div>
                      )}

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />

                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          disabled={avatarBusy}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8CEBA] bg-white px-4 py-2 text-xs font-bold text-[#1E1B18] transition hover:border-[#B68D40] disabled:opacity-50"
                        >
                          <Camera className="h-3.5 w-3.5 text-[#8A652A]" />
                          {avatarBusy ? 'กำลังย่อรูป...' : 'เลือกรูป'}
                        </button>
                        {avatar && (
                          <button
                            type="button"
                            onClick={() => setAvatar('')}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            ลบรูป
                          </button>
                        )}
                      </div>
                      <p className="text-center text-[11px] leading-relaxed text-[#9A9083]">
                        รองรับไฟล์ JPEG, PNG, WebP
                        <br />
                        ย่อขนาดอัตโนมัติ
                      </p>
                    </div>
                  </div>

                  {/* กล่องระดับสมาชิก */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE9DC] pt-5">
                    <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5DEC9] bg-[#FAF7F0] px-4 py-3.5">
                      <div>
                        <div className="text-xs font-extrabold text-[#1E1B18]">ระดับสมาชิกปัจจุบัน: {role}</div>
                        <div className="mt-0.5 text-[11px] text-[#7D766F]">
                          {isAdmin
                            ? 'สิทธิ์ผู้ดูแลร้านค้า — จัดการสินค้า ออเดอร์ โค้ดส่วนลด และสมาชิกได้ครบทุกส่วน'
                            : isVip
                            ? 'สมาชิก VIP — รับสิทธิ์ส่งฟรีและโค้ดส่วนลดพิเศษ'
                            : 'สมาชิกทั่วไป — สะสมยอดสั่งซื้อและรับโปรโมชันจาก Whatever Glitters'}
                        </div>
                      </div>
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={onOpenAdmin}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#1E1B18] bg-white px-3.5 py-2 text-xs font-bold text-[#1E1B18] transition hover:bg-[#1E1B18] hover:text-[#F7E7B4]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          ไปหน้าหลังบ้าน
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-xl border border-[#D4AF6A]/60 bg-[#FDF6E3] px-3 py-1.5 text-[11px] font-bold text-[#8A652A]">
                          <Sparkles className="h-3.5 w-3.5" />
                          Whatever Glitters Member
                        </span>
                      )}
                    </div>
                  </div>
                </form>
              </>
            )}

            {/* TAB 2: บัญชีธนาคาร & บัตร */}
            {activeTab === 'banks' && (
              <>
                <div className="border-b border-[#E5DEC9] pb-4">
                  <h1 className="text-2xl font-extrabold text-[#1E1B18]">บัญชีธนาคาร &amp; บัตร</h1>
                  <p className="mt-1 text-xs text-[#7D766F]">
                    จัดการบัญชีธนาคารสำหรับรับเงินคืนและบัตรเครดิต/เดบิตของคุณ
                  </p>
                </div>

                {/* บัตรเครดิต / เดบิต */}
                <div className="space-y-4 rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-6 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-[#1E1B18]">
                      <CreditCard className="h-4 w-4 text-[#8A652A]" />
                      บัตรเครดิต / บัตรเดบิตของฉัน
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCardForm((v) => !v)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#1E1B18] px-3.5 py-2 text-xs font-bold text-[#F7E7B4] hover:bg-[#2F2821]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      เพิ่มบัตรใหม่
                    </button>
                  </div>

                  {showCardForm && (
                    <form
                      onSubmit={handleAddCard}
                      className="grid gap-3 rounded-xl border border-[#E5DEC9] bg-[#FAF7F0] p-4 sm:grid-cols-2"
                    >
                      <select
                        value={cardBrand}
                        onChange={(e) => setCardBrand(e.target.value)}
                        className="rounded-xl border border-[#DDD4BF] bg-white px-3 py-2 text-xs font-bold outline-none"
                      >
                        <option value="VISA">VISA</option>
                        <option value="Mastercard">Mastercard</option>
                        <option value="JCB">JCB</option>
                      </select>
                      <input
                        type="text"
                        required
                        maxLength={4}
                        inputMode="numeric"
                        value={cardLast4}
                        onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="เลข 4 หลักท้ายบัตร (เช่น 4242)"
                        className="rounded-xl border border-[#DDD4BF] bg-white px-3 py-2 font-mono text-xs outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        placeholder="ชื่อบนบัตร"
                        className="rounded-xl border border-[#DDD4BF] bg-white px-3 py-2 text-xs outline-none"
                      />
                      <input
                        type="text"
                        value={cardExp}
                        onChange={(e) => setCardExp(e.target.value)}
                        placeholder="วันหมดอายุ (เช่น 08/28)"
                        className="rounded-xl border border-[#DDD4BF] bg-white px-3 py-2 font-mono text-xs outline-none"
                      />
                      <div className="flex justify-end gap-2 sm:col-span-2">
                        <button
                          type="button"
                          onClick={() => setShowCardForm(false)}
                          className="cursor-pointer rounded-xl border border-[#DDD4BF] px-3.5 py-2 text-xs font-bold text-[#6E6354]"
                        >
                          ยกเลิก
                        </button>
                        <button
                          type="submit"
                          className="cursor-pointer rounded-xl bg-[#1E1B18] px-4 py-2 text-xs font-bold text-[#F7E7B4]"
                        >
                          บันทึกบัตร
                        </button>
                      </div>
                    </form>
                  )}

                  {cards.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#7D766F]">ยังไม่มีบัตรเครดิต / บัตรเดบิต</div>
                  ) : (
                    <div className="space-y-2.5">
                      {cards.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE2D0] bg-[#FAF7F0] px-4 py-3 text-xs"
                        >
                          <div>
                            <div className="font-bold text-[#1E1B18]">
                              {c.brand} •••• {c.last4}
                            </div>
                            <div className="text-[11px] text-[#7D766F]">
                              {c.holder} • หมดอายุ {c.exp}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveCard(c.id)}
                            className="cursor-pointer rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            title="ลบบัตร"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* บัญชีธนาคาร */}
                <div className="space-y-4 rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-6 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-[#1E1B18]">
                      <Building2 className="h-4 w-4 text-[#8A652A]" />
                      บัญชีธนาคารของฉัน
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBankForm((v) => !v)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#1E1B18] px-3.5 py-2 text-xs font-bold text-[#F7E7B4] hover:bg-[#2F2821]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      เพิ่มบัญชีธนาคาร
                    </button>
                  </div>

                  {showBankForm && (
                    <form
                      onSubmit={handleAddBank}
                      className="grid gap-3 rounded-xl border border-[#E5DEC9] bg-[#FAF7F0] p-4 sm:grid-cols-2"
                    >
                      <select
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="rounded-xl border border-[#DDD4BF] bg-white px-3 py-2 text-xs font-bold outline-none sm:col-span-2"
                      >
                        {THAI_BANKS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        value={bankAccountNo}
                        onChange={(e) => setBankAccountNo(e.target.value)}
                        placeholder="เลขที่บัญชี / เบอร์พร้อมเพย์"
                        className="rounded-xl border border-[#DDD4BF] bg-white px-3 py-2 font-mono text-xs outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={bankHolder}
                        onChange={(e) => setBankHolder(e.target.value)}
                        placeholder="ชื่อบัญชีผู้รับเงิน"
                        className="rounded-xl border border-[#DDD4BF] bg-white px-3 py-2 text-xs outline-none"
                      />
                      <div className="flex justify-end gap-2 sm:col-span-2">
                        <button
                          type="button"
                          onClick={() => setShowBankForm(false)}
                          className="cursor-pointer rounded-xl border border-[#DDD4BF] px-3.5 py-2 text-xs font-bold text-[#6E6354]"
                        >
                          ยกเลิก
                        </button>
                        <button
                          type="submit"
                          className="cursor-pointer rounded-xl bg-[#1E1B18] px-4 py-2 text-xs font-bold text-[#F7E7B4]"
                        >
                          บันทึกบัญชี
                        </button>
                      </div>
                    </form>
                  )}

                  {bankAccounts.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#7D766F]">ยังไม่มีบัญชีธนาคารในระบบ</div>
                  ) : (
                    <div className="space-y-2.5">
                      {bankAccounts.map((b) => (
                        <div
                          key={b.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAE2D0] bg-[#FAF7F0] px-4 py-3 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2 font-bold text-[#1E1B18]">
                              <span>{b.bankName}</span>
                              {b.isDefault && (
                                <span className="rounded-full bg-[#FDF6E3] px-2 py-0.5 text-[10px] font-bold text-[#8A652A]">
                                  ค่าเริ่มต้น
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 font-mono text-[11px] text-[#5C5347]">
                              {b.accountNo} • {b.holder}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {!b.isDefault && (
                              <button
                                type="button"
                                onClick={() => handleSetDefaultBank(b.id)}
                                className="cursor-pointer rounded-lg border border-[#DDD4BF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#5C5347] hover:border-[#B68D40]"
                              >
                                ตั้งเป็นค่าเริ่มต้น
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveBank(b.id)}
                              className="cursor-pointer rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                              title="ลบบัญชี"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB 3: ที่อยู่ */}
            {activeTab === 'addresses' && (
              <>
                <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E5DEC9] pb-4">
                  <div>
                    <h1 className="text-2xl font-extrabold text-[#1E1B18]">ที่อยู่ของฉัน</h1>
                    <p className="mt-1 text-xs text-[#7D766F]">จัดการที่อยู่จัดส่งพัสดุและเลือกที่อยู่เริ่มต้น</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddrForm((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1E1B18] px-4 py-2 text-xs font-bold text-[#F7E7B4] hover:bg-[#2F2821]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    เพิ่มที่อยู่ใหม่
                  </button>
                </div>

                {showAddrForm && (
                  <form
                    onSubmit={handleAddAddress}
                    className="space-y-3 rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-5 shadow-xs"
                  >
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        value={addrRecipient}
                        onChange={(e) => setAddrRecipient(e.target.value)}
                        placeholder="ชื่อ-นามสกุลผู้รับ"
                        className="rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-2 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                      />
                      <input
                        type="tel"
                        required
                        value={addrPhone}
                        onChange={(e) => setAddrPhone(e.target.value)}
                        placeholder="เบอร์โทรศัพท์"
                        className="rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-2 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                      />
                      <select
                        value={addrLabel}
                        onChange={(e) => setAddrLabel(e.target.value)}
                        className="rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-2 text-xs font-bold outline-none"
                      >
                        <option value="บ้าน">บ้าน</option>
                        <option value="ที่ทำงาน">ที่ทำงาน</option>
                        <option value="อื่นๆ">อื่นๆ</option>
                      </select>
                    </div>
                    <textarea
                      required
                      rows={3}
                      value={addrDetail}
                      onChange={(e) => setAddrDetail(e.target.value)}
                      placeholder="บ้านเลขที่ อาคาร ซอย ถนน แขวง/ตำบล เขต/อำเภอ จังหวัด รหัสไปรษณีย์"
                      className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-2.5 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddrForm(false)}
                        className="cursor-pointer rounded-xl border border-[#DDD4BF] px-4 py-2 text-xs font-bold text-[#6E6354]"
                      >
                        ยกเลิก
                      </button>
                      <button
                        type="submit"
                        className="cursor-pointer rounded-xl bg-[#1E1B18] px-5 py-2 text-xs font-bold text-[#F7E7B4]"
                      >
                        บันทึกที่อยู่
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-3 rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-6 shadow-xs">
                  {addresses.length === 0 ? (
                    <div className="py-10 text-center text-xs text-[#7D766F]">
                      ยังไม่มีที่อยู่จัดส่ง กดปุ่ม &ldquo;เพิ่มที่อยู่ใหม่&rdquo; ด้านบนได้เลย
                    </div>
                  ) : (
                    addresses.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#EAE2D0] bg-[#FAF7F0] p-4 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold text-[#1E1B18]">{a.recipient}</span>
                            <span className="font-mono text-[#7D766F]">{a.phone}</span>
                            <span className="rounded-md border border-[#DDD4BF] bg-white px-2 py-0.5 text-[10px] font-bold text-[#5C5347]">
                              {a.label || 'บ้าน'}
                            </span>
                            {a.isDefault && (
                              <span className="rounded-full bg-[#FDF6E3] px-2.5 py-0.5 text-[10px] font-bold text-[#8A652A]">
                                ค่าเริ่มต้น
                              </span>
                            )}
                          </div>
                          <p className="text-[#5C5347]">{a.detail}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {!a.isDefault && (
                            <button
                              type="button"
                              onClick={() => handleSetDefaultAddress(a.id)}
                              className="cursor-pointer rounded-lg border border-[#DDD4BF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#5C5347] hover:border-[#B68D40]"
                            >
                              ตั้งเป็นค่าเริ่มต้น
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveAddress(a.id)}
                            className="cursor-pointer rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            title="ลบที่อยู่"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {/* TAB 4: เปลี่ยนรหัสผ่าน */}
            {activeTab === 'security' && (
              <>
                <div className="border-b border-[#E5DEC9] pb-4">
                  <h1 className="text-2xl font-extrabold text-[#1E1B18]">เปลี่ยนรหัสผ่าน</h1>
                  <p className="mt-1 text-xs text-[#7D766F]">
                    เปลี่ยนหรือตั้งรหัสผ่านสำหรับเข้าสู่ระบบด้วยอีเมลและเบอร์โทรศัพท์
                  </p>
                </div>

                <form
                  onSubmit={handleSubmitPassword}
                  className="space-y-4 rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-6 shadow-xs"
                >
                  {pwMsg && (
                    <div
                      className={`rounded-xl border px-4 py-2.5 text-xs font-bold ${
                        pwMsg.type === 'ok'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-rose-200 bg-rose-50 text-rose-700'
                      }`}
                    >
                      {pwMsg.text}
                    </div>
                  )}

                  {hasExistingPassword && (
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#4C4640]">รหัสผ่านเดิม</label>
                      <input
                        type="password"
                        required
                        value={currentPw}
                        onChange={(e) => setCurrentPw(e.target.value)}
                        placeholder="กรอกรหัสผ่านปัจจุบัน"
                        className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#B68D40] focus:bg-white"
                      />
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#4C4640]">รหัสผ่านใหม่</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        placeholder="อย่างน้อย 6 ตัวอักษร"
                        className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#B68D40] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#4C4640]">ยืนยันรหัสผ่านใหม่</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={confirmPw}
                        onChange={(e) => setConfirmPw(e.target.value)}
                        placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                        className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#B68D40] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={savingPw}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1E1B18] px-6 py-2.5 text-xs font-extrabold text-[#F7E7B4] shadow-sm transition hover:bg-[#2F2821] disabled:opacity-50"
                    >
                      <KeyRound className="h-4 w-4 text-[#D4AF6A]" />
                      {savingPw ? 'กำลังบันทึก...' : 'บันทึกรหัสผ่านใหม่'}
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* TAB 5: การตั้งค่าความเป็นส่วนตัว */}
            {activeTab === 'privacy' && (
              <>
                <div className="border-b border-[#E5DEC9] pb-4">
                  <h1 className="text-2xl font-extrabold text-[#1E1B18]">การตั้งค่าความเป็นส่วนตัว</h1>
                  <p className="mt-1 text-xs text-[#7D766F]">
                    ควบคุมการแสดงผลข้อมูลส่วนตัวและความยินยอมการใช้งานข้อมูลของคุณ
                  </p>
                </div>

                <div className="space-y-3 rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-6 shadow-xs">
                  <ToggleRow
                    title="แสดงชื่อบัญชีในรีวิวสินค้า"
                    desc="หากปิด ระบบจะซ่อนชื่อของคุณเป็นแบบไม่ระบุตัวตนเมื่อรีวิวสินค้า"
                    checked={Boolean(privacy.showNameInReviews)}
                    onChange={(v) => handleTogglePrivacy('showNameInReviews', v)}
                  />
                  <ToggleRow
                    title="แนะนำสินค้าตามความสนใจ"
                    desc="ช่วยให้หน้าร้านแสดงชุดเดรสและแอคเซสซอรี่ที่ตรงกับสไตล์ของคุณ"
                    checked={Boolean(privacy.personalizedRecommendations)}
                    onChange={(v) => handleTogglePrivacy('personalizedRecommendations', v)}
                  />
                  <ToggleRow
                    title="อนุญาตข้อมูลเพื่อข้อเสนอพิเศษและคูปอง"
                    desc="รับสิทธิ์ส่วนลดเฉพาะบุคคลและแจ้งเตือนคอลเลกชันใหม่ก่อนใคร"
                    checked={Boolean(privacy.allowMarketingData)}
                    onChange={(v) => handleTogglePrivacy('allowMarketingData', v)}
                  />
                </div>
              </>
            )}

            {/* TAB 6: ตั้งค่าการแจ้งเตือน */}
            {activeTab === 'notifications' && (
              <>
                <div className="border-b border-[#E5DEC9] pb-4">
                  <h1 className="text-2xl font-extrabold text-[#1E1B18]">ตั้งค่าการแจ้งเตือน</h1>
                  <p className="mt-1 text-xs text-[#7D766F]">
                    เลือกรับการแจ้งเตือนคำสั่งซื้อ โปรโมชัน และสินค้าที่ถูกใจ
                  </p>
                </div>

                <div className="space-y-3 rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-6 shadow-xs">
                  <ToggleRow
                    title="อัปเดตสถานะคำสั่งซื้อ & พัสดุ"
                    desc="แจ้งเตือนเมื่อร้านค้ายืนยันยอด แพ็กสินค้า และอัปเดตเลขพัสดุ"
                    checked={Boolean(notifications.orderUpdates)}
                    onChange={(v) => handleToggleNotification('orderUpdates', v)}
                  />
                  <ToggleRow
                    title="โปรโมชัน & โค้ดส่วนลดใหม่"
                    desc="แจ้งเตือนเมื่อมีโค้ดส่วนลดพิเศษหรือแคมเปญส่งฟรี"
                    checked={Boolean(notifications.promotions)}
                    onChange={(v) => handleToggleNotification('promotions', v)}
                  />
                  <ToggleRow
                    title="สินค้าในรายการที่ถูกใจลดราคา"
                    desc="แจ้งเตือนทันทีเมื่อสินค้าที่คุณกดหัวใจไว้มีส่วนลดหรือเติมสต็อก"
                    checked={Boolean(notifications.wishlistPriceDrop)}
                    onChange={(v) => handleToggleNotification('wishlistPriceDrop', v)}
                  />
                  <ToggleRow
                    title="รับข่าวสารทางอีเมล (Email Newsletter)"
                    desc="สรุปคอลเลกชันใหม่และสิทธิพิเศษสำหรับสมาชิกทางอีเมล"
                    checked={Boolean(notifications.emailDigest)}
                    onChange={(v) => handleToggleNotification('emailDigest', v)}
                  />
                </div>
              </>
            )}

            {/* TAB 7: คำสั่งซื้อของฉัน (พร้อม Stepper ติดตามขั้นตอน 4 ขั้น) */}
            {activeTab === 'orders' && (
              <>
                <div className="border-b border-[#E5DEC9] pb-4">
                  <h1 className="text-2xl font-extrabold text-[#1E1B18]">คำสั่งซื้อของฉัน</h1>
                  <p className="mt-1 text-xs text-[#7D766F]">
                    ตรวจสอบสถานะคำสั่งซื้อแบบเรียลไทม์ตั้งแต่สั่งซื้อ รับออเดอร์ จัดส่ง จนถึงรับพัสดุ
                  </p>
                </div>

                {/* Status Filter Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all', label: `ทั้งหมด (${myOrders.length})` },
                    { id: 'pending', label: `รอร้านรับออเดอร์ (${myOrders.filter((o) => o.status === 'pending').length})` },
                    { id: 'paid', label: `กำลังเตรียมจัดส่ง (${myOrders.filter((o) => o.status === 'paid').length})` },
                    { id: 'shipped', label: `ที่ต้องได้รับ (${myOrders.filter((o) => o.status === 'shipped').length})` },
                    { id: 'completed', label: `สำเร็จแล้ว (${myOrders.filter((o) => o.status === 'completed').length})` },
                    { id: 'cancelled', label: `ยกเลิก (${myOrders.filter((o) => o.status === 'cancelled').length})` },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setOrderStatusTab(st.id)}
                      className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        orderStatusTab === st.id
                          ? 'bg-[#1E1B18] text-[#F7E7B4] shadow-xs'
                          : 'border border-[#E5DEC9] bg-white text-[#5C5347] hover:border-[#B68D40]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-4">
                  {myOrders.filter((o) => orderStatusTab === 'all' || o.status === orderStatusTab).length === 0 ? (
                    <div className="rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] py-14 text-center text-xs text-[#7D766F] shadow-xs">
                      <Package className="mx-auto mb-2 h-8 w-8 text-[#D4AF6A]" />
                      ยังไม่มีคำสั่งซื้อในสถานะนี้
                    </div>
                  ) : (
                    myOrders
                      .filter((o) => orderStatusTab === 'all' || o.status === orderStatusTab)
                      .map((ord) => {
                        const statusRank =
                          ord.status === 'completed'
                            ? 4
                            : ord.status === 'shipped'
                            ? 3
                            : ord.status === 'paid'
                            ? 2
                            : ord.status === 'pending'
                            ? 1
                            : 0
                        const isCancelled = ord.status === 'cancelled'
                        const statusText =
                          ord.status === 'completed'
                            ? 'ได้รับสินค้าสำเร็จ'
                            : ord.status === 'shipped'
                            ? 'จัดส่งพัสดุแล้ว'
                            : ord.status === 'paid'
                            ? 'ร้านรับออเดอร์แล้ว • กำลังเตรียมจัดส่ง'
                            : ord.status === 'cancelled'
                            ? 'ยกเลิกคำสั่งซื้อแล้ว'
                            : 'รอร้านค้าตรวจสอบ & กดรับออเดอร์'

                        const steps = [
                          { step: 1, label: 'สั่งซื้อแล้ว', icon: ShoppingBag, time: ord.createdAt },
                          { step: 2, label: 'ร้านรับออเดอร์', icon: ClipboardCheck, time: ord.acceptedAt },
                          { step: 3, label: 'จัดส่งแล้ว', icon: Truck, time: ord.shippedAt },
                          { step: 4, label: 'สำเร็จ', icon: CheckCircle2, time: ord.completedAt },
                        ]

                        const fmtShort = (iso) =>
                          iso
                            ? new Date(iso).toLocaleString('th-TH', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : ''

                        return (
                          <div
                            key={ord.id}
                            className="overflow-hidden rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] shadow-xs"
                          >
                            {/* Order Card Header */}
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE9DC] bg-[#FAF7F0] px-5 py-3 text-xs">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-extrabold text-[#1E1B18]">#{ord.id}</span>
                                <span className="text-[#9A9083]">•</span>
                                <span className="text-[#7D766F]">
                                  {ord.createdAt
                                    ? new Date(ord.createdAt).toLocaleString('th-TH', {
                                        dateStyle: 'medium',
                                        timeStyle: 'short',
                                      })
                                    : '-'}
                                </span>
                              </div>
                              <span
                                className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${
                                  isCancelled
                                    ? 'bg-rose-100 text-rose-700'
                                    : ord.status === 'completed'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : ord.status === 'shipped'
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : ord.status === 'paid'
                                    ? 'bg-sky-100 text-sky-800'
                                    : 'bg-[#FDF6E3] text-[#8A652A]'
                                }`}
                              >
                                {statusText}
                              </span>
                            </div>

                            {/* 4-Step Order Progress Stepper */}
                            {!isCancelled && (
                              <div className="border-b border-[#EFE9DC] bg-white px-5 py-4">
                                <div className="grid grid-cols-4 gap-2">
                                  {steps.map((st, idx) => {
                                    const Icon = st.icon
                                    const done = statusRank >= st.step
                                    const current = statusRank === st.step
                                    return (
                                      <div key={st.step} className="relative flex flex-col items-center text-center">
                                        {idx < steps.length - 1 && (
                                          <div
                                            className={`absolute left-1/2 top-4 h-0.5 w-full ${
                                              statusRank > st.step ? 'bg-[#8A652A]' : 'bg-[#EAE2D0]'
                                            }`}
                                          />
                                        )}
                                        <div
                                          className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${
                                            done
                                              ? current
                                                ? 'border-[#8A652A] bg-[#1E1B18] text-[#F7E7B4] ring-4 ring-[#F7E7B4]/40'
                                                : 'border-[#8A652A] bg-[#8A652A] text-white'
                                              : 'border-[#DDD4BF] bg-[#FAF7F0] text-[#A8A095]'
                                          }`}
                                        >
                                          <Icon className="h-3.5 w-3.5" />
                                        </div>
                                        <div
                                          className={`mt-1.5 text-[11px] font-bold ${
                                            done ? 'text-[#1E1B18]' : 'text-[#9A9083]'
                                          }`}
                                        >
                                          {st.label}
                                        </div>
                                        {st.time && (
                                          <div className="mt-0.5 text-[10px] text-[#7D766F]">{fmtShort(st.time)}</div>
                                        )}
                                      </div>
                                    )
                                  })}
                                </div>
                              </div>
                            )}

                            {/* Items List */}
                            <div className="divide-y divide-[#F3EEE3] px-5 py-3">
                              {(ord.items || []).map((it, idx) => {
                                const prod = productById.get(String(it.id))
                                const img = it.image || prod?.image || prod?.coverImage || ''
                                const name = it.name || prod?.name || `สินค้า #${it.id}`
                                return (
                                  <div key={idx} className="flex items-center gap-3 py-2.5 text-xs">
                                    {img ? (
                                      <img
                                        src={img}
                                        alt={name}
                                        className="h-14 w-14 shrink-0 rounded-xl border border-[#EAE2D0] bg-white object-cover"
                                      />
                                    ) : (
                                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#EAE2D0] bg-[#FAF7F0] text-[#9A9083]">
                                        <Package className="h-5 w-5" />
                                      </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <div className="line-clamp-2 font-bold text-[#1E1B18]">{name}</div>
                                      <div className="mt-0.5 text-[11px] text-[#7D766F]">
                                        ตัวเลือก: {it.size || 'Freesize'} × {it.qty || 1}
                                      </div>
                                    </div>
                                    <div className="font-mono font-bold text-[#1E1B18]">
                                      {formatTHB((Number(it.price) || 0) * (Number(it.qty) || 1))}
                                    </div>
                                  </div>
                                )
                              })}
                            </div>

                            {/* Footer: Tracking, Address, Total, Confirm Received */}
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE9DC] bg-[#FAF7F0]/70 px-5 py-3.5 text-xs">
                              <div className="space-y-1">
                                {ord.tracking && (
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-[#5C5347]">เลขพัสดุ:</span>
                                    <span className="font-mono font-extrabold text-[#8A652A]">{ord.tracking}</span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard?.writeText(ord.tracking)
                                        setCopiedTrackingId(ord.id)
                                        setTimeout(() => setCopiedTrackingId(''), 1800)
                                      }}
                                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DDD4BF] bg-white px-2 py-0.5 text-[10px] font-bold text-[#4C4640] hover:border-[#B68D40]"
                                    >
                                      {copiedTrackingId === ord.id ? (
                                        <>
                                          <Check className="h-3 w-3 text-emerald-600" />
                                          คัดลอกแล้ว
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="h-3 w-3" />
                                          คัดลอก
                                        </>
                                      )}
                                    </button>
                                  </div>
                                )}
                                {ord.shippingAddress && (
                                  <div className="line-clamp-1 max-w-md text-[11px] text-[#7D766F]">
                                    จัดส่งไปที่: {ord.shippingAddress}
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="text-right">
                                  <div className="text-[11px] text-[#7D766F]">ยอดคำสั่งซื้อทั้งหมด</div>
                                  <div className="font-mono text-base font-extrabold text-[#8A652A]">
                                    {formatTHB(ord.total)}
                                  </div>
                                </div>
                                {ord.status === 'shipped' && onConfirmOrderReceived && (
                                  <button
                                    type="button"
                                    onClick={() => onConfirmOrderReceived(ord.id)}
                                    className="cursor-pointer rounded-xl bg-[#1E1B18] px-4 py-2 text-xs font-bold text-[#F7E7B4] shadow-xs transition hover:bg-[#2F2821]"
                                  >
                                    ฉันได้รับสินค้าแล้ว
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })
                  )}
                </div>
              </>
            )}

            {/* TAB 8: รายการที่ถูกใจ */}
            {activeTab === 'wishlist' && (
              <>
                <div className="border-b border-[#E5DEC9] pb-4">
                  <h1 className="text-2xl font-extrabold text-[#1E1B18]">รายการที่ถูกใจ</h1>
                  <p className="mt-1 text-xs text-[#7D766F]">สินค้าที่คุณบันทึกไว้เพื่อเลือกซื้อภายหลัง</p>
                </div>

                <div className="rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-6 shadow-xs">
                  {wishedProducts.length === 0 ? (
                    <div className="py-12 text-center text-xs text-[#7D766F]">
                      ยังไม่มีสินค้าในรายการที่ถูกใจ
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {wishedProducts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onOpenProduct?.(p)}
                          className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#EAE2D0] bg-[#FAF7F0] p-3 text-left transition hover:border-[#B68D40] hover:bg-white"
                        >
                          <img
                            src={p.image}
                            alt={p.name}
                            className="h-16 w-14 shrink-0 rounded-lg border border-[#E5DEC9] object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="line-clamp-2 text-xs font-bold text-[#1E1B18]">{p.name}</div>
                            <div className="mt-1 font-mono text-sm font-extrabold text-[#8A652A]">
                              {formatTHB(p.price)}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
