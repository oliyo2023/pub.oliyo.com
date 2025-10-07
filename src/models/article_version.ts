/**
 * ArticleVersion model - 文章版本模型
 */

import { getDatabase } from "@/lib/database.ts";
import { generateUUID, countWords, stripHtml } from "@/lib/utils.ts";

export interface ArticleVersion {
  id: string;
  article_id: string;
  version_number: number;
  content: string;
  content_raw: string;
  change_summary?: string;
  created_by: string;
  created_at: number;
  word_count: number;
  is_major_version: boolean;
}

export interface CreateVersionData {
  article_id: string;
  content: string;
  change_summary?: string;
  created_by: string;
  is_major_version?: boolean;
}

export interface VersionFilter {
  article_id?: string;
  created_by?: string;
  is_major_version?: boolean;
  date_from?: number;
  date_to?: number;
}

export class ArticleVersionModel {
  /**
   * 创建新版本
   */
  static async create(data: CreateVersionData): Promise<ArticleVersion> {
    const db = getDatabase();
    const id = generateUUID();
    const now = Date.now();

    // 获取下一个版本号
    const lastVersionNumber = await this.getLastVersionNumber(data.article_id);
    const versionNumber = lastVersionNumber + 1;

    const wordCount = countWords(data.content);
    const contentRaw = stripHtml(data.content);

    db.execute(`
      INSERT INTO article_versions (
        id, article_id, version_number, content, content_raw,
        change_summary, created_by, created_at, word_count, is_major_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      id,
      data.article_id,
      versionNumber,
      data.content,
      contentRaw,
      data.change_summary || "内容更新",
      data.created_by,
      now,
      wordCount,
      data.is_major_version ? 1 : 0,
    ]);

    // 更新文章的当前版本ID
    db.execute(
      "UPDATE articles SET current_version_id = ?, updated_at = ? WHERE id = ?",
      [id, now, data.article_id]
    );

    return this.findById(id);
  }

  /**
   * 根据ID查找版本
   */
  static async findById(id: string): Promise<ArticleVersion | null> {
    const db = getDatabase();
    const result = db.query<[string, string, number, string, string, string | null, string, number, number, number]>(
      `SELECT id, article_id, version_number, content, content_raw, change_summary,
              created_by, created_at, word_count, is_major_version
       FROM article_versions WHERE id = ?`,
      [id]
    );

    if (result.length === 0) {
      return null;
    }

    const [
      id_res, article_id, version_number, content, content_raw,
      change_summary, created_by, created_at, word_count, is_major_version
    ] = result[0];

    return {
      id: id_res,
      article_id,
      version_number,
      content,
      content_raw,
      change_summary: change_summary || undefined,
      created_by,
      created_at,
      word_count,
      is_major_version: Boolean(is_major_version),
    };
  }

  /**
   * 获取文章的所有版本
   */
  static async findByArticleId(
    articleId: string,
    page = 1,
    limit = 50
  ): Promise<{ versions: ArticleVersion[]; total: number }> {
    const db = getDatabase();
    const offset = (page - 1) * limit;

    // 获取总数
    const totalResult = db.query<[number]>(
      "SELECT COUNT(*) FROM article_versions WHERE article_id = ?",
      [articleId]
    )[0];
    const total = totalResult[0];

    // 获取分页数据
    const results = db.query<[string, string, number, string, string, string | null, string, number, number, number]>(
      `SELECT id, article_id, version_number, content, content_raw, change_summary,
              created_by, created_at, word_count, is_major_version
       FROM article_versions
       WHERE article_id = ?
       ORDER BY version_number DESC
       LIMIT ? OFFSET ?`,
      [articleId, limit, offset]
    );

    const versions: ArticleVersion[] = results.map([
      id, article_id, version_number, content, content_raw,
      change_summary, created_by, created_at, word_count, is_major_version
    ]) => ({
      id,
      article_id,
      version_number,
      content,
      content_raw,
      change_summary: change_summary || undefined,
      created_by,
      created_at,
      word_count,
      is_major_version: Boolean(is_major_version),
    });

    return { versions, total };
  }

  /**
   * 获取文章的特定版本
   */
  static async findByArticleAndVersion(
    articleId: string,
    versionNumber: number
  ): Promise<ArticleVersion | null> {
    const db = getDatabase();
    const result = db.query<[string, string, number, string, string, string | null, string, number, number, number]>(
      `SELECT id, article_id, version_number, content, content_raw, change_summary,
              created_by, created_at, word_count, is_major_version
       FROM article_versions
       WHERE article_id = ? AND version_number = ?`,
      [articleId, versionNumber]
    );

    if (result.length === 0) {
      return null;
    }

    const [
      id, article_id_res, version_number_res, content, content_raw,
      change_summary, created_by, created_at, word_count, is_major_version
    ] = result[0];

    return {
      id,
      article_id: article_id_res,
      version_number: version_number_res,
      content,
      content_raw,
      change_summary: change_summary || undefined,
      created_by,
      created_at,
      word_count,
      is_major_version: Boolean(is_major_version),
    };
  }

  /**
   * 获取文章的最新版本
   */
  static async findLatestByArticleId(articleId: string): Promise<ArticleVersion | null> {
    const db = getDatabase();
    const result = db.query<[string, string, number, string, string, string | null, string, number, number, number]>(
      `SELECT id, article_id, version_number, content, content_raw, change_summary,
              created_by, created_at, word_count, is_major_version
       FROM article_versions
       WHERE article_id = ?
       ORDER BY version_number DESC
       LIMIT 1`,
      [articleId]
    );

    if (result.length === 0) {
      return null;
    }

    const [
      id, article_id_res, version_number, content, content_raw,
      change_summary, created_by, created_at, word_count, is_major_version
    ] = result[0];

    return {
      id,
      article_id: article_id_res,
      version_number,
      content,
      content_raw,
      change_summary: change_summary || undefined,
      created_by,
      created_at,
      word_count,
      is_major_version: Boolean(is_major_version),
    };
  }

  /**
   * 获取版本列表（带过滤）
   */
  static async findAll(
    filter: VersionFilter = {},
    page = 1,
    limit = 50
  ): Promise<{ versions: ArticleVersion[]; total: number }> {
    const db = getDatabase();
    const offset = (page - 1) * limit;

    // 构建查询条件
    const conditions: string[] = [];
    const params: any[] = [];

    if (filter.article_id) {
      conditions.push("av.article_id = ?");
      params.push(filter.article_id);
    }

    if (filter.created_by) {
      conditions.push("av.created_by = ?");
      params.push(filter.created_by);
    }

    if (filter.is_major_version !== undefined) {
      conditions.push("av.is_major_version = ?");
      params.push(filter.is_major_version ? 1 : 0);
    }

    if (filter.date_from) {
      conditions.push("av.created_at >= ?");
      params.push(filter.date_from);
    }

    if (filter.date_to) {
      conditions.push("av.created_at <= ?");
      params.push(filter.date_to);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // 获取总数
    const totalQuery = `
      SELECT COUNT(*)
      FROM article_versions av
      ${whereClause}
    `;
    const totalResult = db.query<[number]>(totalQuery, params)[0];
    const total = totalResult[0];

    // 获取分页数据
    const dataQuery = `
      SELECT av.id, av.article_id, av.version_number, av.content, av.content_raw,
             av.change_summary, av.created_by, av.created_at, av.word_count,
             av.is_major_version, a.title as article_title
      FROM article_versions av
      JOIN articles a ON av.article_id = a.id
      ${whereClause}
      ORDER BY av.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const results = db.query<[string, string, number, string, string, string | null, string, number, number, number, string]>(
      dataQuery,
      [...params, limit, offset]
    );

    const versions: ArticleVersion[] = results.map([
      id, article_id, version_number, content, content_raw,
      change_summary, created_by, created_at, word_count, is_major_version, _article_title
    ]) => ({
      id,
      article_id,
      version_number,
      content,
      content_raw,
      change_summary: change_summary || undefined,
      created_by,
      created_at,
      word_count,
      is_major_version: Boolean(is_major_version),
    }));

    return { versions, total };
  }

