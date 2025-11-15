# API 契约与事件设计（MVP）

> 本文定义 turing_trial /「图灵杀」MVP 阶段的主要 HTTP API 与 WebSocket 事件，用于客户端与服务端对齐接口。  

---

## 1. 认证与用户

### 1.1 游客登录

- **Endpoint**：`POST /v1/auth/guest`  
- **描述**：创建或更新游客用户，并返回访问 Token。  
- **请求体**：

```json
{
  "device_id": "string",
  "platform": "ios|android",
  "app_version": "string"
}
```

- **响应体**：

```json
{
  "user_id": "string",
  "nickname": "string",
  "avatar_url": "string|null",
  "access_token": "jwt-token",
  "expires_in": 3600
}
```

### 1.2 绑定账号（预留）

- **Endpoint**：`POST /v1/auth/bind`（手机号 / 邮箱 / 第三方平台）  
- MVP 可选实现，用于后续账号体系扩展。  

---

## 2. 房间相关接口

### 2.1 创建房间

- **Endpoint**：`POST /v1/rooms`  
- **描述**：房主创建一间新房，并成为房主。  
- **请求体**：

```json
{
  "mode": "turing_kill",
  "max_players": 6,
  "allow_ai_fill": true,
  "voice_enabled": false,
  "is_private": true
}
```

- **响应体**：

```json
{
  "room_id": "string",
  "code": "optional-invite-code",
  "owner_id": "string",
  "mode": "turing_kill",
  "max_players": 6,
  "allow_ai_fill": true,
  "voice_enabled": false,
  "status": "waiting"
}
```

### 2.2 加入房间

- **Endpoint**：`POST /v1/rooms/{room_id}/join` 或 `POST /v1/rooms/join_by_code`  
- **描述**：用户加入已有房间。  
- **响应体（示例）**：

```json
{
  "room_id": "string",
  "mode": "turing_kill",
  "status": "waiting",
  "players": [
    {
      "user_id": "string",
      "nickname": "string",
      "avatar_url": "string|null",
      "is_ai": false,
      "is_owner": true,
      "ready": true
    }
  ]
}
```

### 2.3 退出房间

- **Endpoint**：`POST /v1/rooms/{room_id}/leave`  
- **描述**：玩家离开房间，若为房主则按策略处理（移交房主或解散房间）。  

### 2.4 房间详情查询

- **Endpoint**：`GET /v1/rooms/{room_id}`  
- **描述**：获取房间详情，用于进入房间前校验状态或重连。  

### 2.5 房主控制

- **Endpoint**：`POST /v1/rooms/{room_id}/settings`  
- **描述**：房主更新房间设置（人数上限、是否 AI 补位等）。  

- **Endpoint**：`POST /v1/rooms/{room_id}/start`  
- **描述**：房主请求开始游戏，触发游戏服务初始化。  

---

## 3. 游戏对局接口

### 3.1 获取游戏状态

- **Endpoint**：`GET /v1/games/{game_id}/state`  
- **描述**：用于重连或状态纠正，从服务端获取完整对局状态快照。  

- **响应体（示例，简化）**：

```json
{
  "game_id": "string",
  "room_id": "string",
  "mode": "turing_kill",
  "phase": "night|day|voting|ended",
  "round": 2,
  "players": [
    {
      "user_id": "string",
      "seat": 1,
      "display_name": "string",
      "is_ai": false,
      "alive": true
    }
  ],
  "can_act": {
    "vote": true,
    "skill": false
  }
}
```

### 3.2 玩家操作（HTTP 版本）

> 实际上优先通过 WebSocket 发送操作；此处提供 HTTP 备选方案或测试用途。  

- 投票：`POST /v1/games/{game_id}/actions/vote`  

```json
{
  "target_user_id": "string"
}
```

- 技能：`POST /v1/games/{game_id}/actions/skill`  

```json
{
  "skill_type": "detect|heal|kill|counter",
  "target_user_id": "string|null"
}
```

