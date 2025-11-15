# turing_trial Backend 商用级开发计划

## 0. 文档信息
- **版本**：v1.0
- **撰写日期**：2024-05-07
- **面向对象**：后端/平台团队、QA、SRE、产品、项目管理
- **关联文档**：`docs/PRD.md`、`docs/architecture_overview.md`、`docs/data_model.md`、`backend/README.md`

---

## 1. 目标与成功指标
| 目标 | 指标 | 度量方式 |
| --- | --- | --- |
| Phase 1 MVP 平稳上线 | 后端服务可用性 ≥ 99% / 95 分位接口延迟 ≤ 400ms | Grafana/Prometheus 仪表盘 |
| 社交对局体验稳定 | 关键实时事件（发言、投票）端到端延迟 ≤ 500ms；对局崩溃率 < 1% | Realtime/客户端埋点 |
| AI 行为满足上线标准 | AI 请求 95% 在 2s 内完成；敏感输出 0 审核命中 | AI 服务日志 + 内容审查 |
| 合规与安全 | 所有服务 JWT 鉴权 + 基线 WAF/Rate Limit；重要数据（用户、房间）具备审计日志 | API Gateway 日志、DB 审计 |

---

## 2. 当前后端状态评估
| 服务 | 状态 | 已具备能力 | 差距与待办 |
| --- | --- | --- | --- |
| `@turing_trial/common` | ✅ 可用 | 配置解析、PG/Redis/Mongo 客户端、事件契约、领域模型 | 增补统一错误码字典 & tracing helper |
| User Service | ✅ 可用 | 游客登录、JWT 发放、用户查询 | 新增账号绑定、封禁策略、设备指纹限流 |
| Room Service | ✅ 可用 | 房间 CRUD、准备/开始游戏、AI 补位、事件广播 | 匹配队列、房间断线恢复、房主转移策略自动化 |
| Game Service | ✅ 可用 | 身份分配、昼夜循环、投票/技能处理、AI 调度 | 更完整状态机、猎人/女巫复杂技能、重连快照 API |
| Chat Service | ✅ 可用 | 房间/阵营消息落地、事件推送 | 敏感词过滤、搜索、消息撤回 |
| AI Service | ✅ 可用 | OpenAI / 模板双模式、对话/决策日志 | Prompt 配置中心、内容审核、速率限制 |
| Realtime Service | ✅ 可用 | Socket.io 频道、Redis 订阅广播、JWT 校验 | Presence/心跳、分布式扩展、消息 ACK |
| API Gateway | ✅ 可用 | 路由、鉴权、服务代理 | 限流、熔断、观测、OpenAPI 文档 |

> 除上述服务外，PostgreSQL/Redis/MongoDB 部署、CI/CD、监控栈尚未在仓库中描述，需在计划中补足。

---

## 3. 开发阶段与里程碑
| 阶段 | 时间（建议） | 目标 | 交付物 |
| --- | --- | --- | --- |
| Phase 0：硬化 & 基线 (2 周) | T0–T0+2w | 架构固化、可观测性/安全基线、基本 QA 完成 | 监控仪表、Lint/Test pipeline、API Gateway 限流、数据库迁移脚本、基础回归用例 |
| Phase 1：MVP Beta (4 周) | T0+2w–T0+6w | 对局体验完整、AI 行为受控、实时链路稳定 | 匹配队列、断线恢复、AI 审查与降级、客户端 SDK (WS)、性能压测报告 |
| Phase 2：商用 GA (6 周) | T0+6w–T0+12w | 满足规模化运营需求，具备扩容/灰度能力 | 多活部署、自动伸缩、运营后台接口、数据资产管道、合规审计 |

里程碑验收：
1. **M0**：服务全链路监控上线，触发器/Baseline 测试 green。
2. **M1**：50 并发房间压测通过（95 分位 < 450ms），AI 审核零漏网。
3. **M2**：K8s 多副本稳定运行，具备回滚 + 自动伸缩策略。

---

## 4. 工作流拆解

### 4.1 平台与基础设施
- Kubernetes Helm Chart + 环境矩阵（dev/staging/prod）
- GitHub Actions（或同类 CI）集成：Lint、单位/集成测试、镜像构建
- Observability：
  - Prometheus 指标：QPS、延迟、Redis 命中率、AI latency
  - Loki/ELK 日志：统一 `request_id`、`room_id`、`game_id`
  - Sentry: Fastify 插件捕获异常
