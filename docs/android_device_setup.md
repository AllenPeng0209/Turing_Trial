# Android 设备连接指南（WSL + Expo）

## 当前状态

✅ Expo 已成功启动  
✅ Android SDK 已配置  
❌ 未检测到 Android 设备或模拟器

## 解决方案

### 方案 1：使用 Expo Go 应用（最简单，推荐）

**无需连接设备或启动模拟器！**

1. **在 Android 手机上安装 Expo Go**
   - 从 Google Play Store 搜索并安装 "Expo Go"

2. **扫描 QR 码**
   - 打开 Expo Go 应用
   - 点击 "Scan QR code"
   - 扫描终端中显示的 QR 码（第 201-214 行）

3. **应用会自动加载**

**优点**：
- 无需配置模拟器
- 无需 USB 连接
- 可以在真实设备上测试
- 支持热重载

---

### 方案 2：在 Windows 上启动 Android 模拟器

如果你在 Windows 上安装了 Android Studio：

1. **在 Windows 上启动 Android Studio**
2. **打开 AVD Manager**
   - Tools → Device Manager
   - 或点击工具栏的 Device Manager 图标

3. **启动一个模拟器**
   - 点击 ▶️ 按钮启动模拟器
   - 如果没有 AVD，点击 "Create Device" 创建一个

4. **在 WSL 中连接模拟器**

   模拟器启动后，adb 应该能自动检测到。运行：
   ```bash
   adb devices
   ```
   
   如果显示设备，Expo 就能使用了。

5. **如果 adb 检测不到模拟器**

   可能需要重启 adb server：
   ```bash
   adb kill-server
   adb start-server
   adb devices
   ```

---

### 方案 3：连接真实 Android 设备

#### 3.1 通过 USB 连接

1. **在 Android 设备上启用开发者选项**
   - 设置 → 关于手机 → 连续点击"版本号" 7 次

2. **启用 USB 调试**
   - 设置 → 系统 → 开发者选项 → 启用"USB 调试"

3. **连接设备**
   - 用 USB 线连接手机到 Windows 电脑
   - 手机上会弹出授权提示，选择"允许"

4. **在 WSL 中检查**
   ```bash
   adb devices
   ```
   应该能看到设备列表

#### 3.2 通过网络连接（无线调试）

如果 USB 连接有问题，可以使用无线调试：

1. **确保设备和电脑在同一 WiFi 网络**

2. **在 WSL 中获取 Windows 主机 IP**
   ```bash
   ip route show | grep default | awk '{print $3}'
   ```

3. **在 Android 设备上启用无线调试**
   - Android 11+: 设置 → 开发者选项 → 无线调试
   - 配对设备并获取 IP 和端口

4. **连接设备**
   ```bash
   adb connect <设备IP>:<端口>
   adb devices
   ```

---

## 快速检查命令

```bash
# 检查 adb 是否可用
adb version

# 检查连接的设备
adb devices

# 如果设备显示为 "unauthorized"
# 在设备上确认 USB 调试授权

# 重启 adb server（如果设备检测不到）
adb kill-server
adb start-server
adb devices
```

## 使用 Expo

一旦设备连接成功：

1. **在 Expo 终端按 `a` 键**
   - 会自动在连接的设备/模拟器上打开应用

2. **或使用 Expo Go 扫描 QR 码**
   - 无需连接设备，直接扫描即可

## 常见问题

### Q: adb devices 显示为空
**A**: 
- 检查设备是否已连接并启用 USB 调试
- 检查模拟器是否已启动
- 尝试重启 adb: `adb kill-server && adb start-server`

### Q: 设备显示为 "unauthorized"
**A**: 
- 在 Android 设备上确认 USB 调试授权弹窗
- 勾选"始终允许此计算机"

### Q: 在 WSL 中无法检测到 Windows 上的模拟器
**A**: 
- 确保模拟器已完全启动
- 运行 `adb kill-server && adb start-server`
- 检查 Windows 防火墙是否阻止了连接

### Q: 想使用 Expo Go 但不想在手机上安装
**A**: 
- 必须安装 Expo Go 才能使用
- 或者使用方案 2（Android 模拟器）

## 推荐方案

**对于开发阶段**：
- 使用 **Expo Go + 真实设备**（最简单，体验最好）
- 或使用 **Android 模拟器**（方便调试）

**对于生产构建**：
- 使用 EAS Build 构建 APK/AAB

