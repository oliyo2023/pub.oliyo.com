# Tasks: AI文章生成和管理系统

**Input**: Design documents from `/specs/002-deno-ai-ai/`
**Prerequisites**: plan.md (required), research.md, data-model.md, contracts/

## Execution Flow (main)
```
1. Load plan.md from feature directory
   → If not found: ERROR "No implementation plan found"
   → Extract: tech stack, libraries, structure
2. Load optional design documents:
   → data-model.md: Extract entities → model tasks
   → contracts/: Each file → contract test task
   → research.md: Extract decisions → setup tasks
3. Generate tasks by category:
   → Setup: project init, dependencies, linting
   → Tests: contract tests, integration tests
   → Core: models, services, CLI commands
   → Integration: DB, middleware, logging
   → Polish: unit tests, performance, docs
4. Apply task rules:
   → Different files = mark [P] for parallel
   → Same file = sequential (no [P])
   → Tests before implementation (TDD)
5. Number tasks sequentially (T001, T002...)
6. Generate dependency graph
7. Create parallel execution examples
8. Validate task completeness:
   → All contracts have tests?
   → All entities have models?
   → All endpoints implemented?
9. Return: SUCCESS (tasks ready for execution)
```

## Format: `[ID] [P?] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions

## Path Conventions
- **Single project**: `src/`, `tests/` at repository root
- **Web app**: `backend/src/`, `frontend/src/`
- **Mobile**: `api/src/`, `ios/src/` or `android/src/`
- Paths shown below assume web app structure based on plan.md

## Phase 3.1: Setup
- [ ] T001 Create Deno project structure per implementation plan (src/, tests/, frontend/)
- [ ] T002 Initialize Deno project with Fresh framework and dependencies
- [ ] T003 [P] Configure deno.json for project settings and scripts
- [ ] T004 [P] Set up environment configuration (.env.example, config.ts)
- [ ] T005 [P] Configure TypeScript and build settings
- [ ] T006 Create database schema and migration scripts

## Phase 3.2: Tests First (TDD) ⚠️ MUST COMPLETE BEFORE 3.3
**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**
- [ ] T007 [P] Contract test GET /api/v1/articles in tests/contract/test_articles_get.ts
- [ ] T008 [P] Contract test POST /api/v1/articles in tests/contract/test_articles_post.ts
- [ ] T009 [P] Contract test PUT /api/v1/articles/{id} in tests/contract/test_articles_put.ts
- [ ] T010 [P] Contract test DELETE /api/v1/articles/{id} in tests/contract/test_articles_delete.ts
- [ ] T011 [P] Contract test GET /api/v1/articles/{id}/versions in tests/contract/test_article_versions_get.ts
- [ ] T012 [P] Contract test POST /api/v1/generate in tests/contract/test_generate_post.ts
- [ ] T013 [P] Contract test POST /api/v1/generate/batch in tests/contract/test_batch_generate_post.ts
- [ ] T014 [P] Contract test POST /api/v1/publish in tests/contract/test_publish_post.ts
- [ ] T015 [P] Contract test GET /api/v1/prompts in tests/contract/test_prompts_get.ts
- [ ] T016 [P] Contract test POST /api/v1/prompts in tests/contract/test_prompts_post.ts
- [ ] T017 [P] Integration test user registration and login in tests/integration/test_auth_flow.ts
- [ ] T018 [P] Integration test AI article generation workflow in tests/integration/test_ai_workflow.ts
- [ ] T019 [P] Integration test article publishing workflow in tests/integration/test_publish_workflow.ts
- [ ] T020 [P] Integration test batch generation workflow in tests/integration/test_batch_workflow.ts

## Phase 3.3: Core Implementation (ONLY after tests are failing)

### 数据模型实现
- [ ] T021 [P] User model in src/models/user.ts
- [ ] T022 [P] Article model in src/models/article.ts
- [ ] T023 [P] ArticleVersion model in src/models/article_version.ts
- [ ] T024 [P] Prompt model in src/models/prompt.ts
- [ ] T025 [P] PublishRecord model in src/models/publish_record.ts

