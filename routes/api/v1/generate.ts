/**
 * AI Generation API route
 */

import { Handlers } from "$fresh/server.ts";
import { AIService } from "@/services/ai_service.ts";
import { ArticleModel } from "@/models/article.ts";
import { isValidEmail } from "@/lib/utils.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      // 验证授权
      const authHeader = req.headers.get("authorization");
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return new Response(
          JSON.stringify({
            error: "Unauthorized",
            message: "Missing or invalid authorization header"
          }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      const token = authHeader.substring(7);
      // 简化验证 - 在实际应用中应该验证JWT
      if (token !== "admin-token") {
        return new Response(
          JSON.stringify({
            error: "Unauthorized",
            message: "Invalid token"
          }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      // 解析请求体
      const body = await req.json();
      const { prompt, ai_model, save_as_draft, title } = body;

      // 验证必需字段
      if (!prompt) {
        return new Response(
          JSON.stringify({
            error: "Bad Request",
            message: "prompt is required"
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      // 验证prompt长度
      if (prompt.length < 10) {
        return new Response(
          JSON.stringify({
            error: "Bad Request",
            message: "prompt must be at least 10 characters"
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      if (prompt.length > 2000) {
        return new Response(
          JSON.stringify({
            error: "Bad Request",
            message: "prompt must not exceed 2000 characters"
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      // 验证AI模型
      const validModels = ["DEEPSEEK", "GLM46", "HYBRID"];
      if (ai_model && !validModels.includes(ai_model)) {
        return new Response(
          JSON.stringify({
            error: "Bad Request",
            message: "Invalid AI model. Must be one of: DEEPSEEK, GLM46, HYBRID"
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      // 验证标题长度
      if (title && title.length > 200) {
        return new Response(
          JSON.stringify({
            error: "Bad Request",
            message: "title must not exceed 200 characters"
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      // 使用AI服务生成内容
      const aiService = new AIService();
      let aiResponse;

      try {
        aiResponse = await aiService.generate({
          prompt,
          model: ai_model || "DEEPSEEK",
          title,
        });
      } catch (error) {
        console.error("AI generation failed:", error);

        // 检查是否是可重试的错误
        if (error instanceof Error && error.message.includes("API request failed")) {
          return new Response(
            JSON.stringify({
              error: "Service Unavailable",
              message: "AI service is temporarily unavailable. Please try again later.",
              success: false,
            }),
            {
              status: 503,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        return new Response(
          JSON.stringify({
            error: "Generation Failed",
            message: "Failed to generate content. Please try again.",
            success: false,
          }),
          {
            status: 500,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      let articleId = null;

      // 如果需要保存为草稿
      if (save_as_draft !== false) {
        try {
          const article = await ArticleModel.create({
            title: aiResponse.title || title || "生成的文章",
            content: aiResponse.content,
            ai_model_used: aiResponse.model_used,
            author_id: "admin-user-id", // 简化 - 应该从token获取
            status: "DRAFT",
          });

          articleId = article.id;
        } catch (error) {
          console.error("Failed to save article:", error);
          // 即使保存失败，也返回生成的内容
        }
      }

      // 返回成功响应
      return new Response(
        JSON.stringify({
          success: true,
          content: aiResponse.content,
          title: aiResponse.title,
          word_count: aiResponse.content.length,
          ai_model_used: aiResponse.model_used,
          generation_time: aiResponse.generation_time,
          article_id: articleId,
          token_usage: aiResponse.token_usage,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" }
        }
      );

    } catch (error) {
      console.error("Generate API error:", error);

      if (error instanceof SyntaxError) {
        return new Response(
          JSON.stringify({
            error: "Bad Request",
            message: "Invalid JSON in request body"
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      return new Response(
        JSON.stringify({
          error: "Internal Server Error",
          message: "An unexpected error occurred"
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" }
        }
      );
    }
  },

  // 支持获取生成状态（用于异步生成）
  async GET(req) {
    const url = new URL(req.url);
    const taskId = url.searchParams.get("task_id");

    if (!taskId) {
      return new Response(
        JSON.stringify({
          error: "Bad Request",
          message: "task_id parameter is required"
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    // 这里应该查询任务状态
    // 简化实现
    return new Response(
      JSON.stringify({
        task_id: taskId,
        status: "COMPLETED",
        progress: 100,
        result: {
          content: "Generated content would be here",
          title: "Generated title"
        }
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
};