# Speed Agent Hub 开发计划

## 1. 项目定位

Speed Agent Hub 是一个以学习和理解后端、Agent Runtime、多模态对话链路为主要目标的 Agent 平台。

项目不追求短时间堆叠大量功能，而是逐步走通并理解以下核心链路：

```text
用户输入文本、图片或文件
  → 创建对话消息与 Agent Run
  → 构造模型上下文
  → 模型推理
  → 可选的工具调用
  → 流式返回运行事件
  → 保存消息和运行结果
  → 前端恢复并展示完整对话
```

第一阶段只实现单 Agent、串行 Tool Calling。知识库、MCP、Skills、SubAgent 和复杂工作流在主链路稳定后再评估。

## 2. 技术栈

### 前端

- Next.js App Router
- React + TypeScript
- Tailwind CSS
- Radix UI
- 原生 `fetch` 封装普通 HTTP 请求
- `fetch + ReadableStream` 或 SSE 处理 Agent 流式事件

### 后端

- Python 3.12+
- FastAPI
- Pydantic Settings
- SQLAlchemy 2 异步接口
- Alembic
- PostgreSQL
- uv

### 后期按需引入

- Redis：运行事件、取消信号和任务投递
- ARQ：独立 Agent Worker
- MinIO：文件和生成物对象存储
- Langfuse 或 OpenTelemetry：运行观测

首版 Agent Runtime 自行实现轻量编排，模型通信使用供应商 SDK，不自行实现模型协议。

## 3. 代码结构目标

```text
speed-agent-hub/
├── web/
│   └── src/
│       ├── app/                    # Next.js 页面和布局
│       ├── components/             # 通用展示组件
│       │   ├── ui/                 # 可提取为 npm 包的基础 UI
│       │   └── shared/             # 当前项目共享组件
│       ├── features/               # 按业务领域组织前端代码
│       │   ├── agents/
│       │   ├── chat/
│       │   ├── files/
│       │   └── system/
│       ├── lib/                    # 无业务含义的基础能力
│       │   ├── http/
│       │   └── sse/
│       └── services/               # server-api、browser-api 等实例
│
├── backend/
│   ├── migrations/
│   ├── src/speed_agent/
│   │   ├── main.py                 # FastAPI 应用入口
│   │   ├── api/                    # HTTP 适配层
│   │   ├── core/                   # 配置、数据库、日志和异常
│   │   ├── agents/                 # Agent 定义与配置
│   │   ├── conversations/          # Thread 和 Message
│   │   ├── runs/                   # AgentRun 生命周期
│   │   ├── agent_runtime/          # Agent 核心执行引擎
│   │   ├── models/                 # 模型统一接口与供应商适配
│   │   ├── tools/                  # 工具注册与执行
│   │   └── files/                  # 文件上传、解析和存储
│   └── tests/
│       ├── unit/
│       ├── integration/
│       └── e2e/
│
├── docs/
├── docker-compose.yaml
└── README.md
```

后端按业务领域组织，每个领域可以包含 `schemas.py`、`models.py`、`repository.py` 和 `service.py`，避免所有 Model、Repository 和 Service 分别堆在全局大目录中。

## 4. 核心领域模型

### Agent

保存 Agent 的可配置定义：名称、系统提示词、模型、允许使用的工具和最大执行步数。

### Thread

表示一段连续对话，绑定一个 Agent。

### Message

表示用户、助手或工具消息。消息内容使用多个 Content Part 表达文本、图片、文件、Tool Call 和 Tool Result。

### AgentRun

表示一次用户请求的完整执行过程，负责表达 `pending`、`running`、`completed`、`failed` 和 `cancelled` 状态。

### ToolExecution

记录一次工具调用的名称、参数、结果、耗时和错误。

### FileAsset

记录图片、文档和生成物的元数据与存储位置。

## 5. 开发原则

