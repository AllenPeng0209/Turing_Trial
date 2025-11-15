#!/bin/bash

# Expo Android 快速修复脚本

echo "=== Expo Android 环境修复 ==="
echo ""

# 检测 adb 位置
ADB_PATH=$(which adb 2>/dev/null)
if [ -z "$ADB_PATH" ]; then
    echo "❌ adb 未找到，请先安装 adb"
    echo "运行: sudo apt-get update && sudo apt-get install -y adb"
    exit 1
fi

echo "✅ 找到 adb: $ADB_PATH"

# 从 adb 路径推断 ANDROID_HOME
# adb 通常在 $ANDROID_HOME/platform-tools/adb
if [[ "$ADB_PATH" == *"/usr/lib/android-sdk"* ]]; then
    ANDROID_HOME="/usr/lib/android-sdk"
elif [[ "$ADB_PATH" == *"/Android/Sdk"* ]]; then
    ANDROID_HOME=$(dirname $(dirname "$ADB_PATH"))
else
    # 尝试常见路径
    if [ -d "/usr/lib/android-sdk" ]; then
        ANDROID_HOME="/usr/lib/android-sdk"
    elif [ -d "$HOME/Android/Sdk" ]; then
        ANDROID_HOME="$HOME/Android/Sdk"
    else
        echo "⚠️  无法自动检测 ANDROID_HOME"
        read -p "请输入 Android SDK 路径: " ANDROID_HOME
    fi
fi

echo "✅ 设置 ANDROID_HOME: $ANDROID_HOME"
echo ""

# 验证路径
if [ ! -d "$ANDROID_HOME" ]; then
    echo "❌ 路径不存在: $ANDROID_HOME"
    exit 1
fi

if [ ! -f "$ANDROID_HOME/platform-tools/adb" ]; then
    echo "⚠️  警告: $ANDROID_HOME/platform-tools/adb 不存在"
    echo "但 adb 在: $ADB_PATH"
    echo "继续使用当前配置..."
fi

# 设置环境变量
export ANDROID_HOME="$ANDROID_HOME"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$PATH:$ANDROID_HOME/platform-tools"

echo "✅ 已设置环境变量（当前会话）"
echo "   ANDROID_HOME=$ANDROID_HOME"
echo "   ANDROID_SDK_ROOT=$ANDROID_SDK_ROOT"
echo ""

# 验证 adb
if command -v adb &> /dev/null; then
    ADB_VERSION=$(adb version | head -n 1)
    echo "✅ adb 可用: $ADB_VERSION"
else
    echo "❌ adb 不可用"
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
    echo "# Android SDK Configuration (for Expo)" >> ~/.bashrc
    echo "export ANDROID_HOME=\"$ANDROID_HOME\"" >> ~/.bashrc
    echo "export ANDROID_SDK_ROOT=\"$ANDROID_HOME\"" >> ~/.bashrc
    echo "export PATH=\"\$PATH:\$ANDROID_HOME/platform-tools\"" >> ~/.bashrc
    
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
echo "2. 确保 app.json 中有 android.package 配置"
echo "3. 启动 Expo: cd frontend/mobile && npm start"
echo "4. 按 'a' 键打开 Android"

