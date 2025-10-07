-- 发布记录表
CREATE TABLE IF NOT EXISTS publish_records (
    id TEXT PRIMARY KEY,
    article_id TEXT NOT NULL,
    version_id TEXT NOT NULL,
    target_url TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED', 'RETRY')),
    published_by TEXT NOT NULL,
    published_at INTEGER NOT NULL,
    error_message TEXT,
    retry_count INTEGER NOT NULL DEFAULT 0,
    response_data TEXT,

    FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE,
    FOREIGN KEY (version_id) REFERENCES article_versions(id) ON DELETE CASCADE,
    FOREIGN KEY (published_by) REFERENCES users(id) ON DELETE CASCADE
);

-- 创建发布记录表索引
CREATE INDEX IF NOT EXISTS idx_publish_records_article_id ON publish_records(article_id);
CREATE INDEX IF NOT EXISTS idx_publish_records_version_id ON publish_records(version_id);
CREATE INDEX IF NOT EXISTS idx_publish_records_status ON publish_records(status);
CREATE INDEX IF NOT EXISTS idx_publish_records_published_at ON publish_records(published_at);
CREATE INDEX IF NOT EXISTS idx_publish_records_published_by ON publish_records(published_by);
CREATE INDEX IF NOT EXISTS idx_publish_records_status_published_at ON publish_records(status, published_at);