---

## 4. WebSocket 连接与事件

### 4.1 连接建立

- **URL**：`wss://api.example.com/v1/ws`  
- **鉴权**：  
  - 连接时在 Query 或 Header 中附加 `access_token`。  
  - 服务端验证后建立会话，关联 `user_id`。  

### 4.2 消息封包约定

统一消息格式：  

```json
{
  "type": "EVENT_NAME",
  "room_id": "string|null",
  "game_id": "string|null",
  "payload": { }
}
```

### 4.3 常用事件类型（下行）

- 连接相关：  
  - `CONNECTION_ACK`：连接成功。  
  - `ERROR`：通用错误事件。  

- 房间与匹配：  
  - `ROOM_UPDATED`：房间信息变更（玩家加入/离开、准备状态变更）。  
  - `ROOM_CLOSED`：房间被解散或不可用。  

- 游戏状态：  
  - `GAME_STARTED`：游戏开始，包含初始座位与身份信息（身份仅对本客户端返回）。  
  - `STATE_UPDATED`：阶段切换（昼夜、发言、投票等）。  
  - `PLAYER_STATUS_CHANGED`：玩家存活状态变化。  
  - `GAME_ENDED`：对局结束与结算数据。  

- 聊天与发言：  
  - `CHAT_MESSAGE`：房间/阵营聊天信息。  
  - `SYSTEM_MESSAGE`：系统提示（如某玩家掉线、AI 补位）。  
  - `SPEECH_REQUEST` / `SPEECH_START` / `SPEECH_END`：发言轮次控制（可选）。  

- AI 相关：  
  - `AI_MESSAGE`：AI 主持人/AI 玩家发言内容。  
  - `AI_DECISION`：AI 投票/技能决策（客户端一般不直接显示，仅做调试或特效动画）。  

### 4.4 常用事件类型（上行）

- 房间操作：  
  - `CLIENT_READY`：玩家切换准备状态。  
  - `CLIENT_LEAVE`：主动离开房间/对局。  

- 游戏操作：  
  - `CLIENT_VOTE`：发送投票意图。  
  - `CLIENT_SKILL`：发送技能使用意图。  
  - `CLIENT_CHAT`：发送聊天消息。  

---

## 5. 聊天与消息格式

### 5.1 聊天消息结构

```json
{
  "message_id": "string",
  "room_id": "string",
  "game_id": "string|null",
  "sender_id": "string|null",
  "sender_name": "string",
  "is_ai": false,
  "channel": "room|faction|system",
  "content": "string",
  "created_at": "ISO8601"
}
```

### 5.2 AI 发言与系统消息

- AI 发言：`AI_MESSAGE` 事件，`is_ai = true`。  
- 主持人口播：可使用 `SYSTEM_MESSAGE` + 特定 `sub_type`（如 `host_announce`）。  

---

## 6. 错误码约定

### 6.1 HTTP 错误码

- 400：参数错误（Missing / Invalid）。  
- 401：未授权或 Token 失效。  
- 403：无权限（非房主操作房主接口等）。  
- 404：资源不存在（房间 / 游戏 ID 错误）。  
- 409：状态冲突（房间已开始、玩家不在该房间等）。  
- 429：请求过频（限流触发）。  
- 500：服务器内部错误。  

### 6.2 业务错误码（响应体内）

```json
{
  "code": "ROOM_NOT_FOUND",
  "message": "房间不存在或已被解散",
  "details": {}
}
```

> 参考常见错误码：`ROOM_FULL`、`GAME_ALREADY_STARTED`、`INVALID_PHASE_ACTION`、`AI_SERVICE_UNAVAILABLE` 等。  

---

## 7. 与其他文档的关系

- 整体架构与组件分布：`docs/architecture_overview.md`。  
- 数据表与模型定义：`docs/data_model.md`。  
- AI 行为与 Prompt 设计：`docs/ai_system_design.md`。  

