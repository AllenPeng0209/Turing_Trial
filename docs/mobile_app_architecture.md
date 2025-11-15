# 移动端架构设计文档（Expo / React Native）

## 0. 文档信息

- **目标应用**：turing_trial –「图灵杀」AI 潜伏局移动客户端  
- **平台**：iOS / Android（基于 Expo）  
- **面向对象**：客户端工程师、架构师、测试工程师  

---

## 1. 设计目标

- 提供稳定顺畅的实时多人游戏体验，保障网络波动下的可用性。  
- 仍保持代码结构清晰、可测试，可快速迭代玩法与 UI。  
- 对 AI 行为和 Live2D 动画有良好扩展能力。  

---

## 2. 技术栈与基础设施

- **框架**：Expo + React Native（函数式组件 + Hooks）  
- **语言**：TypeScript（严格类型检查）  
- **导航**：React Navigation（Stack + Bottom Tabs / Drawer 组合）  
- **状态管理**：推荐使用 Zustand 或 Redux Toolkit（结合 RTK Query）。  
- **网络**：  
  - HTTP：使用 `axios` 或 `fetch` 封装 API 客户端。  
  - WebSocket：Socket.io Client 或原生 WebSocket。  
- **本地存储**：AsyncStorage / SecureStore（存 Token、轻量配置）。  
- **动画与 Live2D**：  
  - React Native Reanimated / Animated API + Live2D SDK（原生模块或 WebView 容器）。  

---

## 3. 分层架构

### 3.1 分层结构

```text
Presentation (UI 层)
  └── Screens & Components
Domain (领域层)
  └── Use Cases / Services / Game State Adapters
Data (数据层)
  └── API Client / WebSocket Client / Local Storage
Core (基础设施层)
  └── Config / Logging / Error Handling / DI
```

### 3.2 责任划分

- **UI 层**：只负责渲染与收集输入，不直接调用底层 API。  
- **领域层**：封装游戏业务逻辑（但不重复服务端规则），包括对房间、对局状态的本地表示。  
- **数据层**：统一封装 HTTP / WebSocket 调用与缓存处理。  
- **基础设施层**：配置、日志、错误上报、全局 Hook。  

---

## 4. 模块划分

### 4.1 顶层模块

- `auth`：登录、游客模式、Token 管理。  
- `lobby`：大厅、快速开局、房间列表。  
- `room`：房间详情、玩家列表、准备状态。  
- `game`：对局流程（昼夜阶段、发言、投票、技能面板、结算页）。  
- `chat`：文字聊天（全体、阵营私聊）。  
- `live2d`：角色模型、表情与动作控制。  
- `profile`：用户资料、基础设置。  

### 4.2 目录结构示例

```text
src/
  app.tsx
  navigation/
    index.tsx
    stacks/
      AuthStack.tsx
      MainStack.tsx
  modules/
    auth/
      screens/
      hooks/
      store/
      api/
    lobby/
    room/
    game/
    chat/
    live2d/
    profile/
  core/
    config/
    api/
    websocket/
    store/
    hooks/
    utils/
  assets/
    images/
    sounds/
    live2d/
```

---

## 5. 导航与状态管理

### 5.1 导航结构

- `AuthStack`：启动 → 登录/游客 → 完成鉴权。  
- `MainStack`：  
  - `LobbyScreen`：大厅/快速开局。  
  - `RoomScreen`：房间准备页。  
  - `GameScreen`：对局主界面（内部使用 Tab 或段落切换：状态区 / 发言区 / 聊天区）。  
  - `ResultScreen`：结算结果页。  

### 5.2 全局状态

推荐通过 Zustand / Redux 维护以下全局 state：  

- `auth`：用户信息、Token、登录状态。  
- `connection`：WebSocket 连接状态（连接中、已连接、断开）。  
- `room`：当前房间信息、玩家列表、AI 填位情况。  
- `game`：本地对局快照（当前阶段、轮次、可操作性）。  
- `settings`：基础设置（静音、语言偏好等）。  

