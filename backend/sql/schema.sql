-- Speed Agent Hub PostgreSQL Schema
-- Generated from Alembic migrations & SQLAlchemy models
-- Target database: speed_agent (PostgreSQL 16)

BEGIN;

CREATE TABLE IF NOT EXISTS agents (
    id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    system_prompt TEXT NOT NULL,
    model_provider VARCHAR(100) NOT NULL,
    model_name VARCHAR(100) NOT NULL,
    temperature DOUBLE PRECISION NOT NULL,
    max_steps INTEGER NOT NULL,
    enabled_tools JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    PRIMARY KEY (id),
    CONSTRAINT uix_agent_name UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS threads (
    id UUID NOT NULL,
    title VARCHAR(255),
    agent_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY (agent_id) REFERENCES agents (id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS ix_threads_agent_id ON threads (agent_id);

CREATE TABLE IF NOT EXISTS messages (
    id UUID NOT NULL,
    thread_id UUID NOT NULL,
    role VARCHAR(32) NOT NULL,
    seq INTEGER NOT NULL,
    parts JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY (thread_id) REFERENCES threads (id) ON DELETE CASCADE,
    CONSTRAINT uq_messages_thread_seq UNIQUE (thread_id, seq)
);

CREATE INDEX IF NOT EXISTS ix_messages_thread_id ON messages (thread_id);

CREATE TABLE IF NOT EXISTS agent_runs (
    id UUID NOT NULL,
    thread_id UUID NOT NULL,
    status VARCHAR(32) NOT NULL,
    error_message TEXT,
    input_message_id UUID NOT NULL,
    output_message_id UUID,
    model_provider VARCHAR(50) NOT NULL,
    model_name VARCHAR(255) NOT NULL,
    prompt_tokens INTEGER,
    completion_tokens INTEGER,
    latency_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    completed_at TIMESTAMP WITH TIME ZONE,
    PRIMARY KEY (id),
    FOREIGN KEY (input_message_id) REFERENCES messages (id) ON DELETE SET NULL,
    FOREIGN KEY (output_message_id) REFERENCES messages (id) ON DELETE SET NULL,
    FOREIGN KEY (thread_id) REFERENCES threads (id) ON DELETE CASCADE
);

COMMIT;
