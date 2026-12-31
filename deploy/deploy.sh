#!/usr/bin/env bash
set -euo pipefail

# Private server quick deploy script (Ubuntu / Debian)
if [ ! -f ".env" ]; then
  echo "ERROR: Missing .env file. Copy .env.example to .env and fill GEMINI_API_KEY and APP_URL first."
  exit 1
fi

if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  echo "==> Deploying with Docker Compose..."
  docker compose up -d --build
  docker compose ps
  echo "==> Health check:"
  sleep 3
  curl -fsS http://127.0.0.1:3000/api/health || echo "Server still starting; check: docker compose logs -f"
  exit 0
fi

echo "==> Docker not found; deploying directly with Node.js..."
NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
if [ "$NODE_MAJOR" -lt 22 ]; then
  echo "ERROR: Node.js 22+ is required (found v${NODE_MAJOR})."
  exit 1
fi

npm install --no-audit --no-fund
npm run build
npm prune --omit=dev

if command -v pm2 >/dev/null 2>&1; then
  NODE_ENV=production pm2 delete ali-ghalib-bio >/dev/null 2>&1 || true
  NODE_ENV=production pm2 start server.ts --name ali-ghalib-bio --interpreter node
  pm2 save
else
  echo "Build ready! Install PM2 (npm i -g pm2) or run:"
  echo "  NODE_ENV=production node server.ts"
fi
