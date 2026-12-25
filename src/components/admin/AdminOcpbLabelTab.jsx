import { useEffect, useMemo, useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import JsBarcode from 'jsbarcode'
import QRCode from 'qrcode'
import {
  AlertTriangle,
  Check,
  Minus,
  Package,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Tag,
  Trash2,
  Wifi,
} from 'lucide-react'
import { STORE_KEYS, fetchSettingValue, formatTHB } from '../../lib/supabaseStore'

const DEFAULTS_STORAGE_KEY = 'wg_ocpb_label_defaults_v1'
const PI_SERVER_STORAGE_KEY = 'wg_pi_print_server_url_v1'
const DEFAULT_PI_URL = 'https://largest-preparing-salmon-egg.trycloudflare.com'

const DEFAULT_OCPB = {
  brand: 'Whatever_Glitters',
  usage: 'สำหรับสวมใส่',
  care: 'ซักมือเบาๆ ห้ามขยี้แรง ห้ามแช่น้ำนาน ห้ามรีดทับลายเลื่อม และงดปั่นแห้ง',
  manufacturer: 'ประเทศจีน',
  distributor: 'Whatever_Glitters',
  distributorAddress: '222/56',
}

const CAT_TO_PRODUCT_TYPE = {
  dress: 'ชุดเดรสแฟชั่นผู้หญิง',
  top: 'เสื้อผ้าแฟชั่นผู้หญิง',
  blazer: 'เสื้อคลุมแฟชั่นผู้หญิง',
  trousers: 'กางเกง/กระโปรงแฟชั่นผู้หญิง',
  set: 'ชุดเซ็ตแฟชั่นผู้หญิง',
  bag: 'เครื่องประดับ/แอคเซสซอรี่แฟชั่น',
}

function parseColorAndSize(variantName = '') {
  const raw = String(variantName || '').trim()
  if (!raw || raw === 'มาตรฐาน') return { color: '-', size: 'FREE' }

  // 2-tier format like "ทอง, XL(อก46")" or "ดำ, M"
  if (raw.includes(',')) {
    const parts = raw.split(',').map((s) => s.trim())
    const color = parts[0] || '-'
    const sizeRaw = parts.slice(1).join(' ')
    return { color, size: extractPureSize(sizeRaw) }
  }

  // Single tier: check if it looks like a pure size
  const pure = extractPureSize(raw, true)
  if (pure) return { color: '-', size: pure }
  return { color: raw, size: 'FREE' }
}

function extractPureSize(raw = '', strict = false) {
  const s = String(raw || '').trim()
  if (!s) return strict ? '' : 'FREE'
  const m = s.match(/\b(4XL|3XL|2XL|XXL|XL|XS|S|M|L|F|FREE(?:\s*SIZE)?|ONE\s*SIZE)\b/i)
  if (m) {
    const token = m[1].toUpperCase().replace(/\s+/g, '')
    if (token === 'FREESIZE' || token === 'ONESIZE') return 'FREE'
    return token
  }
  if (strict) return ''
  // Remove parenthetical measurements like "(อก42")"
  const cleaned = s.replace(/\([^)]*\)/g, '').trim()
  return cleaned || 'FREE'
}

function getBigSizeFontStyle(sizeStr) {
  const clean = String(sizeStr || '').trim().toUpperCase()
  if (clean === 'FREE') return { fontSize: '14pt', lineHeight: 1, letterSpacing: '-0.5px' }
  if (clean.length <= 1) return { fontSize: '36pt', lineHeight: 1, letterSpacing: '-1px' }
  if (clean.length <= 2) return { fontSize: '28pt', lineHeight: 1, letterSpacing: '-1px' }
  if (clean.length <= 3) return { fontSize: '22pt', lineHeight: 1, letterSpacing: '-0.8px' }
  if (clean.length <= 5) return { fontSize: '15pt', lineHeight: 1, letterSpacing: '-0.5px' }
  return { fontSize: '12pt', lineHeight: 1.05, letterSpacing: '-0.3px' }
}

function buildBarcodeSvgMarkup(skuCode) {
  try {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    JsBarcode(svg, String(skuCode || 'WG-001'), {
      format: 'CODE128',
      width: 1.55,
      height: 56,
      displayValue: false,
      margin: 2,
      background: '#ffffff',
      lineColor: '#000000',
    })
    return svg.outerHTML
  } catch {
    return ''
  }
}