  /**
   * 比较两个版本
   */
  static async compare(
    versionId1: string,
    versionId2: string
  ): Promise<{ version1: ArticleVersion; version2: ArticleVersion }> {
    const version1 = await this.findById(versionId1);
    const version2 = await this.findById(versionId2);

    if (!version1 || !version2) {
      throw new Error("One or both versions not found");
    }

    if (version1.article_id !== version2.article_id) {
      throw new Error("Versions belong to different articles");
    }

    return { version1, version2 };
  }

  /**
   * 恢复到指定版本
   */
  static async restore(
    articleId: string,
    versionNumber: number,
    restoredBy: string,
    changeSummary?: string
  ): Promise<ArticleVersion> {
    const version = await this.findByArticleAndVersion(articleId, versionNumber);
    if (!version) {
      throw new Error("Version not found");
    }

    // 创建基于指定版本的新版本
    return await this.create({
      article_id: articleId,
      content: version.content,
      change_summary: changeSummary || `恢复到版本 ${versionNumber}`,
      created_by: restoredBy,
      is_major_version: true,
    });
  }

  /**
   * 删除版本（除了当前版本）
   */
  static async delete(id: string): Promise<boolean> {
    const db = getDatabase();

    // 检查是否为当前版本
    const currentVersionCheck = db.query<[string]>(
      "SELECT id FROM articles WHERE current_version_id = ?",
      [id]
    );

    if (currentVersionCheck.length > 0) {
      throw new Error("Cannot delete current version");
    }

    const result = db.execute("DELETE FROM article_versions WHERE id = ?", [id]);
    return result.changes > 0;
  }