1. 先走通单 Agent 主路径，再扩展平台能力。
2. HTTP Router 只处理请求、响应和依赖注入；业务规则放入 Service。
3. Repository 负责数据库访问，不在 Router 中直接拼装 SQL。
4. 数据库模型与 Agent Runtime 消息类型分离。
5. PostgreSQL 保存业务事实状态，不能只依赖前端内存或 Redis。
6. 普通 HTTP 和 Agent 流式事件分别设计，不强行塞进同一个请求封装。
7. 每个阶段必须有明确验收标准，验证完成后再进入下一阶段。
8. 暂不为想象中的扩展提前构建插件系统或复杂抽象。

## 6. 当前进度

- [x] 创建 `speed-agent-hub` 仓库
- [x] 初始化 Next.js 前端
- [x] 初始化 FastAPI 后端
- [x] 增加 Settings、Router、CORS 和 Application Factory
- [x] 增加 `/api/v1/health` 与基础测试
- [ ] 完成并验证前端 HTTP Client
- [ ] 初始化 PostgreSQL、SQLAlchemy 和 Alembic

## 7. 分阶段计划

### Phase 1：项目基础与前后端通信

目标：建立稳定、可测试的前后端工程基础。

任务：

- [ ] 修正并完成 `web/src/lib/http` 基础封装
- [ ] 区分 Next.js 服务端请求实例与浏览器请求实例
- [ ] 支持 JSON、Query、超时、取消和统一 HTTP 错误
- [ ] 保持 SSE 和普通 HTTP Client 的边界
- [ ] 为 HTTP Client 增加关键单元测试
- [ ] 确认前端 Lint 和 Build 通过

验收：

- 普通 GET、POST、错误响应和超时行为符合约定
- HTTP Client 可以同时运行于 Next.js 服务端和浏览器
- 不依赖 Axios，不在底层使用业务类型或业务提示文案

学习重点：

- Fetch API
- 泛型与 `unknown`
- AbortController
- Server Component 与 Client Component
- Next.js 服务端数据缓存

### Phase 2：数据库基础设施

目标：使用迁移工具管理 PostgreSQL 结构，并掌握异步数据库访问。

任务：

- [ ] 在 Docker Compose 中配置 PostgreSQL
- [ ] 安装 SQLAlchemy、asyncpg 和 Alembic
- [ ] 在 Settings 中增加 `database_url`
- [ ] 创建 AsyncEngine、AsyncSession 工厂和数据库依赖
- [ ] 初始化 Alembic 异步迁移环境
- [ ] 增加 `SELECT 1` 集成测试
- [ ] 在 FastAPI lifespan 中关闭数据库连接池

验收：

- PostgreSQL 容器通过健康检查
- `alembic current` 可以连接数据库
- 数据库集成测试通过
- 应用关闭时连接池被正确释放

学习重点：

- Engine、Connection、Session 和事务的区别
- SQLAlchemy 2 异步模型
- Alembic Migration
- 单元测试与数据库集成测试的边界

### Phase 3：Agent 配置 CRUD

目标：完成第一个真实业务模块，并练习完整后端分层。

任务：

- [ ] 定义 Agent SQLAlchemy Model
- [ ] 生成并执行第一份 Alembic Migration
- [ ] 定义 Agent Create、Update 和 Response Schema
- [ ] 实现 Agent Repository
- [ ] 实现 Agent Service
- [ ] 实现 Agent Router
- [ ] 实现列表、详情、创建、修改和删除接口
- [ ] 增加重复名称、资源不存在等业务测试

建议首版字段：

```text
id
name
description
system_prompt
model_provider
model_name
temperature
max_steps
enabled_tools
created_at
updated_at
```

验收：

- Agent CRUD 接口行为明确
- Router 不直接访问数据库
- Service 管理事务和业务规则
- Migration 可以从空数据库升级到最新版本

学习重点：

- ORM Model 与 Pydantic Schema 的区别
- Repository 和 Service 的职责
- HTTP 状态码与业务异常
- 数据库唯一约束和索引

### Phase 4：Thread 与 Message

目标：建立对话数据模型，暂时不接入真实模型。

任务：

