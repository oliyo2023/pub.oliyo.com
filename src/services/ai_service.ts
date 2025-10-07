/**
 * AI Service - AI模型集成服务
 */

import { getConfig } from "@/lib/config.ts";
import { retry, sleep } from "@/lib/utils.ts";
import { AIModel } from "@/models/article.ts";

export interface AIResponse {
  content: string;
  title?: string;
  model_used: AIModel;
  generation_time: number;
  token_usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface GenerateRequest {
  prompt: string;
  model?: AIModel;
  max_tokens?: number;
  temperature?: number;
  title?: string;
}

export interface MultiModelRequest {
  prompt: string;
  models: AIModel[];
  combine_strategy?: "best" | "merge" | "vote";
}

export class AIError extends Error {
  code: string;
  model: AIModel;
  retryable: boolean;
  generationTime: number;

  constructor(message: string, code: string, model: AIModel, retryable: boolean, generationTime: number) {
    super(message);
    this.name = "AIError";
    this.code = code;
    this.model = model;
    this.retryable = retryable;
    this.generationTime = generationTime;
  }
}

export class AIService {
  private config = getConfig();

  /**
   * 生成AI内容
   */
  async generate(request: GenerateRequest): Promise<AIResponse> {
    const model = request.model || "DEEPSEEK";
    const startTime = Date.now();

    try {
      let response: AIResponse;

      switch (model) {
        case "DEEPSEEK":
          response = await this.callDeepSeek(request);
          break;
        case "GLM46":
          response = await this.callGLM46(request);
          break;
        case "HYBRID":
          response = await this.callHybrid(request);
          break;
        default:
          throw new Error(`Unsupported AI model: ${model}`);
      }

      response.generation_time = (Date.now() - startTime) / 1000;
      return response;

    } catch (error) {
      const generationTime = (Date.now() - startTime) / 1000;
      throw this.createAIError(error as Error, model, generationTime);
    }
  }

  /**
   * 多模型组合生成
   */
  async generateMulti(request: MultiModelRequest): Promise<AIResponse> {
    const { prompt, models, combine_strategy = "best" } = request;
    const startTime = Date.now();

    try {
      const responses: AIResponse[] = [];

      // 并行调用多个模型
      const promises = models.map(model =>
        this.generate({ prompt, model }).catch(error => {
          console.warn(`Model ${model} failed:`, error);
          return null;
        })
      );

      const results = await Promise.all(promises);
      const validResponses = results.filter((r): r is AIResponse => r !== null);

      if (validResponses.length === 0) {
        throw new Error("All AI models failed");
      }

      let finalResponse: AIResponse;

      switch (combine_strategy) {
        case "best":
          finalResponse = this.selectBestResponse(validResponses);
          break;
        case "merge":
          finalResponse = this.mergeResponses(validResponses);
          break;
        case "vote":
          finalResponse = this.voteResponses(validResponses);
          break;
        default:
          finalResponse = validResponses[0];
      }

      finalResponse.model_used = "HYBRID";
      finalResponse.generation_time = (Date.now() - startTime) / 1000;

      return finalResponse;

    } catch (error) {
      const generationTime = (Date.now() - startTime) / 1000;
      throw this.createAIError(error as Error, "HYBRID", generationTime);
    }
  }

  /**
   * 调用DeepSeek API
   */
  private async callDeepSeek(request: GenerateRequest): Promise<AIResponse> {
    const config = this.config.aiConfig.deepseek;
    const apiKey = this.config.deepseekApiKey;

    const payload = {
      model: config.model,
      messages: [
        {
          role: "system",
          content: "你是一个专业的文章写作者，擅长生成高质量的技术和科普内容。请根据用户的要求生成结构清晰、内容详实的文章。"
        },
        {
          role: "user",
          content: this.buildPrompt(request.prompt, request.title)
        }
      ],
      max_tokens: request.max_tokens || config.maxTokens,
      temperature: request.temperature || config.temperature,
      stream: false,
    };

    const response = await retry(
      () => this.makeAPIRequest(config.baseUrl, "/chat/completions", apiKey, payload),
      3,
      1000
    );

    return this.parseDeepSeekResponse(response, "DEEPSEEK");
  }

