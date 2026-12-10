# FMCH Production Deployment Guide

This guide covers deploying **Frontline Maternal Care Hub (FMCH)** with MongoDB Atlas, a Node.js/Express backend (Render / Railway / Fly.io), and a Vite React frontend (Vercel / Netlify).

---

## 1. MongoDB Atlas Setup
1. Create a free or dedicated cluster in [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. **Database User**: Under *Database Access*, create a dedicated user with `readWrite` permissions on the `fmch` database (do not use your Atlas account password).
3. **Network Access**: Under *Network Access*, add your backend host's outbound IPs (or `0.0.0.0/0` only if your PaaS uses dynamic IPs, paired with strong credentials and TLS).
4. Copy the SRV connection string (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/fmch?retryWrites=true&w=majority`).

---

## 2. Backend Deployment (Render / Railway)
- **Root Directory**: `.` (repository root)
- **Build Command**: `npm install`
- **Start Command**: `npm start` (`node server.js`)
- **Health Check Path**: `/api/health`

### Backend Environment Variables
| Variable | Example / Description |
| :--- | :--- |
| `PORT` | `8000` (or platform-provided `PORT`) |
| `NODE_ENV` | `production` |
| `MONGO_URI` | MongoDB Atlas SRV connection string |
| `JWT_SECRET` | Strong 64+ character random secret (`openssl rand -hex 32`) |
| `GEMINI_API_KEY` | Google AI Studio / Gemini API key |
| `IMAGEKIT_PRIVATE_KEY` | ImageKit private API key |
| `ALLOWED_ORIGINS` | Comma-separated frontend origins, e.g. `https://fmch-app.vercel.app` |
| `COOKIE_SAME_SITE` | `none` (required when frontend and backend are on separate HTTPS origins) or `lax` (same-site) |

---

## 3. Frontend Deployment (Vercel / Netlify)
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **SPA Routing**: `frontend/vercel.json` is included so browser refreshes on `/aww/dashboard`, `/admin/mothers`, etc. rewrite to `/index.html`. For Netlify, add a `_redirects` rule `/* /index.html 200`.

### Frontend Environment Variables
| Variable | Description |
| :--- | :--- |
| `VITE_API_BASE_URL` | Full backend API URL, e.g. `https://fmch-api.onrender.com/api` |

---

## 4. CORS & Cookie Security
- Wildcard `*` CORS is disabled when credentials are enabled. Every allowed frontend origin must be listed in `ALLOWED_ORIGINS` without trailing slashes.
- In production (`NODE_ENV=production`), `app.set('trust proxy', 1)` is enabled and JWT cookies are issued with `httpOnly: true`, `secure: true`, and `sameSite: 'none'` (overridable via `COOKIE_SAME_SITE`).
- Ensure both frontend and backend use HTTPS in production; browsers reject `SameSite=None` cookies over plain HTTP.

---

## 5. ImageKit & Gemini Configuration
- **ImageKit**: Set `IMAGEKIT_PRIVATE_KEY` on the backend only. Never expose it in `frontend/` or `VITE_*` variables.
- **Gemini**: Set `GEMINI_API_KEY` on the backend only. If Gemini is unavailable, `PATCH /api/mothers/sessions/:id/complete` returns HTTP `502` and leaves the session `in_progress`.

---

## 6. Provisioning an Admin Account (Controlled DB Operation)
Public `POST /api/auth/register` always creates `aww` accounts and rejects privileged roles (`403`). Provision Admin accounts via `mongosh` or a one-off Node script using `bcrypt`:

```bash
node -e "const bcrypt=require('bcrypt'); bcrypt.hash('CHANGE_THIS_STRONG_PASSWORD', 10).then(console.log)"
```

Then insert the Admin document into the `users` collection:
```javascript
db.users.insertOne({
  username: "district_admin",
  email: "admin@fmch.org",
  password: "<PASTE_BCRYPT_HASH_HERE>",
  role: "admin",
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date()
});
```

---

## 7. Post-Deployment Verification & Troubleshooting
1. **Health Check**: `GET https://<backend>/api/health` → expect `200` `{ "status": "ok", "database": "connected", "timestamp": "..." }` (returns `503` `{ "status": "degraded", "database": "disconnected", "timestamp": "..." }` if MongoDB is disconnected).
2. **Auth Smoke Test**: Sign in via the deployed frontend as AWW and Admin; verify `Set-Cookie: token=...; HttpOnly; Secure; SameSite=None` and confirm `/aww/dashboard` and `/admin/dashboard` load.
3. **401 after Login**: Check `ALLOWED_ORIGINS` matches the exact frontend origin and `COOKIE_SAME_SITE=none` is set on HTTPS cross-origin deployments.
4. **404 on Page Refresh**: Verify `frontend/vercel.json` SPA rewrite is active.
