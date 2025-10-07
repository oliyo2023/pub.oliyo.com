-- 提示词表
CREATE TABLE IF NOT EXISTS prompts (
    id TEXT PRIMARY KEY,
    content TEXT NOT NULL,
    title TEXT,
    category TEXT NOT NULL,
    used_count INTEGER NOT NULL DEFAULT 0,
    success_rate REAL NOT NULL DEFAULT 0.0,
    ai_model_preference TEXT CHECK (ai_model_preference IN ('DEEPSEEK', 'GLM46', 'HYBRID')),
    created_by TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    last_used_at INTEGER,

    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- 创建提示词表索引
CREATE INDEX IF NOT EXISTS idx_prompts_category ON prompts(category);
CREATE INDEX IF NOT EXISTS idx_prompts_used_count ON prompts(used_count);
CREATE INDEX IF NOT EXISTS idx_prompts_success_rate ON prompts(success_rate);
CREATE INDEX IF NOT EXISTS idx_prompts_ai_model_preference ON prompts(ai_model_preference);
CREATE INDEX IF NOT EXISTS idx_prompts_created_by ON prompts(created_by);
CREATE INDEX IF NOT EXISTS idx_prompts_last_used_at ON prompts(last_used_at);