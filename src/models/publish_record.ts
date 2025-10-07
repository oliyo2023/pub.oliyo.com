/**
 * PublishRecord model - 发布记录模型
 */

import { getDatabase, withTransaction } from "@/lib/database.ts";
import { generateUUID } from "@/lib/utils.ts";

export type PublishStatus = "PENDING" | "SUCCESS" | "FAILED" | "RETRY";

export interface PublishRecord {
  id: string;
  article_id: string;
  version_id: string;
  target_url: string;
  status: PublishStatus;
  published_by: string;
  published_at: number;
  error_message?: string;
  retry_count: number;
  response_data?: string;
}

export interface CreatePublishRecordData {
  article_id: string;
  version_id: string;
  target_url: string;
  published_by: string;
}

export interface UpdatePublishRecordData {
  status?: PublishStatus;
  error_message?: string;
  response_data?: string;
}

export interface PublishFilter {
  article_id?: string;
  version_id?: string;
  status?: PublishStatus;
  published_by?: string;
  date_from?: number;
  date_to?: number;
  has_error?: boolean;
}

export interface PublishListResult {
  records: PublishRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

export class PublishRecordModel {
  /**
   * 创建发布记录
   */
  static async create(data: CreatePublishRecordData): Promise<PublishRecord> {
    const id = generateUUID();
    const now = Date.now();

    return withTransaction((db) => {
      db.execute(`
        INSERT INTO publish_records (
          id, article_id, version_id, target_url, status,
          published_by, published_at, error_message, retry_count, response_data
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        id,
        data.article_id,
        data.version_id,
        data.target_url,
        "PENDING",
        data.published_by,
        now,
        null,
        0,
        null,
      ]);

      return this.findById(id);
    }) as Promise<PublishRecord>;
  }

  /**
   * 根据ID查找发布记录
   */
  static async findById(id: string): Promise<PublishRecord | null> {
    const db = getDatabase();
    const result = db.query<[string, string, string, string, string, string, number, string | null, number, string | null]>(
      `SELECT id, article_id, version_id, target_url, status,
              published_by, published_at, error_message, retry_count, response_data
       FROM publish_records WHERE id = ?`,
      [id]
    );

    if (result.length === 0) {
      return null;
    }

    const [
      id_res, article_id, version_id, target_url, status,
      published_by, published_at, error_message, retry_count, response_data
    ] = result[0];

    return {
      id: id_res,
      article_id,
      version_id,
      target_url,
      status: status as PublishStatus,
      published_by,
      published_at,
      error_message: error_message || undefined,
      retry_count,
      response_data: response_data || undefined,
    };
  }

  /**
   * 更新发布记录
   */
  static async update(
    id: string,
    data: UpdatePublishRecordData,
    autoRetry = false
  ): Promise<PublishRecord | null> {
    const record = await this.findById(id);
    if (!record) {
      return null;
    }

    const db = getDatabase();
    const updates: string[] = [];
    const values: any[] = [];

    if (data.status !== undefined) {
      updates.push("status = ?");
      values.push(data.status);

      // 如果状态为失败，增加重试次数
      if (data.status === "FAILED" && autoRetry) {
        const newRetryCount = record.retry_count + 1;
        if (newRetryCount <= 3) {
          updates.push("retry_count = ?");
          values.push(newRetryCount);
          updates.push("status = ?");
          values.push("RETRY");
        }
      }
    }

    if (data.error_message !== undefined) {
      updates.push("error_message = ?");
      values.push(data.error_message || null);
    }

    if (data.response_data !== undefined) {
      updates.push("response_data = ?");
      values.push(data.response_data || null);
    }

    if (updates.length > 0) {
      db.execute(
        `UPDATE publish_records SET ${updates.join(", ")} WHERE id = ?`,
        [...values, id]
      );
    }

    return this.findById(id);
  }

  /**
   * 标记发布成功
   */
  static async markSuccess(
    id: string,
    responseData?: string
  ): Promise<PublishRecord | null> {
    return await this.update(id, {
      status: "SUCCESS",
      response_data: responseData,
    });
  }

  /**
   * 标记发布失败
   */
  static async markFailure(
    id: string,
    errorMessage: string,
    autoRetry = true
  ): Promise<PublishRecord | null> {
    return await this.update(id, {
      status: "FAILED",
      error_message: errorMessage,
    }, autoRetry);
  }

  /**
   * 重试发布
   */
  static async retry(id: string): Promise<PublishRecord | null> {
    const record = await this.findById(id);
    if (!record) {
      return null;
    }

    if (record.retry_count >= 3) {
      throw new Error("Maximum retry attempts exceeded");
    }

    return await this.update(id, {
      status: "RETRY",
      error_message: null,
    });
  }

  /**
   * 删除发布记录
   */
  static async delete(id: string): Promise<boolean> {
    const db = getDatabase();
    const result = db.execute("DELETE FROM publish_records WHERE id = ?", [id]);
    return result.changes > 0;
  }

  /**
   * 获取发布记录列表（分页）
   */
  static async findAll(
    filter: PublishFilter = {},
    page = 1,
    limit = 20
  ): Promise<PublishListResult> {
    const db = getDatabase();
    const offset = (page - 1) * limit;

    // 构建查询条件
    const conditions: string[] = [];
    const params: any[] = [];

    if (filter.article_id) {
      conditions.push("pr.article_id = ?");
      params.push(filter.article_id);
    }

    if (filter.version_id) {
      conditions.push("pr.version_id = ?");
      params.push(filter.version_id);
    }

    if (filter.status) {
      conditions.push("pr.status = ?");
      params.push(filter.status);
    }

    if (filter.published_by) {
      conditions.push("pr.published_by = ?");
      params.push(filter.published_by);
    }

    if (filter.has_error !== undefined) {
      if (filter.has_error) {
        conditions.push("pr.error_message IS NOT NULL AND pr.error_message != ''");
      } else {
        conditions.push("(pr.error_message IS NULL OR pr.error_message = '')");
      }
    }

    if (filter.date_from) {
      conditions.push("pr.published_at >= ?");
      params.push(filter.date_from);
    }

    if (filter.date_to) {
      conditions.push("pr.published_at <= ?");
      params.push(filter.date_to);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // 获取总数
    const totalQuery = `
      SELECT COUNT(*)
      FROM publish_records pr
      ${whereClause}
    `;
    const totalResult = db.query<[number]>(totalQuery, params)[0];
    const total = totalResult[0];

    // 获取分页数据
    const dataQuery = `
      SELECT pr.id, pr.article_id, pr.version_id, pr.target_url, pr.status,
             pr.published_by, pr.published_at, pr.error_message, pr.retry_count,
             pr.response_data, a.title as article_title, av.version_number
      FROM publish_records pr
      JOIN articles a ON pr.article_id = a.id
      JOIN article_versions av ON pr.version_id = av.id
      ${whereClause}
      ORDER BY pr.published_at DESC
      LIMIT ? OFFSET ?
    `;

    const results = db.query<[string, string, string, string, string, string, number, string | null, number, string | null, string, number]>(
      dataQuery,
      [...params, limit, offset]
    );

    const records: PublishRecord[] = results.map([
      id, article_id, version_id, target_url, status,
      published_by, published_at, error_message, retry_count,
      response_data, _article_title, _version_number
    ]) => ({
      id,
      article_id,
      version_id,
      target_url,
      status: status as PublishStatus,
      published_by,
      published_at,
      error_message: error_message || undefined,
      retry_count,
      response_data: response_data || undefined,
    });

    const total_pages = Math.ceil(total / limit);

    return {
      records,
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
   * 根据文章ID获取发布记录
   */
  static async findByArticleId(
    articleId: string,
    page = 1,
    limit = 20
  ): Promise<PublishListResult> {
    return this.findAll({ article_id: articleId }, page, limit);
  }

  /**
   * 根据状态获取发布记录
   */
  static async findByStatus(
    status: PublishStatus,
    page = 1,
    limit = 20
  ): Promise<PublishListResult> {
    return this.findAll({ status }, page, limit);
  }

  /**
   * 获取失败的发布记录
   */
  static async findFailed(
    includeRetrying = false,
    page = 1,
    limit = 20
  ): Promise<PublishListResult> {
    const statuses = includeRetrying ? ["FAILED", "RETRY"] : ["FAILED"];
    const records: PublishRecord[] = [];

    for (const status of statuses) {
      const result = await this.findAll({ status: status as PublishStatus }, page, limit);
      records.push(...result.records);
    }

    // 按发布时间排序
    records.sort((a, b) => b.published_at - a.published_at);

    return {
      records: records.slice(0, limit),
      pagination: {
        page,
        limit,
        total: records.length,
        total_pages: Math.ceil(records.length / limit),
        has_next: false,
        has_prev: page > 1,
      },
    };
  }

  /**
   * 获取需要重试的发布记录
   */
  static async findRetryable(
    maxRetryCount = 3,
    page = 1,
    limit = 20
  ): Promise<PublishListResult> {
    const db = getDatabase();
    const offset = (page - 1) * limit;

    const totalResult = db.query<[number]>(
      "SELECT COUNT(*) FROM publish_records WHERE status = 'FAILED' AND retry_count < ?",
      [maxRetryCount]
    )[0];
    const total = totalResult[0];

    const results = db.query<[string, string, string, string, string, string, number, string | null, number, string | null]>(
      `SELECT id, article_id, version_id, target_url, status,
              published_by, published_at, error_message, retry_count, response_data
       FROM publish_records
       WHERE status = 'FAILED' AND retry_count < ?
       ORDER BY published_at ASC
       LIMIT ? OFFSET ?`,
      [maxRetryCount, limit, offset]
    );

    const records: PublishRecord[] = results.map([
      id, article_id, version_id, target_url, status,
      published_by, published_at, error_message, retry_count, response_data
    ]) => ({
      id,
      article_id,
      version_id,
      target_url,
      status: status as PublishStatus,
      published_by,
      published_at,
      error_message: error_message || undefined,
      retry_count,
      response_data: response_data || undefined,
    });

    const total_pages = Math.ceil(total / limit);

    return {
      records,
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
   * 获取发布统计信息
   */
  static async getStats(
    articleId?: string,
    dateFrom?: number,
    dateTo?: number
  ): Promise<{
    total_publishes: number;
    successful_publishes: number;
    failed_publishes: number;
    pending_publishes: number;
    success_rate: number;
    avg_retry_count: number;
  }> {
    const db = getDatabase();

    let conditions = [];
    let params = [];

    if (articleId) {
      conditions.push("article_id = ?");
      params.push(articleId);
    }

    if (dateFrom) {
      conditions.push("published_at >= ?");
      params.push(dateFrom);
    }

    if (dateTo) {
      conditions.push("published_at <= ?");
      params.push(dateTo);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = db.query<[number, number, number, number, number]>(
      `SELECT
         COUNT(*) as total_publishes,
         SUM(CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END) as successful_publishes,
         SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END) as failed_publishes,
         SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) as pending_publishes,
         AVG(retry_count) as avg_retry_count
       FROM publish_records
       ${whereClause}`,
      params
    )[0];

    const totalPublishes = result[0];
    const successRate = totalPublishes > 0 ? result[1] / totalPublishes : 0;

    return {
      total_publishes: totalPublishes,
      successful_publishes: result[1],
      failed_publishes: result[2],
      pending_publishes: result[3],
      success_rate: Math.round(successRate * 100) / 100,
      avg_retry_count: Math.round((result[4] || 0) * 100) / 100,
    };
  }

  /**
   * 获取用户的发布统计
   */
  static async getUserStats(userId: string): Promise<{
    total_publishes: number;
    successful_publishes: number;
    failed_publishes: number;
    success_rate: number;
    recent_activity: PublishRecord[];
  }> {
    const stats = await this.getStats(undefined, undefined, undefined);

    // 获取用户特定的统计
    const db = getDatabase();
    const userStats = db.query<[number, number, number]>(
      `SELECT
         COUNT(*) as total_publishes,
         SUM(CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END) as successful_publishes,
         SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END) as failed_publishes
       FROM publish_records
       WHERE published_by = ?`,
      [userId]
    )[0];

    const userTotalPublishes = userStats[0];
    const userSuccessRate = userTotalPublishes > 0 ? userStats[1] / userTotalPublishes : 0;

    // 获取最近活动
    const recentActivityResult = db.query<[string, string, string, string, string, number, number]>(
      `SELECT pr.id, pr.article_id, pr.target_url, pr.status, pr.published_at,
              a.title as article_title, av.version_number
       FROM publish_records pr
       JOIN articles a ON pr.article_id = a.id
       JOIN article_versions av ON pr.version_id = av.id
       WHERE pr.published_by = ?
       ORDER BY pr.published_at DESC
       LIMIT 5`,
      [userId]
    );

    const recentActivity: PublishRecord[] = recentActivityResult.map([
      id, article_id, target_url, status, published_at, _title, _version_number
    ]) => ({
      id,
      article_id,
      version_id: "", // Not needed for activity view
      target_url,
      status: status as PublishStatus,
      published_by: userId,
      published_at,
    });

    return {
      total_publishes: userTotalPublishes,
      successful_publishes: userStats[1],
      failed_publishes: userStats[2],
      success_rate: Math.round(userSuccessRate * 100) / 100,
      recent_activity: recentActivity,
    };
  }

  /**
   * 清理旧的发布记录
   */
  static async cleanup(
    olderThanDays = 90,
    keepSuccessful = true
  ): Promise<number> {
    const db = getDatabase();
    const cutoffTime = Date.now() - (olderThanDays * 24 * 60 * 60 * 1000);

    let query = "DELETE FROM publish_records WHERE published_at < ?";
    let params = [cutoffTime];

    if (keepSuccessful) {
      query += " AND status != 'SUCCESS'";
    }

    const result = db.execute(query, params);
    return result.changes;
  }

  /**
   * 验证目标URL格式
   */
  static isValidTargetUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 验证错误消息格式
   */
  static isValidErrorMessage(message?: string): boolean {
    if (!message) return true; // 可选字段
    return message.length <= 1000;
  }
}