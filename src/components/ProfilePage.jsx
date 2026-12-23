import { useRef, useState } from 'react'
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react'
import { formatTHB } from '../lib/supabaseStore'
import { hashPassword } from './AuthModal'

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

export default function ProfilePage({
  currentUser,
  fullUserRecord,
  initialTab = 'profile',
  myOrders = [],
  wishedProducts = [],
  onBackToStore,
  onOpenProduct,
  onSaveProfile,
  onOpenAdmin,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState(initialTab) // 'profile' | 'security' | 'orders' | 'wishlist'
  const fileInputRef = useRef(null)

  // Profile form state
  const [displayName, setDisplayName] = useState(currentUser?.name || '')
  const [phone, setPhone] = useState(currentUser?.phone || '')
  const [address, setAddress] = useState(fullUserRecord?.address || currentUser?.address || '')
  const [avatar, setAvatar] = useState(currentUser?.avatar || '')
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)

  // Security / Password state
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwMsg, setPwMsg] = useState(null) // { type: 'ok' | 'err', text }
  const [savingPw, setSavingPw] = useState(false)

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
        name: displayName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        avatar,
      })
    } finally {
      setSavingProfile(false)
    }
  }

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
      setPwMsg({ type: 'ok', text: 'อัปเดตรหัสผ่านเรียบร้อยแล้ว' })
    } finally {
      setSavingPw(false)
    }
  }

  const navItems = [
    { id: 'profile', label: 'ข้อมูลส่วนตัว', icon: User },
    { id: 'security', label: 'ความปลอดภัย & รหัสผ่าน', icon: KeyRound },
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
                <div className="truncate text-sm font-extrabold text-[#1E1B18]">{displayName || currentUser?.name}</div>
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

          {/* Sidebar Nav */}
          <nav className="flex-1 space-y-1 p-3">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition ${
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

            {isAdmin && (
              <div className="pt-3">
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

          {/* Logout footer */}
          <div className="border-t border-[#E5DEC9] p-3">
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
        <main className="flex-1 px-5 py-8 sm:px-10 md:py-10">
          <div className="mx-auto max-w-3xl space-y-6">
            {/* TAB 1: ข้อมูลส่วนตัว */}
            {activeTab === 'profile' && (
              <>
                <div className="border-b border-[#E5DEC9] pb-4">
                  <h1 className="text-2xl font-extrabold text-[#1E1B18]">จัดการโปรไฟล์</h1>
                  <p className="mt-1 text-xs text-[#7D766F]">
                    แก้ไขชื่อแสดงผล รูปโปรไฟล์ ที่อยู่จัดส่ง และตรวจสอบระดับสิทธิ์บัญชีของคุณ
                  </p>
                </div>

                <form
                  onSubmit={handleSubmitProfile}
                  className="space-y-6 rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-6 shadow-xs"
                >
                  {/* Avatar row */}
                  <div className="flex flex-wrap items-center gap-4 border-b border-[#EFE9DC] pb-6">
                    {avatar ? (
                      <img
                        src={avatar}
                        alt={displayName}
                        className="h-20 w-20 rounded-full border-2 border-[#1E1B18] bg-white object-cover shadow-xs"
                      />
                    ) : (
                      <div className="metallic-gold-foil flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#B68D40] text-2xl font-bold text-[#231600]">
                        {(displayName || 'M').slice(0, 1).toUpperCase()}
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="text-xs font-bold text-[#1E1B18]">รูปโปรไฟล์</div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={avatarBusy}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8CEBA] bg-white px-3.5 py-2 text-xs font-bold text-[#1E1B18] transition hover:border-[#B68D40] disabled:opacity-50"
                        >
                          <Camera className="h-3.5 w-3.5 text-[#8A652A]" />
                          {avatarBusy ? 'กำลังย่อรูป...' : 'อัปโหลดรูปใหม่'}
                        </button>
                        {avatar && (
                          <button
                            type="button"
                            onClick={() => setAvatar('')}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            ลบรูป
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Inputs grid */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#4C4640]">ชื่อแสดงผล</label>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="ชื่อ-นามสกุล หรือชื่อเล่น"
                        className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#B68D40] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#4C4640]">
                        อีเมลที่ใช้เข้าสู่ระบบ
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={currentUser?.email || '-'}
                        className="w-full cursor-not-allowed rounded-xl border border-[#E5DEC9] bg-[#F2EDE2]/70 px-3.5 py-2.5 font-mono text-sm text-[#7D766F] outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#4C4640]">เบอร์โทรศัพท์</label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0812345678"
                        className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#B68D40] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 flex items-center gap-1 text-xs font-bold text-[#4C4640]">
                        <MapPin className="h-3.5 w-3.5 text-[#8A652A]" />
                        ที่อยู่จัดส่งเริ่มต้น
                      </label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="บ้านเลขที่ ถนน แขวง/ตำบล จังหวัด รหัสไปรษณีย์"
                        className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#B68D40] focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Role / Tier Box */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5DEC9] bg-[#FAF7F0] px-4 py-3.5">
                    <div>
                      <div className="text-xs font-extrabold text-[#1E1B18]">
                        ระดับสมาชิกปัจจุบัน: {role}
                      </div>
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

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1E1B18] px-6 py-2.5 text-xs font-extrabold text-[#F7E7B4] shadow-sm transition hover:bg-[#2F2821] disabled:opacity-50"
                    >
                      <Save className="h-4 w-4 text-[#D4AF6A]" />
                      {savingProfile ? 'กำลังบันทึก...' : 'บันทึกโปรไฟล์'}
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* TAB 2: ความปลอดภัย & รหัสผ่าน */}
            {activeTab === 'security' && (
              <>
                <div className="border-b border-[#E5DEC9] pb-4">
                  <h1 className="text-2xl font-extrabold text-[#1E1B18]">ความปลอดภัย &amp; รหัสผ่าน</h1>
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

            {/* TAB 3: คำสั่งซื้อของฉัน */}
            {activeTab === 'orders' && (
              <>
                <div className="border-b border-[#E5DEC9] pb-4">
                  <h1 className="text-2xl font-extrabold text-[#1E1B18]">คำสั่งซื้อของฉัน</h1>
                  <p className="mt-1 text-xs text-[#7D766F]">
                    ติดตามสถานะการจัดส่งและดูประวัติการสั่งซื้อทั้งหมดของคุณ
                  </p>
                </div>

                <div className="space-y-3 rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-6 shadow-xs">
                  {myOrders.length === 0 ? (
                    <div className="py-12 text-center text-xs text-[#7D766F]">
                      ยังไม่มีประวัติคำสั่งซื้อในบัญชีนี้
                    </div>
                  ) : (
                    myOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAE2D0] bg-[#FAF7F0] p-4 text-xs"
                      >
                        <div>
                          <div className="font-mono text-sm font-bold text-[#1E1B18]">#{ord.id}</div>
                          <div className="mt-0.5 text-[#7D766F]">
                            {ord.items?.length || 0} รายการ •{' '}
                            {ord.createdAt
                              ? new Date(ord.createdAt).toLocaleString('th-TH', {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })
                              : '-'}
                          </div>
                          {ord.tracking && (
                            <div className="mt-1 font-mono text-[11px] font-bold text-[#8A652A]">
                              เลขพัสดุ: {ord.tracking}
                            </div>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-base font-extrabold text-[#1E1B18]">
                            {formatTHB(ord.total)}
                          </div>
                          <span className="mt-1 inline-block rounded-full bg-[#FDF6E3] px-2.5 py-0.5 text-[10px] font-bold text-[#8A652A]">
                            {ord.status || 'pending'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {/* TAB 4: รายการที่ถูกใจ */}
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