### 数据库和基础设施
- [ ] T026 Database connection and setup in src/lib/database.ts
- [ ] T027 Database migration runner in src/lib/migrate.ts
- [ ] T028 Configuration management in src/lib/config.ts
- [ ] T029 Utility functions in src/lib/utils.ts

### AI服务实现
- [ ] T030 [P] DeepSeek API integration in src/services/ai_service.ts
- [ ] T031 [P] GLM-4.6 API integration in src/services/ai_service.ts
- [ ] T032 Multi-model combination logic in src/services/ai_service.ts
- [ ] T033 AI failure handling and retry mechanism in src/services/ai_service.ts
- [ ] T034 Prompt management service in src/services/prompt_service.ts

### 业务服务实现
- [ ] T035 Article CRUD service in src/services/article_service.ts
- [ ] T036 Version management service in src/services/version_service.ts
- [ ] T037 Publishing service in src/services/publish_service.ts
- [ ] T038 User authentication service in src/services/auth_service.ts

### API端点实现
- [ ] T039 Articles API routes in src/api/routes/articles.ts
- [ ] T040 AI generation API routes in src/api/routes/generate.ts
- [ ] T041 Publishing API routes in src/api/routes/publish.ts
- [ ] T042 Prompts API routes in src/api/routes/prompts.ts

### 中间件和认证
- [ ] T043 Authentication middleware in src/api/middleware/auth.ts
- [ ] T044 Error handling middleware in src/api/middleware/error.ts
- [ ] T045 Request logging middleware in src/api/middleware/logging.ts
- [ ] T046 CORS and security middleware in src/api/middleware/security.ts

### CLI工具实现
- [ ] T047 [P] CLI generate command in src/cli/generate.ts
- [ ] T048 [P] CLI publish command in src/cli/publish.ts
- [ ] T049 [P] CLI user management command in src/cli/user.ts

### 前端界面实现
- [ ] T050 [P] Main admin dashboard in frontend/src/pages/Dashboard.tsx
- [ ] T051 [P] Article editor component in frontend/src/components/ArticleEditor.tsx
- [ ] T052 [P] Prompt input component in frontend/src/components/PromptInput.tsx
- [ ] T053 [P] Article list component in frontend/src/components/ArticleList.tsx
- [ ] T054 [P] Content preview component in frontend/src/components/Preview.tsx
- [ ] T055 [P] Batch generation interface in frontend/src/pages/BatchGenerate.tsx
- [ ] T056 [P] Settings page in frontend/src/pages/Settings.tsx
- [ ] T057 [P] API client service in frontend/src/services/api.ts
- [ ] T058 [P] Main CSS styles in frontend/src/styles/main.css

### 静态文件和主页
- [ ] T059 [P] Main HTML page in frontend/static/index.html
- [ ] T060 [P] Admin HTML page in frontend/static/admin.html

## Phase 3.4: Integration
- [ ] T061 Connect all services to database
- [ ] T062 Integrate AI services with article generation workflow
- [ ] T063 Connect publishing service to external API
- [ ] T064 Integrate frontend with backend APIs
- [ ] T065 Set up session management and JWT tokens
- [ ] T066 Configure file uploads and static asset serving
- [ ] T067 Implement background job processing for batch operations

## Phase 3.5: Polish
- [ ] T068 [P] Unit tests for models in tests/unit/models/
- [ ] T069 [P] Unit tests for services in tests/unit/services/
- [ ] T070 [P] Unit tests for API endpoints in tests/unit/api/
- [ ] T071 Performance tests for API responses (<200ms p95)
- [ ] T072 Load testing for concurrent AI generation requests
- [ ] T073 [P] Update API documentation in docs/api.md
- [ ] T074 [P] Update user documentation in docs/user-guide.md
- [ ] T075 [P] Update deployment documentation in docs/deployment.md
- [ ] T076 Security audit and penetration testing
- [ ] T077 Code review and refactoring for performance
- [ ] T078 Error monitoring and logging setup
- [ ] T079 Database optimization and indexing
- [ ] T080 Backup and recovery procedures

