# 快速开始指南：AI文章生成和管理系统

**适用版本**: 1.0.0
**最后更新**: 2025-10-07

## 系统概述

AI文章生成和管理系统是一个基于Deno的Web应用，支持通过DeepSeek和GLM-4.6 AI模型自动生成文章内容，提供管理后台进行内容编辑和优化，并支持批量生成和发布功能。

## 前置要求

### 软件依赖
- **Deno**: 最新版本 (推荐 1.40+)
- **Node.js**: 18+ (用于前端开发工具，可选)
- **Git**: 用于代码管理

### API密钥
- **DeepSeek API Key**: 从DeepSeek官网获取
- **智谱AI API Key**: 从智谱AI官网获取

### 系统要求
- **操作系统**: Linux, macOS, Windows (WSL2)
- **内存**: 最少 2GB RAM
- **存储**: 最少 1GB 可用空间
- **网络**: 稳定的互联网连接

## 安装和配置

### 1. 克隆项目
```bash
git clone <repository-url>
cd ai-article-manager
```

### 2. 安装依赖
```bash
deno install
deno task setup
```

### 3. 环境配置
创建环境变量文件：
```bash
cp .env.example .env
```

编辑 `.env` 文件：
```env
# AI API配置
DEEPSEEK_API_KEY=your_deepseek_api_key_here
GLM46_API_KEY=your_glm46_api_key_here

# 数据库配置
DATABASE_URL=./data/app.db

# 服务器配置
SERVER_HOST=localhost
SERVER_PORT=8000

# 安全配置
JWT_SECRET=your_jwt_secret_here
ADMIN_PASSWORD=your_admin_password_here

# 发布配置
DEFAULT_TARGET_URL=https://a.oliyo.com
```

### 4. 初始化数据库
```bash
deno task db:migrate
deno task db:seed
```

## 启动服务

### 开发模式
```bash
deno task dev
```
服务将在 http://localhost:8000 启动

### 生产模式
```bash
deno task build
deno task start
```

## 基本使用流程

### 1. 管理员登录
访问 http://localhost:8000/admin
- 用户名: admin
- 密码: 在 `.env` 文件中设置的 `ADMIN_PASSWORD`

### 2. 生成AI文章

#### 单篇文章生成
1. 进入"文章生成"页面
2. 输入提示词，例如："写一篇关于人工智能未来发展的文章"
3. 选择AI模型（DeepSeek或GLM-4.6）
4. 点击"生成"按钮
5. 等待AI生成内容

#### 批量文章生成
1. 进入"批量生成"页面
2. 上传提示词列表或手动输入多个提示词
3. 选择AI模型
4. 点击"开始批量生成"
5. 查看生成进度

### 3. 编辑和优化内容

#### 内容编辑
1. 在文章列表中找到生成的文章
2. 点击"编辑"进入编辑页面
3. 使用富文本编辑器修改内容
4. 添加标题、标签等元信息
5. 预览HTML格式效果

#### 版本管理
- 每次编辑自动创建新版本
- 可以比较不同版本的差异
- 支持回滚到历史版本

### 4. 发布内容

#### 发布到网站
1. 在文章页面点击"发布"
2. 确认发布目标URL
3. 选择要发布的版本
4. 点击"确认发布"
5. 查看发布状态和结果

#### 发布记录管理
- 查看所有发布历史
- 重新发布失败的记录
- 监控发布状态

## API使用示例

### 生成文章
```bash
curl -X POST http://localhost:8000/api/v1/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "prompt": "写一篇关于人工智能的文章",
    "ai_model": "DEEPSEEK",
    "title": "人工智能的未来发展"
  }'
```

### 获取文章列表
```bash
curl -X GET "http://localhost:8000/api/v1/articles?page=1&limit=20" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 发布文章
```bash
curl -X POST http://localhost:8000/api/v1/publish \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "article_id": "article-uuid-here",
    "target_url": "https://a.oliyo.com"
  }'
```

## 测试验证

### 运行单元测试
```bash
deno task test
```

### 运行集成测试
```bash
deno task test:integration
```

### 运行端到端测试
```bash
deno task test:e2e
```

## 常见问题

### Q: AI生成失败怎么办？
A: 系统会自动保存提示词，可以在"失败重试"页面重新尝试生成。

### Q: 如何批量导入提示词？
A: 支持CSV格式导入，每行一个提示词，可以在批量生成页面使用。

### Q: 发布失败如何处理？
A: 检查目标网站连接状态，系统会自动重试最多3次。

### Q: 如何备份数据？
A: 数据库文件位于 `./data/app.db`，定期备份此文件即可。

## 性能优化建议

1. **AI调用优化**:
   - 使用相似提示词的缓存结果
   - 在非高峰期进行批量生成

2. **数据库优化**:
   - 定期清理旧的发布记录
   - 对大文本内容进行压缩存储

3. **前端优化**:
   - 启用浏览器缓存
   - 使用CDN加速静态资源

## 安全注意事项

1. **API密钥安全**:
   - 不要在代码中硬编码API密钥
   - 定期轮换API密钥

2. **数据安全**:
   - 定期备份数据库
   - 使用HTTPS连接

3. **访问控制**:
   - 使用强密码
   - 定期更新JWT密钥

## 故障排除

### 服务无法启动
1. 检查Deno版本是否为最新
2. 确认端口8000未被占用
3. 检查环境变量配置

### AI生成无响应
1. 验证API密钥是否正确
2. 检查网络连接
3. 查看AI服务状态页面

### 数据库错误
1. 确认数据库文件权限
2. 检查磁盘空间
3. 重新运行数据库迁移

## 支持和反馈

- **文档**: [项目Wiki]
- **问题报告**: [GitHub Issues]
- **社区讨论**: [Discord/Slack]

## 下一步

1. 完成系统安装和配置
2. 创建第一篇AI生成的文章
3. 设置定期备份计划
4. 探索高级功能和工作流程优化

---

*本指南将随着系统功能更新而持续完善*