/**
 * 应用配置管理
 */

export interface AppConfig {
  // AI API配置
  deepseekApiKey: string;
  glm46ApiKey: string;

  // 数据库配置
  databaseUrl: string;

  // 服务器配置
  serverHost: string;
  serverPort: number;

  // 安全配置
  jwtSecret: string;
  adminPassword: string;

  // 发布配置
  defaultTargetUrl: string;

  // AI模型配置
  aiConfig: {
    deepseek: {
      baseUrl: string;
      model: string;
      maxTokens: number;
      temperature: number;
    };
    glm46: {
      baseUrl: string;
      model: string;
      maxTokens: number;
      temperature: number;
    };
  };
}

/**
 * 从环境变量加载配置
 */
export function loadConfig(): AppConfig {
  const deepseekApiKey = Deno.env.get("DEEPSEEK_API_KEY");
  const glm46ApiKey = Deno.env.get("GLM46_API_KEY");

  if (!deepseekApiKey) {
    throw new Error("DEEPSEEK_API_KEY environment variable is required");
  }

  if (!glm46ApiKey) {
    throw new Error("GLM46_API_KEY environment variable is required");
  }

  const config: AppConfig = {
    deepseekApiKey,
    glm46ApiKey,

    databaseUrl: Deno.env.get("DATABASE_URL") || "./data/app.db",

    serverHost: Deno.env.get("SERVER_HOST") || "localhost",
    serverPort: parseInt(Deno.env.get("SERVER_PORT") || "8000"),

    jwtSecret: Deno.env.get("JWT_SECRET") || "default-secret-change-in-production",
    adminPassword: Deno.env.get("ADMIN_PASSWORD") || "admin123",

    defaultTargetUrl: Deno.env.get("DEFAULT_TARGET_URL") || "https://a.oliyo.com",

    aiConfig: {
      deepseek: {
        baseUrl: "https://api.deepseek.com",
        model: "deepseek-chat",
        maxTokens: 4000,
        temperature: 0.7,
      },
      glm46: {
        baseUrl: "https://open.bigmodel.cn/api/paas/v4",
        model: "glm-4-plus",
        maxTokens: 4000,
        temperature: 0.7,
      },
    },
  };

  return config;
}

/**
 * 获取全局配置实例
 */
let configInstance: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (!configInstance) {
    configInstance = loadConfig();
  }
  return configInstance;
}

/**
 * 重新加载配置
 */
export function reloadConfig(): AppConfig {
  configInstance = loadConfig();
  return configInstance;
}