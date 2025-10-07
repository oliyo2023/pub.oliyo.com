/**
 * User model - 管理员用户模型
 */

import { getDatabase, withTransaction } from "@/lib/database.ts";
import { generateUUID } from "@/lib/utils.ts";

export interface User {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  created_at: number;
  updated_at: number;
  last_login?: number;
  is_active: boolean;
}

export interface CreateUserData {
  username: string;
  email: string;
  password: string;
}

export interface UpdateUserData {
  username?: string;
  email?: string;
  password?: string;
  last_login?: number;
  is_active?: boolean;
}

export class UserModel {
  /**
   * 创建新用户
   */
  static async create(userData: CreateUserData): Promise<User> {
    const id = generateUUID();
    const now = Date.now();
    const password_hash = await this.hashPassword(userData.password);

    return withTransaction((db) => {
      db.execute(`
        INSERT INTO users (id, username, email, password_hash, created_at, updated_at, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [id, userData.username, userData.email, password_hash, now, now, 1]);

      return this.findById(id);
    }) as Promise<User>;
  }

  /**
   * 根据ID查找用户
   */
  static async findById(id: string): Promise<User | null> {
    const db = getDatabase();
    const result = db.query<[string, string, string, string, number, number, number | null, number]>(
      "SELECT id, username, email, password_hash, created_at, updated_at, last_login, is_active FROM users WHERE id = ?",
      [id]
    );

    if (result.length === 0) {
      return null;
    }

    const [id_res, username, email, password_hash, created_at, updated_at, last_login, is_active] = result[0];
    return {
      id: id_res,
      username,
      email,
      password_hash,
      created_at,
      updated_at,
      last_login: last_login || undefined,
      is_active: Boolean(is_active),
    };
  }

  /**
   * 根据用户名查找用户
   */
  static async findByUsername(username: string): Promise<User | null> {
    const db = getDatabase();
    const result = db.query<[string, string, string, string, number, number, number | null, number]>(
      "SELECT id, username, email, password_hash, created_at, updated_at, last_login, is_active FROM users WHERE username = ?",
      [username]
    );

    if (result.length === 0) {
      return null;
    }

    const [id, username_res, email, password_hash, created_at, updated_at, last_login, is_active] = result[0];
    return {
      id,
      username: username_res,
      email,
      password_hash,
      created_at,
      updated_at,
      last_login: last_login || undefined,
      is_active: Boolean(is_active),
    };
  }

  /**
   * 根据邮箱查找用户
   */
  static async findByEmail(email: string): Promise<User | null> {
    const db = getDatabase();
    const result = db.query<[string, string, string, string, number, number, number | null, number]>(
      "SELECT id, username, email, password_hash, created_at, updated_at, last_login, is_active FROM users WHERE email = ?",
      [email]
    );

    if (result.length === 0) {
      return null;
    }

    const [id, username, email_res, password_hash, created_at, updated_at, last_login, is_active] = result[0];
    return {
      id,
      username,
      email: email_res,
      password_hash,
      created_at,
      updated_at,
      last_login: last_login || undefined,
      is_active: Boolean(is_active),
    };
  }

  /**
   * 验证用户密码
   */
  static async validatePassword(email: string, password: string): Promise<User | null> {
    const user = await this.findByEmail(email);
    if (!user || !user.is_active) {
      return null;
    }

    const isPasswordValid = await this.verifyPassword(password, user.password_hash);
    if (!isPasswordValid) {
      return null;
    }

    // 更新最后登录时间
    await this.update(user.id, { last_login: Date.now() });

    return user;
  }

  /**
   * 更新用户信息
   */
  static async update(id: string, updateData: UpdateUserData): Promise<User | null> {
    const user = await this.findById(id);
    if (!user) {
      return null;
    }

    const updates: string[] = [];
    const values: any[] = [];

    if (updateData.username !== undefined) {
      updates.push("username = ?");
      values.push(updateData.username);
    }

    if (updateData.email !== undefined) {
      updates.push("email = ?");
      values.push(updateData.email);
    }

    if (updateData.password !== undefined) {
      updates.push("password_hash = ?");
      values.push(await this.hashPassword(updateData.password));
    }

    if (updateData.last_login !== undefined) {
      updates.push("last_login = ?");
      values.push(updateData.last_login);
    }

    if (updateData.is_active !== undefined) {
      updates.push("is_active = ?");
      values.push(updateData.is_active ? 1 : 0);
    }

    if (updates.length === 0) {
      return user;
    }

    updates.push("updated_at = ?");
    values.push(Date.now());
    values.push(id);

    const db = getDatabase();
    db.execute(
      `UPDATE users SET ${updates.join(", ")} WHERE id = ?`,
      values
    );

    return this.findById(id);
  }

  /**
   * 删除用户
   */
  static async delete(id: string): Promise<boolean> {
    const db = getDatabase();
    const result = db.execute("DELETE FROM users WHERE id = ?", [id]);
    return result.changes > 0;
  }

  /**
   * 获取所有用户（分页）
   */
  static async findAll(page = 1, limit = 20): Promise<{ users: User[]; total: number }> {
    const db = getDatabase();
    const offset = (page - 1) * limit;

    // 获取总数
    const totalResult = db.query<[number]>("SELECT COUNT(*) FROM users")[0];
    const total = totalResult[0];

    // 获取分页数据
    const results = db.query<[string, string, string, string, number, number, number | null, number]>(
      "SELECT id, username, email, password_hash, created_at, updated_at, last_login, is_active FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?",
      [limit, offset]
    );

    const users: User[] = results.map(([id, username, email, password_hash, created_at, updated_at, last_login, is_active]) => ({
      id,
      username,
      email,
      password_hash,
      created_at,
      updated_at,
      last_login: last_login || undefined,
      is_active: Boolean(is_active),
    }));

    return { users, total };
  }

  /**
   * 检查用户名是否已存在
   */
  static async isUsernameTaken(username: string, excludeId?: string): Promise<boolean> {
    const db = getDatabase();
    let query = "SELECT COUNT(*) FROM users WHERE username = ?";
    let params: any[] = [username];

    if (excludeId) {
      query += " AND id != ?";
      params.push(excludeId);
    }

    const result = db.query<[number]>(query, params)[0];
    return result[0] > 0;
  }

  /**
   * 检查邮箱是否已存在
   */
  static async isEmailTaken(email: string, excludeId?: string): Promise<boolean> {
    const db = getDatabase();
    let query = "SELECT COUNT(*) FROM users WHERE email = ?";
    let params: any[] = [email];

    if (excludeId) {
      query += " AND id != ?";
      params.push(excludeId);
    }

    const result = db.query<[number]>(query, params)[0];
    return result[0] > 0;
  }

  /**
   * 密码哈希
   */
  private static async hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
  }

  /**
   * 验证密码
   */
  private static async verifyPassword(password: string, hash: string): Promise<boolean> {
    const passwordHash = await this.hashPassword(password);
    return passwordHash === hash;
  }

  /**
   * 验证用户名格式
   */
  static isValidUsername(username: string): boolean {
    return /^[a-zA-Z0-9_]{3,50}$/.test(username);
  }

  /**
   * 验证邮箱格式
   */
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * 验证密码强度
   */
  static isValidPassword(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push("密码长度至少8位");
    }

    if (!/[a-z]/.test(password)) {
      errors.push("密码必须包含小写字母");
    }

    if (!/[A-Z]/.test(password)) {
      errors.push("密码必须包含大写字母");
    }

    if (!/\d/.test(password)) {
      errors.push("密码必须包含数字");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}