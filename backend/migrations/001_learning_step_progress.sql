-- Migration: Add persistent student learning roadmap step progress tracking
-- Note: FastAPI lifespan initialization (app.database.init_database) also creates this
-- table automatically via SQLAlchemy Base.metadata.create_all() on startup.

CREATE TABLE IF NOT EXISTS learning_step_progress (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    roadmap_key VARCHAR(100) NOT NULL,
    step_id VARCHAR(50) NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT TRUE,
    completed_at TIMESTAMP WITHOUT TIME ZONE NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
    updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
    CONSTRAINT uq_student_roadmap_step UNIQUE (student_id, roadmap_key, step_id)
);

CREATE INDEX IF NOT EXISTS ix_learning_step_progress_student_id
    ON learning_step_progress (student_id);

CREATE INDEX IF NOT EXISTS ix_learning_step_progress_roadmap_key
    ON learning_step_progress (roadmap_key);