  /**
   * 调用GLM-4.6 API
   */
  private async callGLM46(request: GenerateRequest): Promise<AIResponse> {
    const config = this.config.aiConfig.glm46;
    const apiKey = this.config.glm46ApiKey;

    const payload = {
      model: config.model,
      messages: [
        {
          role: "system",
          content: "你是一个专业的中文内容创作者，擅长撰写高质量的文章。请根据用户的要求生成内容，确保逻辑清晰、语言流畅、内容准确。"
        },
        {
          role: "user",
          content: this.buildPrompt(request.prompt, request.title)
        }
      ],
      max_tokens: request.max_tokens || config.maxTokens,
      temperature: request.temperature || config.temperature,
    };

    const response = await retry(
      () => this.makeAPIRequest(config.baseUrl, "/chat/completions", apiKey, payload),
      3,
      1000
    );

    return this.parseGLM46Response(response, "GLM46");
  }

  /**
   * 调用混合模型
   */
  private async callHybrid(request: GenerateRequest): Promise<AIResponse> {
    // 使用DeepSeek和GLM-4.6的组合
    return await this.generateMulti({
      prompt: request.prompt,
      models: ["DEEPSEEK", "GLM46"],
      combine_strategy: "merge"
    });
  }

  /**
   * 通用API请求
   */
  private async makeAPIRequest(
    baseUrl: string,
    endpoint: string,
    apiKey: string,
    payload: any
  ): Promise<any> {
    const url = `${baseUrl}${endpoint}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API request failed: ${response.status} ${errorText}`);
    }