  /**
   * 清理旧版本（保留最近的N个版本）
   */
  static async cleanupOldVersions(
    articleId: string,
    keepCount = 10
  ): Promise<number> {
    const db = getDatabase();

    // 获取要保留的版本IDs
    const keepVersions = db.query<[string]>(
      `SELECT id FROM article_versions
       WHERE article_id = ?
       ORDER BY version_number DESC
       LIMIT ?`,
      [articleId, keepCount]
    ).map(row => row[0]);

    if (keepVersions.length === 0) {
      return 0;
    }

    // 删除不在保留列表中的版本（除了当前版本）
    const placeholders = keepVersions.map(() => "?").join(",");
    const result = db.execute(
      `DELETE FROM article_versions
       WHERE article_id = ?
       AND id NOT IN (${placeholders})
       AND id NOT IN (
         SELECT current_version_id FROM articles WHERE id = ?
       )`,
      [articleId, ...keepVersions, articleId]
    );

    return result.changes;
  }

  /**
   * 获取版本统计信息
   */
  static async getStats(articleId?: string): Promise<{
    total_versions: number;
    major_versions: number;
    avg_word_count: number;
    total_word_count: number;
  }> {
    const db = getDatabase();

    let query = `
      SELECT
        COUNT(*) as total_versions,
        SUM(CASE WHEN is_major_version = 1 THEN 1 ELSE 0 END) as major_versions,
        AVG(word_count) as avg_word_count,
        SUM(word_count) as total_word_count
      FROM article_versions
    `;

    const params: any[] = [];

    if (articleId) {
      query += " WHERE article_id = ?";
      params.push(articleId);
    }

    const result = db.query<[number, number, number, number]>(query, params)[0];

    return {
      total_versions: result[0],
      major_versions: result[1],
      avg_word_count: Math.round(result[2] || 0),
      total_word_count: result[3] || 0,
    };
  }

  /**
   * 获取文章的最后版本号
   */
  private static async getLastVersionNumber(articleId: string): Promise<number> {
    const db = getDatabase();
    const result = db.query<[number]>(
      "SELECT MAX(version_number) FROM article_versions WHERE article_id = ?",
      [articleId]
    )[0];
    return result[0] || 0;
  }

  /**
   * 验证内容格式
   */
  static isValidContent(content: string): boolean {
    return content.length >= 1 && content.length <= 1048576; // 1MB
  }

  /**
   * 验证变更说明格式
   */
  static isValidChangeSummary(summary?: string): boolean {
    if (!summary) return true; // 可选字段
    return summary.length <= 500;
  }
}