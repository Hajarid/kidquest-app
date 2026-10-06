#!/usr/bin/env bash
#
# Finishes moving KidQuest/Questlings to be served entirely by the PM2 Node app.
#
#   RUN AS:   sudo bash finish-serving-setup.sh
#
#   1. Repoints nginx so :80 simply forwards EVERYTHING to the PM2 Node app on
#      :5000 (the Node server serves both the API and the React build). nginx
#      no longer serves files out of /var/www.
#   2. Deletes the old /var/www/kidquest deployment directory.
#
# nginx is kept as a thin reverse proxy because something must own port 80
# (a non-root Node process can't bind :80 without extra privileges). If you
# truly want NO nginx at all, see "OPTION B" at the bottom of this file.

set -euo pipefail

AVAIL=/etc/nginx/sites-available/kidquest
ENABLED=/etc/nginx/sites-enabled/kidquest

echo ">> Backing up current nginx config…"
for f in "$AVAIL" "$ENABLED"; do
  [ -f "$f" ] && cp -v "$f" "${f}.bak.$(date +%s)" || true
done

echo ">> Writing reverse-proxy nginx config…"
cat > "$AVAIL" <<'EOF'
server {
    listen 80;
    listen [::]:80;
    server_name _;

    # Forward everything (SPA + API) to the PM2 Node app
    location / {
        proxy_pass         http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }

    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;

    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml image/svg+xml;
    gzip_min_length 256;
}
EOF

ln -sf "$AVAIL" "$ENABLED"

echo ">> Testing nginx config…"
nginx -t

echo ">> Reloading nginx…"
systemctl reload nginx

echo ">> Removing old /var/www/kidquest deployment…"
rm -rf /var/www/kidquest

echo ""
echo "✅ Done. The app is now served by the PM2 Node process (from"
echo "   /home/hatton/apps/kidsproject), fronted by nginx on :80."
echo "   Verify:  curl -s http://127.0.0.1/api/health  &&  curl -sI http://127.0.0.1/ | head -1"
echo ""
echo "------------------------------------------------------------------"
echo "OPTION B — run with NO nginx at all (Node binds :80 directly):"
echo "  # 1) let the node binary bind privileged ports:"
echo "  sudo setcap 'cap_net_bind_service=+ep' \$(readlink -f \$(which node))"
echo "  # 2) stop & disable nginx:"
echo "  sudo systemctl disable --now nginx"
echo "  # 3) point the PM2 app at port 80 (run as your user, NOT sudo):"
echo "  pm2 set kidquest:PORT 80  # or edit PORT in ecosystem.config.cjs"
echo "  #    then in the project dir:  pm2 restart ecosystem.config.cjs --update-env && pm2 save"
echo "  # 4) sudo rm -rf /var/www/kidquest"
echo "------------------------------------------------------------------"