    return await response.json();
  }

  /**
   * 构建提示词
   */
  private buildPrompt(prompt: string, title?: string): string {
    let fullPrompt = prompt;

    if (title) {
      fullPrompt = `标题：${title}\n\n内容要求：${prompt}`;
    }

    fullPrompt += "\n\n请生成一篇完整的文章，包含适当的标题、段落和结构。确保内容准确、逻辑清晰、语言流畅。";

    return fullPrompt;
  }

  /**
   * 解析DeepSeek响应
   */
  private parseDeepSeekResponse(response: any, model: AIModel): AIResponse {
    try {
      const content = response.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error("No content in DeepSeek response");
      }

      const title = this.extractTitle(content);
      const cleanedContent = this.cleanContent(content);

      return {
        content: cleanedContent,
        title: title || this.generateTitleFromPrompt(content),
        model_used: model,
        generation_time: 0, // Will be set by caller
        token_usage: response.usage ? {
          prompt_tokens: response.usage.prompt_tokens || 0,
          completion_tokens: response.usage.completion_tokens || 0,
          total_tokens: response.usage.total_tokens || 0,
        } : undefined,
      };
    } catch (error) {
      throw new Error(`Failed to parse DeepSeek response: ${error.message}`);
    }
  }

  /**
   * 解析GLM-4.6响应
   */
  private parseGLM46Response(response: any, model: AIModel): AIResponse {
    try {
      const content = response.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error("No content in GLM-4.6 response");
      }

      const title = this.extractTitle(content);
      const cleanedContent = this.cleanContent(content);

      return {
        content: cleanedContent,
        title: title || this.generateTitleFromPrompt(content),
        model_used: model,
        generation_time: 0, // Will be set by caller
        token_usage: response.usage ? {
          prompt_tokens: response.usage.prompt_tokens || 0,
          completion_tokens: response.usage.completion_tokens || 0,
          total_tokens: response.usage.total_tokens || 0,
        } : undefined,
      };
    } catch (error) {
      throw new Error(`Failed to parse GLM-4.6 response: ${error.message}`);
    }
  }

  /**
   * 选择最佳响应
   */
  private selectBestResponse(responses: AIResponse[]): AIResponse {
    // 简单的评分策略
    let bestResponse = responses[0];
    let bestScore = 0;

    for (const response of responses) {
      const score = this.scoreResponse(response);
      if (score > bestScore) {
        bestScore = score;
        bestResponse = response;
      }
    }

    return bestResponse;
  }

  /**
   * 合并多个响应
   */
  private mergeResponses(responses: AIResponse[]): AIResponse {
    if (responses.length === 1) {
      return responses[0];
    }

    // 简单的合并策略：取第一个响应的内容，融合其他响应的优点
    const baseResponse = responses[0];
    const additionalContent = responses.slice(1)
      .map(r => this.extractKeyPoints(r.content))
      .filter(points => points.length > 0)
      .join("\n\n");

    const mergedContent = additionalContent
      ? `${baseResponse.content}\n\n## 补充内容\n\n${additionalContent}`
      : baseResponse.content;

    return {
      ...baseResponse,
      content: mergedContent,
      model_used: "HYBRID",
    };
  }

  /**
   * 投票选择响应
   */
  private voteResponses(responses: AIResponse[]): AIResponse {
    // 简化的投票策略：选择长度适中的响应
    const sortedByLength = responses.sort((a, b) => a.content.length - b.content.length);
    const middleIndex = Math.floor(sortedByLength.length / 2);

    return sortedByLength[middleIndex];
  }

  /**
   * 为响应评分
   */
  private scoreResponse(response: AIResponse): number {
    let score = 0;
    const content = response.content;

    // 长度评分（适中长度更好）
    const length = content.length;
    if (length >= 500 && length <= 2000) {
      score += 10;
    } else if (length >= 300 && length <= 3000) {
      score += 5;
    }

    // 结构评分
    if (content.includes("#") || content.includes("##")) {
      score += 5; // 有标题结构
    }

    if (content.includes("\n\n")) {
      score += 3; // 有段落分隔
    }

    // 内容质量评分
    const chineseChars = (content.match(/[\u4e00-\u9fff]/g) || []).length;
    if (chineseChars > 100) {
      score += 10; // 有足够的中文内容
    }

    return score;
  }

  /**
   * 提取标题
   */
  private extractTitle(content: string): string | null {
    // 尝试从内容中提取标题
    const lines = content.split("\n");

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("# ")) {
        return trimmed.substring(2).trim();
      }
    }

    return null;
  }

  /**
   * 生成标题
   */
  private generateTitleFromPrompt(content: string): string {
    // 从内容中提取关键词生成标题
    const firstParagraph = content.split("\n\n")[0];
    const words = firstParagraph
      .replace(/[^\u4e00-\u9fff\w\s]/g, " ")
      .split(/\s+/)
      .filter(word => word.length > 1)
      .slice(0, 5);

    return words.join(" ") || "生成的文章";
  }

  /**
   * 清理内容
   */
  private cleanContent(content: string): string {
    return content
      .trim()
      .replace(/\n{3,}/g, "\n\n") // 减少多余的换行
      .replace(/^\s+|\s+$/g, ""); // 去除首尾空白
  }

  /**
   * 提取关键点
   */
  private extractKeyPoints(content: string): string {
    const lines = content.split("\n");
    const keyPoints: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (
        trimmed.startsWith("## ") ||
        trimmed.startsWith("### ") ||
        trimmed.startsWith("- ") ||
        trimmed.startsWith("* ")
      ) {
        keyPoints.push(trimmed);
      }
    }

    return keyPoints.join("\n");
  }

  /**
   * 创建AI错误
   */
  private createAIError(error: Error, model: AIModel, generationTime: number): AIError {
    return new AIError(
      error.message,
      "AI_GENERATION_FAILED",
      model,
      this.isRetryableError(error),
      generationTime
    );
  }

  /**
   * 判断错误是否可重试
   */
  private isRetryableError(error: Error): boolean {
    const message = error.message.toLowerCase();

    // 网络错误和临时错误通常可以重试
    return (
      message.includes("timeout") ||
      message.includes("network") ||
      message.includes("connection") ||
      message.includes("rate limit") ||
      message.includes("temporary") ||
      message.includes("503") ||
      message.includes("502")
    );
  }

  /**
   * 检查模型可用性
   */
  async checkModelAvailability(model: AIModel): Promise<boolean> {
    try {
      await this.generate({
        prompt: "测试连接",
        model,
        max_tokens: 10,
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 获取模型状态
   */
  async getModelStatuses(): Promise<Record<AIModel, boolean>> {
    const models: AIModel[] = ["DEEPSEEK", "GLM46"];
    const statuses: Record<AIModel, boolean> = {} as any;

    for (const model of models) {
      try {
        statuses[model] = await this.checkModelAvailability(model);
      } catch {
        statuses[model] = false;
      }
    }

    return statuses;
  }

  /**
   * 批量生成（用于后台任务）
   */
  async generateBatch(
    requests: GenerateRequest[],
    concurrency = 3
  ): Promise<AIResponse[]> {
    const results: AIResponse[] = [];

    // 分批处理以控制并发
    for (let i = 0; i < requests.length; i += concurrency) {
      const batch = requests.slice(i, i + concurrency);

      const batchPromises = batch.map(async (request, index) => {
        try {
          const response = await this.generate(request);
          return { index: i + index, response, error: null };
        } catch (error) {
          return { index: i + index, response: null, error };
        }
      });

      const batchResults = await Promise.all(batchPromises);

      for (const result of batchResults) {
        if (result.response) {
          results[result.index] = result.response;
        } else {
          // 对于失败的请求，可以稍后重试或记录错误
          console.error(`Generation failed for request ${result.index}:`, result.error);
        }
      }

      // 在批次之间添加小延迟以避免API限制
      if (i + concurrency < requests.length) {
        await sleep(1000);
      }
    }

    return results.filter(r => r !== undefined);
  }
}