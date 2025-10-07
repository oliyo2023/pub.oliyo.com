/**
 * Prompt model - 提示词模型
 */

import { getDatabase, withTransaction } from "@/lib/database.ts";
import { generateUUID } from "@/lib/utils.ts";
import { AIModel } from "./article.ts";

export interface Prompt {
  id: string;
  content: string;
  title?: string;
  category: string;
  used_count: number;
  success_rate: number;
  ai_model_preference?: AIModel;
  created_by: string;
  created_at: number;
  updated_at: number;
  last_used_at?: number;
}

export interface CreatePromptData {
  content: string;
  title?: string;
  category: string;
  ai_model_preference?: AIModel;
  created_by: string;
}

export interface UpdatePromptData {
  content?: string;
  title?: string;
  category?: string;
  ai_model_preference?: AIModel;
}

export interface PromptFilter {
  category?: string;
  ai_model_preference?: AIModel;
  created_by?: string;
  search?: string;
  min_used_count?: number;
  min_success_rate?: number;
  sort_by?: "created_at" | "updated_at" | "used_count" | "success_rate" | "last_used_at";
  sort_order?: "asc" | "desc";
}

export interface PromptListResult {
  prompts: Prompt[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

export class PromptModel {
  /**
   * 创建新提示词
   */
  static async create(data: CreatePromptData): Promise<Prompt> {
    const id = generateUUID();
    const now = Date.now();

    return withTransaction((db) => {
      db.execute(`
        INSERT INTO prompts (
          id, content, title, category, used_count, success_rate,
          ai_model_preference, created_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        id,
        data.content,
        data.title || null,
        data.category,
        0,
        0.0,
        data.ai_model_preference || null,
        data.created_by,
        now,
        now,
      ]);

      return this.findById(id);
    }) as Promise<Prompt>;
  }

  /**
   * 根据ID查找提示词
   */
  static async findById(id: string): Promise<Prompt | null> {
    const db = getDatabase();
    const result = db.query<[string, string, string | null, string, number, number, string | null, string, number, number, number | null]>(
      `SELECT id, content, title, category, used_count, success_rate,
              ai_model_preference, created_by, created_at, updated_at, last_used_at
       FROM prompts WHERE id = ?`,
      [id]
    );

    if (result.length === 0) {
      return null;
    }

    const [
      id_res, content, title, category, used_count, success_rate,
      ai_model_preference, created_by, created_at, updated_at, last_used_at
    ] = result[0];

    return {
      id: id_res,
      content,
      title: title || undefined,
      category,
      used_count,
      success_rate,
      ai_model_preference: ai_model_preference as AIModel | undefined,
      created_by,
      created_at,
      updated_at,
      last_used_at: last_used_at || undefined,
    };
  }

  /**
   * 更新提示词
   */
  static async update(id: string, data: UpdatePromptData): Promise<Prompt | null> {
    const prompt = await this.findById(id);
    if (!prompt) {
      return null;
    }

    const db = getDatabase();
    const updates: string[] = [];
    const values: any[] = [];

    if (data.content !== undefined) {
      updates.push("content = ?");
      values.push(data.content);
    }

    if (data.title !== undefined) {
      updates.push("title = ?");
      values.push(data.title || null);
    }

    if (data.category !== undefined) {
      updates.push("category = ?");
      values.push(data.category);
    }

    if (data.ai_model_preference !== undefined) {
      updates.push("ai_model_preference = ?");
      values.push(data.ai_model_preference || null);
    }

    if (updates.length > 0) {
      updates.push("updated_at = ?");
      values.push(Date.now());
      values.push(id);

      db.execute(
        `UPDATE prompts SET ${updates.join(", ")} WHERE id = ?`,
        values
      );
    }

    return this.findById(id);
  }

  /**
   * 删除提示词
   */
  static async delete(id: string): Promise<boolean> {
    const db = getDatabase();
    const result = db.execute("DELETE FROM prompts WHERE id = ?", [id]);
    return result.changes > 0;
  }

  /**
   * 获取提示词列表（分页）
   */
  static async findAll(
    filter: PromptFilter = {},
    page = 1,
    limit = 20
  ): Promise<PromptListResult> {
    const db = getDatabase();
    const offset = (page - 1) * limit;

    // 构建查询条件
    const conditions: string[] = [];
    const params: any[] = [];

    if (filter.category) {
      conditions.push("category = ?");
      params.push(filter.category);
    }

    if (filter.ai_model_preference) {
      conditions.push("ai_model_preference = ?");
      params.push(filter.ai_model_preference);
    }

    if (filter.created_by) {
      conditions.push("created_by = ?");
      params.push(filter.created_by);
    }

    if (filter.min_used_count !== undefined) {
      conditions.push("used_count >= ?");
      params.push(filter.min_used_count);
    }

    if (filter.min_success_rate !== undefined) {
      conditions.push("success_rate >= ?");
      params.push(filter.min_success_rate);
    }

    if (filter.search) {
      conditions.push("(content LIKE ? OR title LIKE ?)");
      const searchTerm = `%${filter.search}%`;
      params.push(searchTerm, searchTerm);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // 构建排序
    const sortBy = filter.sort_by || "updated_at";
    const sortOrder = filter.sort_order || "desc";
    const orderClause = `ORDER BY ${sortBy} ${sortOrder.toUpperCase()}`;

    // 获取总数
    const totalQuery = `SELECT COUNT(*) FROM prompts ${whereClause}`;
    const totalResult = db.query<[number]>(totalQuery, params)[0];
    const total = totalResult[0];

    // 获取分页数据
    const dataQuery = `
      SELECT id, content, title, category, used_count, success_rate,
             ai_model_preference, created_by, created_at, updated_at, last_used_at
      FROM prompts
      ${whereClause}
      ${orderClause}
      LIMIT ? OFFSET ?
    `;

    const results = db.query<[string, string, string | null, string, number, number, string | null, string, number, number, number | null]>(
      dataQuery,
      [...params, limit, offset]
    );

    const prompts: Prompt[] = results.map([
      id, content, title, category, used_count, success_rate,
      ai_model_preference, created_by, created_at, updated_at, last_used_at
    ]) => ({
      id,
      content,
      title: title || undefined,
      category,
      used_count,
      success_rate,
      ai_model_preference: ai_model_preference as AIModel | undefined,
      created_by,
      created_at,
      updated_at,
      last_used_at: last_used_at || undefined,
    });

    const total_pages = Math.ceil(total / limit);

    return {
      prompts,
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
   * 根据分类查找提示词
   */
  static async findByCategory(
    category: string,
    page = 1,
    limit = 20
  ): Promise<PromptListResult> {
    return this.findAll({ category }, page, limit);
  }

  /**
   * 根据AI模型偏好查找提示词
   */
  static async findByAIModel(
    aiModel: AIModel,
    page = 1,
    limit = 20
  ): Promise<PromptListResult> {
    return this.findAll({ ai_model_preference: aiModel }, page, limit);
  }

  /**
   * 搜索提示词
   */
  static async search(
    query: string,
    page = 1,
    limit = 20
  ): Promise<PromptListResult> {
    return this.findAll({ search: query }, page, limit);
  }

  /**
   * 获取热门提示词
   */
  static async findPopular(
    page = 1,
    limit = 20
  ): Promise<PromptListResult> {
    return this.findAll(
      { min_used_count: 1, sort_by: "used_count", sort_order: "desc" },
      page,
      limit
    );
  }

  /**
   * 获取成功率最高的提示词
   */
  static async findMostSuccessful(
    page = 1,
    limit = 20
  ): Promise<PromptListResult> {
    return this.findAll(
      { min_used_count: 5, sort_by: "success_rate", sort_order: "desc" },
      page,
      limit
    );
  }

  /**
   * 获取最近使用的提示词
   */
  static async findRecentlyUsed(
    page = 1,
    limit = 20
  ): Promise<PromptListResult> {
    return this.findAll(
      { min_used_count: 1, sort_by: "last_used_at", sort_order: "desc" },
      page,
      limit
    );
  }

  /**
   * 记录提示词使用
   */
  static async recordUsage(
    id: string,
    success: boolean
  ): Promise<Prompt | null> {
    const prompt = await this.findById(id);
    if (!prompt) {
      return null;
    }

    const db = getDatabase();
    const now = Date.now();

    // 计算新的成功率
    const totalUsage = prompt.used_count + 1;
    const successCount = Math.round(prompt.success_rate * prompt.used_count) + (success ? 1 : 0);
    const newSuccessRate = successCount / totalUsage;

    db.execute(`
      UPDATE prompts
      SET used_count = ?,
          success_rate = ?,
          last_used_at = ?,
          updated_at = ?
      WHERE id = ?
    `, [totalUsage, newSuccessRate, now, now, id]);

    return this.findById(id);
  }

  /**
   * 批量记录使用
   */
  static async recordBatchUsage(
    usageData: { id: string; success: boolean }[]
  ): Promise<void> {
    const db = getDatabase();
    const now = Date.now();

    for (const { id, success } of usageData) {
      const prompt = await this.findById(id);
      if (prompt) {
        const totalUsage = prompt.used_count + 1;
        const successCount = Math.round(prompt.success_rate * prompt.used_count) + (success ? 1 : 0);
        const newSuccessRate = successCount / totalUsage;

        db.execute(`
          UPDATE prompts
          SET used_count = ?,
              success_rate = ?,
              last_used_at = ?,
              updated_at = ?
          WHERE id = ?
        `, [totalUsage, newSuccessRate, now, now, id]);
      }
    }
  }

  /**
   * 获取分类列表
   */
  static async getCategories(): Promise<{ category: string; count: number }[]> {
    const db = getDatabase();
    const results = db.query<[string, number]>(
      "SELECT category, COUNT(*) as count FROM prompts GROUP BY category ORDER BY count DESC"
    );

    return results.map(([category, count]) => ({ category, count }));
  }

  /**
   * 获取用户创建的提示词统计
   */
  static async getUserStats(userId: string): Promise<{
    total_prompts: number;
    total_usage: number;
    avg_success_rate: number;
    categories: string[];
  }> {
    const db = getDatabase();

    const stats = db.query<[number, number, number]>(
      `SELECT
         COUNT(*) as total_prompts,
         SUM(used_count) as total_usage,
         AVG(success_rate) as avg_success_rate
       FROM prompts
       WHERE created_by = ?`,
      [userId]
    )[0];

    const categories = db.query<[string]>(
      "SELECT DISTINCT category FROM prompts WHERE created_by = ? ORDER BY category",
      [userId]
    ).map(row => row[0]);

    return {
      total_prompts: stats[0],
      total_usage: stats[1] || 0,
      avg_success_rate: Math.round((stats[2] || 0) * 100) / 100,
      categories,
    };
  }

  /**
   * 复制提示词
   */
  static async duplicate(id: string, newTitle?: string): Promise<Prompt | null> {
    const original = await this.findById(id);
    if (!original) {
      return null;
    }

    return await this.create({
      content: original.content,
      title: newTitle || (original.title ? `${original.title} (副本)` : undefined),
      category: original.category,
      ai_model_preference: original.ai_model_preference,
      created_by: original.created_by,
    });
  }

  /**
   * 验证内容格式
   */
  static isValidContent(content: string): boolean {
    return content.trim().length >= 10 && content.trim().length <= 2000;
  }

  /**
   * 验证标题格式
   */
  static isValidTitle(title?: string): boolean {
    if (!title) return true; // 可选字段
    return title.trim().length <= 100;
  }

  /**
   * 验证分类格式
   */
  static isValidCategory(category: string): boolean {
    return category.trim().length > 0 && category.trim().length <= 50;
  }

  /**
   * 检查内容是否重复
   */
  static async isDuplicateContent(
    content: string,
    excludeId?: string
  ): Promise<boolean> {
    const db = getDatabase();
    let query = "SELECT COUNT(*) FROM prompts WHERE content = ?";
    let params: any[] = [content];

    if (excludeId) {
      query += " AND id != ?";
      params.push(excludeId);
    }

    const result = db.query<[number]>(query, params)[0];
    return result[0] > 0;
  }
}