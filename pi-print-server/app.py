"""
==============================================================================
🖨️ Whatever Glitters — Raspberry Pi 4 PeriPage A6 Print Server (Flask API)
Hardware: Raspberry Pi 4 + PeriPage_16C6 (MAC: 30:39:3E:00:16:C6)
==============================================================================
Install on Raspberry Pi 4:
  pip3 install flask flask-cors pillow peripage --break-system-packages

Run:
  python3 app.py
==============================================================================
"""

import base64
import io
import os
import threading
import time
from flask import Flask, jsonify, make_response, request
from flask_cors import CORS
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
import peripage

# ===== Printer Configuration =====
PRINTER_NAME = os.environ.get("PERIPAGE_NAME", "PeriPage_16C6")
PRINTER_MAC = os.environ.get("PERIPAGE_MAC", "30:39:3E:00:16:C6")
PRINT_WIDTH_PX = 384  # PeriPage A6 (57mm, 203 DPI)
DEFAULT_CONCENTRATION = 2  # 0=อ่อน/เร็ว, 1=กลาง, 2=เข้มจัด/ช้าลง (สูงสุดของ PeriPage A6)
DEFAULT_THRESHOLD = 225    # ดันสูงเป็น 225 เพื่อให้ขอบตัวหนังสือไทยทุกเส้นเป็นสีดำสนิท 100%

app = Flask(__name__)

# Enable CORS for all routes so LAN web apps can call /api/print directly
CORS(app, resources={r"/*": {"origins": "*"}})

# Lock to prevent concurrent Bluetooth print collisions
print_lock = threading.Lock()


@app.after_request
def add_pna_headers(response):
    """Allow Chrome Private Network Access (LAN HTTP fetch from localhost/web)."""
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    response.headers["Access-Control-Allow-Private-Network"] = "true"
    return response


def prepare_thermal_image(
    raw_bytes: bytes,
    target_width: int = PRINT_WIDTH_PX,
    threshold: int = DEFAULT_THRESHOLD,
) -> Image.Image:
    """Convert raw image bytes into razor-sharp 384px pure B&W thermal image (no faint halftone dots)."""
    img = Image.open(io.BytesIO(raw_bytes))

    # Flatten alpha channel onto pure white background
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        bg = Image.new("RGB", img.size, (255, 255, 255))
        if img.mode != "RGBA":
            img = img.convert("RGBA")
        bg.paste(img, mask=img.split()[-1])
        img = bg
    else:
        img = img.convert("RGB")

    # Resize proportionally to exact 384px width
    w, h = img.size
    if w != target_width:
        new_h = max(1, int(round(h * (target_width / float(w)))))
        img = img.resize((target_width, new_h), Image.Resampling.LANCZOS)

    # Convert to grayscale -> sharpen edges -> high contrast -> pure 1-bit solid black (no halftone dithering!)
    gray = ImageOps.grayscale(img)
    gray = gray.filter(ImageFilter.SHARPEN)
    gray = ImageEnhance.Contrast(gray).enhance(2.8)
    t = max(80, min(245, int(threshold or DEFAULT_THRESHOLD)))
    # mode="1" ensures every pixel below threshold burns at 100% solid jet-black
    sharp_bw = gray.point(lambda p: 0 if p < t else 255, mode="1")
    return sharp_bw


def apply_max_darkness(printer, concentration: int = DEFAULT_CONCENTRATION):
    """Apply maximum thermal darkness across different peripage library versions."""
    level = max(0, min(2, int(concentration)))
    applied = False
    for method_name in ("setConcentration", "set_concentration"):
        fn = getattr(printer, method_name, None)
        if callable(fn):
            try:
                fn(level)
                applied = True
                print(f"[PeriPage] Applied {method_name}({level})")
                break
            except Exception as ex:
                print(f"[PeriPage] {method_name} failed: {ex}")

    # Fallback: send raw PeriPage A6 concentration command directly over Bluetooth socket
    if not applied:
        raw_cmd = bytes([0x10, 0xFF, 0x10, 0x00, level])
        for sender_name in ("write", "tell", "send"):
            fn = getattr(printer, sender_name, None)
            if callable(fn):
                try:
                    fn(raw_cmd)
                    print(f"[PeriPage] Sent raw darkness cmd via {sender_name}: {raw_cmd.hex()}")
                    break
                except Exception:
                    pass
    time.sleep(0.08)