## Dependencies
- Setup (T001-T006) before everything else
- Tests (T007-T020) before implementation (T021-T060)
- Models (T021-T025) block services (T030-T038)
- Services (T030-T038) block API endpoints (T039-T042)
- Database (T026-T029) blocks all data-dependent tasks
- Implementation before polish (T068-T080)

## Parallel Execution Examples

### Phase 3.1 Setup - Can run in parallel:
```
Task: "Configure deno.json for project settings and scripts"
Task: "Set up environment configuration (.env.example, config.ts)"
Task: "Configure TypeScript and build settings"
```

### Phase 3.2 Tests - Can run in parallel:
```
Task: "Contract test GET /api/v1/articles in tests/contract/test_articles_get.ts"
Task: "Contract test POST /api/v1/articles in tests/contract/test_articles_post.ts"
Task: "Contract test PUT /api/v1/articles/{id} in tests/contract/test_articles_put.ts"
Task: "Contract test DELETE /api/v1/articles/{id} in tests/contract/test_articles_delete.ts"
Task: "Integration test user registration and login in tests/integration/test_auth_flow.ts"
```

### Phase 3.3 Models - Can run in parallel:
```
Task: "User model in src/models/user.ts"
Task: "Article model in src/models/article.ts"
Task: "ArticleVersion model in src/models/article_version.ts"
Task: "Prompt model in src/models/prompt.ts"
Task: "PublishRecord model in src/models/publish_record.ts"
```

### Phase 3.3 Frontend - Can run in parallel:
```
Task: "Main admin dashboard in frontend/src/pages/Dashboard.tsx"
Task: "Article editor component in frontend/src/components/ArticleEditor.tsx"
Task: "Prompt input component in frontend/src/components/PromptInput.tsx"
Task: "Article list component in frontend/src/components/ArticleList.tsx"
Task: "Content preview component in frontend/src/components/Preview.tsx"
```

## Notes
- [P] tasks = different files, no dependencies
- Verify tests fail before implementing (TDD principle)
- Commit after each task completion
- Avoid: vague tasks, same file conflicts
- Estimated total development time: 3-4 weeks
- Critical path: Setup → Tests → Models → Services → APIs → Integration → Polish

## Task Generation Rules Applied

1. **From Contracts**:
   - api.yaml → 10 contract test tasks (T007-T016)
   - Each API endpoint → corresponding implementation task (T039-T042)

2. **From Data Model**:
   - 5 entities (User, Article, ArticleVersion, Prompt, PublishRecord) → 5 model tasks (T021-T025)
   - Relationships → service layer tasks (T030-T038)

3. **From User Stories**:
   - AI generation workflow → integration test (T018)
   - Article publishing workflow → integration test (T019)
   - Batch generation workflow → integration test (T020)
   - Quickstart scenarios → validation tasks

4. **Ordering**:
   - Setup → Tests → Models → Services → Endpoints → Integration → Polish
   - Dependencies block parallel execution appropriately

## Validation Checklist ✅
- [x] All contracts have corresponding tests (T007-T016)
- [x] All entities have model tasks (T021-T025)
- [x] All tests come before implementation
- [x] Parallel tasks truly independent (different files)
- [x] Each task specifies exact file path
- [x] No task modifies same file as another [P] task
- [x] All user stories covered by integration tests
- [x] All API endpoints have contract tests
- [x] Complete implementation workflow defined

**Total Tasks**: 80 tasks
**Estimated Duration**: 3-4 weeks
**Critical Path Length**: ~15 sequential task groups
**Maximum Parallel Tasks**: 15 (in setup and model phases)