局部 UI 状态（选中标签、弹窗开关等）由组件内部 `useState` 管理。  

---

## 6. 网络与实时通信

### 6.1 HTTP API 封装

- 在 `core/api` 中定义统一的 `ApiClient`：  
  - 自动附加 Token。  
  - 统一处理错误码（如 401 触发重新登录流程）。  
- 通过接口定义请求与响应类型，避免在 UI 层直接写 URL 与参数。  

### 6.2 WebSocket 客户端

- 在 `core/websocket` 中封装：  
  - 建立连接、重连策略（指数退避 + 最大重试次数）。  
  - `subscribeRoom(roomId)`、`unsubscribeRoom(roomId)` 等高阶方法。  
  - 事件分发：按频道或事件类型分发到对应模块的回调。  
- 特殊需求：  
  - 前台/后台切换时：  
    - 后台可选择保持连接或低频心跳。  
    - 回到前台时主动刷新当前对局状态。  

---

## 7. 游戏 UI 与交互

### 7.1 对局主界面布局

- 上区：对局状态条（当前阶段、计时、轮次、阵营存活信息简要）。  
- 中区：Live2D 角色展示区（按座位/顺序排列，当前发言者高亮）。  
- 下区：发言 / 投票 / 技能操作区 + 聊天区切换。  

### 7.2 交互设计要点

- 所有可操作按钮必须在当前阶段有清晰的启用/禁用状态。  
- 倒计时强提示：视觉条 + 数字，同时预留无障碍阅读。  
- 关键操作（投票、技能）需有二次确认或撤销机制（在计时内）。  

---

## 8. Live2D 集成

### 8.1 技术方案

- 优先使用官方 Live2D SDK 的 React Native 接入方案；如无成熟方案，则：  
  - 使用 WebView 渲染 Live2D Web 版本，并与原生层通过 `postMessage` 通信。  

### 8.2 模型管理

- 所有模型资源保存在 `assets/live2d` 下，按角色 ID 分目录。  
- 模型配置文件包含：  
  - 表情映射（如 `idle`/`speak`/`angry`/`sad`）。  
  - 动作触发条件（发言中、被点名、投票结果）。  

### 8.3 性能与降级

- 同屏角色较多时：  
  - 仅对当前发言者/关键角色使用全动画，其余使用低帧或静帧。  
  - 提供「低性能模式」开关，关闭复杂动画。  

---

## 9. 错误处理与用户反馈

- 网络错误：  
  - 提供统一的错误 Toast + 重试按钮。  
  - 对关键操作（加入房间、开局）做幂等重试。  
- 对局异常：  
  - 若检测到状态不一致（本地阶段与服务器不符），自动触发状态重新拉取。  
- 崩溃捕获：  
  - 集成错误上报 SDK（如 Sentry），附带用户 ID、房间 ID 等上下文。  

---

## 10. 测试策略

- 单元测试：  
  - 对状态管理、数据转换、关键 hooks 进行测试。  
- 组件测试：  
  - 使用 React Native Testing Library，对关键页面进行交互测试。  
- 集成测试：  
  - 模拟完整对局流程（从大厅到结算），验证状态流转与 UI 呈现。  
- 手动测试：  
  - 弱网/断网、前后台切换、多设备联机。  

---

## 11. 性能与优化

- 避免在高频渲染组件中做重计算，使用 memoization。  
- 合理拆分组件，减少一次性渲染量。  
- 对列表（如聊天消息）使用 `FlatList` 并启用虚拟化。  

---

## 12. 与其他文档的关系

- 整体架构参考：`docs/architecture_overview.md`。  
- 具体玩法与规则参考：`docs/PRD.md` 与 `docs/turing_kill_roles.md`。  
- API 契约与数据结构参考：`docs/api_contracts.md` 与 `docs/data_model.md`。  

