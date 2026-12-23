import { useEffect, useRef, useState } from 'react'
import { LogIn, LogOut, Package, ShieldCheck, UserCog } from 'lucide-react'

export default function UserMenuButton({
  currentUser,
  onOpenAuth,
  onOpenProfile,
  onOpenOrders,
  onOpenAdmin,
  onLogout,
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onEsc)
    }
  }, [open])

  if (!currentUser) {
    return (
      <button
        type="button"
        onClick={onOpenAuth}
        className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#D4AF6A]/60 bg-white/10 px-3.5 text-xs font-semibold text-[#F7E7B4] transition hover:bg-[#D4AF6A] hover:text-[#231600]"
        title="เข้าสู่ระบบ / สมัครสมาชิก"
      >
        <LogIn className="h-4 w-4" />
        <span className="hidden md:inline">เข้าสู่ระบบ</span>
      </button>
    )
  }

  const isAdmin =
    (currentUser.role || '').toLowerCase() === 'admin' ||
    (currentUser.username || '').toLowerCase() === 'admin' ||
    (currentUser.name || '').toLowerCase() === 'admin'

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[#D4AF6A]/65 bg-white/10 pl-1.5 pr-3 text-xs font-semibold text-[#F7E7B4] transition hover:border-[#F7E7B4] hover:bg-white/15"
        title={`บัญชีของ ${currentUser.name}`}
      >
        {currentUser.avatar ? (
          <img
            src={currentUser.avatar}
            alt={currentUser.name}
            className="h-7 w-7 rounded-full border border-[#F7E7B4]/80 bg-white object-cover"
          />
        ) : (
          <span className="metallic-gold-foil flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-[#231600]">
            {(currentUser.name || 'M').slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="hidden max-w-[96px] truncate font-bold text-white md:inline">
          {currentUser.name}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(18rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-[#D4AF6A]/35 bg-[#1B1713]/98 p-2 text-[#F7F3EA] shadow-2xl backdrop-blur-md">
          {/* จัดการโปรไฟล์ */}
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              onOpenProfile?.()
            }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/8"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <UserCog className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-white">จัดการโปรไฟล์</div>
              <div className="truncate text-[11px] text-[#B8AFA3]">
                ข้อมูลส่วนตัว อีเมล เบอร์โทร และรหัสผ่าน
              </div>
            </div>
          </button>

          {/* คำสั่งซื้อของฉัน */}
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              onOpenOrders?.()
            }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/8"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-[#F5B942]">
              <Package className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-white">คำสั่งซื้อของฉัน</div>
              <div className="truncate text-[11px] text-[#B8AFA3]">
                ประวัติการสั่งซื้อและสถานะการจัดส่ง
              </div>
            </div>
          </button>

          {/* หลังบ้าน (เฉพาะ Admin) */}
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onOpenAdmin?.()
              }}
              className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/8"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF6A]/20 text-[#F7E7B4]">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-[#F7E7B4]">ระบบหลังบ้าน (Admin)</div>
                <div className="truncate text-[11px] text-[#B8AFA3]">
                  จัดการสินค้า ออเดอร์ และสมาชิก
                </div>
              </div>
            </button>
          )}

          <div className="my-2 border-t border-white/10" />

          {/* ออกจากระบบ */}
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              onLogout?.()
            }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-rose-400 transition hover:bg-rose-500/10"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center">
              <LogOut className="h-4.5 w-4.5" />
            </div>
            <span className="text-sm font-bold">ออกจากระบบ</span>
          </button>
        </div>
      )}
    </div>
  )
}
