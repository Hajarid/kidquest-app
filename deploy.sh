#!/bin/bash
# ============================================
# KidQuest - Full-Stack Deployment Script
# Node.js + PostgreSQL + Nginx + Cloudflare Tunnel
# For Ubuntu 24.04 (Hetzner or any VPS)
# ============================================
#
# PREREQUISITES:
#   1. Create a Cloudflare Tunnel in Zero Trust dashboard
#   2. Copy the tunnel token
#   3. Configure the tunnel to route your subdomain to http://localhost:80
#
# USAGE:
#   1. Upload this whole project folder to your server
#   2. SSH into your server: ssh youruser@YOUR_SERVER_IP
#   3. cd into the project folder
#   4. Run: sudo bash deploy.sh
#
# ============================================

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

echo ""
echo "=========================================="
echo "   KidQuest Full-Stack Deployment"
echo "   Ubuntu 24.04 + Cloudflare Tunnel"
echo "=========================================="
echo ""

# ============================================
# Require sudo / root
# ============================================
if [ "$EUID" -ne 0 ]; then
  echo -e "${RED}Please run with sudo: sudo bash deploy.sh${NC}"
  exit 1
fi
# Track the real user who invoked sudo (for PM2 and file ownership)
REAL_USER="${SUDO_USER:-$USER}"
REAL_HOME=$(eval echo "~$REAL_USER")

# ============================================
# Prompt for Cloudflare Tunnel token
# ============================================
echo -e "${CYAN}You need a Cloudflare Tunnel token.${NC}"
echo "  1. Go to: Cloudflare Dashboard → Zero Trust → Networks → Tunnels"
echo "  2. Create a tunnel → copy the token"
echo "  3. In the tunnel's Public Hostname tab, add:"
echo "     Subdomain: your-subdomain | Domain: yourdomain.com | Service: http://localhost:80"
echo ""
read -p "Paste your Cloudflare Tunnel token (or press Enter to skip tunnel setup): " TUNNEL_TOKEN

DB_NAME="kidquest"
DB_USER="kidquest"
APP_DIR="/var/www/kidquest"

# Re-deploys must never rotate secrets: a new DB password would break the
# existing role's connection string, and a new JWT secret logs out every user.
# Reuse what the server already has; generate only on first deploy.
if [ -f "$APP_DIR/server/.env" ]; then
  DB_PASS=$(sed -n 's|^DATABASE_URL=postgresql://[^:]*:\([^@]*\)@.*|\1|p' "$APP_DIR/server/.env")
  JWT_SECRET=$(sed -n 's|^JWT_SECRET=\(.*\)|\1|p' "$APP_DIR/server/.env")
fi
if [ -z "${DB_PASS:-}" ]; then
  DB_PASS=$(openssl rand -base64 24 | tr -dc 'a-zA-Z0-9' | head -c 20)
