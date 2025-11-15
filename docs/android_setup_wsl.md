# WSL Android 开发环境配置指南

## 问题描述

在 WSL 中运行 Expo 时遇到以下错误：
```
Failed to resolve the Android SDK path. Default install location not found: /home/dministrator/Android/sdk
Error: spawn adb ENOENT
```

## 解决方案

### 方案 1：使用 Windows 上的 Android Studio SDK（推荐）

如果你已经在 Windows 上安装了 Android Studio，可以直接使用其 SDK：

1. **找到 Windows 上的 Android SDK 路径**
   - 打开 Android Studio
   - Settings → Appearance & Behavior → System Settings → Android SDK
   - 复制 "Android SDK Location" 路径
   - 通常是：`C:\Users\YourName\AppData\Local\Android\Sdk`

2. **在 WSL 中设置环境变量**

   编辑 `~/.bashrc` 或 `~/.zshrc`：
   ```bash
   # Android SDK Configuration
   export ANDROID_HOME="/mnt/c/Users/YourName/AppData/Local/Android/Sdk"
   export ANDROID_SDK_ROOT="$ANDROID_HOME"
   export PATH="$PATH:$ANDROID_HOME/platform-tools"
   export PATH="$PATH:$ANDROID_HOME/emulator"
   export PATH="$PATH:$ANDROID_HOME/tools"
   export PATH="$PATH:$ANDROID_HOME/tools/bin"
   ```

   注意：将 `YourName` 替换为你的 Windows 用户名。

3. **重新加载配置**
   ```bash
   source ~/.bashrc
   # 或
   source ~/.zshrc
   ```

4. **验证安装**
   ```bash
   adb version
   adb devices
   ```

### 方案 2：在 WSL 中安装 Android SDK

1. **运行配置脚本**
   ```bash
   cd /mnt/c/Users/Administrator/Desktop/workspace/dreamboy
   bash setup_android_sdk.sh
   ```

2. **脚本会自动：**
   - 检测或安装 Android SDK
   - 配置环境变量
   - 验证安装

### 方案 3：手动安装

1. **下载 Android SDK 命令行工具**
   ```bash
   mkdir -p ~/Android/Sdk
   cd ~/Android/Sdk
   wget https://dl.google.com/android/repository/commandlinetools-linux-9477386_latest.zip
   unzip commandlinetools-linux-9477386_latest.zip
   mkdir -p cmdline-tools
   mv cmdline-tools cmdline-tools/latest
   ```

2. **安装 SDK 组件**
   ```bash
   ./cmdline-tools/latest/bin/sdkmanager --sdk_root=~/Android/Sdk \
       "platform-tools" \
       "platforms;android-34" \
       "build-tools;34.0.0"
   ```

3. **设置环境变量**（同方案 1 的步骤 2）

## 验证配置

运行检查脚本：
```bash
bash check_android_sdk.sh
```

## 使用 Android 模拟器

### 在 Windows 上运行模拟器

1. 在 Windows 上启动 Android Studio
2. 打开 AVD Manager
3. 启动一个模拟器
4. 在 WSL 中运行 `adb devices` 应该能看到设备

### 在 WSL 中运行模拟器（需要图形界面支持）

如果你配置了 WSLg 或 X11 转发：

```bash
# 列出所有 AVD
emulator -list-avds

# 启动模拟器
emulator -avd <AVD_NAME>
```

## 常见问题

### 1. adb 找不到设备

**问题**：`adb devices` 显示为空

**解决**：
- 确保 Android 设备已连接并启用 USB 调试
- 或确保 Android 模拟器已启动
- 如果在 WSL 中使用 Windows 上的 adb，可能需要重启 adb server：
  ```bash
  adb kill-server
  adb start-server
  ```

### 2. 权限问题

如果遇到权限问题：
```bash
sudo chmod +x $ANDROID_HOME/platform-tools/adb
```

### 3. 路径中的用户名问题

错误信息显示 `/home/dministrator/Android/sdk`（注意是 `dministrator` 而不是 `Administrator`）

检查你的实际用户名：
```bash
echo $USER
whoami
```

然后相应地设置 `ANDROID_HOME`。

## 快速修复命令

如果已经安装了 Android Studio，快速设置：

```bash
# 替换 YourName 为你的 Windows 用户名
export ANDROID_HOME="/mnt/c/Users/YourName/AppData/Local/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$PATH:$ANDROID_HOME/platform-tools"

# 验证
adb version

# 永久保存（添加到 ~/.bashrc）
echo 'export ANDROID_HOME="/mnt/c/Users/YourName/AppData/Local/Android/Sdk"' >> ~/.bashrc
echo 'export ANDROID_SDK_ROOT="$ANDROID_HOME"' >> ~/.bashrc
echo 'export PATH="$PATH:$ANDROID_HOME/platform-tools"' >> ~/.bashrc
```

## 下一步

配置完成后：

1. 重新启动 Expo：
   ```bash
   cd frontend/mobile
   npm start
   ```

2. 按 `a` 键打开 Android 应用

3. 或连接真实 Android 设备并启用 USB 调试