export default function AdminOcpbLabelTab({ products = [], storeSettings }) {
  // Load saved shop-level OCPB defaults
  const [savedDefaults, setSavedDefaults] = useState(() => {
    try {
      const raw = localStorage.getItem(DEFAULTS_STORAGE_KEY)
      return raw ? { ...DEFAULT_OCPB, ...JSON.parse(raw) } : DEFAULT_OCPB
    } catch {
      return DEFAULT_OCPB
    }
  })

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedProductId, setSelectedProductId] = useState(() => products[0]?.id || '')
  const [selectedModelIdx, setSelectedModelIdx] = useState(0)

  // Editable label fields
  const [brand, setBrand] = useState(savedDefaults.brand)
  const [productType, setProductType] = useState('เสื้อผ้าแฟชั่นผู้หญิง')
  const [color, setColor] = useState('-')
  const [size, setSize] = useState('FREE')
  const [usage, setUsage] = useState(savedDefaults.usage)
  const [care, setCare] = useState(savedDefaults.care)
  const [manufacturer, setManufacturer] = useState(savedDefaults.manufacturer)
  const [distributor, setDistributor] = useState(savedDefaults.distributor)
  const [distributorAddress, setDistributorAddress] = useState(savedDefaults.distributorAddress)
  const [price, setPrice] = useState('449')
  const [showPrice, setShowPrice] = useState(true)
  const [sku, setSku] = useState('WG-001')

  // Display & Print options
  const [showBigSize, setShowBigSize] = useState(true)
  const [showBarcode, setShowBarcode] = useState(true)
  const [showQr, setShowQr] = useState(true)
  const [printCount, setPrintCount] = useState(1)
  const [paperMode, setPaperMode] = useState('57mm') // '57mm' | 'a4'
  const [printQueue, setPrintQueue] = useState([])
  const [savedToast, setSavedToast] = useState('')

  // Raspberry Pi 4 PeriPage A6 Print Server state
  const [piServerUrl, setPiServerUrl] = useState(() => {
    try {
      return localStorage.getItem(PI_SERVER_STORAGE_KEY) || DEFAULT_PI_URL
    } catch {
      return DEFAULT_PI_URL
    }
  })
  const [piStatus, setPiStatus] = useState(null) // null | { ok: boolean, text: string }
  const [piBusy, setPiBusy] = useState(false)
  const [showPiSettings, setShowPiSettings] = useState(false)

  // Auto-sync latest Pi Cloudflare Tunnel URL from Supabase on mount (so Pi reboots work automatically!)
  useEffect(() => {
    let active = true
    fetchSettingValue(STORE_KEYS.PI_PRINTER, null)
      .then((val) => {
        if (!active || !val) return
        const cloudUrl = typeof val === 'string' ? val : val?.url
        if (cloudUrl && typeof cloudUrl === 'string' && cloudUrl.startsWith('http')) {
          setPiServerUrl(cloudUrl.trim())
          try {
            localStorage.setItem(PI_SERVER_STORAGE_KEY, cloudUrl.trim())
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const stickerPreviewRef = useRef(null)
  const barcodeSvgRef = useRef(null)
  const [qrDataUrl, setQrDataUrl] = useState('')

  const cleanPiUrl = String(piServerUrl || '').trim().replace(/\/+$/, '')
  const isHttpsMixedContentRisk =
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    cleanPiUrl.toLowerCase().startsWith('http://')

  const handleChangePiUrl = (val) => {
    setPiServerUrl(val)
    setPiStatus(null)
    try {
      localStorage.setItem(PI_SERVER_STORAGE_KEY, val.trim())
    } catch {
      // ignore
    }
  }

  const handleTestPiConnection = async () => {
    if (!cleanPiUrl) return
    setPiBusy(true)
    setPiStatus(null)
    try {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 5000)
      const res = await fetch(`${cleanPiUrl}/api/health`, { signal: ctrl.signal })
      clearTimeout(timer)
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.success) {
        setPiStatus({
          ok: true,
          text: `เชื่อมต่อสำเร็จ: ${data.printer || 'PeriPage A6'} (${data.mac || 'พร้อมพิมพ์'})`,
        })
      } else {
        setPiStatus({ ok: false, text: `เซิร์ฟเวอร์ตอบกลับ HTTP ${res.status}` })
      }
    } catch (err) {
      setPiStatus({
        ok: false,
        text: isHttpsMixedContentRisk
          ? 'เชื่อมต่อไม่ได้ (ติด Mixed Content: หน้าเว็บเป็น HTTPS แต่ Pi เป็น HTTP)'
          : `เชื่อมต่อ Pi ไม่ได้ (${err?.name === 'AbortError' ? 'หมดเวลา 5 วินาที' : err?.message || 'ตรวจ IP/Wi-Fi'})`,
      })
    } finally {
      setPiBusy(false)
    }
  }

  const captureStickerAs384Base64 = async (el) => {
    if (!el) throw new Error('ไม่พบตัวอย่างฉลากสำหรับแปลงเป็นรูปภาพ')
    const rawCanvas = await html2canvas(el, {
      backgroundColor: '#ffffff',
      scale: 3,
      useCORS: true,
      logging: false,
      onclone: (clonedDoc) => {
        // Strip Tailwind v4 stylesheets (which contain oklch() unsupported by html2canvas)
        clonedDoc.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
          const href = node.getAttribute?.('href') || ''
          if (href.includes('fonts.googleapis.com')) return
          node.remove()
        })
        if (clonedDoc.body) {
          clonedDoc.body.style.backgroundColor = '#ffffff'
          clonedDoc.body.style.color = '#000000'
          clonedDoc.body.style.margin = '0'
        }
        // Remove outer preview border/shadow and compensate html2canvas baseline shift on big size text
        const clonedSticker = clonedDoc.querySelector('[data-ocpb-sticker="1"]')
        if (clonedSticker) {
          clonedSticker.style.border = 'none'
          clonedSticker.style.borderRadius = '0'
          clonedSticker.style.boxShadow = 'none'
        }
        const clonedBigSize = clonedDoc.querySelector('[data-ocpb-big-size="1"]')
        if (clonedBigSize) {
          clonedBigSize.style.transform = 'translateY(-6px)'
        }
      },
    })
    const targetW = 384
    const targetH = Math.max(1, Math.round((rawCanvas.height * targetW) / rawCanvas.width))
    const outCanvas = document.createElement('canvas')
    outCanvas.width = targetW
    outCanvas.height = targetH
    const ctx = outCanvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, targetW, targetH)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(rawCanvas, 0, 0, targetW, targetH)
    return outCanvas.toDataURL('image/png')
  }

  const handlePrintToPi = async () => {
    if (!cleanPiUrl || piBusy) return
    setPiBusy(true)
    setPiStatus(null)
    try {
      const base64Image = await captureStickerAs384Base64(stickerPreviewRef.current)
      const copies = Math.max(1, Math.min(50, Number(printCount) || 1))
      const res = await fetch(`${cleanPiUrl}/api/print`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: base64Image,
          copies,
          feed_lines: 45,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        throw new Error(data.message || `HTTP ${res.status}`)
      }
      const msg = data.message || `สั่งพิมพ์ออก PeriPage A6 สำเร็จ (${copies} ดวง)`
      setPiStatus({ ok: true, text: msg })
      setSavedToast(msg)
      setTimeout(() => setSavedToast(''), 3000)
    } catch (err) {
      const errText = isHttpsMixedContentRisk
        ? 'ส่งพิมพ์ไม่สำเร็จ: เบราว์เซอร์บล็อก HTTP จากหน้า HTTPS (ให้เปิดผ่าน http://localhost หรือใช้ HTTPS บน Pi)'
        : `ส่งพิมพ์ไปที่ Pi ไม่สำเร็จ: ${err?.message || 'ตรวจการเชื่อมต่อ Wi-Fi'}`
      setPiStatus({ ok: false, text: errText })
    } finally {
      setPiBusy(false)
    }
  }

  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return products.slice(0, 40)
    const q = searchQuery.trim().toLowerCase()
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          String(p.sku || '').toLowerCase().includes(q) ||
          String(p.categoryLabel || '').toLowerCase().includes(q) ||
          (p.models || []).some((m) => String(m.sku || '').toLowerCase().includes(q)),
      )
      .slice(0, 50)
  }, [products, searchQuery])

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0] || null,
    [products, selectedProductId],
  )

  // Auto-populate fields whenever selected product or variant changes
  useEffect(() => {
    if (!selectedProduct) return
    const models = selectedProduct.models?.length ? selectedProduct.models : []
    const activeModel = models[selectedModelIdx] || models[0] || null

    setProductType(CAT_TO_PRODUCT_TYPE[selectedProduct.category] || 'เสื้อผ้าแฟชั่นผู้หญิง')
    const parsed = parseColorAndSize(activeModel?.name || selectedProduct.sizes?.[0] || '')
    setColor(parsed.color)
    setSize(parsed.size)
    const resolvedPrice = activeModel?.price > 0 ? activeModel.price : selectedProduct.price || 0
    setPrice(String(resolvedPrice))
    setSku(activeModel?.sku || selectedProduct.sku || selectedProduct.id || 'WG-001')
    setCare(selectedProduct.careInstructions || savedDefaults.care)
  }, [selectedProduct, selectedModelIdx, savedDefaults.care])

  // Render live SVG Barcode + QR Code whenever sku changes
  useEffect(() => {
    const code = String(sku || 'WG-001').trim() || 'WG-001'
    if (barcodeSvgRef.current && showBarcode) {
      try {
        JsBarcode(barcodeSvgRef.current, code, {
          format: 'CODE128',
          width: 1.55,
          height: 54,
          displayValue: false,
          margin: 2,
          background: '#ffffff',
          lineColor: '#000000',
        })
      } catch {
        // Fallback if invalid chars
      }
    }
    if (showQr) {
      QRCode.toDataURL(code, { width: 116, margin: 1, errorCorrectionLevel: 'M' })
        .then((url) => setQrDataUrl(url))
        .catch(() => setQrDataUrl(''))
    }
  }, [sku, showBarcode, showQr])

  const handleSelectProduct = (prod) => {
    setSelectedProductId(prod.id)
    setSelectedModelIdx(0)
  }

  const handleSaveShopDefaults = () => {
    const next = { brand, usage, care, manufacturer, distributor, distributorAddress }
    setSavedDefaults(next)
    try {
      localStorage.setItem(DEFAULTS_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
    setSavedToast('บันทึกค่าเริ่มต้นร้านค้าสำหรับฉลาก สคบ. แล้ว')
    setTimeout(() => setSavedToast(''), 2200)
  }

  const handleResetDefaults = () => {
    setBrand(DEFAULT_OCPB.brand)
    setUsage(DEFAULT_OCPB.usage)
    setCare(DEFAULT_OCPB.care)
    setManufacturer(DEFAULT_OCPB.manufacturer)
    setDistributor(DEFAULT_OCPB.distributor)
    setDistributorAddress(DEFAULT_OCPB.distributorAddress)
  }

  const buildCurrentLabelItem = () => ({
    uid: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    brand: brand.trim() || storeSettings?.storeName || 'Whatever_Glitters',
    productType: productType.trim() || 'เสื้อผ้าแฟชั่นผู้หญิง',
    color: color.trim() || '-',
    size: size.trim() || 'FREE',
    usage: usage.trim() || 'สำหรับสวมใส่',
    care: care.trim(),
    manufacturer: manufacturer.trim() || 'ประเทศจีน',
    distributor: distributor.trim() || 'Whatever_Glitters',
    distributorAddress: distributorAddress.trim(),
    priceText: showPrice && Number(price) > 0 ? `฿${Number(price).toLocaleString('th-TH')} บาท` : 'ระบุ ณ จุดขาย',
    sku: sku.trim() || 'WG-001',
    showBigSize,
    showBarcode,
    showQr,
    copies: Math.max(1, Math.min(200, Number(printCount) || 1)),
    productName: selectedProduct?.name || '',
  })

  const handleAddToQueue = () => {
    const item = buildCurrentLabelItem()
    setPrintQueue((prev) => [...prev, item])
    setSavedToast(`เพิ่ม "${item.sku}" (${item.copies} ดวง) เข้าคิวพิมพ์แล้ว`)
    setTimeout(() => setSavedToast(''), 2000)
  }

  const escapeHtml = (str) =>
    String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')

  const executePrintLabels = async (itemsList) => {
    if (!itemsList.length) return

    // Pre-generate barcode SVG & QR dataURL for every distinct item
    const prepared = await Promise.all(
      itemsList.map(async (item) => {
        const barcodeHtml = item.showBarcode ? buildBarcodeSvgMarkup(item.sku) : ''
        const qrImg = item.showQr
          ? await QRCode.toDataURL(item.sku, { width: 116, margin: 1, errorCorrectionLevel: 'M' }).catch(() => '')
          : ''
        return { ...item, barcodeHtml, qrImg }
      }),
    )

    // Expand copies
    const expanded = []
    prepared.forEach((item) => {
      for (let i = 0; i < (item.copies || 1); i++) expanded.push(item)
    })

    const isA4 = paperMode === 'a4'
    const stickerHtml = expanded
      .map((it) => {
        const bsStyle = getBigSizeFontStyle(it.size)
        return `
          <div class="print-page-sticker">
            <div class="sticker-line-brand">
              <span class="sticker-tag-lbl">ชื่อแบรนด์ :</span>
              <span class="sticker-val-brand">${escapeHtml(it.brand)}</span>
            </div>
            <div class="sticker-line">
              <span class="sticker-tag-lbl">ประเภทสินค้า :</span>
              <span class="sticker-val">${escapeHtml(it.productType)}</span>
            </div>
            <div class="sticker-middle-row">
              <div class="sticker-middle-left">
                <div class="sticker-line">
                  <span class="sticker-tag-lbl">สี :</span>
                  <span class="sticker-val">${escapeHtml(it.color)}</span>
                </div>
                <div class="sticker-line">
                  <span class="sticker-tag-lbl">ขนาด / ไซต์ :</span>
                  <span class="sticker-val">${escapeHtml(it.size)}</span>
                </div>
                <div class="sticker-line">
                  <span class="sticker-tag-lbl">วิธีใช้ :</span>
                  <span class="sticker-val">${escapeHtml(it.usage)}</span>
                </div>
              </div>
              ${
                it.showBigSize && it.size
                  ? `<div class="sticker-big-size" style="font-size:${bsStyle.fontSize};line-height:${bsStyle.lineHeight};letter-spacing:${bsStyle.letterSpacing};">${escapeHtml(it.size)}</div>`
                  : ''
              }
            </div>
            ${
              it.care
                ? `<div class="sticker-line-care"><span class="sticker-tag-lbl">ข้อแนะนำ :</span><span class="sticker-val">${escapeHtml(it.care)}</span></div>`
                : ''
            }
            <div class="sticker-line">
              <span class="sticker-tag-lbl">ผู้ผลิต :</span>
              <span class="sticker-val">${escapeHtml(it.manufacturer)}</span>
            </div>
            <div class="sticker-line-distributor">
              <div><span class="sticker-tag-lbl">ผู้จัดจำหน่าย :</span><span class="sticker-val">${escapeHtml(it.distributor)}</span></div>
              ${it.distributorAddress ? `<div class="sticker-val-address">${escapeHtml(it.distributorAddress)}</div>` : ''}
            </div>
            <div class="sticker-line-price">
              <span class="sticker-tag-lbl">ราคา :</span>
              <span class="sticker-val">${escapeHtml(it.priceText)}</span>
            </div>
            <div class="sticker-barcode-section">
              <div class="sticker-sku-line"><span>SKU: </span><strong>${escapeHtml(it.sku)}</strong></div>
              ${it.barcodeHtml ? `<div class="sticker-barcode-wrapper">${it.barcodeHtml}</div>` : ''}
              ${it.qrImg ? `<div class="sticker-qr-wrapper"><img src="${it.qrImg}" width="54" height="54" /></div>` : ''}
            </div>
            ${!isA4 ? '<div class="tear-feed-spacer"></div>' : ''}
          </div>
        `
      })
      .join('')

    let iframe = document.getElementById('wgOcpbPrintIframe')
    if (iframe) iframe.remove()
    iframe = document.createElement('iframe')
    iframe.id = 'wgOcpbPrintIframe'
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;'
    document.body.appendChild(iframe)

    const doc = iframe.contentWindow.document
    doc.open()
    doc.write(`<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8" />
<title>พิมพ์ฉลาก สคบ. Whatever Glitters</title>
<link href="https://fonts.googleapis.com/css2?family=Kanit:wght@600;700;800&family=Prompt:wght@600;700;800&display=swap" rel="stylesheet" />
<style>
  @page { margin: ${isA4 ? '8mm' : '0mm'} !important; size: ${isA4 ? 'A4 portrait' : 'auto'}; }
  * { box-sizing: border-box; }
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    color: #000000 !important;
    font-family: 'Kanit', 'Prompt', -apple-system, sans-serif !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  ${
    isA4
      ? `.a4-grid { display: grid; grid-template-columns: repeat(3, 57mm); gap: 6mm; justify-content: center; }
         .print-page-sticker { width: 57mm; padding: 3mm 4mm; border: 1px dashed #999; break-inside: avoid; page-break-inside: avoid; }`
      : `.print-page-sticker { width: 57mm !important; max-width: 57mm !important; padding: 2.5mm 5mm 0mm 5mm !important; margin: 0 auto !important; page-break-inside: avoid !important; }
         .print-page-sticker:not(:last-child) { page-break-after: always !important; break-after: page !important; }`
  }
  .print-page-sticker { font-size: 7.2pt; line-height: 1.3; font-weight: 700; }
  .sticker-line-brand { font-size: 8.8pt; line-height: 1.25; margin-bottom: 2.5px; font-weight: 800; }
  .sticker-line-brand .sticker-tag-lbl, .sticker-val-brand { font-size: 9.2pt; font-weight: 800; }
  .sticker-tag-lbl { font-weight: 800; color: #000; margin-right: 3px; font-size: 7.2pt; }
  .sticker-val { color: #000; font-weight: 700; font-size: 7.2pt; }
  .sticker-line { margin-bottom: 2px; line-height: 1.28; }
  .sticker-middle-row { display: flex; flex-direction: row; align-items: center; justify-content: space-between; margin: 1px 0; width: 100%; }
  .sticker-middle-left { flex: 1 1 auto; min-width: 0; padding-right: 4px; }
  .sticker-big-size { flex: 0 0 auto; font-weight: 900; font-family: 'Arial Black', Impact, sans-serif; color: #000; text-align: right; display: flex; align-items: center; justify-content: flex-end; }
  .sticker-line-care { margin-bottom: 2.5px; line-height: 1.25; font-size: 6.5pt; }
  .sticker-line-care .sticker-tag-lbl { font-size: 6.8pt; }
  .sticker-line-care .sticker-val { font-size: 6.5pt; }
  .sticker-line-distributor { margin-bottom: 2px; line-height: 1.25; font-size: 6.8pt; }
  .sticker-val-address { font-size: 6.5pt; line-height: 1.24; padding-left: 2px; margin-top: 1.5px; word-break: break-word; }
  .sticker-line-price { margin: 2.5px 0; font-size: 8.5pt; font-weight: 800; }
  .sticker-line-price .sticker-val { font-size: 8.8pt; font-weight: 800; }
  .sticker-barcode-section { border-top: 1px dashed #000; padding-top: 2px; margin-top: 2.5px; text-align: center; }
  .sticker-sku-line { font-weight: 800; font-size: 7.2pt; margin-bottom: 2px; }
  .sticker-barcode-wrapper svg { max-width: 100%; height: 10mm; display: block; margin: 0 auto; }
  .sticker-qr-wrapper { margin-top: 3px; text-align: center; }
  .sticker-qr-wrapper img { display: block; margin: 0 auto; }
  .tear-feed-spacer { height: 8mm; display: block; }
</style>
</head>
<body>
  ${isA4 ? `<div class="a4-grid">${stickerHtml}</div>` : stickerHtml}
</body>
</html>`)
    doc.close()

    setTimeout(() => {
      iframe.contentWindow.focus()
      iframe.contentWindow.print()
    }, 350)
  }

  const bigSizeStyle = getBigSizeFontStyle(size)
  const totalQueuedLabels = printQueue.reduce((s, q) => s + (q.copies || 1), 0)

  return (
    <div className="space-y-5">
      {savedToast && (
        <div className="flex items-center gap-2 rounded-lg border border-champagne/60 bg-primary px-4 py-2.5 text-xs font-semibold text-gold-foil shadow-md">
          <Check className="h-4 w-4 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        {/* LEFT COLUMN (7 cols): Product Picker + Editable OCPB Form */}
        <div className="space-y-4 xl:col-span-7">
          {/* 1. เลือกสินค้าจากคลัง */}
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-secondary" />
                <h2 className="text-sm font-bold text-on-surface">1. เลือกสินค้าจากคลัง ({products.length} รายการ)</h2>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-on-surface-variant" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาชื่อสินค้า หรือรหัส SKU..."
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-1.5 pl-8 pr-3 text-xs outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="grid max-h-52 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredProducts.map((p) => {
                const active = selectedProduct?.id === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProduct(p)}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-2 text-left transition ${
                      active
                        ? 'border-champagne bg-secondary-container/50 ring-1 ring-champagne'
                        : 'border-outline-variant/60 bg-surface-container-low hover:border-primary'
                    }`}
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded border border-outline-variant bg-white">
                      {p.image && <img src={p.image} alt={p.name} className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-on-surface">{p.name}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-on-surface-variant">
                        <span className="font-bold text-secondary">{p.sku || p.id}</span>
                        <span>·</span>
                        <span>{formatTHB(p.price)}</span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Variant Pills of Selected Product */}
            {selectedProduct?.models?.length > 0 && (
              <div className="mt-3 border-t border-outline-variant/60 pt-3">
                <div className="mb-2 text-[11px] font-semibold text-on-surface-variant">
                  เลือกตัวเลือก สี / ไซส์ ({selectedProduct.models.length} แบบ):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedProduct.models.map((m, idx) => {
                    const active = idx === selectedModelIdx
                    return (
                      <button
                        key={`${m.sku || m.name}-${idx}`}
                        type="button"
                        onClick={() => setSelectedModelIdx(idx)}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                          active
                            ? 'border-primary bg-primary text-gold-foil'
                            : 'border-outline-variant bg-surface-container-low text-on-surface hover:border-primary'
                        }`}
                      >
                        {m.name} {m.sku ? `(${m.sku})` : ''}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 2. แก้ไขข้อความฉลาก สคบ. */}
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-secondary" />
                <h2 className="text-sm font-bold text-on-surface">2. ข้อมูลบนฉลาก สคบ. (แก้ไขได้ทุกช่อง)</h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSaveShopDefaults}
                  className="cursor-pointer rounded-md border border-champagne bg-secondary-container/60 px-2.5 py-1 text-[11px] font-semibold text-on-secondary-container hover:bg-secondary-container"
                >
                  บันทึกเป็นค่าเริ่มต้นร้าน
                </button>
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  title="รีเซ็ตข้อความค่าเริ่มต้น"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-outline-variant px-2 py-1 text-[11px] text-on-surface-variant hover:border-primary"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold text-on-surface-variant">ชื่อแบรนด์</label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-on-surface-variant">ประเภทสินค้า</label>
                <input
                  type="text"
                  value={productType}
                  onChange={(e) => setProductType(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-on-surface-variant">สี</label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-on-surface-variant">ขนาด / ไซต์ (แสดงป้ายตัวใหญ่ด้วย)</label>
                <input
                  type="text"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  placeholder="S, M, L, XL, FREE"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-bold outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-on-surface-variant">วิธีใช้</label>
                <input
                  type="text"
                  value={usage}
                  onChange={(e) => setUsage(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-on-surface-variant">ผู้ผลิต</label>
                <input
                  type="text"
                  value={manufacturer}
                  onChange={(e) => setManufacturer(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-on-surface-variant">ข้อแนะนำ / การดูแลรักษา</label>
                <textarea
                  rows={2}
                  value={care}
                  onChange={(e) => setCare(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-on-surface-variant">ผู้จัดจำหน่าย</label>
                <input
                  type="text"
                  value={distributor}
                  onChange={(e) => setDistributor(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-on-surface-variant">ที่อยู่ผู้จัดจำหน่าย</label>
                <input
                  type="text"
                  value={distributorAddress}
                  onChange={(e) => setDistributorAddress(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 outline-none focus:border-primary"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="font-semibold text-on-surface-variant">ราคา (บาท)</label>
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-secondary">
                    <input
                      type="checkbox"
                      checked={showPrice}
                      onChange={(e) => setShowPrice(e.target.checked)}
                    />
                    แสดงราคา
                  </label>
                </div>
                <input
                  type="number"
                  min={0}
                  disabled={!showPrice}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono outline-none focus:border-primary disabled:opacity-50"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-on-surface-variant">รหัส SKU (บาร์โค้ด + QR)</label>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono font-bold outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          {/* 3. คิวพิมพ์รวม (Batch Queue) */}
          {printQueue.length > 0 && (
            <div className="rounded-xl border border-champagne/60 bg-surface-container-lowest p-4 shadow-xs">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-secondary" />
                  <h2 className="text-sm font-bold text-on-surface">
                    คิวพิมพ์รวม ({printQueue.length} แบบ · รวม {totalQueuedLabels} ดวง)
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPrintQueue([])}
                    className="cursor-pointer rounded-md border border-outline-variant px-2.5 py-1 text-[11px] text-on-surface-variant hover:border-error hover:text-error"
                  >
                    ล้างคิว
                  </button>
                  <button
                    type="button"
                    onClick={() => executePrintLabels(printQueue)}
                    className="metallic-gold-foil glitter-shimmer inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-bold text-[#231600]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    พิมพ์ทั้งคิว ({totalQueuedLabels} ดวง)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                {printQueue.map((q) => (
                  <div
                    key={q.uid}
                    className="flex items-center justify-between gap-2 rounded-lg border border-outline-variant/60 bg-surface-container-low px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-secondary">{q.sku}</span>
                      <span className="mx-1.5 text-on-surface-variant">·</span>
                      <span className="font-semibold text-on-surface">
                        สี {q.color} / ไซส์ {q.size}
                      </span>
                      <span className="ml-2 rounded bg-surface-container-high px-1.5 py-0.5 font-mono text-[10px]">
                        ×{q.copies} ดวง
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrintQueue((prev) => prev.filter((x) => x.uid !== q.uid))}
                      className="cursor-pointer rounded p-1 text-on-surface-variant hover:bg-error-container hover:text-on-error-container"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (5 cols): Sticky 1:1 Thermal Label Preview & Print Controls */}
        <div className="space-y-4 xl:sticky xl:top-20 xl:col-span-5">
          {/* Print Controls Card */}
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-on-surface">
                <Printer className="h-4 w-4 text-secondary" />
                ตั้งค่าการพิมพ์ฉลาก สคบ.
              </span>
              <span className="rounded border border-champagne/60 bg-secondary-container/50 px-2 py-0.5 font-mono text-[10px] font-bold text-on-secondary-container">
                {paperMode === '57mm' ? '57mm Thermal Roll' : 'A4 (3 คอลัมน์)'}
              </span>
            </div>

            {/* Paper size selector */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setPaperMode('57mm')}
                className={`cursor-pointer rounded-lg border py-2 font-semibold transition ${
                  paperMode === '57mm'
                    ? 'border-primary bg-primary text-gold-foil'
                    : 'border-outline-variant bg-surface-container-low text-on-surface'
                }`}
              >
                สติ๊กเกอร์ม้วน 57mm (PeriPage)
              </button>
              <button
                type="button"
                onClick={() => setPaperMode('a4')}
                className={`cursor-pointer rounded-lg border py-2 font-semibold transition ${
                  paperMode === 'a4'
                    ? 'border-primary bg-primary text-gold-foil'
                    : 'border-outline-variant bg-surface-container-low text-on-surface'
                }`}
              >
                กระดาษ A4 (หลายดวง)
              </button>
            </div>

            {/* Quantity & Display Toggles */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-outline-variant bg-surface-container-low p-2.5">
                <label className="mb-1 block text-[11px] font-semibold text-on-surface-variant">
                  จำนวนที่พิมพ์ (ดวง)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPrintCount((c) => Math.max(1, c - 1))}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-outline-variant bg-white font-bold"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={printCount}
                    onChange={(e) => setPrintCount(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
                    className="w-14 bg-transparent text-center font-mono text-sm font-bold outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setPrintCount((c) => Math.min(200, c + 1))}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-outline-variant bg-white font-bold"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col justify-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-low p-2.5 text-[11px]">
                <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-on-surface">
                  <input type="checkbox" checked={showBigSize} onChange={(e) => setShowBigSize(e.target.checked)} />
                  ไซส์ตัวใหญ่ (S/M/L)
                </label>
                <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-on-surface">
                  <input type="checkbox" checked={showBarcode} onChange={(e) => setShowBarcode(e.target.checked)} />
                  แสดงบาร์โค้ด
                </label>
                <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-on-surface">
                  <input type="checkbox" checked={showQr} onChange={(e) => setShowQr(e.target.checked)} />
                  แสดง QR Code
                </label>
              </div>
            </div>

            {/* Raspberry Pi 4 — PeriPage A6 Direct Print Server Panel */}
            <div className="space-y-2 rounded-lg border border-champagne/60 bg-secondary-container/25 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-on-surface">
                  <Wifi className="h-3.5 w-3.5 text-secondary" />
                  PeriPage A6
                </span>
                <button
                  type="button"
                  onClick={() => setShowPiSettings((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-outline-variant bg-white px-2 py-0.5 text-[10.5px] font-semibold text-on-surface hover:border-primary"
                >
                  <Settings className="h-3 w-3" />
                  {showPiSettings ? 'ซ่อนตั้งค่า' : 'ตั้งค่า IP / ทดสอบ'}
                </button>
              </div>

              {showPiSettings && (
                <div className="space-y-2 rounded-md border border-outline-variant/70 bg-white/80 p-2.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="url"
                      value={piServerUrl}
                      onChange={(e) => handleChangePiUrl(e.target.value)}
                      placeholder="http://192.168.1.70:5000"
                      className="flex-1 rounded-md border border-outline-variant bg-white px-2.5 py-1.5 font-mono text-[11px] outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      disabled={piBusy || !cleanPiUrl}
                      onClick={handleTestPiConnection}
                      className="cursor-pointer rounded-md border border-outline-variant bg-surface-container-low px-2.5 py-1.5 text-[10.5px] font-semibold text-on-surface hover:border-primary disabled:opacity-50"
                    >
                      {piBusy ? 'กำลังเช็ก...' : 'ทดสอบเชื่อมต่อ'}
                    </button>
                    {piServerUrl !== DEFAULT_PI_URL && (
                      <button
                        type="button"
                        onClick={() => handleChangePiUrl(DEFAULT_PI_URL)}
                        className="cursor-pointer rounded-md border border-outline-variant bg-white px-2 py-1.5 text-[10px] font-semibold text-on-surface-variant"
                        title="คืนค่า IP เริ่มต้น"
                      >
                        ค่าเริ่มต้น
                      </button>
                    )}
                  </div>

                  {isHttpsMixedContentRisk && (
                    <div className="flex items-start gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10.5px] text-amber-900">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>
                        หน้าเว็บนี้เปิดแบบ <strong>HTTPS</strong> เบราว์เซอร์จะบล็อกการยิงไปที่ <code>http://192.168.x.x</code> แนะนำให้ใช้ลิงก์ HTTPS (Cloudflare Tunnel) ของ Pi แทนครับ
                      </span>
                    </div>
                  )}
                </div>
              )}

              {piStatus && (
                <div
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold ${
                    piStatus.ok
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  {piStatus.ok ? '🟢 ' : '🔴 '}
                  {piStatus.text}
                </div>
              )}

              <button
                type="button"
                disabled={piBusy || !cleanPiUrl}
                onClick={handlePrintToPi}
                className="metallic-gold-foil glitter-shimmer flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold text-[#231600] shadow-sm transition hover:brightness-105 disabled:opacity-50"
              >
                <Printer className="h-4 w-4" />
                {piBusy ? 'กำลังแปลงภาพ 384px และส่งพิมพ์...' : `พิมพ์ออก PeriPage A6 (${printCount} ดวง)`}
              </button>
            </div>

            {/* Browser Print + Add to Queue buttons */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => executePrintLabels([buildCurrentLabelItem()])}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-low py-2 text-xs font-bold text-on-surface transition hover:border-primary"
              >
                <Printer className="h-3.5 w-3.5" />
                พิมพ์ผ่านเบราว์เซอร์ ({printCount} ดวง)
              </button>
              <button
                type="button"
                onClick={handleAddToQueue}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-primary bg-primary py-2 text-xs font-bold text-gold-foil transition hover:bg-primary-container"
              >
                <Plus className="h-3.5 w-3.5" />
                เพิ่มเข้าคิวพิมพ์รวม
              </button>
            </div>
          </div>

          {/* Live 57mm Thermal Sticker Preview Stage */}
          <div className="rounded-xl border border-outline-variant bg-[#E6E5E2] p-5 shadow-inner">
            <div className="mb-2.5 text-center text-[11px] font-semibold text-[#5A5550]">
              ตัวอย่างฉลาก สคบ. ขนาดจริง 57mm (1:1 Thermal Preview)
            </div>

            <div
              ref={stickerPreviewRef}
              data-ocpb-sticker="1"
              style={{
                width: '57mm',
                maxWidth: '100%',
                margin: '0 auto',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#000000',
                boxShadow: '0 8px 20px rgba(0,0,0,0.12)',
                padding: '2.5mm 5mm 4mm 5mm',
                fontFamily: "'Prompt', sans-serif",
                fontSize: '7.2pt',
                lineHeight: 1.3,
                fontWeight: 700,
                boxSizing: 'border-box',
              }}
            >
              {/* 1. ชื่อแบรนด์ */}
              <div style={{ fontSize: '9pt', lineHeight: 1.25, marginBottom: '2.5px', fontWeight: 800 }}>
                <span style={{ marginRight: '3px' }}>ชื่อแบรนด์ :</span>
                <span>{brand || 'Whatever_Glitters'}</span>
              </div>

              {/* 2. ประเภทสินค้า */}
              <div style={{ marginBottom: '2px' }}>
                <span style={{ fontWeight: 800, marginRight: '3px' }}>ประเภทสินค้า :</span>
                <span>{productType}</span>
              </div>

              {/* 3 & 4. สี, ขนาด, วิธีใช้ + ป้ายไซส์ตัวใหญ่ */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '1px 0 4px 0' }}>
                <div style={{ flex: '1 1 auto', minWidth: 0, paddingRight: '4px' }}>
                  <div style={{ marginBottom: '2px' }}>
                    <span style={{ fontWeight: 800, marginRight: '3px' }}>สี :</span>
                    <span>{color || '-'}</span>
                  </div>
                  <div style={{ marginBottom: '2px' }}>
                    <span style={{ fontWeight: 800, marginRight: '3px' }}>ขนาด / ไซต์ :</span>
                    <span>{size || 'FREE'}</span>
                  </div>
                  <div style={{ marginBottom: '2px' }}>
                    <span style={{ fontWeight: 800, marginRight: '3px' }}>วิธีใช้ :</span>
                    <span>{usage}</span>
                  </div>
                </div>
                {showBigSize && size && (
                  <div
                    data-ocpb-big-size="1"
                    style={{
                      flex: '0 0 auto',
                      fontWeight: 900,
                      fontFamily: "'Arial Black', Impact, sans-serif",
                      color: '#000',
                      textAlign: 'right',
                      paddingBottom: '2px',
                      ...bigSizeStyle,
                    }}
                  >
                    {size}
                  </div>
                )}
              </div>

              {/* 5. ข้อแนะนำ */}
              {care && (
                <div style={{ marginBottom: '2.5px', lineHeight: 1.25, fontSize: '6.5pt' }}>
                  <span style={{ fontWeight: 800, marginRight: '3px', fontSize: '6.8pt' }}>ข้อแนะนำ :</span>
                  <span>{care}</span>
                </div>
              )}

              {/* 6. ผู้ผลิต */}
              <div style={{ marginBottom: '2px' }}>
                <span style={{ fontWeight: 800, marginRight: '3px' }}>ผู้ผลิต :</span>
                <span>{manufacturer}</span>
              </div>

              {/* 7. ผู้จัดจำหน่าย */}
              <div style={{ marginBottom: '2px', lineHeight: 1.25, fontSize: '6.8pt' }}>
                <div>
                  <span style={{ fontWeight: 800, marginRight: '3px', fontSize: '7.2pt' }}>ผู้จัดจำหน่าย :</span>
                  <span>{distributor}</span>
                </div>
                {distributorAddress && (
                  <div style={{ fontSize: '6.5pt', paddingLeft: '2px', marginTop: '1.5px', wordBreak: 'break-word' }}>
                    {distributorAddress}
                  </div>
                )}
              </div>

              {/* 8. ราคา */}
              <div style={{ margin: '2.5px 0', fontSize: '8.5pt', fontWeight: 800 }}>
                <span style={{ marginRight: '3px' }}>ราคา :</span>
                <span>
                  {showPrice && Number(price) > 0
                    ? `฿${Number(price).toLocaleString('th-TH')} บาท`
                    : 'ระบุ ณ จุดขาย'}
                </span>
              </div>

              {/* 9. บาร์โค้ด & QR & SKU */}
              <div style={{ borderTop: '1px dashed #000', paddingTop: '2.5px', marginTop: '2.5px', textAlign: 'center' }}>
                <div style={{ fontSize: '7.2pt', fontWeight: 800, marginBottom: '2px' }}>
                  <span>SKU: </span>
                  <strong>{sku || 'WG-001'}</strong>
                </div>
                {showBarcode && (
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <svg ref={barcodeSvgRef} style={{ maxWidth: '100%', height: '38px' }} />
                  </div>
                )}
                {showQr && qrDataUrl && (
                  <div style={{ marginTop: '3px', display: 'flex', justifyContent: 'center' }}>
                    <img src={qrDataUrl} alt="QR SKU" style={{ width: '54px', height: '54px' }} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
