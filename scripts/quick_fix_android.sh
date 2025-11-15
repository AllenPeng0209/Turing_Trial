#!/bin/bash

# Android SDK 快速修复脚本

echo "=== Android SDK 快速修复 ==="
echo ""

# 检测 Windows 用户名
WINDOWS_USER=$(cmd.exe /c "echo %USERNAME%" 2>/dev/null | tr -d '\r\n' || echo "Administrator")
echo "检测到 Windows 用户名: $WINDOWS_USER"
echo ""

# 可能的 SDK 路径
POSSIBLE_PATHS=(
    "/mnt/c/Users/$WINDOWS_USER/AppData/Local/Android/Sdk"
    "/mnt/c/Users/Administrator/AppData/Local/Android/Sdk"
    "$HOME/Android/Sdk"
    "/home/$USER/Android/Sdk"
)

SDK_PATH=""

# 查找存在的 SDK
echo "正在查找 Android SDK..."
for path in "${POSSIBLE_PATHS[@]}"; do
    if [ -d "$path" ] && [ -f "$path/platform-tools/adb" ]; then
        SDK_PATH="$path"
        echo "✅ 找到 SDK: $path"
        break
    fi
done

if [ -z "$SDK_PATH" ]; then
    echo "❌ 未找到 Android SDK"
    echo ""
    echo "请选择："
    echo "1. 在 Windows 上安装 Android Studio（推荐）"
    echo "2. 在 WSL 中安装 Android SDK（运行: bash setup_android_sdk.sh）"
    echo ""
    read -p "如果已安装 Android Studio，请输入 SDK 路径（留空跳过）: " manual_path
    
    if [ -n "$manual_path" ]; then
        # 转换 Windows 路径到 WSL 路径
        if [[ "$manual_path" == C:* ]] || [[ "$manual_path" == c:* ]]; then
            manual_path="/mnt/c${manual_path:2}"
            manual_path=$(echo "$manual_path" | tr '\\' '/')
        fi
        
        if [ -d "$manual_path" ] && [ -f "$manual_path/platform-tools/adb" ]; then
            SDK_PATH="$manual_path"
            echo "✅ 使用手动指定的路径: $SDK_PATH"
        else
            echo "❌ 路径无效或 SDK 不存在"
            exit 1
        fi
    else
        exit 1
    fi
fi

# 设置环境变量
export ANDROID_HOME="$SDK_PATH"
export ANDROID_SDK_ROOT="$SDK_PATH"
export PATH="$PATH:$ANDROID_HOME/platform-tools"
export PATH="$PATH:$ANDROID_HOME/emulator"
export PATH="$PATH:$ANDROID_HOME/tools"
export PATH="$PATH:$ANDROID_HOME/tools/bin"

echo ""
echo "✅ 已设置环境变量（当前会话）"
echo "   ANDROID_HOME=$ANDROID_HOME"
echo ""

# 验证
if command -v adb &> /dev/null; then
    echo "✅ adb 可用: $(adb version | head -n 1)"
else
    echo "❌ adb 仍然不可用，请检查路径"
    exit 1
fi

# 永久保存到 .bashrc
echo ""
read -p "是否永久保存到 ~/.bashrc? (Y/n): " save_permanent
save_permanent=${save_permanent:-Y}

if [[ "$save_permanent" =~ ^[Yy]$ ]]; then
    # 备份
    if [ -f ~/.bashrc ]; then
        cp ~/.bashrc ~/.bashrc.backup.$(date +%Y%m%d_%H%M%S)
    fi
    
    # 删除旧配置
    sed -i '/# Android SDK Configuration/d' ~/.bashrc
    sed -i '/export ANDROID_HOME=/d' ~/.bashrc
    sed -i '/export ANDROID_SDK_ROOT=/d' ~/.bashrc
    sed -i '/export PATH.*platform-tools/d' ~/.bashrc
    sed -i '/export PATH.*emulator/d' ~/.bashrc
    sed -i '/export PATH.*tools/d' ~/.bashrc
    
    # 添加新配置
    echo "" >> ~/.bashrc
    echo "# Android SDK Configuration" >> ~/.bashrc
    echo "export ANDROID_HOME=\"$SDK_PATH\"" >> ~/.bashrc
    echo "export ANDROID_SDK_ROOT=\"$SDK_PATH\"" >> ~/.bashrc
    echo "export PATH=\"\$PATH:\$ANDROID_HOME/platform-tools\"" >> ~/.bashrc
    echo "export PATH=\"\$PATH:\$ANDROID_HOME/emulator\"" >> ~/.bashrc
    echo "export PATH=\"\$PATH:\$ANDROID_HOME/tools\"" >> ~/.bashrc
    echo "export PATH=\"\$PATH:\$ANDROID_HOME/tools/bin\"" >> ~/.bashrc
    
    echo "✅ 已保存到 ~/.bashrc"
    echo "   运行 'source ~/.bashrc' 或重新打开终端使配置生效"
fi

# 检查设备
echo ""
echo "检查连接的设备..."
adb devices

echo ""
echo "=== 修复完成 ==="
echo ""
echo "下一步："
echo "1. 如果修改了 ~/.bashrc，运行: source ~/.bashrc"
echo "2. 启动 Expo: cd frontend/mobile && npm start"
echo "3. 按 'a' 键打开 Android"

