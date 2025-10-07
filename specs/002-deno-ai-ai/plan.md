
# Implementation Plan: AI文章生成和管理系统

**Branch**: `002-deno-ai-ai` | **Date**: 2025-10-07 | **Spec**: /specs/002-deno-ai-ai/spec.md
**Input**: Feature specification from `/specs/002-deno-ai-ai/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path
   → If not found: ERROR "No feature spec at {path}"
2. Fill Technical Context (scan for NEEDS CLARIFICATION)
   → Detect Project Type from file system structure or context (web=frontend+backend, mobile=app+api)
   → Set Structure Decision based on project type
3. Fill the Constitution Check section based on the content of the constitution document.
4. Evaluate Constitution Check section below
   → If violations exist: Document in Complexity Tracking
   → If no justification possible: ERROR "Simplify approach first"
   → Update Progress Tracking: Initial Constitution Check
5. Execute Phase 0 → research.md
   → If NEEDS CLARIFICATION remain: ERROR "Resolve unknowns"
6. Execute Phase 1 → contracts, data-model.md, quickstart.md, agent-specific template file (e.g., `CLAUDE.md` for Claude Code, `.github/copilot-instructions.md` for GitHub Copilot, `GEMINI.md` for Gemini CLI, `QWEN.md` for Qwen Code, or `AGENTS.md` for all other agents).
7. Re-evaluate Constitution Check section
   → If new violations: Refactor design, return to Phase 1
   → Update Progress Tracking: Post-Design Constitution Check
8. Plan Phase 2 → Describe task generation approach (DO NOT create tasks.md)
9. STOP - Ready for /tasks command
```

**IMPORTANT**: The /plan command STOPS at step 7. Phases 2-4 are executed by other commands:
- Phase 2: /tasks command creates tasks.md
- Phase 3-4: Implementation execution (manual or via tools)

## Summary
AI文章生成和管理系统是一个基于Deno构建的Web应用，支持通过DeepSeek和GLM-4.6 AI模型自动生成文章内容，提供管理后台进行内容编辑和优化，并支持批量生成和发布到https://a.oliyo.com。系统采用单一管理员模式，保留完整的版本历史，并提供HTML格式的内容预览功能。

## Technical Context
**Language/Version**: Deno latest version
**Primary Dependencies**: AI APIs (DeepSeek, GLM-4.6), Web framework (Fresh/oak), Database (SQLite/PostgreSQL)
**Storage**: 本地文件系统 + 数据库存储
**Testing**: Deno testing framework
**Target Platform**: Linux server with web browser access
**Project Type**: web (frontend + backend)
**Performance Goals**: 支持批量生成多篇文章，AI模型调用失败自动保存提示词稍后重试
**Constraints**: 单一管理员模式，HTML格式预览，保留所有版本历史
**Scale/Scope**: 单用户系统，支持无限版本历史，批量内容生成

## Constitution Check
*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

由于宪法文件为模板状态，应用通用软件工程原则：
- ✅ 单一职责原则：每个模块专注于特定功能
- ✅ 测试驱动开发：先写测试再实现功能
- ✅ 接口设计：提供清晰的CLI和Web接口
- ✅ 文档完整性：保持良好的文档覆盖
- ✅ 可观测性：添加适当的日志和监控

**初始检查状态**: PASS - 无明显违宪问题

## Project Structure

### Documentation (this feature)
```
specs/[###-feature]/
├── plan.md              # This file (/plan command output)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)
```
src/
├── models/
│   ├── article.ts         # 文章数据模型
│   ├── prompt.ts          # 提示词模型
│   ├── user.ts            # 用户模型
│   └── publish_record.ts  # 发布记录模型
├── services/
│   ├── ai_service.ts      # AI模型集成服务
│   ├── article_service.ts # 文章管理服务
│   ├── publish_service.ts # 发布服务
│   └── version_service.ts # 版本管理服务
├── api/
│   ├── routes/
│   │   ├── articles.ts    # 文章相关API
│   │   ├── prompts.ts     # 提示词API
│   │   └── publish.ts     # 发布API
│   └── middleware/
│       ├── auth.ts        # 认证中间件
│       └── error.ts       # 错误处理
├── cli/
│   ├── generate.ts        # CLI生成命令
│   └── publish.ts         # CLI发布命令
└── lib/
    ├── database.ts        # 数据库连接
    ├── config.ts          # 配置管理
    └── utils.ts           # 工具函数

frontend/
├── src/
│   ├── components/
│   │   ├── ArticleEditor.tsx    # 文章编辑器
│   │   ├── PromptInput.tsx      # 提示词输入
│   │   ├── ArticleList.tsx      # 文章列表
│   │   └── Preview.tsx          # 内容预览
│   ├── pages/
│   │   ├── Dashboard.tsx        # 管理后台主页
│   │   ├── Editor.tsx           # 编辑页面
│   │   └── Settings.tsx         # 设置页面
│   ├── services/
│   │   └── api.ts               # API调用服务
│   └── styles/
│       └── main.css             # 样式文件
└── static/
    ├── index.html               # 主页面
    └── admin.html               # 管理后台页面

