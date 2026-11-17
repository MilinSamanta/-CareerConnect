# CareerConnect 🚀

> **AI-Powered Career and Placement Management System**
> Final-Year B.Tech Computer Science and Engineering Major Project

---

## 📌 Project Overview
CareerConnect is an enterprise-grade placement management platform engineered to automate campus recruitment. It enables students to parse resumes, determine deterministic skill compatibility against active job descriptions, identify missing skill competencies, and track application lifecycles. Placement officers can oversee student readiness, create hiring drives, and manage candidate shortlists.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript 5, Vite 6, Tailwind CSS 3, Axios, Lucide React, Recharts |
| **Backend** | Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2.0, Pydantic v2, PyMuPDF |
| **Database** | PostgreSQL (Relational Database) |
| **Security** | JWT (HS256), Bcrypt password hashing, Role-Based Access Control (RBAC) |
| **Tools** | Git, Postman |

---

## 📂 Project Directory Structure

```text
CareerConnect/
│
├── frontend/                     # React + TypeScript + Vite Client
│   ├── public/                   # Static assets
│   ├── src/
│   │   ├── components/           # Modular UI components (layout, dashboard, jobs)
│   │   ├── pages/                # Page views (auth, student, admin, jobs)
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
│   └── api-documentation.md      # OpenAPI REST contract
│
├── .gitignore                    # Git ignore rules
└── README.md                     # Project documentation
```

---

## ⚡ Prerequisites

1. **Python 3.12+**: [Download Python 3.12](https://www.python.org/downloads/)
2. **Node.js 18+ & npm**: [Download Node.js](https://nodejs.org/)
3. **Git**: [Download Git](https://git-scm.com/)
4. **PostgreSQL 15+**: [Download PostgreSQL](https://www.postgresql.org/download/windows/)

---

## 🚀 Running the Project (Day 1 Setup)

### 1. Backend Setup (FastAPI)
```bash
# Navigate to backend directory
cd backend

# Activate virtual environment (Windows PowerShell)
.\venv\Scripts\Activate.ps1

# Install Python dependencies
pip install -r requirements.txt

# Create .env from template
copy .env.example .env

# Run FastAPI with Uvicorn auto-reload
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
- **Backend API**: `http://127.0.0.1:8000`
- **Swagger Documentation**: `http://127.0.0.1:8000/docs`
- **Health Check Endpoint**: `http://127.0.0.1:8000/api/health`

### 2. Frontend Setup (React + Vite)
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
- **Frontend URL**: `http://localhost:5173`

---

## 👥 Team Collaboration Responsibilities

- **Developer 1 (Backend Specialist)**:
  - Python / FastAPI REST endpoints
  - PostgreSQL schema and SQLAlchemy models
  - PyMuPDF resume parsing engine
  - Rule-based skill matching algorithm
- **Developer 2 (Frontend Specialist)**:
  - React + TypeScript component hierarchy
  - Tailwind CSS design system implementation
  - Recharts placement analytics visualization
  - API integration & state management
