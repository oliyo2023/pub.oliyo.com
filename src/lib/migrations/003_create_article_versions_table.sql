-- 文章版本表
CREATE TABLE IF NOT EXISTS article_versions (
    id TEXT PRIMARY KEY,
    article_id TEXT NOT NULL,
    version_number INTEGER NOT NULL,
    content TEXT NOT NULL,
    content_raw TEXT NOT NULL,
    change_summary TEXT,
    created_by TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    word_count INTEGER NOT NULL DEFAULT 0,
    is_major_version INTEGER NOT NULL DEFAULT 0,

    FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,

    UNIQUE(article_id, version_number)
);

-- 创建文章版本表索引
CREATE INDEX IF NOT EXISTS idx_article_versions_article_id ON article_versions(article_id);
CREATE INDEX IF NOT EXISTS idx_article_versions_created_at ON article_versions(created_at);
CREATE INDEX IF NOT EXISTS idx_article_versions_article_version ON article_versions(article_id, version_number);
CREATE INDEX IF NOT EXISTS idx_article_versions_created_by ON article_versions(created_by);