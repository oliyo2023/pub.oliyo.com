-- 创建额外的复合索引以优化查询性能

-- 文章查询优化
CREATE INDEX IF NOT EXISTS idx_articles_author_status ON articles(author_id, status);
CREATE INDEX IF NOT EXISTS idx_articles_ai_model_status ON articles(ai_model_used, status);

-- 版本查询优化
CREATE INDEX IF NOT EXISTS idx_article_versions_article_created ON article_versions(article_id, created_at DESC);

-- 提示词查询优化
CREATE INDEX IF NOT EXISTS idx_prompts_category_used_count ON prompts(category, used_count DESC);
CREATE INDEX IF NOT EXISTS idx_prompts_success_rate_used_count ON prompts(success_rate DESC, used_count DESC);

-- 发布记录查询优化
CREATE INDEX IF NOT EXISTS idx_publish_records_article_status ON publish_records(article_id, status);
CREATE INDEX IF NOT EXISTS idx_publish_records_retry_count ON publish_records(retry_count);

-- 全文搜索索引（SQLite FTS5 如果支持的话）
-- CREATE VIRTUAL TABLE IF NOT EXISTS articles_fts USING fts5(title, content_raw, content=articles, content_rowid=rowid);

-- 插入一些触发器来保持数据一致性

-- 当插入新版本时，更新文章的current_version_id
CREATE TRIGGER IF NOT EXISTS update_current_version
AFTER INSERT ON article_versions
FOR EACH ROW
WHEN NEW.version_number = 1 OR (
    SELECT MAX(version_number) FROM article_versions
    WHERE article_id = NEW.article_id
) = NEW.version_number
BEGIN
    UPDATE articles
    SET current_version_id = NEW.id, updated_at = NEW.created_at
    WHERE id = NEW.article_id;
END;

-- 更新提示词使用统计
CREATE TRIGGER IF NOT EXISTS increment_prompt_used_count
AFTER INSERT ON articles
FOR EACH ROW
WHEN NEW.ai_model_used IS NOT NULL
BEGIN
    UPDATE prompts
    SET used_count = used_count + 1,
        last_used_at = NEW.created_at,
        updated_at = NEW.created_at
    WHERE id = (
        SELECT id FROM prompts
        WHERE content = (
            SELECT content FROM prompts
            WHERE ai_model_preference = NEW.ai_model_used
            LIMIT 1
        ) LIMIT 1
    );
END;