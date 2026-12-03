# rumble-relay (Astro + Cloudflare Workers)

Routes
- `GET /?data-id=ID`  -> JSON `{ ok, data: { title, i, ua, u, cc } }` (chỉ trả CORS cho domain được phép)
- `GET /play/ID`      -> trang player (SSR). Domain không hợp lệ -> trang thông báo 403

Cấu hình trong `wrangler.jsonc` (vars):
- `ALLOWED_DOMAINS`: domain được phép, ví dụ `donghuaworld.com,example.com` (gồm cả subdomain)
- `ALLOW_DIRECT`: `1` cho mở trực tiếp /play/ID trên trình duyệt, `0` để chặn
- `CACHE_TTL`: cache JSON (giây)

Cloudflare Workers Builds:
- Build command:  `npm run build`
- Deploy command: `npx wrangler deploy`
