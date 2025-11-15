# DevOps 与环境管理文档

## 0. 文档信息

- **目标**：规范 turing_trial /「图灵杀」项目在不同环境下的部署、配置、CI/CD 与运维策略。  

---

## 1. 环境划分

- **开发环境（dev）**  
  - 本地或共享开发集群，用于日常开发调试。  
- **测试环境（test / staging）**  
  - 供 QA、产品自测使用，版本与生产尽量一致。  
- **预发布环境（pre-prod，可选）**  
  - 灰度测试，模拟真实流量与配置。  
- **生产环境（prod）**  
  - 面向真实用户的线上环境。  

---

## 2. 配置管理

- 使用环境变量管理敏感配置：  
  - 数据库连接串、Redis 地址、LLM API Key、JWT Secret 等。  
- 推荐使用配置中心（如 Consul / etcd）或云厂商密钥管理服务。  
- 不在代码仓库中提交任何明文密钥。  

环境变量示例：  

```bash
DB_URL=postgres://...
MONGO_URL=mongodb://...
REDIS_URL=redis://...
JWT_SECRET=...
LLM_API_KEY=...
```

---

## 3. 容器化与部署

- 所有服务（API Gateway、用户服务、房间服务、游戏服务、AI 服务等）均通过 Docker 镜像部署。  
- 推荐使用 Kubernetes 进行编排：  
  - 使用 Deployment 管理无状态服务。  
  - 使用 StatefulSet 管理数据库集群（也可使用云托管数据库）。  
  - 使用 Service / Ingress 管理内部通信与对外出口。  

### 3.1 部署流水线

1. 代码提交到主分支或 release 分支。  
2. CI 触发：  
   - 安装依赖、静态检查、单元测试。  
   - 构建 Docker 镜像并打 tag（包含 git commit hash）。  
3. 将镜像推送至镜像仓库（如 GitHub Packages / ECR / GCR）。  
4. CD 步骤：  
   - 自动或手动触发部署到 dev/test 环境。  
   - 通过 Helm / Kustomize 更新 Kubernetes 配置。  
   - 在通过验收后再推广到 prod。  

---

## 4. 日志与监控

### 4.1 日志

- 日志格式统一为 JSON，包含：  
  - 时间戳、服务名、环境、级别、`request_id`、`user_id`、`room_id` 等。  
- 日志收集：  
  - 使用 Fluentd / Filebeat 采集容器日志，写入 ELK 或 Loki。  

### 4.2 指标

- 使用 Prometheus 采集：  
  - QPS、错误率、延迟分布。  
  - 活跃房间数、在线人数。  
  - AI 请求次数、成功率与平均响应时间。  

### 4.3 报警

- 典型报警规则：  
  - HTTP 5xx 比例 > 阈值。  
  - 房间服务 / 游戏服务不可用或实例数低于期望。  
  - AI 服务超时比例升高。  
  - Redis / DB 连接数异常。  

---

## 5. 测试与发布策略

### 5.1 测试层级

- 单元测试：覆盖核心逻辑模块（规则引擎、AI 编排）。  
- 集成测试：验证服务间调用、数据库读写、消息队列。  
- E2E 测试：从移动客户端视角模拟完整对局流程。  

### 5.2 发布策略

- 建议使用滚动发布或蓝绿发布：  
  - 新版本上线时逐步替换旧版本，观察关键指标。  
  - 如出现异常，可快速回滚到上一版本。  

---

## 6. 移动端发布流程（Expo）

- 使用 Expo EAS 或原生打包流程：  
  - 配置多环境 API Endpoint（dev/test/prod）。  
  - 使用 Release Channel 或环境变量区分测试包/正式包。  
- 打包前置检查：  
  - RN 依赖版本一致、环境配置正确。  
  - 关键功能自测通过（登录、开局、对局、结算）。  

---

## 7. 安全与合规

- 基础安全：  
  - 强制 TLS、关闭不必要端口。  
  - 对外暴露服务进行 WAF 保护。  
- 数据安全：  
  - 用户敏感信息加密存储。  
  - 定期备份 PostgreSQL / MongoDB 数据。  
- 日志与隐私：  
  - 不在日志中记录敏感个人信息或完整内容。  

---

## 8. 与其他文档的关系

- 技术架构：`docs/architecture_overview.md`。  
- API 契约与数据结构：`docs/api_contracts.md`、`docs/data_model.md`。  

