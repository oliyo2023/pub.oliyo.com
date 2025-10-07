# Data Model: AI文章生成和管理系统

**创建时间**: 2025-10-07
**基于**: 功能规范中的关键实体

## 实体关系图

```
用户 (User) 1--N 文章 (Article) 1--N 版本 (ArticleVersion)
    |                    |                    |
    N                    N                    N
    |                    |                    |
提示词 (Prompt)    N--M 发布记录 (PublishRecord)
```

## 核心实体定义

### 1. 用户 (User)
**描述**: 系统管理员账户信息

**字段**:
- `id`: string (主键，UUID格式)
- `username`: string (唯一用户名)
- `email`: string (邮箱地址)
- `password_hash`: string (密码哈希)
- `created_at`: DateTime (创建时间)
- `updated_at`: DateTime (更新时间)
- `last_login`: DateTime? (最后登录时间)
- `is_active`: boolean (账户状态)

**验证规则**:
- username: 3-50字符，字母数字下划线
- email: 有效邮箱格式
- password: 最少8字符，包含字母和数字

**状态转换**:
- 创建 → 激活 → 登录 → 注销
- 支持账户禁用和重新启用

### 2. 文章 (Article)
**描述**: 文章主记录，包含基本信息和当前状态

**字段**:
- `id`: string (主键，UUID格式)
- `title`: string (文章标题)
- `slug`: string (URL友好标识符)
- `status`: ArticleStatus (文章状态)
- `current_version_id`: string (当前版本ID)
- `author_id`: string (作者ID，关联User)
- `ai_model_used`: AIModel (使用的AI模型)
- `created_at`: DateTime (创建时间)
- `updated_at`: DateTime (更新时间)
- `published_at`: DateTime? (发布时间)
- `word_count`: number (字数统计)
- `tags`: string[] (标签列表)

**状态枚举 (ArticleStatus)**:
- `DRAFT`: 草稿
- `PUBLISHED`: 已发布
- `ARCHIVED`: 已归档

**AI模型枚举 (AIModel)**:
- `DEEPSEEK`: DeepSeek模型
- `GLM46`: GLM-4.6模型
- `HYBRID`: 多模型组合

**验证规则**:
- title: 1-200字符，必填
- slug: 1-100字符，字母数字连字符，唯一
- tags: 最多10个标签，每个最多20字符

### 3. 文章版本 (ArticleVersion)
**描述**: 文章的版本历史记录

**字段**:
- `id`: string (主键，UUID格式)
- `article_id`: string (文章ID，外键)
- `version_number`: number (版本号，从1开始)
- `content`: string (文章内容，支持HTML)
- `content_raw`: string (原始内容，纯文本)
- `change_summary`: string? (版本变更说明)
- `created_by`: string (创建者ID，关联User)
- `created_at`: DateTime (创建时间)
- `word_count`: number (版本字数)
- `is_major_version`: boolean (是否为主要版本)

**验证规则**:
- content: 最大1MB文本
- change_summary: 最多500字符
- version_number: 自动递增

**版本管理策略**:
- 每次编辑创建新版本
- 保留所有版本历史
- 支持版本比较和回滚

### 4. 提示词 (Prompt)
**描述**: AI生成内容时使用的提示词

**字段**:
- `id`: string (主键，UUID格式)
- `content`: string (提示词内容)
- `title`: string? (提示词标题)
- `category`: string (提示词分类)
- `used_count`: number (使用次数)
- `success_rate`: number (成功率，0-1)
- `ai_model_preference`: AIModel? (偏好AI模型)
- `created_by`: string (创建者ID，关联User)
- `created_at`: DateTime (创建时间)
- `updated_at`: DateTime (更新时间)
- `last_used_at`: DateTime? (最后使用时间)

**验证规则**:
- content: 10-2000字符，必填
- title: 最多100字符
- category: 最多50字符

**分类示例**:
- "blog_post": 博客文章
- "tutorial": 教程内容
- "news": 新闻资讯
- "creative": 创意写作

### 5. 发布记录 (PublishRecord)
**描述**: 文章发布操作的记录

**字段**:
- `id`: string (主键，UUID格式)
- `article_id`: string (文章ID，外键)
- `version_id`: string (发布版本ID，外键)
- `target_url`: string (目标发布URL)
- `status`: PublishStatus (发布状态)
- `published_by`: string (发布者ID，关联User)
- `published_at`: DateTime (发布时间)
- `error_message`: string? (错误信息)
- `retry_count`: number (重试次数)
- `response_data`: string? (目标网站响应数据)

**状态枚举 (PublishStatus)**:
- `PENDING`: 待发布
- `SUCCESS`: 发布成功
- `FAILED`: 发布失败
- `RETRY`: 重试中

**验证规则**:
- target_url: 有效URL格式
- retry_count: 最大3次

## 数据关系说明

### 一对多关系
- User → Article (一个用户可以有多篇文章)
- Article → ArticleVersion (一篇文章可以有多个版本)
- Article → PublishRecord (一篇文章可以有多次发布记录)

### 业务规则
1. 文章删除时级联删除所有版本和发布记录
2. 用户删除时，其文章可以转移或删除
3. 版本号必须连续递增
4. 发布失败时自动保存提示词稍后重试

## 索引策略

### 主要索引
- 文章表：status, author_id, published_at
- 版本表：article_id, created_at
- 提示词表：category, used_count
- 发布记录表：article_id, status, published_at

### 复合索引
- 文章表：(status, published_at) - 用于查询已发布文章
- 版本表：(article_id, version_number) - 用于版本查询

## 数据完整性约束

1. 文章的current_version_id必须对应存在的版本
2. 版本的article_id必须对应存在的文章
3. 发布记录的article_id和version_id必须对应存在的记录
4. 用户只能操作自己创建的内容

## 性能考虑

1. 大文本字段(content)使用压缩存储
2. 版本数据定期归档处理
3. 发布记录按时间分区存储
4. 实现读写分离优化查询性能