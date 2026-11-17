# CareerConnect - Relational Database Schema Design

## 1. Overview
The database layer is implemented using PostgreSQL managed via SQLAlchemy 2.0 ORM. The relational schema enforces referential integrity through foreign keys, uniqueness constraints, and cascading rules.

## 2. Entity Relationship Diagram (ERD)
```
+----------------+          +------------------------+
|     users      | 1 ---- 1 |    student_profiles    |
+----------------+          +------------------------+
| id (PK)        |          | id (PK)                |
| email (Unique) |          | user_id (FK -> users)  |
| password_hash  |          | college_name           |
| role (Enum)    |          | department             |
| created_at     |          | cgpa                   |
+----------------+          | graduation_year        |
        |                   +------------------------+
        |                               | 1
        | 1                             |
        |                               | N
        |                   +------------------------+
        |                   |        resumes         |
        |                   +------------------------+
        |                   | id (PK)                |
        |                   | profile_id (FK)        |
        |                   | file_path              |
        |                   | raw_text               |
        |                   | parsed_data (JSON)     |
        |                   | uploaded_at            |
        |                   +------------------------+
        |                               | 1
        |                               |
        |                               | N
        |                   +------------------------+
        |                   |     student_skills     |
        |                   +------------------------+
        |                   | id (PK)                |
        |                   | profile_id (FK)        |
        |                   | skill_name             |
        |                   | skill_type             |
        |                   +------------------------+
        |
        | N
+--------------------+      +------------------------+
|    applications    | N -- 1 |         jobs         |
+--------------------+      +------------------------+
| id (PK)            |      | id (PK)                |
| student_id (FK)    |      | title                  |
| job_id (FK)        |      | company_name           |
| status (Enum)      |      | location               |
| match_percentage   |      | job_type               |
| applied_at         |      | salary_range           |
| updated_at         |      | deadline               |
+--------------------+      +------------------------+
                                        | 1
                                        | N
                            +------------------------+
                            |       job_skills       |
                            +------------------------+
                            | id (PK)                |
                            | job_id (FK -> jobs)    |
                            | skill_name             |
                            | is_required (Boolean)  |
                            +------------------------+
```

## 3. Relational Table Definitions

### 1. `users`
- `id` (SERIAL PRIMARY KEY)
- `email` (VARCHAR(255) UNIQUE NOT NULL INDEX)
- `hashed_password` (VARCHAR(255) NOT NULL)
- `full_name` (VARCHAR(150) NOT NULL)
- `role` (VARCHAR(20) NOT NULL, e.g., 'student', 'admin')
- `is_active` (BOOLEAN DEFAULT TRUE)
- `created_at` (TIMESTAMP DEFAULT NOW())
- `updated_at` (TIMESTAMP DEFAULT NOW())

### 2. `student_profiles`
- `id` (SERIAL PRIMARY KEY)
- `user_id` (INTEGER UNIQUE NOT NULL, REFERENCES users(id) ON DELETE CASCADE)
- `phone_number` (VARCHAR(20))
- `college_name` (VARCHAR(200) NOT NULL)
- `department` (VARCHAR(100) NOT NULL)
- `graduation_year` (INTEGER NOT NULL)
- `cgpa` (NUMERIC(3, 2))
- `bio` (TEXT)
- `created_at`, `updated_at` (TIMESTAMP)

### 3. `resumes`
- `id` (SERIAL PRIMARY KEY)
- `profile_id` (INTEGER NOT NULL, REFERENCES student_profiles(id) ON DELETE CASCADE)
- `filename` (VARCHAR(255) NOT NULL)
- `file_path` (VARCHAR(500) NOT NULL)
- `file_size_bytes` (INTEGER NOT NULL)
- `extracted_text` (TEXT)
- `parsed_json` (JSONB / JSON)
- `uploaded_at` (TIMESTAMP DEFAULT NOW())

### 4. `student_skills`
- `id` (SERIAL PRIMARY KEY)
- `profile_id` (INTEGER NOT NULL, REFERENCES student_profiles(id) ON DELETE CASCADE)
- `skill_name` (VARCHAR(100) NOT NULL INDEX)
- `skill_type` (VARCHAR(50), e.g., 'technical', 'soft', 'tool')
- `proficiency_level` (VARCHAR(50), e.g., 'beginner', 'intermediate', 'advanced')
- CONSTRAINT: UNIQUE(profile_id, skill_name)

### 5. `jobs`
- `id` (SERIAL PRIMARY KEY)
- `title` (VARCHAR(200) NOT NULL INDEX)
- `company_name` (VARCHAR(200) NOT NULL INDEX)
- `description` (TEXT NOT NULL)
- `location` (VARCHAR(100) NOT NULL)
- `job_type` (VARCHAR(50) NOT NULL) - Full-time, Internship, Contract
- `salary_range` (VARCHAR(100))
- `minimum_qualification` (VARCHAR(100))
- `experience_required` (VARCHAR(100))
- `deadline` (TIMESTAMP)
- `is_active` (BOOLEAN DEFAULT TRUE)
- `created_by` (INTEGER REFERENCES users(id))
- `created_at`, `updated_at` (TIMESTAMP)

### 6. `job_skills`
- `id` (SERIAL PRIMARY KEY)
- `job_id` (INTEGER NOT NULL, REFERENCES jobs(id) ON DELETE CASCADE)
- `skill_name` (VARCHAR(100) NOT NULL INDEX)
- `is_required` (BOOLEAN DEFAULT TRUE)
- CONSTRAINT: UNIQUE(job_id, skill_name)

### 7. `applications`
- `id` (SERIAL PRIMARY KEY)
- `student_id` (INTEGER NOT NULL, REFERENCES users(id) ON DELETE CASCADE)
- `job_id` (INTEGER NOT NULL, REFERENCES jobs(id) ON DELETE CASCADE)
- `status` (VARCHAR(50) DEFAULT 'Applied')
- `match_percentage` (NUMERIC(5, 2))
- `applied_at` (TIMESTAMP DEFAULT NOW())
- `updated_at` (TIMESTAMP DEFAULT NOW())
- CONSTRAINT: UNIQUE(student_id, job_id)
