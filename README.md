# Frontline Maternal Care Hub (FMCH)

**A digital maternal-care management platform for frontline healthcare workers.**

[![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Backend](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Database](https://img.shields.io/badge/Database-MongoDB-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Deployment](https://img.shields.io/badge/Deployment-Vercel%20%2B%20Render-black)](https://vercel.com/)

**Live application:** https://fmch-frontend.vercel.app  
**Backend API:** https://fmch-backend.onrender.com  
**Repository:** https://github.com/GajjelaVasudev/FMCH

---

## Overview

Frontline Maternal Care Hub (FMCH) is a web-based platform designed to help frontline maternal-care workers manage mother records, conduct structured counselling sessions, track follow-ups and access AI-assisted assessment support.

The platform provides separate experiences for frontline workers and administrators. It centralizes maternal-care records and counselling history while giving administrators visibility into operational activity.

FMCH aims to make maternal-care workflows more organized, traceable and accessible through a role-based digital system.

## Application Demonstration

Watch the complete walkthrough of Frontline Maternal Care Hub (FMCH):

**[Watch the FMCH Application Demo](https://drive.google.com/file/d/1XqXhx_DSSS1I2LmZ2jzyLIP3Ng_9d63v/view?usp=sharing)**

The demonstration covers:

- AWW authentication and dashboard.
- Maternal record management and mother profiles.
- Counselling sessions and AI-assisted assessment.
- Follow-up management.
- Administrator dashboard and operational monitoring.
- AWW account management.

## Application Screenshots

### AWW Dashboard
![AWW Dashboard](docs/screenshots/aww-dashboard.png)

### Maternal Records
![Mother Directory](docs/screenshots/mother-directory-aww.png)

### AI-Assisted Assessment
![AI Assessment](docs/screenshots/ai-assesment.png)

### Follow-up Management
![Follow-ups](docs/screenshots/follow-ups.png)

### Administrator Dashboard
![Admin Dashboard](docs/screenshots/admin_dashboard.png)

### High-Risk Monitoring
![High-Risk Admin View](docs/screenshots/high-risk-admin.png)

### Counselling Oversight
![Counselling Admin View](docs/screenshots/counselling-admin-view.png)

### AWW Management
![AWW Management](docs/screenshots/aww-management.png)

## AI Development Experience — Code0

Code0 was used as an AI-assisted development tool during implementation, debugging, integration and testing.

The development activities, independent verification and outcomes are documented here:

[Read the Code0 Development Activity Report](docs/CODE0_ACTIVITY_REPORT.md)

## The Problem

Frontline maternal-care workflows can involve multiple records, recurring counselling visits, follow-up responsibilities and coordination between field workers and administrators.

When information is fragmented or managed manually, it can become difficult to:

- Maintain consistent records for mothers.
- Track counselling sessions and their outcomes.
- Identify mothers who need follow-up.
- Review high-risk records and pending activities.
- Monitor frontline worker activity.
- Maintain a clear history of care interactions.

## Our Solution

FMCH brings these workflows into one platform.

Frontline workers can manage their assigned mothers, conduct counselling sessions, review AI-assisted assessments and track follow-ups.

Administrators can oversee registered workers, review maternal records, monitor counselling activity and view operational summaries.

The application uses role-based authorization to separate administrative functionality from frontline-worker functionality.

## Key Features

### Frontline Worker (AWW) Portal

- **Dashboard:** View assigned mothers and relevant counselling activity.
- **Mother management:** Register, search, view and update assigned mother records.
- **Mother profiles:** Access maternal information and counselling history.
- **Counselling workflow:** Start or resume counselling sessions and complete structured questionnaires.
- **AI-assisted assessment:** Generate structured assessment support using the integrated Gemini service.
- **Follow-up management:** Review follow-up requirements and manage scheduled follow-ups.
- **Profile management:** View account information.

### Administrator Portal

- **Admin dashboard:** View platform-level operational summaries.
- **Mother management:** Review maternal records across the platform.
- **High-risk monitoring:** Review records identified as high risk.
- **Counselling sessions:** Review counselling activity and session information.
- **AWW management:** View frontline worker accounts and manage account activation.
- **AWW performance:** Review worker-level activity and performance summaries.

### Authentication and Security

- JWT-based authentication using HTTP-only cookies.
- Separate Admin and AWW roles.
- Protected frontend routes.
- Backend authorization middleware.
- Public registration restricted to AWW accounts.
- Privileged Admin accounts provisioned through a controlled database operation.
- Active-account checks for authenticated access.
- CORS origin restrictions, Helmet security headers and authentication rate limiting.

## AI Integration

FMCH integrates Google's Gemini API to support the counselling assessment workflow.

The AI-assisted workflow is intended to help structure assessment outputs and recommendations based on submitted counselling information.

**Important:** AI-generated assessments are decision-support outputs, not medical diagnoses or substitutes for qualified clinical judgment. The application requires appropriate human review and must not be used as an independently validated clinical decision system.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, TypeScript |
| Styling | Tailwind CSS |
| Routing | React Router |
| API communication | Axios |
| Server-state management | TanStack Query |
| Forms and validation | React Hook Form, Zod |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JWT, HTTP-only cookies |
| AI integration | Google Gemini API |
| Image storage | ImageKit |
| Frontend hosting | Vercel |
| Backend hosting | Render |
| Database hosting | MongoDB Atlas |

## System Architecture

```mermaid
flowchart TD
    A["AWW / Administrator"] --> B["React + TypeScript Frontend"]
    B --> C["Express REST API"]
    C --> D["Authentication & Authorization"]
    C --> E["Application Controllers"]
    E --> F["Mongoose Models"]
    F --> G[("MongoDB Atlas")]
    E --> H["Gemini API"]
    E --> I["ImageKit"]
    B --> J["Vercel"]
    C --> K["Render"]
```

### Application Structure

```text
FMCH/
├── server.js
├── package.json
├── .env.example
├── README.md
├── DEPLOYMENT.md
├── src/
│   ├── app.js
│   ├── db/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── services/
├── tests/
│   └── api.test.js
└── frontend/
    ├── package.json
    ├── .env.example
    ├── vercel.json
    └── src/
        ├── components/
        ├── features/
        ├── lib/
        ├── routes/
        ├── services/
        └── types/
```

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB local instance or MongoDB Atlas database
- Google Gemini API key
- ImageKit private key for image-storage functionality

### 1. Clone the repository

```bash
git clone https://github.com/GajjelaVasudev/FMCH.git
cd FMCH
```

### 2. Configure the backend

Install backend dependencies:

```bash
npm install
```

Create a `.env` file in the repository root using `.env.example` as a reference.

Configure the following variables:

```env
PORT=8000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_random_secret
GEMINI_API_KEY=your_gemini_api_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
COOKIE_SAME_SITE=lax
```

Start the backend:

```bash
npm start
```

The API will be available at:

```text
http://localhost:8000
```

Health check:

```text
http://localhost:8000/api/health
```

### 3. Configure the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env` using `frontend/.env.example` as a reference.

```env
VITE_API_BASE_URL=/api
VITE_API_TARGET=http://localhost:8000
```

Start the development server:

```bash
npm run dev
```

The frontend will be available at:

```text
http://localhost:5173
```

### 4. Admin account provisioning

Public registration is intentionally restricted to AWW accounts.

Admin accounts must be created through a controlled database operation using a bcrypt-hashed password. Refer to [DEPLOYMENT.md](DEPLOYMENT.md) for the provisioning procedure.

Never commit real credentials, database connection strings or API keys.

## Testing and Verification

The project includes backend API tests.

Run:

```bash
npm test
```

Frontend checks:

```bash
cd frontend
npm run typecheck
npm run build
```

### Verification completed

- Backend automated test suite: 15/15 tests passed.
- Frontend TypeScript typecheck: passed.
- Frontend production build: passed.
- Backend production health endpoint: HTTP 200 with MongoDB connected.
- Admin authentication and dashboard access: manually verified.
- AWW authentication and dashboard access: manually verified.
- AWW restriction from Admin dashboard: manually verified.
- Admin session persistence after page refresh: manually verified.
- Counselling workflow and assessment: manually verified in the deployed application.

The automated backend tests use mocked model interactions. They should not be interpreted as complete end-to-end or clinical validation.

## Deployment

FMCH is deployed using:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |

- Frontend: https://fmch-frontend.vercel.app
- Backend health endpoint: https://fmch-backend.onrender.com/api/health

For environment configuration, MongoDB setup, CORS, cookies, deployment instructions and Admin provisioning, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Security Considerations

- Keep all credentials in environment variables.
- Never expose backend secrets through frontend `VITE_*` variables.
- Use HTTPS for production deployments.
- Keep database credentials separate from Atlas account credentials.
- Restrict database network access wherever hosting infrastructure permits.
- Use strong, unique passwords for all privileged accounts.
- Rotate credentials if they are accidentally exposed.
- Do not use real maternal health information in demonstrations or test environments without appropriate authorization, safeguards and compliance review.

## Current Scope and Future Enhancements

Potential future improvements include:

- Multilingual worker experience.
- More comprehensive analytics and reporting.
- Improved follow-up reminders and notification workflows.
- Audit trails for sensitive administrative actions.
- Stronger automated integration and end-to-end testing.
- Enhanced clinical governance and validation of AI-assisted workflows.
- Additional operational integrations.

These are potential enhancements and should not be interpreted as already implemented functionality.

## Project Information

**Project:** Frontline Maternal Care Hub (FMCH)  
**Repository:** https://github.com/GajjelaVasudev/FMCH  
**Developer:** Gajjela Vasudev

---

*FMCH is a software project demonstrating digital maternal-care workflow management, role-based access control and AI-assisted assessment support. It is not a certified medical device or a clinically validated diagnostic system.*