fi
if [ -z "${JWT_SECRET:-}" ] || [ ${#JWT_SECRET} -lt 32 ]; then
  JWT_SECRET=$(openssl rand -hex 32)
fi

echo ""
echo -e "${CYAN}Configuration:${NC}"
echo "  App directory: $APP_DIR"
echo "  Database: $DB_NAME (user: $DB_USER)"
echo "  Tunnel: ${TUNNEL_TOKEN:+"configured"}"
echo ""

# ============================================
# Step 1: System update
# ============================================
echo -e "${YELLOW}[1/8] Updating system packages...${NC}"
apt update -y && apt upgrade -y
apt install -y curl wget git openssl lsb-release
echo -e "${GREEN}Done.${NC}"

# ============================================
# Step 2: Install Node.js 20
# ============================================
echo -e "${YELLOW}[2/8] Installing Node.js 20 LTS...${NC}"
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt install -y nodejs
fi
echo -e "${GREEN}Node $(node -v) installed.${NC}"

# Install PM2 globally
npm install -g pm2

# ============================================
# Step 3: Install PostgreSQL
# ============================================
echo -e "${YELLOW}[3/8] Installing PostgreSQL...${NC}"
apt install -y postgresql postgresql-contrib
systemctl enable postgresql
systemctl start postgresql

# Create database and user (ALTER keeps the role's password in sync with the
# .env on every run, so re-deploys can never strand a mismatched credential)
echo -e "${CYAN}Creating database...${NC}"
sudo -u postgres psql << EOF
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$DB_USER') THEN
    CREATE USER $DB_USER WITH PASSWORD '$DB_PASS';
  ELSE
    ALTER USER $DB_USER WITH PASSWORD '$DB_PASS';
  END IF;
END
\$\$;
SELECT 'CREATE DATABASE $DB_NAME OWNER $DB_USER'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '$DB_NAME')\gexec
GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;
EOF

echo -e "${GREEN}PostgreSQL setup done.${NC}"

# ============================================
# Step 4: Install Nginx
# ============================================
echo -e "${YELLOW}[4/8] Installing Nginx...${NC}"
apt install -y nginx
systemctl enable nginx
systemctl start nginx
echo -e "${GREEN}Nginx installed.${NC}"

# ============================================
# Step 5: Deploy application files
# ============================================
echo -e "${YELLOW}[5/8] Deploying application...${NC}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Create app directory
mkdir -p $APP_DIR

# Copy all project files
cp -r "$SCRIPT_DIR"/* $APP_DIR/
cd $APP_DIR

# Install backend dependencies
echo -e "${CYAN}Installing backend dependencies...${NC}"
cd $APP_DIR/server
npm install --production

# Create .env file only on first deploy — existing secrets are preserved
if [ ! -f "$APP_DIR/server/.env" ]; then
cat > $APP_DIR/server/.env << ENVFILE
PORT=5000
DATABASE_URL=postgresql://$DB_USER:$DB_PASS@localhost:5432/$DB_NAME
JWT_SECRET=$JWT_SECRET
NODE_ENV=production
ENVFILE
fi
chmod 600 $APP_DIR/server/.env

# Safety dump before touching the schema (skipped on a brand-new database)
mkdir -p /var/backups/kidquest
if sudo -u postgres psql -lqt | cut -d'|' -f1 | grep -qw $DB_NAME; then
  sudo -u postgres pg_dump -Fc $DB_NAME > /var/backups/kidquest/pre-deploy-$(date +%Y%m%d-%H%M%S).dump || true
fi

# Run database schema AND all migrations (the code depends on columns that
# only the migrate files add — skipping them breaks registration/login)
echo -e "${CYAN}Setting up database schema...${NC}"
sudo -u postgres psql -d $DB_NAME -f $APP_DIR/server/schema.sql
for MIGRATION in $APP_DIR/server/migrate-*.sql; do
  [ -e "$MIGRATION" ] || continue
  echo -e "${CYAN}Applying $(basename $MIGRATION)...${NC}"
  sudo -u postgres psql -d $DB_NAME -f "$MIGRATION"
done
sudo -u postgres psql -d $DB_NAME -c "GRANT ALL ON ALL TABLES IN SCHEMA public TO $DB_USER; GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO $DB_USER;"

# Nightly backups: 03:15 pg_dump with 7-day rotation
cat > /usr/local/bin/kidquest-backup.sh << 'BACKUP'
#!/bin/bash
set -e
BACKUP_DIR=/var/backups/kidquest
mkdir -p "$BACKUP_DIR"
sudo -u postgres pg_dump -Fc kidquest > "$BACKUP_DIR/kidquest-$(date +%Y%m%d).dump"
find "$BACKUP_DIR" -name 'kidquest-*.dump' -mtime +7 -delete
BACKUP
chmod 755 /usr/local/bin/kidquest-backup.sh
cat > /etc/cron.d/kidquest-backup << 'CRON'
15 3 * * * root /usr/local/bin/kidquest-backup.sh >> /var/log/kidquest-backup.log 2>&1
CRON
echo -e "${GREEN}Nightly database backups configured (/var/backups/kidquest).${NC}"

# Install frontend dependencies and build
echo -e "${CYAN}Building frontend...${NC}"
cd $APP_DIR
npm install
npm run build

# Set permissions
chown -R www-data:www-data $APP_DIR
chmod -R 755 $APP_DIR
# Allow the real user's PM2 process to read the server files
chown -R "$REAL_USER":www-data $APP_DIR/server
chmod -R 750 $APP_DIR/server

echo -e "${GREEN}Application deployed.${NC}"

# ============================================
# Step 6: Configure PM2
# ============================================
echo -e "${YELLOW}[6/8] Setting up PM2...${NC}"

cat > $APP_DIR/ecosystem.config.cjs << 'PM2CONFIG'
module.exports = {
  apps: [{
    name: 'kidquest',
    script: './server/index.js',
    cwd: '/var/www/kidquest',
    env: {
      NODE_ENV: 'production',
    },
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '200M',
  }],
}
PM2CONFIG

cd $APP_DIR
# Run PM2 as the real (non-root) user so it's consistent with the startup service
su -c "cd $APP_DIR && pm2 start ecosystem.config.cjs && pm2 save" "$REAL_USER"
# Generate and apply the systemd startup script for that user
su -c "pm2 startup systemd" "$REAL_USER" | grep "sudo" | bash || true
# Log rotation so pm2 logs can't fill the disk
su -c "pm2 install pm2-logrotate && pm2 set pm2-logrotate:max_size 10M && pm2 set pm2-logrotate:retain 14" "$REAL_USER" || true

echo -e "${GREEN}PM2 configured.${NC}"

# ============================================
# Step 7: Configure Nginx
# ============================================
echo -e "${YELLOW}[7/8] Configuring Nginx...${NC}"

cat > /etc/nginx/sites-available/kidquest << 'NGINX_CONF'
server {
    listen 80;
    listen [::]:80;
    server_name _;

    root /var/www/kidquest/build;
    index index.html;

    # Proxy API to Node.js
    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Serve React SPA — all non-API routes go to index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;

    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml;
    gzip_min_length 256;
}
NGINX_CONF

ln -sf /etc/nginx/sites-available/kidquest /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

nginx -t
systemctl reload nginx
echo -e "${GREEN}Nginx configured.${NC}"

# ============================================
# Step 8: Cloudflare Tunnel + Firewall
# ============================================
echo -e "${YELLOW}[8/8] Setting up Cloudflare Tunnel & firewall...${NC}"

# Firewall — only allow SSH (tunnel is outbound, no inbound ports needed)
ufw allow OpenSSH
echo "y" | ufw enable 2>/dev/null || true
echo -e "${GREEN}Firewall configured (SSH only).${NC}"

# Install and configure Cloudflare Tunnel
if [ -n "$TUNNEL_TOKEN" ]; then
    echo -e "${CYAN}Installing cloudflared...${NC}"
    # Add Cloudflare package repository
    mkdir -p /usr/share/keyrings
    curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg -o /usr/share/keyrings/cloudflare-main.gpg
    echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared $(lsb_release -cs) main" \
        > /etc/apt/sources.list.d/cloudflared.list
    apt update -y
    apt install -y cloudflared

    # Install tunnel as a systemd service
    cloudflared service install "$TUNNEL_TOKEN"
    systemctl enable cloudflared
    systemctl start cloudflared
    echo -e "${GREEN}Cloudflare Tunnel running.${NC}"
else
    echo -e "${YELLOW}Tunnel token not provided — skipping tunnel setup.${NC}"
    echo "  You can set it up later with:"
    echo "  sudo cloudflared service install YOUR_TOKEN"
fi

# ============================================
# Done!
# ============================================
echo ""
echo "=========================================="
echo -e "${GREEN}   KidQuest is LIVE!${NC}"
echo "=========================================="
echo ""
echo "   Your app is served through Cloudflare Tunnel."
echo "   Access it at the subdomain you configured in Cloudflare."
echo ""
echo "   Credentials live only in $APP_DIR/server/.env (chmod 600) —"
echo "   they are intentionally not printed here."
echo ""
echo "   App commands:"
echo "     pm2 status              - check app status"
echo "     pm2 logs kidquest       - view app logs"
echo "     pm2 restart kidquest    - restart the app"
echo "     systemctl status cloudflared  - check tunnel status"
echo ""
echo "=========================================="
