# 🖨️ Raspberry Pi 4 — PeriPage A6 Print Server

โค้ด Flask Print Server สำหรับเชื่อมเครื่องพิมพ์ความร้อน **PeriPage A6 (`PeriPage_16C6` / `30:39:3E:00:16:C6`)** เข้ากับหน้า Admin ของเว็บ **Whatever Glitters**

## 1. ติดตั้งไลบรารีบน Raspberry Pi 4
```bash
pip3 install flask flask-cors pillow peripage --break-system-packages
```

## 2. รัน Print Server
```bash
python3 app.py
```
เซิร์ฟเวอร์จะเปิดที่ `http://192.168.1.70:5000` พร้อม Endpoint:
- `GET /api/health` — เช็กสถานะเซิร์ฟเวอร์และชื่อเครื่องปริ้น
- `POST /api/print` — รับรูปภาพแบบ `multipart/form-data` (field `image`) หรือ JSON `{ "image": "data:image/png;base64,...", "copies": 1 }` แล้วแปลงเป็น Grayscale กว้าง `384px` ส่งพิมพ์ออก PeriPage A6 ทันที

## 3. หมายเหตุเรื่อง HTTPS (Mixed Content)
- ถ้าเปิดเว็บผ่าน `http://localhost:5173` หรือ `http://192.168.x.x` ในวง Wi-Fi เดียวกัน สามารถยิงไปที่ `http://192.168.1.70:5000` ได้ทันที
- ถ้าต้องการสั่งพิมพ์จากเว็บจริง `https://s-gyver.github.io/glitters/` ให้เปิด HTTPS บน Pi (เช่นใช้ `cloudflared tunnel --url http://localhost:5000` ฟรี) แล้วนำลิงก์ `https://...trycloudflare.com` มาวางในช่อง **Print Server URL** ในหน้า Admin ได้เลยครับ
