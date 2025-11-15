#!/bin/bash

# Android SDK 快速检查脚本

echo "=== Android SDK 环境检查 ==="
echo ""

# 检查环境变量
echo "1. 环境变量检查:"
echo "   ANDROID_HOME: ${ANDROID_HOME:-未设置}"
echo "   ANDROID_SDK_ROOT: ${ANDROID_SDK_ROOT:-未设置}"
echo ""

# 检查常见路径
echo "2. 检查常见 SDK 路径:"
PATHS=(
    "$HOME/Android/Sdk"
    "/mnt/c/Users/$USER/AppData/Local/Android/Sdk"
    "/mnt/c/Users/Administrator/AppData/Local/Android/Sdk"
    "$HOME/.android/sdk"
)

for path in "${PATHS[@]}"; do
    if [ -d "$path" ] && [ -f "$path/platform-tools/adb" ]; then
        echo "   ✅ 找到: $path"
        echo "      建议设置: export ANDROID_HOME=\"$path\""
    fi
done
echo ""

# 检查 adb
echo "3. 检查 adb 命令:"
if command -v adb &> /dev/null; then
    echo "   ✅ adb 可用: $(which adb)"
    adb version | head -n 1
else
    echo "   ❌ adb 不可用"
fi
echo ""

# 检查连接的设备
echo "4. 检查设备:"
if command -v adb &> /dev/null; then
    adb devices
else
    echo "   ⚠️  无法检查（adb 不可用）"
fi
echo ""

# 提供建议
echo "=== 建议 ==="
if [ -z "$ANDROID_HOME" ]; then
    echo "需要设置 ANDROID_HOME 环境变量"
    echo ""
    echo "如果已安装 Android Studio，SDK 通常在："
    echo "  Windows: C:\\Users\\YourName\\AppData\\Local\\Android\\Sdk"
    echo "  WSL 路径: /mnt/c/Users/YourName/AppData/Local/Android/Sdk"
    echo ""
    echo "运行以下命令设置（临时）："
    echo "  export ANDROID_HOME=\"/mnt/c/Users/YourName/AppData/Local/Android/Sdk\""
    echo "  export PATH=\"\$PATH:\$ANDROID_HOME/platform-tools\""
    echo ""
    echo "或运行完整配置脚本："
    echo "  bash setup_android_sdk.sh"
else
    echo "✅ 环境变量已设置"
    if [ ! -f "$ANDROID_HOME/platform-tools/adb" ]; then
        echo "⚠️  但 adb 不存在于指定路径，请检查路径是否正确"
    fi
fi

