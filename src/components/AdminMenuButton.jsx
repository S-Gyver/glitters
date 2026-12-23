import { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  DownloadCloud,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  Users,
} from 'lucide-react'

const ADMIN_MENU_ITEMS = [
  {
    id: 'dashboard',
    label: 'แดชบอร์ดภาพรวม',
    desc: 'ยอดขาย มูลค่าคลัง และสินค้าใกล้หมด',
    icon: LayoutDashboard,
    color: 'bg-[#D4AF6A]/20 text-[#F7E7B4]',
  },
  {
    id: 'products',
    label: 'คลังสินค้า & เพิ่มสินค้า',
    desc: 'แก้ไขราคา สต็อก รูปภาพ และตัวเลือก',
    icon: Package,
    color: 'bg-amber-500/15 text-[#F5B942]',
  },
  {
    id: 'shopee',
    label: 'นำเข้าจาก Shopee',
    desc: 'ซิงก์และปรับแต่งข้อมูลสินค้าจาก Shopee',
    icon: DownloadCloud,
    color: 'bg-orange-500/15 text-orange-300',
  },
  {
    id: 'orders',
    label: 'คำสั่งซื้อ & จัดส่ง',
    desc: 'ตรวจสลิป อัปเดตสถานะ และเลขพัสดุ',
    icon: ShoppingBag,
    color: 'bg-emerald-500/15 text-emerald-300',
  },
  {
    id: 'users',
    label: 'จัดการผู้ใช้ (Users)',
    desc: 'สมาชิก สิทธิ์ VIP และผู้ดูแลระบบ',
    icon: Users,
    color: 'bg-sky-500/15 text-sky-300',
  },
  {
    id: 'vouchers',
    label: 'โค้ดส่วนลด & โปรโมชัน',
    desc: 'สร้างและจัดการคูปองส่วนลดหน้าร้าน',
    icon: Ticket,
    color: 'bg-pink-500/15 text-pink-300',
  },
  {
    id: 'settings',
    label: 'ตั้งค่าร้านค้า',
    desc: 'ชื่อร้าน บัญชีรับเงิน ค่าส่ง และ LINE',
    icon: Settings,
    color: 'bg-zinc-500/20 text-zinc-200',
  },
]

export default function AdminMenuButton({ onOpenAdmin }) {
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

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="metallic-gold-foil glitter-shimmer flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#FFF3CA]/80 px-3.5 text-xs font-bold text-[#231600] shadow-sm transition hover:scale-[1.03]"
        title="เมนูจัดการหลังบ้าน Admin"
      >
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline">Admin</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-76 overflow-hidden rounded-2xl border border-[#D4AF6A]/40 bg-[#1B1713]/98 p-2 text-[#F7F3EA] shadow-2xl backdrop-blur-md">
          <div className="mb-1 flex items-center justify-between border-b border-white/10 px-3 py-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#F7E7B4]">
              ระบบหลังบ้าน Admin
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onOpenAdmin?.('dashboard')
              }}
              className="cursor-pointer text-[11px] font-semibold text-[#D4AF6A] hover:underline"
            >
              เปิดทั้งหมด →
            </button>
          </div>

          <div className="max-h-[70vh] space-y-0.5 overflow-y-auto">
            {ADMIN_MENU_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    onOpenAdmin?.(item.id)
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-white/8"
                >
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white">{item.label}</div>
                    <div className="truncate text-[10.5px] text-[#B8AFA3]">{item.desc}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
