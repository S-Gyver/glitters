"""
==============================================================================
🚀 Whatever Glitters — Auto Cloudflare Tunnel + Supabase URL Sync
Starts cloudflared for http://localhost:5000, detects the live HTTPS URL,
and automatically saves it to Supabase (wg_shop_pi_printer_url_v1) so the
Whatever Glitters web app always connects without manual copy-paste!
==============================================================================
"""

import json
import os
import re
import shutil
import subprocess
import sys
import urllib.request
from datetime import datetime, timezone

SUPABASE_URL = "https://pvamvqzpyeimrypwiepn.supabase.co"
SUPABASE_KEY = "sb_publishable_dTe9IXfud8n_um0KrMHgjA_Ni-rnkKd"
STORE_KEY = "wg_shop_pi_printer_url_v1"

URL_RE = re.compile(r"https://[a-z0-9-]+\.trycloudflare\.com", re.IGNORECASE)


def find_cloudflared() -> str:
    home_bin = os.path.join(os.path.expanduser("~"), "cloudflared")
    if os.path.isfile(home_bin) and os.access(home_bin, os.X_OK):
        return home_bin
    which = shutil.which("cloudflared")
    if which:
        return which
    return home_bin


def sync_url_to_supabase(tunnel_url: str):
    now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    payload = {
        "key": STORE_KEY,
        "value": {
            "url": tunnel_url,
            "printer": os.environ.get("PERIPAGE_NAME", "PeriPage_16C6"),
            "updated_at": now_iso,
        },
        "updated_at": now_iso,
    }
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        f"{SUPABASE_URL}/rest/v1/system_settings",
        data=body,
        method="POST",
        headers={
            "apikey": SUPABASE_KEY,
            "Authorization": f"Bearer {SUPABASE_KEY}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            print(f"[AutoTunnel] Synced {tunnel_url} to Supabase (HTTP {resp.status})", flush=True)
    except Exception as e:
        print(f"[AutoTunnel] Failed to sync URL to Supabase: {e}", flush=True)


def main():
    cf_bin = find_cloudflared()
    if not os.path.isfile(cf_bin):
        print(f"[AutoTunnel] ERROR: cloudflared not found at {cf_bin}", flush=True)
        sys.exit(1)

    cmd = [cf_bin, "tunnel", "--url", "http://localhost:5000"]
    print(f"[AutoTunnel] Launching: {' '.join(cmd)}", flush=True)

    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )

    last_synced = ""
    try:
        for line in proc.stdout:
            sys.stdout.write(line)
            sys.stdout.flush()
            m = URL_RE.search(line)
            if m:
                url = m.group(0).strip()
                if url != last_synced:
                    last_synced = url
                    sync_url_to_supabase(url)
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    main()
