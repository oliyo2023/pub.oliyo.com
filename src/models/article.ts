/**
 * Article model - 文章模型
 */

import { getDatabase, withTransaction } from "@/lib/database.ts";
import { generateUUID, generateSlug, countWords } from "@/lib/utils.ts";

export type ArticleStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type AIModel = "DEEPSEEK" | "GLM46" | "HYBRID";

export interface Article {
  id: string;
  title: string;
  slug: string;
  status: ArticleStatus;
  current_version_id?: string;
  author_id: string;
  ai_model_used?: AIModel;
  created_at: number;
  updated_at: number;
  published_at?: number;
  word_count: number;
  tags: string[];
}

export interface CreateArticleData {
  title: string;
  content: string;
  tags?: string[];
  ai_model_used?: AIModel;
  author_id: string;
  status?: ArticleStatus;
}

export interface UpdateArticleData {
  title?: string;
  content?: string;
  tags?: string[];
  status?: ArticleStatus;
  change_summary?: string;
}

export interface ArticleFilter {
  status?: ArticleStatus;
  author_id?: string;
  search?: string;
  tags?: string[];
  ai_model_used?: AIModel;
  date_from?: number;
  date_to?: number;
}

export interface ArticleListResult {
  articles: Article[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

export class ArticleModel {
  /**
   * 创建新文章
   */
  static async create(data: CreateArticleData): Promise<Article> {
    const id = generateUUID();
    const now = Date.now();
    const slug = await this.generateUniqueSlug(data.title);

    return withTransaction(async (db) => {
      // 创建文章版本
      const versionId = generateUUID();
      const wordCount = countWords(data.content);

      db.execute(`
        INSERT INTO article_versions (
          id, article_id, version_number, content, content_raw,
          change_summary, created_by, created_at, word_count, is_major_version
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        versionId,
        id,
        1,
        data.content,
        this.stripHtml(data.content),
        "初始版本",
        data.author_id,
        now,
        wordCount,
        1,
      ]);

      // 创建文章记录
      db.execute(`
        INSERT INTO articles (
          id, title, slug, status, current_version_id, author_id,
          ai_model_used, created_at, updated_at, published_at, word_count, tags
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        id,
        data.title,
        slug,
        data.status || "DRAFT",
        versionId,
        data.author_id,
        data.ai_model_used || null,
        now,
        now,
        data.status === "PUBLISHED" ? now : null,
        wordCount,
        JSON.stringify(data.tags || []),
      ]);

      return this.findById(id);
    }) as Promise<Article>;
  }

  /**
   * 根据ID查找文章
   */
  static async findById(id: string): Promise<Article | null> {
    const db = getDatabase();
    const result = db.query<[string, string, string, string, string | null, string, string | null, number, number, number | null, number, string]>(
      `SELECT id, title, slug, status, current_version_id, author_id, ai_model_used,
              created_at, updated_at, published_at, word_count, tags
       FROM articles WHERE id = ?`,
      [id]
    );

    if (result.length === 0) {
      return null;
    }

    const [id_res, title, slug, status, current_version_id, author_id, ai_model_used, created_at, updated_at, published_at, word_count, tags] = result[0];

    return {
      id: id_res,
      title,
      slug,
      status: status as ArticleStatus,
      current_version_id: current_version_id || undefined,
      author_id,
      ai_model_used: ai_model_used as AIModel | undefined,
      created_at,
      updated_at,
      published_at: published_at || undefined,
      word_count,
      tags: JSON.parse(tags),
    };
  }

  /**
   * 根据slug查找文章
   */
  static async findBySlug(slug: string): Promise<Article | null> {
    const db = getDatabase();
    const result = db.query<[string, string, string, string, string | null, string, string | null, number, number, number | null, number, string]>(
      `SELECT id, title, slug, status, current_version_id, author_id, ai_model_used,
              created_at, updated_at, published_at, word_count, tags
       FROM articles WHERE slug = ?`,
      [slug]
    );

    if (result.length === 0) {
      return null;
    }

    const [id, title, slug_res, status, current_version_id, author_id, ai_model_used, created_at, updated_at, published_at, word_count, tags] = result[0];

    return {
      id,
      title,
      slug: slug_res,
      status: status as ArticleStatus,
      current_version_id: current_version_id || undefined,
      author_id,
      ai_model_used: ai_model_used as AIModel | undefined,
      created_at,
      updated_at,
      published_at: published_at || undefined,
      word_count,
      tags: JSON.parse(tags),
    };
  }

  /**
   * 更新文章
   */
  static async update(id: string, data: UpdateArticleData, authorId: string): Promise<Article | null> {
    const article = await this.findById(id);
    if (!article) {
      return null;
    }

    return withTransaction(async (db) => {
      const now = Date.now();
      const updates: string[] = [];
      const values: any[] = [];

      // 更新文章基本信息
      if (data.title !== undefined) {
        updates.push("title = ?");
        values.push(data.title);
      }

      if (data.status !== undefined) {
        updates.push("status = ?");
        values.push(data.status);

        // 如果状态改为已发布，设置发布时间
        if (data.status === "PUBLISHED" && article.status !== "PUBLISHED") {
          updates.push("published_at = ?");
          values.push(now);
        }
      }

      if (data.tags !== undefined) {
        updates.push("tags = ?");
        values.push(JSON.stringify(data.tags));
      }

      // 如果内容有更新，创建新版本
      if (data.content !== undefined) {
        const lastVersionNumber = await this.getLastVersionNumber(id);
        const newVersionNumber = lastVersionNumber + 1;
        const versionId = generateUUID();
        const wordCount = countWords(data.content);

        // 插入新版本
        db.execute(`
          INSERT INTO article_versions (
            id, article_id, version_number, content, content_raw,
            change_summary, created_by, created_at, word_count, is_major_version
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          versionId,
          id,
          newVersionNumber,
          data.content,
          this.stripHtml(data.content),
          data.change_summary || "内容更新",
          authorId,
          now,
          wordCount,
          1,
        ]);

        // 更新当前版本ID
        updates.push("current_version_id = ?");
        values.push(versionId);

        // 更新字数
        updates.push("word_count = ?");
        values.push(wordCount);
      }

      if (updates.length > 0) {
        updates.push("updated_at = ?");
        values.push(now);
        values.push(id);

        db.execute(
          `UPDATE articles SET ${updates.join(", ")} WHERE id = ?`,
          values
        );
      }

      return this.findById(id);
    }) as Promise<Article>;
  }

  /**
   * 删除文章
   */
  static async delete(id: string): Promise<boolean> {
    const db = getDatabase();
    const result = db.execute("DELETE FROM articles WHERE id = ?", [id]);
    return result.changes > 0;
  }

  /**
   * 获取文章列表（分页）
   */
  static async findAll(
    filter: ArticleFilter = {},
    page = 1,
    limit = 20
  ): Promise<ArticleListResult> {
    const db = getDatabase();
    const offset = (page - 1) * limit;

    // 构建查询条件
    const conditions: string[] = [];
    const params: any[] = [];

    if (filter.status) {
      conditions.push("status = ?");
      params.push(filter.status);
    }

    if (filter.author_id) {
      conditions.push("author_id = ?");
      params.push(filter.author_id);
    }

    if (filter.ai_model_used) {
      conditions.push("ai_model_used = ?");
      params.push(filter.ai_model_used);
    }

    if (filter.search) {
      conditions.push("(title LIKE ? OR content LIKE ?)");
      const searchTerm = `%${filter.search}%`;
      params.push(searchTerm, searchTerm);
    }

    if (filter.tags && filter.tags.length > 0) {
      const tagConditions = filter.tags.map(() => "JSON_EXTRACT(tags, '$') LIKE ?").join(" OR ");
      conditions.push(`(${tagConditions})`);
      filter.tags.forEach(tag => params.push(`%"${tag}"%`));
    }

    if (filter.date_from) {
      conditions.push("created_at >= ?");
      params.push(filter.date_from);
    }

    if (filter.date_to) {
      conditions.push("created_at <= ?");
      params.push(filter.date_to);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // 获取总数
    const totalQuery = `SELECT COUNT(*) FROM articles ${whereClause}`;
    const totalResult = db.query<[number]>(totalQuery, params)[0];
    const total = totalResult[0];

    // 获取分页数据
    const dataQuery = `
      SELECT id, title, slug, status, current_version_id, author_id, ai_model_used,
             created_at, updated_at, published_at, word_count, tags
      FROM articles
      ${whereClause}
      ORDER BY updated_at DESC
      LIMIT ? OFFSET ?
    `;

    const results = db.query<[string, string, string, string, string | null, string, string | null, number, number, number | null, number, string]>(
      dataQuery,
      [...params, limit, offset]
    );

    const articles: Article[] = results.map([
      id, title, slug, status, current_version_id, author_id, ai_model_used,
      created_at, updated_at, published_at, word_count, tags
    ]) => ({
      id,
      title,
      slug,
      status: status as ArticleStatus,
      current_version_id: current_version_id || undefined,
      author_id,
      ai_model_used: ai_model_used as AIModel | undefined,
      created_at,
      updated_at,
      published_at: published_at || undefined,
      word_count,
      tags: JSON.parse(tags),
    }));

    const total_pages = Math.ceil(total / limit);

    return {
      articles,
      pagination: {
        page,
        limit,
        total,
        total_pages,
        has_next: page < total_pages,
        has_prev: page > 1,
      },
    };
  }

  /**
   * 获取用户的文章列表
   */
  static async findByAuthor(
    authorId: string,
    page = 1,
    limit = 20
  ): Promise<ArticleListResult> {
    return this.findAll({ author_id: authorId }, page, limit);
  }

  /**
   * 获取已发布的文章列表
   */
  static async findPublished(page = 1, limit = 20): Promise<ArticleListResult> {
    return this.findAll({ status: "PUBLISHED" }, page, limit);
  }

  /**
   * 搜索文章
   */
  static async search(
    query: string,
    page = 1,
    limit = 20
  ): Promise<ArticleListResult> {
    return this.findAll({ search: query }, page, limit);
  }

  /**
   * 根据标签查找文章
   */
  static async findByTag(
    tag: string,
    page = 1,
    limit = 20
  ): Promise<ArticleListResult> {
    return this.findAll({ tags: [tag] }, page, limit);
  }

  /**
   * 生成唯一的slug
   */
  private static async generateUniqueSlug(title: string): Promise<string> {
    let slug = generateSlug(title);
    let counter = 1;
    let originalSlug = slug;

    while (await this.isSlugTaken(slug)) {
      slug = `${originalSlug}-${counter}`;
      counter++;
    }

    return slug;
  }

  /**
   * 检查slug是否已存在
   */
  private static async isSlugTaken(slug: string): Promise<boolean> {
    const db = getDatabase();
    const result = db.query<[number]>("SELECT COUNT(*) FROM articles WHERE slug = ?", [slug])[0];
    return result[0] > 0;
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
   * 清理HTML标签
   */
  private static stripHtml(html: string): string {
    return html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();
  }

  /**
   * 验证标题格式
   */
  static isValidTitle(title: string): boolean {
    return title.trim().length >= 1 && title.trim().length <= 200;
  }

  /**
   * 验证标签
   */
  static isValidTags(tags: string[]): boolean {
    if (tags.length > 10) return false;
    return tags.every(tag => tag.length <= 20 && tag.trim().length > 0);
  }

  /**
   * 验证内容格式
   */
  static isValidContent(content: string): boolean {
    return content.length >= 1 && content.length <= 1048576; // 1MB
  }
}