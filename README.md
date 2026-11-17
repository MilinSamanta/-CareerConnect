# CareerConnect

> Institutional Placement Management System
> Final-Year B.Tech Computer Science and Engineering Major Project

---

## 1. Project Overview
CareerConnect is an institutional placement management platform engineered to automate campus recruitment drives. It enables students to parse resumes, determine deterministic skill compatibility against active job descriptions, identify missing skill competencies, and track application lifecycles. Placement officers can oversee student readiness, create hiring drives, and manage candidate shortlists.

---

## 2. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript 5, Vite 6, Tailwind CSS 3, Axios, Lucide React, Recharts |
| **Backend** | Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2.0, Pydantic v2, PyMuPDF |
| **Database** | PostgreSQL (Relational Database) |
| **Security** | JWT (HS256), Bcrypt password hashing, Role-Based Access Control (RBAC) |
| **Development Tools** | Git, Postman |

---

## 3. Project Directory Structure

```text
CareerConnect/
│
├── frontend/                     # React + TypeScript + Vite Client
│   ├── public/                   # Static assets (including favicon.svg)
│   ├── src/
│   │   ├── components/           # UI components (layout, dashboard, jobs)
│   │   ├── pages/                # Page views (legal, auth, student, admin, jobs)
│   │   ├── services/             # Axios API service clients
│   │   ├── types/                # TypeScript interfaces & types
│   │   ├── App.tsx               # App router configuration
│   │   ├── main.tsx              # React DOM entry point
│   │   └── index.css             # Tailwind base & utilities
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
│
├── backend/                      # FastAPI Python Application
│   ├── app/
│   │   ├── routes/               # API endpoint routers (health, auth, jobs, resumes)
│   │   ├── models/               # SQLAlchemy ORM entities
│   │   ├── schemas/              # Pydantic request/response schemas
│   │   ├── services/             # Business logic (resume parser, matching engine)
│   │   ├── utils/                # Helper utilities (security, hashing)
│   │   ├── config.py             # App settings & environment loader
│   │   ├── database.py           # Database connection & session management
│   │   └── main.py               # FastAPI application entry point
│   ├── uploads/                  # Secure resume PDF storage
│   ├── requirements.txt          # Python package requirements
│   └── .env.example              # Environment variables template
│
├── docs/                         # Engineering specifications
│   ├── architecture.md           # System architecture & data flow
│   ├── database-design.md        # Relational ERD & table schemas
│   ├── api-documentation.md      # OpenAPI REST contract
│   └── custom-domain-setup.md    # Custom domain DNS, TLS, and ingress configuration
│
├── .gitignore                    # Git ignore rules
└── README.md                     # Project documentation
```

---

## 4. Prerequisites

1. Python 3.12+: https://www.python.org/downloads/
2. Node.js 18+ and npm: https://nodejs.org/
3. Git: https://git-scm.com/
4. PostgreSQL 15+: https://www.postgresql.org/download/windows/

---

## 5. Running the Project

### Backend Setup (FastAPI)
```powershell
# Navigate to backend directory
cd backend

# Activate virtual environment (Windows PowerShell)
.\venv\Scripts\Activate.ps1

# Install Python dependencies
pip install -r requirements.txt

# Run FastAPI with Uvicorn
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
- Base API URL: http://127.0.0.1:8000
- OpenAPI Swagger Documentation: http://127.0.0.1:8000/docs
- Health Check: http://127.0.0.1:8000/api/health

### Frontend Setup (React + Vite)
```powershell
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
- Frontend Application URL: http://127.0.0.1:5173
- Privacy Policy: http://127.0.0.1:5173/privacy
- Terms and Conditions: http://127.0.0.1:5173/terms

---

## 6. Pre-Launch Compliance Checklist

- [x] Favicon configured in frontend/public/favicon.svg and linked in index.html.
- [x] Institutional Privacy Policy page deployed at /privacy.
- [x] Institutional Terms and Conditions page deployed at /terms.
- [x] Deterministic skill match disclaimers documented.
- [x] Custom domain ingress and DNS mapping documented in docs/custom-domain-setup.md.
- [ ] Production DNS record propagation and custom domain TLS binding.