- 安全：API Gateway 限流、IP 黑名单、Bot 过滤；服务之间使用 mTLS 或至少基于私网 ACL

### 4.2 服务级待办
| 服务 | Must for Phase 1 | Phase 2 + |
| --- | --- | --- |
| User | 设备维度防刷、封禁/解封接口、游客升级 | 正式账号/第三方登录、用户资产统计 |
| Room | 匹配池+排队、AI 补位策略配置、断线重连 | 复杂匹配策略（段位）、房间日志审计 |
| Game | 完整技能/状态机、重放/快照 API、状态一致性检查 | 多剧本/玩法扩展、回放生成器 |
| Chat | 内容安全（关键词、频控）、系统消息模板 | 语音/富文本、聊天存档导出 |
| AI | Prompt 配置中心、响应限时 fallback、输出审查 | 模型多租户、自动调优/AB 实验 |
| Realtime | 心跳+presence、可恢复订阅、压缩 | 多节点水平扩展、消息排队限流 |
| API Gateway | OpenAPI/SDK、全链路 tracing、报警策略 | 动态路由/特性开关、灰度流控 |

### 4.3 质量与测试
- 单元测试：核心业务（角色分配、状态机）≥ 70% 覆盖
- 集成测试：借助 docker-compose 启动 PG/Redis + 微服务跑 end-to-end 流程
- 压测：k6/Locust 模拟 100 房间并发，记录 CPU/内存/Redis 命中
- 预发布验证：Staging 接入真实客户端，开 10+ 房间人工体验

### 4.4 数据与分析
- ETL：PostgreSQL → 数据仓库（BigQuery/Snowflake）每日增量
- 事件埋点：房间生命周期、投票、AI 延迟等写入 Kafka/Redpanda
- BI 指标：DAU、对局完成率、AI 使用成本、留存

### 4.5 合规 & 安全
- 数据脱敏：日志/BI 不包含 PII
- 审计：关键操作（封禁、房间解散、AI override）写入 `game_logs`
- 内容安全：调用第三方审核（例如 Sightengine）+ 内置敏感词
- 隐私：GDPR/CCPA 请求接口（数据导出/删除）预留

---

## 5. 风险与对策
| 风险 | 影响 | 对策 |
| --- | --- | --- |
| AI 第三方服务波动 | AI 对话超时/失败导致体验崩溃 | 双通道（OpenAI + 模板），加速缓存 + 超时降级文案 |
| Redis 单点 | 房间/对局状态丢失 | 部署 Redis Cluster + AOF；Game Service 定期快照落 PG |
| 实时链路阻塞 | WS 事件延迟 >500ms | 水平扩展 Realtime Service、WS 压缩+Backpressure、独立 Pub/Sub |
| 数据一致性 | 房间成员/游戏状态不一致 | 基于事务 + Redis Lua CAS，定期校验脚本对比 | 
| 安全合规 | 用户/AI 输出违规 | Gateway 限流 + 日志审计；AI 输出审核、敏感词表 |

---

## 6. 项目管理与研发节奏
- **节奏**：2 周 Sprint，周一计划 / 周五 Demo & Retro
- **例行会议**：
  - 每日 Standup（15 min）
  - 架构评审（双周）
  - Incident Review（发生后 24h 内）
- **Definition of Done**：
  1. 代码合并前通过 Lint/Test + Code Review
  2. 更新相关文档（API 合约、Runbook）
  3. 指标/日志/报警已配置
  4. 灰度或 Feature Flag 策略已定义

---

## 7. 里程碑追踪模板
建议在项目管理工具（Linear/Jira）中维护以下信息：
```
Epic: Backend Phase 1 – MVP Hardening
- Story: Implement matchmaking queue (Room Service)
- Story: Add AI content moderation (AI Service)
- Story: Realtime heartbeat & resubscribe (Realtime Service)
Milestone exit criteria:
- 50 beta users / 20 同时房间
- Alert-free运行 72 小时
```

---

## 8. 下一步行动（自本文起 1 周内）
1. 建立基础 CI（pnpm lint/test + docker build）
2. 为所有服务补充健康检查与 /metrics 端点
3. 完成 Room/Game/AI 的优先级 backlog 细化 + 认领人
4. 安排压测与内容安全供应商选型会议

> 本计划将根据每阶段回顾结果更新，如有变更请同步在项目周会与 Confluence/Docs 中刷新版本。