- [ ] 创建 Thread Model、Repository、Service 和 Router
- [ ] 创建 Message 与 MessagePart Model
- [ ] 定义多模态 Content Part 协议
- [ ] 支持创建会话、保存用户消息和读取历史消息
- [ ] 保证同一 Thread 内消息顺序稳定
- [ ] 增加 Agent 不存在、Thread 不存在等测试

首版 Content Part：

```text
text
image
file
tool_call
tool_result
```

验收：

- 可以创建绑定 Agent 的 Thread
- 可以保存纯文本用户消息
- 可以按顺序读取完整对话历史
- 数据库结构允许后续增加图片、文件和工具消息

学习重点：

- 一对多关系
- 外键和级联行为
- JSONB 与关系表的取舍
- 数据库事务与消息顺序

### Phase 5：AgentRun 与非流式模型对话

目标：走通第一条真实模型对话链路，但暂不实现 Tool Calling。

任务：

- [ ] 创建 AgentRun Model 和状态枚举
- [ ] 定义 ModelGateway 协议
- [ ] 实现一个模型供应商适配器
- [ ] 实现 ContextBuilder
- [ ] 创建用户消息后创建 AgentRun
- [ ] 调用真实模型并保存助手消息
- [ ] 保存 Token、耗时和错误信息
- [ ] 使用 Fake Model 编写稳定测试

验收：

```text
创建 Thread
  → 发送文本
  → 创建用户 Message
  → 创建并执行 AgentRun
  → 调用模型
  → 保存助手 Message
  → AgentRun completed
```

学习重点：

- Protocol 与依赖倒置
- 第三方 SDK 适配
- 状态机
- Fake、Mock 与真实集成测试

### Phase 6：流式对话与运行事件

目标：前端实时展示模型回复，并能在刷新后恢复最终状态。

任务：

- [ ] 定义统一 Run Event 协议
- [ ] 支持 `run_started`、`text_delta`、`run_completed` 和 `run_failed`
- [ ] FastAPI 使用 StreamingResponse 输出 SSE
- [ ] 前端实现独立 SSE/ReadableStream Client
- [ ] 实时拼接助手消息
- [ ] Run 完成后使用数据库最终消息覆盖临时流状态
- [ ] 处理浏览器断开和重新读取 Run 状态

验收：

- 回复可以逐段展示
- 刷新页面后能从数据库读取完整消息
- 网络连接中断不会丢失数据库中的最终状态
- 普通 HTTP Client 不承担 SSE 生命周期

学习重点：

- Async Generator
- StreamingResponse
- SSE 协议
- ReadableStream
- 临时 UI 状态与服务端事实状态

### Phase 7：轻量 Agent Runtime 与工具调用

目标：实现单 Agent 串行 Tool Calling 循环。

建议结构：

```text
agent_runtime/
├── runner.py
├── loop.py
├── context_builder.py
├── event_emitter.py
├── cancellation.py
├── schemas.py
└── errors.py
```

任务：

- [ ] 实现 Tool、ToolDefinition 和 ToolContext
- [ ] 实现手动 Tool Registry
- [ ] 实现 Tool Executor
- [ ] 实现 `calculator` 与 `current_time` 示例工具
- [ ] 实现模型、工具结果、再次调用模型的串行循环
- [ ] 增加最大执行步数
- [ ] 保存 ToolExecution
- [ ] 推送工具开始、完成和失败事件
- [ ] 使用 Fake Model 测试多轮工具调用

核心流程：

```text
调用模型
  → 没有 Tool Call：保存最终回答
  → 存在 Tool Call：执行工具
      → 保存 Tool Result
      → 将结果追加到模型上下文
      → 再次调用模型
```

验收：

- 模型可以调用计算器并基于结果回答
- 工具参数不合法时不会导致整个进程崩溃
- 超过最大步数时 Run 明确失败
- 每次工具执行均有持久化记录和前端事件

学习重点：

- Agent Loop 的本质
- JSON Schema
- 工具调用协议
- 错误作为 Tool Result 与系统异常的区别

### Phase 8：图片与文件输入

目标：实现首版多模态输入。

任务：

