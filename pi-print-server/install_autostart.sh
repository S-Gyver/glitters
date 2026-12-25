#!/usr/bin/env bash
set -e

USER_NAME="$(whoami)"
HOME_DIR="$HOME"
RAW_BASE="https://raw.githubusercontent.com/S-Gyver/glitters/main/pi-print-server"

echo "============================================================"
echo "  Whatever Glitters - PeriPage A6 Auto-Start Installer"
echo "  User: $USER_NAME | Home: $HOME_DIR"
echo "============================================================"

# 1. Stop any manually running app.py or cloudflared
pkill -f "python3.*app.py" 2>/dev/null || true
pkill -f "cloudflared tunnel" 2>/dev/null || true
pkill -f "auto_tunnel.py" 2>/dev/null || true

# 2. Download latest app.py & auto_tunnel.py
echo "[1/4] Downloading app.py & auto_tunnel.py..."
curl -fsSL "$RAW_BASE/app.py" -o "$HOME_DIR/app.py"
curl -fsSL "$RAW_BASE/auto_tunnel.py" -o "$HOME_DIR/auto_tunnel.py"

# 3. Ensure cloudflared binary exists
if [ ! -x "$HOME_DIR/cloudflared" ]; then
  echo "[2/4] Downloading cloudflared..."
  ARCH="$(uname -m)"
  if [ "$ARCH" = "aarch64" ] || [ "$ARCH" = "arm64" ]; then
    CF_ARCH="arm64"
  else
    CF_ARCH="arm"
  fi
  curl -fsSL "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${CF_ARCH}" -o "$HOME_DIR/cloudflared"
  chmod +x "$HOME_DIR/cloudflared"
else
  echo "[2/4] cloudflared already installed."
fi

# 4. Create systemd services for auto-boot
echo "[3/4] Installing systemd auto-start services..."

sudo tee /etc/systemd/system/peripage-server.service > /dev/null << EOF
[Unit]
Description=PeriPage A6 Flask Print Server
After=network-online.target bluetooth.target
Wants=network-online.target

[Service]
User=$USER_NAME
WorkingDirectory=$HOME_DIR
ExecStart=/usr/bin/python3 $HOME_DIR/app.py
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

sudo tee /etc/systemd/system/peripage-tunnel.service > /dev/null << EOF
[Unit]
Description=PeriPage Auto Cloudflare Tunnel + Supabase Sync
After=network-online.target peripage-server.service
Wants=network-online.target

[Service]
User=$USER_NAME
WorkingDirectory=$HOME_DIR
ExecStart=/usr/bin/python3 $HOME_DIR/auto_tunnel.py
Restart=always
RestartSec=8

[Install]
WantedBy=multi-user.target
EOF

# 5. Enable & start immediately
echo "[4/4] Enabling and starting services..."
sudo systemctl daemon-reload
sudo systemctl enable --now peripage-server.service peripage-tunnel.service
sudo systemctl restart peripage-server.service peripage-tunnel.service

sleep 5
echo ""
echo "============================================================"
echo "  DONE! Auto-start is active!"
echo "  - Every time Pi boots, it starts printing server + syncs URL"
echo "  - You can close all terminal windows now."
echo "============================================================"
journalctl -u peripage-tunnel.service -n 15 --no-pager | grep -E "trycloudflare|AutoTunnel" || true
