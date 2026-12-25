# Deployment Checklist

## 1. Deploy Backend First (Render or Railway)
- Connect MongoDB Atlas (`MONGODB_URI`).
- Set all env vars in the host dashboard: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `LLM_PROVIDER`, `LLM_API_KEY`, `CORS_ORIGINS`, and optional `REDIS_URL`.
- Free tiers sleep after inactivity — open `https://<backend-host>/api/health` a minute before any demo to warm it up.

## 2. Configure Exact CORS Origin
- On the backend, set `CORS_ORIGINS` to your exact deployed frontend URL (with `https://` and **no trailing slash**).

## 3. Deploy Frontend (Vercel or Netlify)
- **Vercel:** uses [vercel.json](../vercel.json) SPA rewrite.
- **Netlify:** uses [public/_redirects](../public/_redirects) SPA rewrite.
- Set **public** env vars in the host dashboard (never commit `.env`):
  - `VITE_API_URL=https://<backend-host>`
  - `VITE_WS_URL=wss://<backend-host>`
  - `VITE_USE_MOCK=false`
- Build command: `npm run build`, output directory: `dist`.

## 4. Post-Deploy Verification (Incognito Window)
- Sign up as a new fan, watch `/match/demo` tick every 3 seconds.
- Submit a prediction, send a chat message, ask a match question.
- Toggle network Offline for 10s, then Online — verify missed balls replay in order with no duplicates.
- Check DevTools Console: no mixed-content errors, no CORS errors, no failed WebSocket handshakes.
- Run `node scripts/smoke.mjs https://<backend-host>`.
- Test on a real phone over mobile data.

> **Note:** After changing `VITE_*` variables or redeploying, do a hard reload (`Ctrl+F5`) or unregister the old service worker in DevTools → Application.