def send_to_peripage(
    img: Image.Image,
    copies: int = 1,
    feed_lines: int = 45,
    concentration: int = DEFAULT_CONCENTRATION,
):
    """Connect to PeriPage A6 via Bluetooth, set max darkness/slow speed, and print N copies."""
    copies = max(1, min(50, int(copies or 1)))
    feed_lines = max(0, min(150, int(feed_lines or 45)))
    concentration = max(0, min(2, int(concentration if concentration is not None else DEFAULT_CONCENTRATION)))

    with print_lock:
        printer = peripage.Printer(PRINTER_MAC, peripage.PrinterType.A6)
        printer.connect()
        try:
            printer.reset()
            time.sleep(0.05)
            apply_max_darkness(printer, concentration)
            for _ in range(copies):
                printer.printImage(img)
                if feed_lines > 0:
                    printer.printBreak(feed_lines)
        finally:
            try:
                printer.disconnect()
            except Exception:
                pass


def extract_image_bytes_from_request():
    """Accept either multipart/form-data (field 'image') or JSON ({ 'image': 'data:image/png;base64,...' })."""
    # 1. Multipart form-data file upload
    if "image" in request.files:
        f = request.files["image"]
        raw = f.read()
        copies = int(request.form.get("copies", 1))
        feed_lines = int(request.form.get("feed_lines", 45))
        return raw, copies, feed_lines

    # 2. JSON Base64 payload
    if request.is_json:
        data = request.get_json(silent=True) or {}
        b64 = data.get("image") or data.get("image_base64") or ""
        if not b64:
            raise ValueError("ไม่พบฟิลด์ 'image' ใน JSON")
        if "," in b64 and b64.strip().startswith("data:"):
            b64 = b64.split(",", 1)[1]
        raw = base64.b64decode(b64)
        copies = int(data.get("copies", 1))
        feed_lines = int(data.get("feed_lines", 45))
        return raw, copies, feed_lines

    raise ValueError("กรุณาส่งรูปภาพแบบ multipart/form-data (field: image) หรือ JSON Base64")


@app.route("/", methods=["GET", "POST"])
def index():
    """Keep legacy GET status & POST / upload working."""
    if request.method == "POST":
        try:
            raw, copies, feed_lines = extract_image_bytes_from_request()
            img = prepare_thermal_image(raw)
            send_to_peripage(img, copies=copies, feed_lines=feed_lines)
            return jsonify({"success": True, "message": f"พิมพ์สำเร็จ {copies} ดวง"})
        except Exception as e:
            return jsonify({"success": False, "message": str(e)}), 500

    return f"""
    <!doctype html>
    <html lang="th"><head><meta charset="utf-8"><title>PeriPage Print Server</title></head>
    <body style="font-family:sans-serif;max-width:480px;margin:40px auto;padding:20px;">
      <h2>🖨️ PeriPage A6 Print Server</h2>
      <p>Printer: <b>{PRINTER_NAME}</b> ({PRINTER_MAC})</p>
      <p>API Endpoint: <code>POST /api/print</code> · Health: <code>GET /api/health</code></p>
      <form method="POST" enctype="multipart/form-data">
        <input type="file" name="image" accept="image/*" required />
        <button type="submit">ทดสอบพิมพ์</button>
      </form>
    </body></html>
    """


@app.route("/api/health", methods=["GET", "OPTIONS"])
def api_health():
    if request.method == "OPTIONS":
        return make_response("", 204)
    return jsonify({
        "success": True,
        "status": "online",
        "printer": PRINTER_NAME,
        "mac": PRINTER_MAC,
        "width_px": PRINT_WIDTH_PX,
    })


@app.route("/api/print", methods=["POST", "OPTIONS"])
def api_print():
    if request.method == "OPTIONS":
        return make_response("", 204)
    try:
        raw, copies, feed_lines = extract_image_bytes_from_request()
        if not raw:
            return jsonify({"success": False, "message": "ไฟล์รูปภาพว่างเปล่า"}), 400

        img = prepare_thermal_image(raw)
        send_to_peripage(img, copies=copies, feed_lines=feed_lines)

        return jsonify({
            "success": True,
            "message": f"สั่งพิมพ์ออก {PRINTER_NAME} สำเร็จ ({copies} ดวง)",
            "copies": copies,
            "width_px": img.width,
            "height_px": img.height,
        })
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"พิมพ์ไม่สำเร็จ: {str(e)}"}), 500


if __name__ == "__main__":
    print(f"🖨️ Starting PeriPage Print Server ({PRINTER_NAME} / {PRINTER_MAC}) on 0.0.0.0:5000")
    app.run(host="0.0.0.0", port=5000, debug=False, threaded=True)
