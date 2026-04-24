# SnapLingo Proxy Server

This folder contains the backend proxy service used by the extension.

## 1) Prerequisites

- OS: OpenCloudOS 9.4 (or compatible Linux)
- Nginx and HTTPS already configured for www.guangqitech.com
- Node.js installed at /www/server/nodejs/v24.15.0

## 2) Minimal Deployment Steps

Run on your server:

```bash
export PATH=/www/server/nodejs/v24.15.0/bin:$PATH
cd /opt/snaplingo-proxy

# Upload/sync these files into this directory:
# - server.js
# - package.json
# - ecosystem.config.cjs
# - .env.example

npm install
cp -n .env.example .env
```

Edit .env and set at least:

```env
UPSTREAM_API_KEY=your_real_provider_api_key
```

Then start with PM2:

```bash
npm run pm2:start
pm2 save
pm2 startup systemd -u root --hp /root
```

Run the command printed by pm2 startup (it outputs one extra command you must execute once).

## 3) PM2 Management Commands

```bash
npm run pm2:restart
npm run pm2:logs
npm run pm2:stop
npm run pm2:delete
pm2 status
```

## 4) Health Check

Check local service first:

```bash
curl -i http://127.0.0.1:3000/health
```

Expected: HTTP 200 with JSON containing ok: true.

If Nginx is configured:

```bash
curl -i https://www.guangqitech.com/api/health
```

## 5) Nginx Reverse Proxy (reference)

Use exact match rules to avoid route conflicts:

```nginx
location = /api/translate {
    proxy_pass http://127.0.0.1:3000/translate;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_http_version 1.1;
}

location = /api/health {
    proxy_pass http://127.0.0.1:3000/health;
    proxy_set_header Host $host;
}
```

## 6) Common Issues

- 502 Bad Gateway
  - Usually means service is not running on 127.0.0.1:3000
  - Check: pm2 status, curl local health endpoint, and nginx error logs

- Missing UPSTREAM_API_KEY
  - .env not filled, or process started without loading .env
  - This project uses --env-file=.env in start scripts and PM2 config

- npm not found
  - PATH not set for Node.js installation directory
  - Use: export PATH=/www/server/nodejs/v24.15.0/bin:$PATH
