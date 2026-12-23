import { useState } from 'react'
import { KeyRound, LogIn, Mail, Phone, ShieldCheck, Sparkles, User, UserPlus, X } from 'lucide-react'
import { supabase } from '../lib/supabaseStore'

export async function hashPassword(raw) {
  const text = `wg_salt_2026:${String(raw || '')}`
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }
  return btoa(unescape(encodeURIComponent(text)))
}

function normalizePhone(raw) {
  return String(raw || '').replace(/[\s-]/g, '').trim()
}

export default function AuthModal({
  open,
  users = [],
  onClose,
  onLoginSuccess,
  onRegisterUser,
  onOpenAdminDirect,
}) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [regMethod, setRegMethod] = useState('email') // 'email' | 'phone'

  // Login fields
  const [identifier, setIdentifier] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // Register fields
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  if (!open) return null

  const hasAdminAccount = users.some((u) => (u.role || '').toLowerCase() === 'admin')

  const handleGoogleLogin = async () => {
    setErrorMsg('')
    setBusy(true)
    try {
      const redirectTo = `${window.location.origin}${window.location.pathname}`
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account',
          },
        },
      })
      if (error) {
        setErrorMsg(error.message || 'ไม่สามารถเชื่อมต่อ Google ได้')
        setBusy(false)
      }
    } catch (err) {
      setErrorMsg(err?.message || 'ไม่สามารถเชื่อมต่อ Google ได้')
      setBusy(false)
    }
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    const idClean = identifier.trim()
    const idLower = idClean.toLowerCase()
    const idPhone = normalizePhone(idClean)

    if (!idClean || !loginPassword) {
      setErrorMsg('กรุณากรอกอีเมล/เบอร์โทร และรหัสผ่าน')
      return
    }

    setBusy(true)
    try {
      const found = users.find((u) => {
        const uEmail = String(u.email || '').trim().toLowerCase()
        const uPhone = normalizePhone(u.phone || '')
        return (uEmail && uEmail === idLower) || (uPhone && uPhone === idPhone)
      })

      if (!found) {
        setErrorMsg('ไม่พบบัญชีนี้ในระบบ กรุณาสมัครสมาชิกก่อน')
        return
      }

      if (found.provider === 'google' && !found.passwordHash) {
        setErrorMsg('บัญชีนี้สมัครด้วย Google กรุณากดปุ่ม "ดำเนินการต่อด้วย Google (Gmail)"')
        return
      }

      if (found.passwordHash) {
        const typedHash = await hashPassword(loginPassword)
        if (typedHash !== found.passwordHash) {
          setErrorMsg('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง')
          return
        }
      }

      onLoginSuccess?.(found)
      onClose?.()
    } finally {
      setBusy(false)
    }
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    const cleanName = fullName.trim()
    const cleanEmail = regMethod === 'email' ? email.trim().toLowerCase() : ''
    const cleanPhone = regMethod === 'phone' ? normalizePhone(phone) : ''

    if (!cleanName) {
      setErrorMsg('กรุณากรอกชื่อ-นามสกุล หรือชื่อเล่น')
      return
    }
    if (regMethod === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setErrorMsg('กรุณากรอกรูปแบบอีเมลให้ถูกต้อง (เช่น name@gmail.com)')
        return
      }
    } else {
      if (!/^0\d{8,9}$/.test(cleanPhone)) {
        setErrorMsg('กรุณากรอกเบอร์โทรศัพท์ 9–10 หลัก (ขึ้นต้นด้วย 0)')
        return
      }
    }

    if (password.length < 6) {
      setErrorMsg('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร')
      return
    }
    if (password !== confirmPassword) {
      setErrorMsg('รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน')
      return
    }

    // เช็กซ้ำ
    const dup = users.find((u) => {
      if (cleanEmail && String(u.email || '').trim().toLowerCase() === cleanEmail) return true
      if (cleanPhone && normalizePhone(u.phone || '') === cleanPhone) return true
      return false
    })
    if (dup) {
      setErrorMsg(
        regMethod === 'email'
          ? 'อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบหรือใช้อีเมลอื่น'
          : 'เบอร์โทรนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบหรือใช้เบอร์อื่น'
      )
      return
    }

    setBusy(true)
    try {
      const passwordHash = await hashPassword(password)
      const newUser = {
        id: `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        provider: regMethod,
        passwordHash,
        avatar: '',
        role: 'Member',
        status: 'active',
        createdAt: new Date().toISOString(),
      }
      await onRegisterUser?.(newUser)
      onLoginSuccess?.(newUser)
      onClose?.()
    } catch (err) {
      setErrorMsg(err?.message || 'สมัครสมาชิกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C160E]/70 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-3xl border border-[#D4AF6A]/45 bg-[#FFFDF9] text-[#1E1B18] shadow-2xl"
      >
        {/* Header */}
        <div className="relative bg-gradient-to-r from-[#1E1B18] via-[#2B2318] to-[#1E1B18] px-6 py-5 text-[#F7E7B4]">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 cursor-pointer rounded-full p-1.5 text-[#F7E7B4]/75 transition hover:bg-white/10 hover:text-white"
            aria-label="ปิด"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF6A]">
            <Sparkles className="h-3.5 w-3.5" />
            Whatever Glitters Member
          </div>
          <h2 className="mt-1 font-serif text-xl font-bold text-white">
            {mode === 'login' ? 'เข้าสู่ระบบสมาชิก' : 'สมัครสมาชิกใหม่'}
          </h2>
          <p className="mt-0.5 text-xs text-[#E5D5B0]/80">
            {mode === 'login'
              ? 'เข้าสู่ระบบด้วยอีเมล เบอร์โทร หรือบัญชี Google (Gmail)'
              : 'สะสมสิทธิ์ VIP รับส่วนลด และติดตามคำสั่งซื้อได้ทุกที่'}
          </p>
        </div>

        <div className="space-y-4 p-6">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 rounded-2xl border border-[#E5DEC9] bg-[#F7F3EA] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setErrorMsg('')
              }}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                mode === 'login'
                  ? 'bg-[#1E1B18] text-[#F7E7B4] shadow-xs'
                  : 'text-[#6B6257] hover:text-[#1E1B18]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setErrorMsg('')
              }}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                mode === 'register'
                  ? 'bg-[#1E1B18] text-[#F7E7B4] shadow-xs'
                  : 'text-[#6B6257] hover:text-[#1E1B18]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              สมัครสมาชิก
            </button>
          </div>

          {/* Google / Gmail OAuth Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#DDD4BF] bg-white py-2.5 text-xs font-bold text-[#1E1B18] shadow-xs transition hover:border-[#D4AF6A] hover:bg-[#FCF9F2]"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            <span>{mode === 'login' ? 'เข้าสู่ระบบด้วย Google (Gmail)' : 'สมัครด้วย Google (Gmail)'}</span>
          </button>

          <div className="flex items-center gap-3 text-[11px] text-[#9A9083]">
            <div className="h-px flex-1 bg-[#E5DEC9]" />
            <span>หรือใช้ อีเมล / เบอร์โทร</span>
            <div className="h-px flex-1 bg-[#E5DEC9]" />
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5C5347]">
                  อีเมล (Gmail) หรือ เบอร์โทรศัพท์
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A9083]" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="เช่น name@gmail.com หรือ 0812345678"
                    className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] py-2.5 pl-9 pr-3 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5C5347]">รหัสผ่าน</label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A9083]" />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="กรอกรหัสผ่านของคุณ"
                    className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] py-2.5 pl-9 pr-3 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="metallic-gold-foil mt-1 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-bold text-[#231600] shadow-sm transition hover:brightness-105 disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" />
                {busy ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              {/* Toggle Email / Phone */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRegMethod('email')
                    setErrorMsg('')
                  }}
                  className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                    regMethod === 'email'
                      ? 'border-[#B68D40] bg-[#FDF6E3] text-[#7A591C]'
                      : 'border-[#E5DEC9] bg-[#FAF7F0] text-[#7D766F]'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  สมัครด้วยอีเมล
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRegMethod('phone')
                    setErrorMsg('')
                  }}
                  className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                    regMethod === 'phone'
                      ? 'border-[#B68D40] bg-[#FDF6E3] text-[#7A591C]'
                      : 'border-[#E5DEC9] bg-[#FAF7F0] text-[#7D766F]'
                  }`}
                >
                  <Phone className="h-3.5 w-3.5" />
                  สมัครด้วยเบอร์โทร
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5C5347]">ชื่อ-นามสกุล / ชื่อเล่น</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A9083]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="เช่น คุณพลอย"
                    className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] py-2.5 pl-9 pr-3 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                  />
                </div>
              </div>

              {regMethod === 'email' ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5C5347]">อีเมล (Email / Gmail)</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A9083]" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@gmail.com"
                      className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] py-2.5 pl-9 pr-3 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5C5347]">เบอร์โทรศัพท์</label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A9083]" />
                    <input
                      type="tel"
                      inputMode="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812345678"
                      className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] py-2.5 pl-9 pr-3 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5C5347]">รหัสผ่าน</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="อย่างน้อย 6 ตัว"
                    className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-2.5 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5C5347]">ยืนยันรหัสผ่าน</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="กรอกซ้ำอีกครั้ง"
                    className="w-full rounded-xl border border-[#DDD4BF] bg-[#FAF7F0] px-3 py-2.5 text-xs outline-none focus:border-[#B68D40] focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="metallic-gold-foil mt-1 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-bold text-[#231600] shadow-sm transition hover:brightness-105 disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" />
                {busy ? 'กำลังสมัครสมาชิก...' : 'สมัครสมาชิกเลย'}
              </button>
            </form>
          )}

          {!hasAdminAccount && onOpenAdminDirect && (
            <div className="border-t border-[#ECE4D3] pt-3 text-center">
              <button
                type="button"
                onClick={() => {
                  onClose?.()
                  onOpenAdminDirect()
                }}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#8A652A] hover:underline"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                เข้าสู่หน้าหลังบ้านร้านค้า (สำหรับเจ้าของร้าน)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
