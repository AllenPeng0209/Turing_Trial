# 数据模型与存储设计

## 0. 文档信息

- **目标**：定义 turing_trial /「图灵杀」MVP 阶段的核心数据模型和表结构，为后端开发与数据分析提供统一参考。  

---

## 1. 存储技术选型

- **PostgreSQL**：关系型数据，主要用于用户、房间、游戏记录等核心业务数据。  
- **MongoDB**：文档型数据，用于存储 AI 对话历史、剧本内容、扩展日志。  
- **Redis**：内存缓存与实时状态存储，用于房间状态、对局状态、会话与消息队列。  

---

## 2. PostgreSQL 主要表

> 以下为逻辑字段设计，具体实现可根据框架与迁移工具调整。  

### 2.1 用户表 `users`

- `id` (PK, uuid)  
- `created_at` (timestamp)  
- `updated_at` (timestamp)  
- `nickname` (varchar)  
- `avatar_url` (varchar, nullable)  
- `device_id` (varchar, nullable)  
- `platform` (varchar) – ios / android / other  
- `account_type` (varchar) – guest / phone / email / third_party  
- `status` (varchar) – active / banned  

### 2.2 房间表 `rooms`

- `id` (PK, uuid)  
- `code` (varchar, unique) – 房间邀请码（可选）  
- `owner_id` (uuid, FK -> users.id)  
- `mode` (varchar) – turing_kill 等  
- `max_players` (int)  
- `allow_ai_fill` (bool)  
- `voice_enabled` (bool)  
- `is_private` (bool)  
- `status` (varchar) – waiting / playing / closed  
- `created_at` (timestamp)  
- `updated_at` (timestamp)  

### 2.3 房间成员表 `room_members`

- `id` (PK, uuid)  
- `room_id` (uuid, FK -> rooms.id)  
- `user_id` (uuid, FK -> users.id)  
- `is_ai` (bool)  
- `seat` (int)  
- `is_owner` (bool)  
- `ready` (bool)  
- `joined_at` (timestamp)  
- `left_at` (timestamp, nullable)  

### 2.4 游戏对局表 `games`

- `id` (PK, uuid)  
- `room_id` (uuid, FK -> rooms.id)  
- `mode` (varchar) – turing_kill  
- `status` (varchar) – running / ended / aborted  
- `started_at` (timestamp)  
- `ended_at` (timestamp, nullable)  
- `result` (jsonb, nullable) – 胜利阵营、回合数等摘要信息。  

### 2.5 游戏玩家表 `game_players`

- `id` (PK, uuid)  
- `game_id` (uuid, FK -> games.id)  
- `user_id` (uuid, FK -> users.id, nullable for AI)  
- `display_name` (varchar)  
- `is_ai` (bool)  
- `seat` (int)  
- `role` (varchar) – HumanCitizen / AIDetector / SystemMedic / SecurityHunter / ImpostorAI 等  
- `faction` (varchar) – human / ai  
- `alive` (bool)  
- `final_status` (varchar) – survived / killed_by_ai / executed / other  

### 2.6 聊天消息表 `chat_messages`

- `id` (PK, uuid)  
- `room_id` (uuid, FK -> rooms.id)  
- `game_id` (uuid, FK -> games.id, nullable)  
- `sender_id` (uuid, FK -> users.id, nullable for系统/AI)  
- `sender_name` (varchar)  
- `is_ai` (bool)  
- `channel` (varchar) – room / faction / system  
- `content` (text)  
- `created_at` (timestamp)  

### 2.7 简单统计表（可选）

可以按需定义如 `user_stats`、`game_stats` 等，记录：  
- 总对局数、胜率、平均生存轮数等，用于后续战绩和匹配优化。  

---

## 3. MongoDB 主要集合

### 3.1 AI 对话历史 `ai_conversations`

- `_id`  
- `game_id`  
- `room_id`  
- `turn` – 回合索引  
- `role` – host / ai_player  
- `llm_model` – 使用的模型标识  
- `prompt_summary` – 简要记录提示内容（不必存全部）  
- `response_text` – 模型输出  
- `meta` – 包含延迟、tokens 消耗、错误信息等。  

### 3.2 剧本与配置 `scripts`

- `_id`  
- `mode` – turing_kill / future_modes  
- `title`  
- `description`  
- `content` – 详细设定与情节（可用于扩展）  
- `created_by`  
- `created_at`  

### 3.3 游戏日志 `game_logs`

- `_id`  
- `game_id`  
- `timestamp`  
- `event_type` – state_changed / vote / skill / ai_action 等  
- `payload` – 相关数据（JSON）  

---

## 4. Redis 键设计

### 4.1 房间状态

- `room:{roomId}:state` → JSON  
  - 房间当前状态（玩家、准备情况、模式等）。  

### 4.2 游戏状态

- `game:{gameId}:state` → JSON  
  - 当前阶段、轮次、玩家存活情况等，对性能敏感的部分不落地在数据库中。  

### 4.3 会话与连接

- `session:{userId}` → 对应 WebSocket 连接或服务器节点信息。  

### 4.4 消息队列 / Pub-Sub

- `channel:room:{roomId}` → 用于事件广播。  
- `queue:ai:requests` → AI 请求队列。  

---

## 5. 一致性与事务原则

- PostgreSQL 层：  
  - 房间创建 + 房主加入使用单事务。  
  - 对局开始时，将 `games` 与 `game_players` 记录在同一事务中写入。  
- Redis 层：  
  - 游戏状态更新为单线程或使用乐观锁（如 Lua 脚本）确保状态一致。  
- 读写分离：  
  - 读操作可优先从 Redis 获取，写操作以数据库为主并同步更新缓存。  

---

## 6. 与其他文档的关系

- 接口与事件契约：`docs/api_contracts.md`。  
- 整体架构：`docs/architecture_overview.md`。  
- 游戏玩法与角色设定：`docs/PRD.md`、`docs/turing_kill_roles.md`。  

