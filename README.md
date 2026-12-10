# FMCH — Frontline Maternal Care Hub

Full-stack MERN + TypeScript application supporting Anganwadi Workers (AWWs) and District Administrators in maternal risk screening, counselling workflows, follow-up tracking, and Gemini AI decision-support recommendations.

## Key Features
- **Security & RBAC**: HTTP-only JWT cookie authentication, server-enforced `aww` default on public registration (role escalation blocked with `403`), Helmet security headers, credentialed CORS, and auth rate limiting.
- **AWW Portal**: Today's visits dashboard, full assigned mothers directory (search, filters, pagination, registration, profile editing), dynamic counselling questionnaire (`number`, `boolean`, `text`), active-session resume, Gemini AI risk & follow-up recommendations, ImageKit supporting image upload, and categorized follow-up queue (`overdue`, `due_today`, `upcoming`) with rescheduling.
- **Admin Portal**: Real-time dashboard KPIs & risk distribution, all-mothers directory, high-risk mothers view, counselling session audit, AWW directory with activation/deactivation and village/phone management, and AWW performance analytics.

## Tech Stack
- **Backend**: Node.js, Express 5, MongoDB, Mongoose 9, `bcrypt`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `multer`, `@google/genai`, `@imagekit/nodejs`
- **Frontend**: React 18, Vite 6, TypeScript, Tailwind CSS, React Router, Axios, TanStack Query, React Hook Form, Zod

## Quick Start

### 1. Backend
```bash
npm install
cp .env.example .env   # Fill in MONGO_URI, JWT_SECRET, GEMINI_API_KEY, IMAGEKIT_PRIVATE_KEY
npm start
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Testing & Verification
```bash
# Backend automated test suite (node:test + supertest)
npm test

# Frontend TypeScript check & production build
cd frontend
npm run typecheck
npm run build
```

## Documentation
- [Frontend Architecture & Setup](frontend/README.md)
- [Production Deployment Guide](DEPLOYMENT.md)
