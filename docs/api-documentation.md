# CareerConnect - RESTful API Specification

## Base URL
- Development: `http://localhost:8000/api`
- Interactive OpenAPI Docs: `http://localhost:8000/docs`
- Redoc Documentation: `http://localhost:8000/redoc`

## Standard Response Format
All successful responses conform to typed JSON. Error responses adhere to RFC 7807 structured HTTP error schema:
```json
{
  "detail": "Descriptive human-readable error message"
}
```

## Endpoints

### System & Health
- `GET /api/health`
  - **Description**: Verifies API operational status and database engine status.
  - **Auth**: Public
  - **Response (200 OK)**:
    ```json
    {
      "status": "ok",
      "app_name": "CareerConnect API",
      "version": "0.1.0",
      "environment": "development",
      "database": "POSTGRESQL - PostgreSQL (Connected)",
      "timestamp": "2026-11-17T09:27:00Z"
    }
    ```

### Authentication Module (Planned Day 2)
- `POST /api/auth/register` (Student registration)
- `POST /api/auth/login` (Returns Bearer JWT Token)
- `GET /api/auth/me` (Current authenticated user profile)

### Resume Analyzer Module (Planned Day 3-4)
- `POST /api/resumes/upload` (Uploads PDF and runs PyMuPDF extraction)
- `GET /api/resumes` (List user resumes)
- `GET /api/resumes/{resume_id}` (Retrieve parsed details)
- `DELETE /api/resumes/{resume_id}` (Delete resume)

### Job Management Module (Planned Day 5)
- `GET /api/jobs` (List all jobs with filters & pagination)
- `GET /api/jobs/{job_id}` (Get single job details)
- `POST /api/jobs` (Admin: create job)
- `PUT /api/jobs/{job_id}` (Admin: update job)
- `DELETE /api/jobs/{job_id}` (Admin: delete job)

### Skill Gap & Matching Engine (Planned Day 6)
- `GET /api/matching/recommendations` (Calculates compatibility scores for student profile)
- `GET /api/matching/{job_id}` (Detailed breakdown: matching vs missing skills)

### Application Tracking Module (Planned Day 7-8)
- `POST /api/applications` (Student applies to a job)
- `GET /api/applications` (List student's applications)
- `GET /api/admin/applications` (Admin: view all applications)
- `PATCH /api/admin/applications/{app_id}/status` (Admin: update status)