- [ ] 创建 FileAsset Model 和文件接口
- [ ] 开发期使用本地存储实现
- [ ] 校验文件大小、类型和访问边界
- [ ] 支持多图片 Content Part
- [ ] 将图片转换为模型供应商需要的输入格式
- [ ] 支持 TXT 和 Markdown 读取
- [ ] 支持 PDF 和 Word 文本解析
- [ ] 实现受控 `read_file` 工具
- [ ] 前端实现上传、预览和附件消息展示

验收：

- 用户可以发送图片并进行视觉问答
- 用户可以上传 PDF 并要求总结
- Message 只保存 `file_id`，不直接保存大段 Base64
- Agent 只能读取当前用户或当前 Thread 有权访问的文件

学习重点：

- Multipart Upload
- 对象元数据与二进制存储
- 多模态消息格式
- 文件安全与权限校验

### Phase 9：可靠性与独立 Worker

目标：将长时间 Agent 运行从 API 进程中分离。

任务：

- [ ] 引入 Redis 和 ARQ
- [ ] API 只接收请求并创建 `pending` AgentRun
- [ ] Worker 领取并执行 Run
- [ ] Redis Stream 保存短期运行事件
- [ ] PostgreSQL 保存最终事实状态
- [ ] 实现幂等请求 ID
- [ ] 实现 Run Cancel API 和后端取消信号
- [ ] 实现 pending Run 恢复扫描
- [ ] 增加超时、有限重试和并发限制

验收：

- API 重启不会丢失已经创建的 Run
- Worker 异常不会产生重复消息
- 点击停止后，后端 Agent 真正停止，而不只是浏览器断开
- PostgreSQL 与 Redis 职责边界明确

学习重点：

- 消息队列
- 幂等性
- 分布式状态
- 网络请求取消与业务任务取消的区别

### Phase 10：平台化能力

主链路稳定后，按实际需求依次评估：

- [ ] Agent 管理界面
- [ ] 工具允许列表和审批
- [ ] 长对话摘要
- [ ] MinIO 文件存储
- [ ] RAG 与知识库
- [ ] MCP
- [ ] Skills
- [ ] SubAgent
- [ ] 长期记忆
- [ ] Agent 评估
- [ ] Langfuse 或 OpenTelemetry

这些能力不属于首版完成条件。

## 8. 测试策略

### 单元测试

不依赖外部服务，重点覆盖：

- Content Part 与 Schema 校验
- ContextBuilder
- Tool Registry 和 Tool Executor
- Agent Loop
- Run 状态转换
- HTTP Client 的 Query、错误和取消逻辑

### 集成测试

使用真实 PostgreSQL 或 FastAPI 应用，重点覆盖：

- Repository 查询
- 数据库事务与约束
- Router 到数据库的完整流程
- Alembic 从空库升级

### 端到端测试

只覆盖少量关键路径：

- 创建 Agent 和 Thread
- 发送消息并得到模型回复
- Agent 调用工具并返回最终回答
- 上传图片或文件并完成问答
- 停止运行及刷新恢复

真实模型测试单独标记，普通测试默认使用 Fake Model，避免网络波动、费用和非确定性。

## 9. 首版完成标准

满足以下条件可认为首版多模态 Agent 平台主链路完成：

- [ ] 可以配置一个 Agent
- [ ] 可以创建和恢复 Thread
- [ ] 支持文本多轮对话
- [ ] 支持流式回复
- [ ] 支持串行 Tool Calling
- [ ] 支持图片输入
- [ ] 支持 PDF 文本读取
- [ ] Message、AgentRun 和 ToolExecution 可持久化
- [ ] 运行可以失败、取消并查询最终状态
- [ ] 核心链路具有自动化测试

## 10. 下一步执行清单

当前只执行下面这一阶段，不提前进入 Agent Runtime：

1. 完成并验证前端 HTTP Client。
2. 配置 Docker Compose PostgreSQL。
3. 安装 SQLAlchemy、asyncpg 和 Alembic。
4. 创建数据库 Engine、Session 和 FastAPI 依赖。
5. 初始化 Alembic 并验证数据库连接。
6. 完成后再设计 Agent 表和第一份 Migration。