tests/
├── unit/
│   ├── models/                  # 模型单元测试
│   ├── services/                # 服务单元测试
│   └── api/                     # API单元测试
├── integration/
│   ├── ai_integration.test.ts   # AI集成测试
│   └── publish_integration.test.ts # 发布集成测试
└── e2e/
    └── user_flow.test.ts        # 端到端用户流程测试
```

**Structure Decision**: 选择Web应用程序结构，包含后端API服务、前端管理界面和CLI工具，支持AI内容生成、编辑和发布的完整工作流程。

## Phase 0: Outline & Research
1. **Extract unknowns from Technical Context** above:
   - For each NEEDS CLARIFICATION → research task
   - For each dependency → best practices task
   - For each integration → patterns task

2. **Generate and dispatch research agents**:
   ```
   For each unknown in Technical Context:
     Task: "Research {unknown} for {feature context}"
   For each technology choice:
     Task: "Find best practices for {tech} in {domain}"
   ```

3. **Consolidate findings** in `research.md` using format:
   - Decision: [what was chosen]
   - Rationale: [why chosen]
   - Alternatives considered: [what else evaluated]

**Output**: research.md with all NEEDS CLARIFICATION resolved

## Phase 1: Design & Contracts
*Prerequisites: research.md complete*

1. **Extract entities from feature spec** → `data-model.md`:
   - Entity name, fields, relationships
   - Validation rules from requirements
   - State transitions if applicable

2. **Generate API contracts** from functional requirements:
   - For each user action → endpoint
   - Use standard REST/GraphQL patterns
   - Output OpenAPI/GraphQL schema to `/contracts/`

3. **Generate contract tests** from contracts:
   - One test file per endpoint
   - Assert request/response schemas
   - Tests must fail (no implementation yet)

4. **Extract test scenarios** from user stories:
   - Each story → integration test scenario
   - Quickstart test = story validation steps

5. **Update agent file incrementally** (O(1) operation):
   - Run `.specify/scripts/bash/update-agent-context.sh claude`
     **IMPORTANT**: Execute it exactly as specified above. Do not add or remove any arguments.
   - If exists: Add only NEW tech from current plan
   - Preserve manual additions between markers
   - Update recent changes (keep last 3)
   - Keep under 150 lines for token efficiency
   - Output to repository root

**Output**: data-model.md, /contracts/*, failing tests, quickstart.md, agent-specific file

## Phase 2: Task Planning Approach
*This section describes what the /tasks command will do - DO NOT execute during /plan*

**Task Generation Strategy**:
基于Phase 1的设计文档，将生成以下任务：

1. **基础设施任务** [P]:
   - 项目初始化和依赖配置
   - 数据库设计和迁移脚本
   - 基础配置和工具设置

2. **数据模型任务** [P]:
   - User模型实现和测试
   - Article模型实现和测试
   - ArticleVersion模型实现和测试
   - Prompt模型实现和测试
   - PublishRecord模型实现和测试

3. **AI服务任务** [P]:
   - DeepSeek API集成服务
   - GLM-4.6 API集成服务
   - 多模型组合逻辑
   - AI调用失败处理机制

4. **API端点任务** [P]:
   - 文章CRUD API实现
   - AI生成API实现
   - 发布API实现
   - 提示词管理API实现

5. **前端界面任务**:
   - 管理后台界面开发
   - 文章编辑器组件
   - 批量生成界面
   - 版本管理界面

6. **集成测试任务**:
   - 端到端用户流程测试
   - AI集成测试
   - 发布集成测试
   - 性能测试

**Ordering Strategy**:
- TDD优先：先写测试再实现功能
- 依赖关系：数据模型 → 服务层 → API层 → 前端界面
- 并行执行：[P]标记的任务可以并行开发

**Estimated Output**: 30-35个编号任务，按依赖关系排序，预计开发周期3-4周

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

## Phase 3+: Future Implementation
*These phases are beyond the scope of the /plan command*

**Phase 3**: Task execution (/tasks command creates tasks.md)  
**Phase 4**: Implementation (execute tasks.md following constitutional principles)  
**Phase 5**: Validation (run tests, execute quickstart.md, performance validation)

## Complexity Tracking
*Fill ONLY if Constitution Check has violations that must be justified*

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |


## Progress Tracking
*This checklist is updated during execution flow*

**Phase Status**:
- [x] Phase 0: Research complete (/plan command) - 已完成技术研究
- [x] Phase 1: Design complete (/plan command) - 已完成设计和合约生成
- [x] Phase 2: Task planning complete (/plan command - describe approach only) - 已完成任务规划
- [ ] Phase 3: Tasks generated (/tasks command) - 等待tasks命令执行
- [ ] Phase 4: Implementation complete - 等待实施阶段
- [ ] Phase 5: Validation passed - 等待验证阶段

**Gate Status**:
- [x] Initial Constitution Check: PASS - 通过初始宪法检查
- [x] Post-Design Constitution Check: PASS - 通过设计后宪法检查
- [x] All NEEDS CLARIFICATION resolved - 所有不明确项已解决
- [x] Complexity deviations documented - 复杂度偏差已记录（无违宪问题）

---
*Based on Constitution v2.1.1 - See `/memory/constitution.md`*
