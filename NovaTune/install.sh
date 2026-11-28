#!/usr/bin/env bash
set -euo pipefail

if [[ "\${EUID}" -ne 0 ]]; then
  echo "Run this script as root: sudo bash install.sh"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="/opt/novatune"
SOURCE_DIR="$SCRIPT_DIR"
TMP_SOURCE=""

cleanup() {
  if [[ -n "$TMP_SOURCE" && -d "$TMP_SOURCE" ]]; then
    rm -rf "$TMP_SOURCE"
  fi
}
trap cleanup EXIT

# A GitHub checkout stores the source package beside this installer.
# Verify the archive before extracting any application files.
if [[ -f "$SCRIPT_DIR/source-code.tar.xz" ]]; then
  EXPECTED_SHA="8f1fcde741aed77383dcf0aa8ad04a722d8343d373ae63c455b6695bf3b72f73"
  ACTUAL_SHA="$(sha256sum "$SCRIPT_DIR/source-code.tar.xz" | awk '{print $1}')"
  if [[ "$ACTUAL_SHA" != "$EXPECTED_SHA" ]]; then
    echo "Source archive checksum mismatch. Re-download the repository and try again."
    exit 1
  fi
  TMP_SOURCE="$(mktemp -d)"
  tar -xJf "$SCRIPT_DIR/source-code.tar.xz" -C "$TMP_SOURCE"
  SOURCE_DIR="$TMP_SOURCE"
fi

if [[ ! -f "$SOURCE_DIR/app.py" || ! -f "$SOURCE_DIR/requirements.txt" ]]; then
  echo "Application source is missing. Run this installer from the NovaTune folder in the GitHub repository."
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y python3 python3-venv python3-pip nginx rsync openssl xz-utils

mkdir -p "$APP_DIR"
rsync -a --delete \
  --exclude 'instance/' \
  --exclude '.venv/' \
  --exclude '.env' \
  --exclude '__pycache__/' \
  "$SOURCE_DIR/" "$APP_DIR/"

if [[ ! -f "$APP_DIR/.env" ]]; then
  read -rp "Admin email address: " ADMIN_EMAIL
  if [[ -z "$ADMIN_EMAIL" || "$ADMIN_EMAIL" != *@*.* ]]; then
    echo "A valid admin email is required."
    exit 1
  fi

  read -rp "Admin username [owner]: " ADMIN_USERNAME
  ADMIN_USERNAME="\${ADMIN_USERNAME:-owner}"
  if [[ ! "$ADMIN_USERNAME" =~ ^[A-Za-z0-9_]{3,24}$ ]]; then
    echo "Username must be 3-24 characters: letters, numbers, or underscore."
    exit 1
  fi

  ADMIN_PASSWORD="$(openssl rand -hex 18)"
  SECRET_KEY="$(openssl rand -hex 32)"
  cat > "$APP_DIR/.env" <<ENV
SECRET_KEY=$SECRET_KEY
ADMIN_USERNAME=$ADMIN_USERNAME
ADMIN_EMAIL=$ADMIN_EMAIL
ADMIN_PASSWORD=$ADMIN_PASSWORD
MAX_UPLOAD_MB=50
UPLOADS_REQUIRE_APPROVAL=0
COOKIE_SECURE=0
DATA_DIR=/opt/novatune/instance
ENV
  chmod 600 "$APP_DIR/.env"
else
  echo "Existing .env found; keeping current settings and admin credentials."
  ADMIN_PASSWORD=""
fi

python3 -m venv "$APP_DIR/.venv"
"$APP_DIR/.venv/bin/pip" install --upgrade pip
"$APP_DIR/.venv/bin/pip" install -r "$APP_DIR/requirements.txt"

mkdir -p "$APP_DIR/instance/uploads"
chown -R root:root "$APP_DIR"
chown -R www-data:www-data "$APP_DIR/instance"
chmod 700 "$APP_DIR/instance"
chmod 600 "$APP_DIR/.env"

cat > /etc/systemd/system/novatune.service <<'SERVICE'
[Unit]
Description=NOVA TUNE music sharing website
After=network.target

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=/opt/novatune
EnvironmentFile=/opt/novatune/.env
Environment=PYTHONUNBUFFERED=1
ExecStart=/opt/novatune/.venv/bin/gunicorn --workers 2 --threads 4 --bind 127.0.0.1:8000 --timeout 120 app:app
Restart=always
RestartSec=4
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ReadWritePaths=/opt/novatune/instance

[Install]
WantedBy=multi-user.target
SERVICE

read -rp "Domain name for this site (leave blank to use the VPS IP): " DOMAIN
SERVER_NAME="_"
if [[ -n "$DOMAIN" ]]; then
  SERVER_NAME="$DOMAIN"
fi

cat > /etc/nginx/sites-available/novatune <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name $SERVER_NAME;
    client_max_body_size 52m;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 180s;
    }

    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    add_header X-Frame-Options DENY always;
}
NGINX

ln -sfn /etc/nginx/sites-available/novatune /etc/nginx/sites-enabled/novatune
rm -f /etc/nginx/sites-enabled/default
nginx -t

systemctl daemon-reload
systemctl enable novatune
systemctl restart novatune
systemctl enable nginx
systemctl restart nginx

HTTPS_READY=0
if [[ -n "$DOMAIN" ]]; then
  read -rp "Does this domain already point to this VPS, and should Let's Encrypt HTTPS be enabled now? [y/N] " ENABLE_TLS
  if [[ "$ENABLE_TLS" =~ ^[Yy]$ ]]; then
    apt-get install -y certbot python3-certbot-nginx
    if certbot --nginx --redirect -d "$DOMAIN"; then
      sed -i 's/^COOKIE_SECURE=.*/COOKIE_SECURE=1/' "$APP_DIR/.env"
      systemctl restart novatune
      HTTPS_READY=1
    else
      echo "Certificate setup failed. The site remains HTTP-only; do not collect real passwords until HTTPS is fixed."
    fi
  fi
fi

PUBLIC_IP="$(hostname -I | awk '{print $1}')"
echo
printf '%s\n' '======================================================='
echo 'NOVA TUNE installation finished.'
if [[ "$HTTPS_READY" -eq 1 ]]; then
  echo "Website: https://$DOMAIN"
elif [[ -n "$DOMAIN" ]]; then
  echo "Website: http://$DOMAIN"
else
  echo "Website: http://$PUBLIC_IP"
fi
echo "Admin username: \${ADMIN_USERNAME:-kept from existing .env}"
if [[ -n "$ADMIN_PASSWORD" ]]; then
  echo "Admin email: $ADMIN_EMAIL"
  echo "Admin password (save it now): $ADMIN_PASSWORD"
else
  echo 'Admin credentials: kept from the existing /opt/novatune/.env'
fi
echo 'Admin panel: /admin'
echo 'Logs: sudo journalctl -u novatune -f'
echo 'Backup folder: /opt/novatune/instance'
if [[ "$HTTPS_READY" -ne 1 ]]; then
  echo 'WARNING: HTTP is not encrypted. Configure HTTPS before public users create accounts or sign in.'
fi
printf '%s\n' '======================================================='
