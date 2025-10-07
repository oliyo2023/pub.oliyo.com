-- 文章表
CREATE TABLE IF NOT EXISTS articles (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
    current_version_id TEXT,
    author_id TEXT NOT NULL,
    ai_model_used TEXT CHECK (ai_model_used IN ('DEEPSEEK', 'GLM46', 'HYBRID')),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    published_at INTEGER,
    word_count INTEGER NOT NULL DEFAULT 0,
    tags TEXT, -- JSON格式存储标签数组

    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (current_version_id) REFERENCES article_versions(id) ON DELETE SET NULL
);

-- 创建文章表索引
CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status);
CREATE INDEX IF NOT EXISTS idx_articles_author_id ON articles(author_id);
CREATE INDEX IF NOT EXISTS idx_articles_published_at ON articles(published_at);
CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug);
CREATE INDEX IF NOT EXISTS idx_articles_ai_model_used ON articles(ai_model_used);
CREATE INDEX IF NOT EXISTS idx_articles_status_published_at ON articles(status, published_at);