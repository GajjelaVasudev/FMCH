# Code0 AI Development Activity Report

**Project:** Frontline Maternal Care Hub (FMCH)  
**Developer:** Gajjela Vasudev  
**AI Development Tool:** Code0 – VS Code Extension  
**Technology Stack:** MongoDB, Express.js, React.js, Node.js  
**Repository:** [GajjelaVasudev/FMCH](https://github.com/GajjelaVasudev/FMCH)

---

## 1. Overview

During the development of Frontline Maternal Care Hub (FMCH), I used Code0 as an AI-assisted development tool to support application understanding, backend implementation, frontend integration, debugging, and testing.

I followed an iterative development approach in which I used Code0 to explore implementation approaches, address development challenges, and improve existing components. I reviewed the suggested implementations, integrated relevant changes into the project, and independently verified the resulting application behavior.

My objective was to use AI assistance to improve development efficiency while maintaining responsibility for technical decisions, application architecture, security, functionality, and code quality.

## 2. Code0 Development Activities

### Activity 1: Backend API Development and Application Architecture

**Development objective**

Build a structured Express.js backend capable of supporting maternal record management, counselling sessions, follow-up tracking, and administrative operations.

**How Code0 assisted**

- Helped with understanding the backend architecture and responsibilities of routes, controllers, middleware, and services.
- Assisted in developing and refining REST API operations for maternal records and counselling workflows.
- Supported implementation of request validation and consistent error-handling patterns.
- Helped review the separation of API routing, application logic, and database operations.

**Independent verification**

- Reviewed the API implementation and its integration with the frontend.
- Checked expected API responses and error-handling behavior.
- Executed the backend automated test suite.

**Final outcome**

Established a structured Express.js backend supporting the core application workflows for AWW and administrator accounts.

### Activity 2: Authentication and Role-Based Access Control

**Development objective**

Implement authentication and authorization so that administrators and frontline workers have access only to their permitted application functionality.

**How Code0 assisted**

- Supported the implementation and review of JWT-based authentication.
- Helped examine HTTP-only cookie handling and protected application routes.
- Assisted with reviewing role-based authorization requirements for Admin and AWW accounts.
- Helped identify account-status checks and restrictions on public registration of privileged accounts.

**Independent verification**

- Tested Admin and AWW authentication through the deployed application.
- Verified that an AWW account could not access administrative dashboard functionality.
- Checked session persistence after refreshing the application.
- Reviewed backend authorization behavior.

**Final outcome**

Implemented separate authenticated experiences for Admin and AWW users, with protected routes and backend authorization checks.

### Activity 3: MongoDB Integration and Data Management

**Development objective**

Integrate MongoDB with the application and support reliable management of users, maternal records, and counselling sessions.

**How Code0 assisted**

- Helped investigate and review MongoDB/Mongoose integration.
- Supported examination of database queries and model interactions.
- Assisted with reviewing data ownership requirements for AWW-specific maternal records.
- Helped improve database query handling, filtering, pagination, and indexing.

**Independent verification**

- Verified connectivity with MongoDB Atlas.
- Checked that application records could be retrieved through the relevant workflows.
- Reviewed ownership restrictions for AWW-managed records.
- Tested database-backed application functionality.

**Final outcome**

Integrated MongoDB Atlas with the Express backend to support persistent application data and role-specific record access.

### Activity 4: Frontend and Backend Workflow Integration

**Development objective**

Connect the React frontend with backend APIs and deliver functional workflows for both application roles.

**How Code0 assisted**

- Assisted with reviewing frontend API communication and request handling.
- Supported debugging of authentication and application-state behavior.
- Helped examine the integration of maternal record management, counselling, and follow-up workflows.
- Assisted in identifying and resolving frontend/backend integration issues.

**Independent verification**

- Tested the AWW and Admin dashboards.
- Verified maternal record management and counselling workflows.
- Checked protected navigation and session persistence.
- Tested the application through its deployed production frontend.

**Final outcome**

Delivered a React and TypeScript frontend integrated with the Express backend, supporting the application's primary user journeys.

### Activity 5: Debugging, Testing, and Production Readiness

**Development objective**

Improve application reliability, investigate implementation issues, and prepare the full-stack application for production deployment.

**How Code0 assisted**

- Supported investigation of development issues and potential implementation fixes.
- Assisted with reviewing and refining application error handling.
- Helped examine security configuration and frontend/backend integration behavior.
- Supported the review of testing and deployment readiness.

**Independent verification**

- Executed the backend automated test suite: **15/15 tests passed**.
- Ran the frontend TypeScript typecheck successfully.
- Ran the frontend production build successfully.
- Verified that the deployed backend health endpoint returned HTTP 200.
- Manually tested the deployed authentication and major application workflows.

**Final outcome**

Successfully deployed the FMCH application with passing backend tests, successful frontend validation, and manual verification of major production workflows.

---

## 3. Independent Engineering Contribution

Code0 was used as an AI-assisted development tool, while engineering decisions and final implementation responsibility remained with me.

My responsibilities throughout the development process included:

- Understanding the project requirements and translating them into application workflows.
- Reviewing suggested implementations before integrating them into the existing codebase.
- Maintaining the frontend and backend application structure.
- Making technical decisions based on project requirements.
- Reviewing authentication, authorization, and data ownership requirements.
- Running tests and investigating implementation issues.
- Verifying application behavior independently after integrating changes.
- Preparing the application for deployment and documenting its architecture.

I treated AI-generated suggestions as implementation assistance rather than automatically accepting them as correct. The resulting application was reviewed and tested before being considered complete.

## 4. Testing and Verification Results

The following checks were completed during application development and production verification.

| Verification | Result |
|---|---|
| Backend automated test suite | 15/15 tests passed |
| Frontend TypeScript typecheck | Passed |
| Frontend production build | Passed |
| MongoDB Atlas connectivity | Verified |
| Backend production health endpoint | HTTP 200 |
| Admin authentication | Manually verified |
| AWW authentication | Manually verified |
| Role-based access restrictions | Manually verified |
| Admin session persistence | Manually verified |
| Counselling and assessment workflow | Manually verified |

**Testing limitation:** The backend automated tests use mocked model interactions. These tests validate the tested application logic but do not represent comprehensive end-to-end testing against a live database. Manual production verification was performed separately.

## 5. Key Learning and Takeaway

Working with Code0 during FMCH development helped me explore how AI-assisted development can contribute to a practical full-stack engineering workflow.

The experience reinforced the importance of combining AI assistance with independent technical judgment, code review, debugging, testing, and validation.

Rather than focusing only on generating implementation code, I used the development process to understand how individual components interact, how application workflows are connected, and how to verify that the resulting system behaves as expected.

**Project Repository:** https://github.com/GajjelaVasudev/FMCH

**Live Application:** https://fmch-frontend.vercel.app

**Application Demonstration:** https://drive.google.com/file/d/1XqXhx_DSSS1I2LmZ2jzyLIP3Ng_9d63v/view?usp=sharing

---

*This report documents the AI-assisted development approach, independent verification, and outcomes associated with the FMCH project.*