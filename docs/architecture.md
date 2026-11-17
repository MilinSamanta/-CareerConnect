# CareerConnect - System Architecture Specification

## 1. Executive Summary
CareerConnect is an AI-powered Career and Placement Management System built for engineering colleges to streamline campus recruitment, resume evaluation, skill gap diagnostics, and student-job matching.

## 2. High-Level Architecture Diagram
```
+-------------------------------------------------------------+
|                     Client Tier (Browser)                   |
|  React 18 + TypeScript + Vite + Tailwind CSS + Recharts     |
+------------------------------+------------------------------+
                               |
                        HTTP / JSON (REST)
                               |
+------------------------------v------------------------------+
|                     Application Tier                        |
|                     FastAPI (Python 3.12)                   |
|                                                             |
|  [ Auth & RBAC ]  <--->  [ Resume Parser (PyMuPDF) ]        |
|         |                           |                       |
|  [ Job Management ]  <->  [ Deterministic Matcher ]         |
|         |                           |                       |
|  [ Application Tracker ] <-> [ Analytics Engine ]           |
+------------------------------+------------------------------+
                               |
                        SQLAlchemy 2.0 ORM
                               |
+------------------------------v------------------------------+
|                       Database Tier                         |
|                    PostgreSQL Relational DB                 |
+-------------------------------------------------------------+
```

## 3. Technology Stack Breakdown
- **Frontend**: React 18, TypeScript 5, Vite 6, Tailwind CSS 3, Axios, Lucide React, Recharts.
- **Backend**: Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2.0, Pydantic v2, PyMuPDF (fitz), Python-jose, Passlib/Bcrypt.
- **Database**: PostgreSQL 16/17 (Relational database with schema constraints and foreign keys).
- **Security**: JWT (JSON Web Tokens), bcrypt salted hashing, CORS security, role-based authorization.

## 4. Key Subsystems
1. **Authentication & Authorization**: Role-based access control (Student vs Placement Administrator).
2. **Resume Parser**: PDF structure extraction using PyMuPDF and rule-based skill dictionaries.
3. **Deterministic Skill Overlap Engine**: Computes exact skill match percentage against job requirements without black-box hallucinations.
4. **Placement Workflow State Machine**: Tracks status transitions (`Applied` -> `Under Review` -> `Shortlisted` -> `Interview Scheduled` -> `Selected` / `Rejected`).
