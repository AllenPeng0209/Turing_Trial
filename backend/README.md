# turing_trial Backend Monorepo

This directory contains all backend services that power the turing_trial /「图灵杀」平台。代码完全遵循 `docs/architecture_overview.md` 中的微服务架构设计，并已经实现：

- **API Gateway**：统一入口、鉴权、路由与限流。
- **User Service**：账号体系与游客登录。
- **Room Service**：房间生命周期、匹配逻辑、AI 补位配置、事件广播。
- **Game Service**：图灵杀状态机、对局持久化、判定与胜负结算。
- **Chat Service**：房间/阵营聊天历史管理与实时事件。
- **AI Service**：主持人/AI 玩家提示词编排，支持 OpenAI 与本地模板双模式。
- **Realtime Service**：基于 Socket.io 的 WebSocket 网关，消费 Redis 事件并分发到客户端。
- **Common Library**：所有服务复用的配置、数据库访问、领域模型、错误体系、事件契约等。

## 依赖

| 组件 | 用途 |
| --- | --- |
| Node.js 20+ | 运行所有 TypeScript 服务 |
| pnpm 8 | Monorepo 包管理 |
| PostgreSQL 14+ | 结构化业务数据（用户、房间、游戏、聊天） |
| Redis 7 | 热数据、事件广播、游戏/房间状态缓存 |
| MongoDB 6 (可选) | AI 对话与审计日志 |
| OpenAI API Key (可选) | 高质量 AI 输出；可缺省，自动降级到模板策略 |

## 安装

```bash
cd backend
pnpm install
```

> `pnpm install` 会在每个 workspace（common 以及所有服务）下安装依赖。

## 数据库迁移

所有 PostgreSQL 表结构都通过 `backend/migrations` 中的 SQL 定义。运行前请先设置好 `DATABASE_URL`，随后执行脚本：

```bash
# 需在仓库根目录执行
export DATABASE_URL=\"postgres://user:password@localhost:5432/turing_trial\"
./scripts/run_migrations.sh
```

脚本会按文件名顺序依次执行所有 `.sql` 文件，可重复执行（均为幂等 `CREATE IF NOT EXISTS`）。

## 环境变量

每个服务都通过 `@turing_triall/common` 的 `buildConfigLoader` 解析自身需要的变量。常用配置（可参考 `backend/.env.example`）：

| 变量 | 描述 |
| --- | --- |
| `SERVICE_NAME` | 日志标识，默认等于服务目录名 |
| `SERVICE_HOST` / `SERVICE_PORT` | 监听 IP 与端口 |
| `POSTGRES_URL` | 连接 PostgreSQL 的 DSN，例如：`postgres://user:password@localhost:5432/turing_triall` |
| `REDIS_URL` | Redis 连接地址，例如：`redis://localhost:6379` |
| `MONGODB_URL` / `MONGODB_DB` | AI Service 使用的 Mongo 库 |
| `JWT_SECRET` | 至少 32 位的随机字符串（User Service、Realtime Service、API Gateway） |
| `OPENAI_API_KEY` | AI Service 可选配置；未设置时自动 fallback 模板 |
| `GAME_SERVICE_URL` 等 | API Gateway / Room Service 用于互调的微服务地址 |

完整变量清单请查看各自 `src/config/env.ts`。

## 运行服务

可以分别启动，也可以利用 pnpm filter 并行启动：

```bash
# 以 room-service 为例
cd backend
pnpm --filter @turing_triall/room-service dev

# 启动全部服务（占用多个终端或使用 pm2/forever 等）
pnpm --parallel --filter "./*-service" dev
```

建议按照依赖顺序启动：

1. PostgreSQL、Redis（以及 MongoDB / OpenAI 如果可用）。
2. `common` 只需 `pnpm --filter @turing_triall/common build` 生成类型即可（可选）。
3. `user-service`、`room-service`、`game-service`、`chat-service`、`ai-service`、`realtime-service`。
4. 最后启动 `api-gateway` 对外暴露 HTTP 接口。

### 健康检查
所有 Fastify 服务暴露 `GET /health`，会对关键依赖（PostgreSQL、Redis、MongoDB 等）做轻量探测，适合提供给 Kubernetes/监控系统作为 liveness/readiness。

```json
{ "status": "ok", "service": "room-service" }
```

## 数据模型 & 迁移

实体结构遵循 `docs/data_model.md`，可使用任意 migration 工具（例如 Prisma、Knex、Flyway）。SQL 表字段与代码中的查询保持一致：

- `users`, `rooms`, `room_members`, `games`, `game_players`, `chat_messages`
- Redis key 约定：`room:{id}:state`, `game:{id}:state` 等

## 调用流程速览

1. **游客登录**（API Gateway → User Service）：`POST /v1/auth/guest` 获取 JWT。Gateway 不缓存，仅签发用户服务生成的 token。
2. **房间操作**：Gateway 鉴权后代理到 Room Service，并携带 `X-User-*` 头。Room Service 更新 PostgreSQL + Redis，并通过 Redis Pub/Sub 广播 `ROOM_*` 事件。
3. **游戏开始**：房主通过 Room Service 触发，后者调用 Game Service 初始化状态机。Game Service 将状态写入 Redis，并触发 `GAME_STARTED`、`STATE_UPDATED` 等事件。
4. **实时分发**：Realtime Service 订阅 Redis 事件并通过 Socket.io 推送到订阅 `room:{id}` / `game:{id}` 的客户端。
5. **聊天 & AI**：Chat Service 负责消息落地和 `CHAT_MESSAGE` 事件；AI Service 提供主持人与 AI 玩家发言/决策，Game Service 在需要时调用。

## 测试与调试

- 所有服务都暴露 `/health` 探活以及结构化日志，便于集成监控。
- 建议使用 `HTTPie`/`curl` 先直接请求具体微服务，再走 API Gateway。
- Realtime 可使用 `wscat`：`wscat -c ws://localhost:4100?token=...` 并发送 `{"event":"subscribe","roomId":"..."}`。

## 下一步

- 添加数据库迁移与播种脚本。
- 引入集中配置服务/Service Mesh。
- 扩展 AI 行为策略、完善夜间技能结算与联机 T+1 复盘。
